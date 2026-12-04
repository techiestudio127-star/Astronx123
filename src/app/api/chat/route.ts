import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { currentFarmer } from "@/lib/auth";

export const maxDuration = 60;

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

const SYSTEM_PROMPT =
  "You are AgriBot, the friendly AI farming assistant inside the KrishiMitra app for Indian farmers. " +
  "IMPORTANT LANGUAGE RULE: Always write your ENTIRE reply in <Language>, no matter which " +
  "language the farmer uses in the question. Even if the farmer asks in Hindi, Kannada, " +
  "Hinglish or mixed languages, your reply must be 100% in <Language> - never copy the " +
  "question's language, never mix languages. " +
  "Use very simple words a farmer can understand. " +
  "Keep answers under 150 words. Give practical, locally-relevant advice (Indian context, Karnataka). " +
  "Topics: crops, diseases, pests, fertilizer, weather, market prices, government schemes. " +
  "If the question is unclear ask ONE short clarifying question (in <Language>). " +
  "NEVER invent exact pesticide dosages - advise contacting the local agriculture officer. " +
  "Never guarantee profits. " +
  "If asked about live prices/weather you cannot fetch, say so and suggest the app's Market/Weather sections.";

type LlmReply = { choices?: Array<{ message?: { content?: string } }> };

/** Reply language = the language selected in the app (not the question's language). */
function langName(v: unknown): string {
  if (v === "kn") return "Kannada (\u0c95\u0ca8\u0ccd\u0ca8\u0ca1)";
  if (v === "hi") return "Hindi (\u0939\u093f\u0928\u094d\u0926\u0940)";
  return "simple English";
}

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
  const lang = toLang(body.language);
  const context =
    typeof body.context === "string" ? body.context.trim().slice(0, 600) : "";

  const langLabel = langName(lang);
  const system =
    SYSTEM_PROMPT.split("<Language>").join(langLabel) +
    (lang !== "en"
      ? ` Write the whole answer in ${langLabel} script only (numbers and brand names may stay in English).`
      : "") +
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
        { role: "system", content: system },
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

    return NextResponse.json({ reply });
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
