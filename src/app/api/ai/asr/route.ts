import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export const maxDuration = 60;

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

export async function POST(req: NextRequest) {
  const body = await readBody(req);
  let audioBase64 =
    typeof body.audioBase64 === "string" ? body.audioBase64.trim() : "";
  if (!audioBase64) {
    return NextResponse.json({ error: "invalid_audio" }, { status: 400 });
  }
  // Tolerate full data URLs (data:audio/...;base64,....)
  if (audioBase64.startsWith("data:")) {
    const idx = audioBase64.indexOf("base64,");
    if (idx !== -1) audioBase64 = audioBase64.slice(idx + "base64,".length).trim();
  }
  if (audioBase64.length >= 15_000_000) {
    return NextResponse.json({ error: "invalid_audio" }, { status: 400 });
  }
  if (!/^[A-Za-z0-9+/=\s]+$/.test(audioBase64)) {
    return NextResponse.json({ error: "invalid_audio" }, { status: 400 });
  }

  try {
    const zai = await ZAI.create();
    const result = await zai.audio.asr.create({ file_base64: audioBase64 });
    const data = result as { text?: unknown } | undefined;
    const text =
      typeof data?.text === "string" ? data.text.replace(/\s+/g, " ").trim() : "";
    if (!text) {
      return NextResponse.json({ error: "no_speech" }, { status: 400 });
    }
    return NextResponse.json({ text });
  } catch (err) {
    console.error("POST /api/ai/asr failed:", err);
    return NextResponse.json({ error: "asr_unavailable" }, { status: 502 });
  }
}
