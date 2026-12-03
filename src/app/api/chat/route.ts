import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { currentFarmer } from "@/lib/auth";

export const maxDuration = 60;

const LANG_NAMES: Record<string, string> = {
  kn: "Kannada (ಕನ್ನಡ)",
  hi: "Hindi (हिंदी)",
  en: "English",
};

function toLang(v: unknown): "kn" | "hi" | "en" {
  return v === "kn" || v === "hi" || v === "en" ? v : "en";
}

function langName(v: unknown): string {
  return LANG_NAMES[toLang(v)];
}

/**
 * Detect the language of the user's message by Unicode script:
 * Kannada block (U+0C80-U+0CF) => kn, Devanagari block (U+0900-U+097F) => hi.
 * Latin/other script falls back to the app's selected language.
 */
function detectMessageLanguage(text: string, fallback: "kn" | "hi" | "en"): "kn" | "hi" | "en" {
  let kannada = 0;
  let devanagari = 0;
  let latin = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x0c80 && code <= 0x0cff) kannada += 1;
    else if (code >= 0x0900 && code <= 0x097f) devanagari += 1;
    else if ((code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a)) latin += 1;
  }
  if (kannada > 0 && kannada >= devanagari) return "kn";
  if (devanagari > 0) return "hi";
  if (latin > 0) return fallback;
  return fallback;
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

const SYSTEM_PROMPT =
  "You are KrishiMitra AI, a helpful farming assistant for Indian farmers. " +
  "LANGUAGE RULE (most important): First detect the script/language of the farmer's question. " +
  "If the question is written in Kannada script, reply ONLY in natural Kannada (ಕನ್ನಡ). " +
  "If the question is written in Hindi/Devanagari script, reply ONLY in natural Hindi (हिंदी). " +
  "Otherwise reply ONLY in <Language>. " +
  "NEVER mix scripts or languages in one reply. NEVER use romanized/transliterated Indian languages (no Hinglish, no Kanglish). " +
  "Use very simple words a farmer can understand. " +
  "Keep answers under 150 words. Give practical, locally-relevant advice (Indian context, Karnataka). " +
  "Topics: crops, diseases, pests, fertilizer, weather, market prices, government schemes. " +
  "If the question is unclear ask ONE short clarifying question in the same language. " +
  "NEVER invent exact pesticide dosages - advise contacting the local agriculture officer. " +
  "Never guarantee profits. " +
  "If asked about live prices/weather you cannot fetch, say so and suggest the app's Market/Weather sections.";

type LlmReply = { choices?: Array<{ message?: { content?: string } }> };

export async function GET(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) return NextResponse.json({ messages: [] });
    const rows = await db.chatMessage.findMany({
      where: { farmerId: farmer.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    rows.reverse(); // chronological order
    return NextResponse.json({
      messages: rows.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        language: m.language,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/chat failed:", err);
    return NextResponse.json({ messages: [] });
  }
}

export async function POST(req: NextRequest) {
  const body = await readBody(req);
  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return NextResponse.json({ error: "empty_message" }, { status: 400 });
  }
  const message = rawMessage.slice(0, 2000);
  const appLang = toLang(body.language);
  // Reply in the language the farmer actually asked in; fall back to app language.
  const lang = detectMessageLanguage(message, appLang);
  const context =
    typeof body.context === "string" ? body.context.trim().slice(0, 600) : "";

  const system =
    SYSTEM_PROMPT.split("<Language>").join(langName(lang)) +
    (context ? `\n\nFarmer's farm context: ${context}` : "");

  try {
    const farmer = await currentFarmer(req);
    let history: Array<{ role: "user" | "assistant"; content: string }> = [];
    if (farmer) {
      const rows = await db.chatMessage.findMany({
        where: { farmerId: farmer.id },
        orderBy: { createdAt: "desc" },
        take: 8,
      });
      rows.reverse();
      history = rows
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
    }

    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: [
        { role: "assistant", content: system },
        ...history,
        { role: "user", content: message },
      ],
      thinking: { type: "disabled" },
    });
    const data = completion as LlmReply | undefined;
    const reply = (data?.choices?.[0]?.message?.content ?? "").trim();
    if (!reply) {
      return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
    }

    if (farmer) {
      // Best-effort persistence; the reply is still returned if saving fails.
      // Assistant message gets +1ms so chronological ordering is deterministic.
      const now = Date.now();
      try {
        await db.$transaction([
          db.chatMessage.create({
            data: {
              farmerId: farmer.id,
              role: "user",
              content: message,
              language: lang,
              createdAt: new Date(now),
            },
          }),
          db.chatMessage.create({
            data: {
              farmerId: farmer.id,
              role: "assistant",
              content: reply,
              language: lang,
              createdAt: new Date(now + 1),
            },
          }),
        ]);
      } catch (saveErr) {
        console.error("Failed to save chat messages:", saveErr);
      }
    }

    return NextResponse.json({ reply, replyLanguage: lang });
  } catch (err) {
    console.error("POST /api/chat failed:", err);
    return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (farmer) {
      await db.chatMessage.deleteMany({ where: { farmerId: farmer.id } });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/chat failed:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
