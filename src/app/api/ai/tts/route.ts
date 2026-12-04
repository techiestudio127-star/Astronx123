import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export const maxDuration = 60;

const LANG_NAMES: Record<string, string> = {
  kn: "Kannada (ಕನ್ನಡ)",
  hi: "Hindi (हिंदी)",
  en: "English",
};

function toLang(v: unknown): "kn" | "hi" | "en" {
  return v === "kn" || v === "hi" || v === "en" ? v : "en";
}

async function readBody(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const parsed: unknown = await req.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // ignore invalid JSON body
  }
  return {};
}

// Documented SDK voices: tongtong (default), jam (English). Verified by test
// that the backend also synthesizes Kannada/Hindi script with the default voice.
const VOICE_BY_LANG: Record<string, string> = {
  en: "jam",
  kn: "tongtong",
  hi: "tongtong",
};

/** Split text into TTS-sized chunks (SDK input limit is 1024 chars). */
function splitText(text: string, maxLen = 1000): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  // Sentence-ish split (includes Kannada/Hindi danda "।")
  const sentences = clean.match(/[^.!?।]+[.!?।]+|[^.!?।]+$/g) ?? [clean];
  const chunks: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if (s.length > maxLen) {
      if (cur.trim()) chunks.push(cur.trim());
      cur = "";
      for (let i = 0; i < s.length; i += maxLen) {
        chunks.push(s.slice(i, i + maxLen).trim());
      }
      continue;
    }
    if ((cur + s).length <= maxLen) {
      cur += s;
    } else {
      if (cur.trim()) chunks.push(cur.trim());
      cur = s;
    }
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks.filter((c) => c.length > 0).slice(0, 3);
}

/** Returns the raw PCM payload of a 16-bit PCM WAV buffer, or null if malformed. */
function wavData(buf: Buffer): Buffer | null {
  if (buf.length < 44) return null;
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    return null;
  }
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === "data") {
      const end = Math.min(offset + 8 + size, buf.length);
      const pcm = buf.subarray(offset + 8, end);
      return pcm.length > 0 ? pcm : null;
    }
    offset += 8 + size + (size % 2);
  }
  return null;
}

/** Build a 24 kHz 16-bit mono WAV header around concatenated PCM data. */
function buildWav(pcm: Buffer): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(24000, 24); // sample rate
  header.writeUInt32LE(48000, 28); // byte rate
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36, "ascii");
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function synthChunk(
  zai: Awaited<ReturnType<typeof ZAI.create>>,
  text: string,
  voice: string
): Promise<Buffer> {
  let lastErr: unknown = null;
  // One retry: the TTS backend occasionally returns transient network errors.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      if (attempt > 0) await sleep(1200);
      const response = await zai.audio.tts.create({
        input: text,
        voice,
        speed: 1.0,
        response_format: "wav",
        stream: false,
      });
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(new Uint8Array(arrayBuffer));
      if (wavData(buffer) === null) {
        throw new Error("tts_invalid_audio");
      }
      return buffer;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("tts_failed");
}

export async function POST(req: NextRequest) {
  const body = await readBody(req);
  const rawText = typeof body.text === "string" ? body.text.trim() : "";
  if (!rawText) {
    return NextResponse.json({ error: "empty_text" }, { status: 400 });
  }
  const text = rawText.slice(0, 2000);
  const lang = toLang(body.language);
  const voice = VOICE_BY_LANG[lang] ?? "tongtong";

  try {
    const zai = await ZAI.create();
    const chunks = splitText(text);
    if (chunks.length === 0) {
      return NextResponse.json({ fallback: true });
    }
    const buffers: Buffer[] = [];
    for (const chunk of chunks) {
      buffers.push(await synthChunk(zai, chunk, voice));
    }

    let audio: Buffer | null = null;
    if (buffers.length === 1) {
      audio = buffers[0];
    } else {
      // Merge chunk PCM payloads into one continuous WAV.
      const pcms: Buffer[] = [];
      let ok = true;
      for (const b of buffers) {
        const pcm = wavData(b);
        if (!pcm) {
          ok = false;
          break;
        }
        pcms.push(pcm);
      }
      if (ok) audio = buildWav(Buffer.concat(pcms));
    }

    if (!audio || audio.length <= 44) {
      return NextResponse.json({ fallback: true });
    }
    return NextResponse.json({
      audioBase64: audio.toString("base64"),
      mime: "audio/wav",
    });
  } catch (err) {
    console.error("POST /api/ai/tts failed:", err);
    // Graceful fallback: client uses browser speechSynthesis.
    return NextResponse.json({ fallback: true });
  }
}
