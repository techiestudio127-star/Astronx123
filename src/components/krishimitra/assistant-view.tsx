"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Info,
  Leaf,
  Loader2,
  Mic,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAppStore, type Lang } from "@/lib/stores";
import { useI18n } from "@/lib/i18n";
import { get, post, del, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: number;
  /** true => failed send, offer Retry */
  error?: boolean;
  /** original question kept for Retry */
  retryText?: string;
}

interface FarmApi {
  name: string;
  village?: string | null;
  district?: string | null;
  landArea?: number | null;
  areaUnit?: string | null;
  soilType?: string | null;
  irrigation?: string | null;
  crops?: { cropName: string; status: string }[];
}

interface FarmSummary {
  name: string;
  village?: string;
  district?: string;
  landArea?: number;
  areaUnit?: string;
  soilType?: string;
  irrigation?: string;
  activeCrops: string[];
}

interface HistoryApi {
  id: string;
  role: string;
  content: string;
  language?: string;
  createdAt: string;
}

/* --- minimal SpeechRecognition typings (Tier 1 voice input) --- */
interface RecognitionAlt {
  transcript: string;
}
interface RecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: RecognitionAlt;
}
interface RecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: RecognitionResult };
}
interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: RecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => RecognitionLike;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Blob -> base64 (chunked btoa to avoid call-stack limits). */
async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + CHUNK)));
  }
  return btoa(binary);
}

let uidCounter = 0;
function uid(): string {
  uidCounter += 1;
  return `m-${Date.now().toString(36)}-${uidCounter}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

function fmtTime(at: number, lang: Lang): string {
  try {
    const locale =
      lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    return new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(at));
  } catch {
    return "";
  }
}

/* ------------------------------------------------------------------ */
/* Trilingual strings                                                  */
/* ------------------------------------------------------------------ */

const TXT = {
  en: {
    title: "AI Assistant",
    subtitle: "Ask by voice or text",
    welcome:
      "Namaskar! I am your KrishiMitra AI assistant. Ask me about crops, plant diseases, fertilizer, weather or market prices - type or tap the mic.",
    thinking: "Assistant is thinking...",
    loginNote: "Login to keep your conversation history",
    placeholder: "Type your question...",
    micHint: "Voice needs microphone permission - typing works too",
    micDenied:
      "Microphone permission denied. Check browser settings - typing works too.",
    micError: "Could not hear. Try again or type.",
    noSpeech: "No speech detected",
    listening: "Listening...",
    transcribing: "Understanding your speech...",
    errorGeneric:
      "Could not get an answer. Please check your connection and try again.",
    clearTitle: "Clear conversation?",
    clearDesc: "All messages will be deleted. This cannot be undone.",
    clearAction: "Clear",
    clearAria: "Clear conversation",
    ttsAria: "Toggle voice replies",
    sendAria: "Send message",
    speakAria: "Tap to speak your question",
    stopAria: "Stop and send",
    cancelAria: "Cancel listening",
    logLabel: "Conversation",
    chips: [
      "Which crop should I grow now?",
      "Tomato leaves turning yellow - what to do?",
      "Will it rain this week?",
      "When is the best sowing time?",
    ],
  },
  kn: {
    title: "AI ಸಹಾಯಕ",
    subtitle: "ಧ್ವನಿ ಅಥವಾ ಬರಹದ ಮೂಲಕ ಕೇಳಿ",
    welcome:
      "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಕೃಷಿಮಿತ್ರ AI ಸಹಾಯಕ. ಬೆಳೆಗಳು, ಸಸ್ಯ ರೋಗಗಳು, ಗೊಬ್ಬರ, ಹವಾಮಾನ ಅಥವಾ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ - ಬರೆಯಿರಿ ಅಥವಾ ಮೈಕ್ ಒತ್ತಿ.",
    thinking: "ಸಹಾಯಕ ಯೋಚಿಸುತ್ತಿದೆ...",
    loginNote: "ನಿಮ್ಮ ಸಂಭಾಷಣೆಯ ಇತಿಹಾಸ ಉಳಿಸಲು ಲಾಗಿನ್ ಮಾಡಿ",
    placeholder: "ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಬರೆಯಿರಿ...",
    micHint: "ಧ್ವನಿಗೆ ಮೈಕ್ ಅನುಮತಿ ಬೇಕು - ಬರೆಯುವುದು ಸಹ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    micDenied:
      "ಮೈಕ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್ ಪರಿಶೀಲಿಸಿ - ಬರೆಯುವುದು ಸಹ ಕೆಲಸ ಮಾಡುತ್ತದೆ.",
    micError: "ಕೇಳಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಬರೆಯಿರಿ.",
    noSpeech: "ಮಾತು ಪತ್ತೆಯಾಗಲಿಲ್ಲ",
    listening: "ಆಲಿಸಲಾಗುತ್ತಿದೆ...",
    transcribing: "ನಿಮ್ಮ ಮಾತು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲಾಗುತ್ತಿದೆ...",
    errorGeneric:
      "ಉತ್ತರ ಪಡೆಯಲಾಗಲಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    clearTitle: "ಸಂಭಾಷಣೆ ಅಳಿಸಬೇಕೆ?",
    clearDesc:
      "ಎಲ್ಲಾ ಸಂದೇಶಗಳು ಅಳಿಸಲಾಗುತ್ತದೆ. ಇದನ್ನು ರದ್ದು ಮಾಡಲಾಗುವುದಿಲ್ಲ.",
    clearAction: "ತೆರವುಗೊಳಿಸಿ",
    clearAria: "ಸಂಭಾಷಣೆ ತೆರವುಗೊಳಿಸಿ",
    ttsAria: "ಧ್ವನಿ ಉತ್ತರ ಆನ್/ಆಫ್ ಮಾಡಿ",
    sendAria: "ಸಂದೇಶ ಕಳುಹಿಸಿ",
    speakAria: "ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಹೇಳಲು ಒತ್ತಿ",
    stopAria: "ನಿಲ್ಲಿಸಿ ಮತ್ತು ಕಳುಹಿಸಿ",
    cancelAria: "ಆಲಿಸುವುದನ್ನು ರದ್ದು ಮಾಡಿ",
    logLabel: "ಸಂಭಾಷಣೆ",
    chips: [
      "ಈಗ ಯಾವ ಬೆಳೆ ಬೆಳೆಯಬೇಕು?",
      "ಟೊಮೇಟೊ ಎಲೆ ಹಳದಿಯಾಗಿದೆ ಏನು ಮಾಡುವುದು?",
      "ಈ ವಾರ ಮಳೆ ಇದೆಯಾ?",
      "ಬೆಳೆ ಬಿತ್ತನೆ ಸಮಯ ಯಾವಾಗ?",
    ],
  },
  hi: {
    title: "AI सहायक",
    subtitle: "आवाज़ या टेक्स्ट से पूछें",
    welcome:
      "नमस्कार! मैं आपका कृषिमित्र AI सहायक हूँ। फसलें, पौधों की बीमारियाँ, खाद, मौसम या मंडी भाव के बारे में पूछें - टाइप करें या माइक दबाएँ।",
    thinking: "सहायक सोच रहा है...",
    loginNote: "अपनी बातचीत का इतिहास सहेजने के लिए लॉगिन करें",
    placeholder: "अपना सवाल लिखें...",
    micHint: "आवाज़ के लिए माइक की अनुमति चाहिए - टाइपिंग भी काम करती है",
    micDenied:
      "माइक की अनुमति नहीं मिली. ब्राउज़र सेटिंग जाँचें - टाइपिंग भी काम करती है.",
    micError: "आवाज़ समझ नहीं आई. फिर कोशिश करें या टाइप करें.",
    noSpeech: "आवाज़ पकड़ में नहीं आई",
    listening: "सुन रहा हूँ...",
    transcribing: "आपकी आवाज़ समझ रहे हैं...",
    errorGeneric:
      "उत्तर नहीं मिल सका. कनेक्शन जाँचें और फिर कोशिश करें.",
    clearTitle: "बातचीत साफ़ करें?",
    clearDesc: "सभी संदेश हट जाएंगे. इसे वापस नहीं किया जा सकता.",
    clearAction: "साफ़ करें",
    clearAria: "बातचीत साफ़ करें",
    ttsAria: "आवाज़ में जवाब चालू/बंद करें",
    sendAria: "संदेश भेजें",
    speakAria: "अपना सवाल बोलने के लिए दबाएँ",
    stopAria: "रोकें और भेजें",
    cancelAria: "सुनना रद्द करें",
    logLabel: "बातचीत",
    chips: [
      "अब कौन सी फसल उगाऊँ?",
      "टमाटर की पत्तियाँ पीली हैं, क्या करूँ?",
      "इस हफ्ते बारिश है क्या?",
      "बुवाई का सही समय क्या है?",
    ],
  },
} as const;

function makeWelcome(lang: Lang): ChatMsg {
  return {
    id: "welcome",
    role: "assistant",
    content: TXT[lang].welcome,
    at: Date.now(),
  };
}

/* ------------------------------------------------------------------ */
/* Message bubble                                                      */
/* ------------------------------------------------------------------ */

function MessageRow({
  msg,
  lang,
  typingLabel,
  retryLabel,
  onRetry,
}: {
  msg: ChatMsg;
  lang: Lang;
  typingLabel: string;
  retryLabel: string;
  onRetry: (msg: ChatMsg) => void;
}) {
  const isUser = msg.role === "user";
  const isTyping = !isUser && msg.content === "";

  return (
    <div className={cn("flex w-full flex-col", isUser ? "items-end" : "items-start")}>
      <div
        className={cn(
          "flex w-full items-start gap-2",
          isUser ? "justify-end" : "justify-start"
        )}
      >
        {!isUser && (
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10"
            aria-hidden
          >
            <Leaf className="h-4 w-4 text-primary" />
          </div>
        )}
        {isTyping ? (
          <div
            className="rounded-2xl rounded-bl-sm border bg-card px-4 py-3.5"
            role="status"
            aria-label={typingLabel}
          >
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 animate-bounce rounded-full bg-primary/60" />
              <span
                className="h-2 w-2 animate-bounce rounded-full bg-primary/60"
                style={{ animationDelay: "150ms" }}
              />
              <span
                className="h-2 w-2 animate-bounce rounded-full bg-primary/60"
                style={{ animationDelay: "300ms" }}
              />
            </span>
          </div>
        ) : (
          <div
            className={cn(
              "max-w-[85%] whitespace-pre-wrap break-words px-4 py-2.5 text-base leading-relaxed sm:max-w-[75%]",
              isUser
                ? "rounded-2xl rounded-br-sm bg-primary text-primary-foreground"
                : msg.error
                  ? "rounded-2xl rounded-bl-sm border border-destructive/40 bg-destructive/5 text-destructive"
                  : "rounded-2xl rounded-bl-sm border bg-card"
            )}
          >
            {msg.error ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>{msg.content}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 self-start"
                  onClick={() => onRetry(msg)}
                >
                  {retryLabel}
                </Button>
              </div>
            ) : (
              <span>{msg.content}</span>
            )}
          </div>
        )}
      </div>
      <span className="mt-0.5 px-1 text-[10px] text-muted-foreground">
        {fmtTime(msg.at, lang)}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AssistantView                                                       */
/* ------------------------------------------------------------------ */

export default function AssistantView() {
  const { lang, t } = useI18n();
  const user = useAppStore((s) => s.user);
  const setView = useAppStore((s) => s.setView);
  const s = TXT[lang];
  const userId = user?.id ?? null;

  const [messages, setMessages] = useState<ChatMsg[]>(() => [makeWelcome(lang)]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [listening, setListening] = useState(false);
  const [recordingState, setRecordingState] = useState<
    "idle" | "recording" | "processing"
  >("idle");
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [micMode, setMicMode] = useState<"speech" | "recorder" | null>(null);

  /* refs */
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pendingRef = useRef(false);
  const listeningRef = useRef(false);
  const cancelledRef = useRef(false);
  const aliveRef = useRef(true);
  const activityRef = useRef(false);
  const placeholderIdRef = useRef<string | null>(null);
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const farmsCtxRef = useRef<FarmSummary[] | null | undefined>(undefined);
  const langRef = useRef(lang);
  const ttsEnabledRef = useRef(ttsEnabled);
  const sendMessageRef = useRef<(text: string) => void>(() => undefined);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);
  useEffect(() => {
    ttsEnabledRef.current = ttsEnabled;
  }, [ttsEnabled]);

  /* persisted TTS preference */
  useEffect(() => {
    try {
      const v = window.localStorage.getItem("km-tts");
      if (v !== null) setTtsEnabled(v === "1");
    } catch {
      // storage unavailable
    }
  }, []);

  /* voice-input capability detection (Tier 1 / Tier 2) */
  useEffect(() => {
    if (getRecognitionCtor()) {
      setMicMode("speech");
      return;
    }
    const hasRecorder =
      typeof window !== "undefined" && typeof window.MediaRecorder !== "undefined";
    const hasStream =
      typeof navigator !== "undefined" &&
      !!navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function";
    setMicMode(hasRecorder && hasStream ? "recorder" : null);
  }, []);

  /* load server history (logged-in); guests stay memory-only */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await get<{ messages: HistoryApi[] }>("/api/chat");
        if (cancelled || activityRef.current) return;
        const list: ChatMsg[] = (data.messages ?? [])
          .filter(
            (m) =>
              m &&
              typeof m.content === "string" &&
              m.content.trim().length > 0
          )
          .map((m) => ({
            id: m.id || uid(),
            role: m.role === "user" ? ("user" as const) : ("assistant" as const),
            content: m.content,
            at: Date.parse(m.createdAt) || Date.now(),
          }));
        if (list.length > 0) {
          list.sort((a, b) => a.at - b.at);
          setMessages(list);
        }
      } catch {
        // offline / error: keep local welcome-only state
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  /* auto-scroll to newest message */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, pending, listening]);

  /* unmount cleanup: stop recognition, recorder, stream, audio, synthesis */
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      cancelledRef.current = true;
      try {
        recognitionRef.current?.abort();
      } catch {
        // noop
      }
      recognitionRef.current = null;
      try {
        const rec = recorderRef.current;
        if (rec && rec.state !== "inactive") rec.stop();
      } catch {
        // noop
      }
      recorderRef.current = null;
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
      try {
        audioRef.current?.pause();
      } catch {
        // noop
      }
      audioRef.current = null;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // noop
        }
      }
      pendingRef.current = false;
      listeningRef.current = false;
    };
  }, []);

  /* ---------------------------------------------------------------- */
  /* Speech output (TTS)                                               */
  /* ---------------------------------------------------------------- */

  function stopSpeaking() {
    try {
      audioRef.current?.pause();
    } catch {
      // noop
    }
    audioRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // noop
      }
    }
  }

  /** Browser speechSynthesis fallback when SDK TTS cannot speak the language. */
  function browserSpeak(text: string, langOverride?: Lang) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    try {
      synth.cancel();
    } catch {
      // noop
    }
    const utter = new SpeechSynthesisUtterance(text);
    const l = langOverride ?? langRef.current;
    const locale = l === "kn" ? "kn-IN" : l === "hi" ? "hi-IN" : "en-IN";
    utter.lang = locale;
    utter.rate = 0.95;
    const prefix = locale.slice(0, 2).toLowerCase();
    const voices = synth.getVoices();
    const norm = voices.map((v) => ({
      voice: v,
      code: v.lang.replace("_", "-").toLowerCase(),
    }));
    const voice =
      norm.find((x) => x.code === locale.toLowerCase())?.voice ??
      norm.find((x) => x.code.startsWith(prefix))?.voice;
    if (voice) utter.voice = voice;
    synth.speak(utter);
  }

  /** Speak a reply: SDK TTS audio first, browser synthesis as fallback. */
  async function speak(text: string, langOverride?: Lang) {
    stopSpeaking();
    const trimmed = text.slice(0, 2000);
    if (!trimmed) return;
    const speakLang = langOverride ?? langRef.current;
    try {
      const res = await post<{
        audioBase64?: string;
        mime?: string;
        fallback?: boolean;
      }>("/api/ai/tts", { text: trimmed, language: speakLang });
      if (!aliveRef.current) return;
      if (res.audioBase64) {
        const audio = new Audio(
          `data:${res.mime ?? "audio/mpeg"};base64,${res.audioBase64}`
        );
        audioRef.current = audio;
        try {
          await audio.play();
        } catch {
          // autoplay blocked / interrupted: ignore
        }
        return;
      }
      if (res.fallback) browserSpeak(trimmed, speakLang);
    } catch {
      // TTS is best-effort; never block the chat flow
    }
  }

  function toggleTts() {
    const next = !ttsEnabled;
    setTtsEnabled(next);
    try {
      window.localStorage.setItem("km-tts", next ? "1" : "0");
    } catch {
      // storage unavailable
    }
    if (!next) stopSpeaking();
  }

  /* ---------------------------------------------------------------- */
  /* Farm context (cached once per session)                            */
  /* ---------------------------------------------------------------- */

  async function buildContext(): Promise<string | undefined> {
    const ctx: Record<string, unknown> = {};
    if (useAppStore.getState().user) {
      if (farmsCtxRef.current === undefined) {
        try {
          const data = await get<{ farms: FarmApi[] }>("/api/farms");
          farmsCtxRef.current = (data.farms ?? []).map((f) => ({
            name: f.name,
            village: f.village ?? undefined,
            district: f.district ?? undefined,
            landArea: f.landArea ?? undefined,
            areaUnit: f.areaUnit ?? undefined,
            soilType: f.soilType ?? undefined,
            irrigation: f.irrigation ?? undefined,
            activeCrops: (f.crops ?? [])
              .filter((c) => c.status === "active")
              .map((c) => c.cropName),
          }));
        } catch {
          farmsCtxRef.current = null;
        }
      }
      const farms = farmsCtxRef.current;
      if (farms && farms.length > 0) ctx.farms = farms;
    }
    /* last crop recommendation top crop, if present */
    const rec = useAppStore.getState().lastCropRec;
    if (rec && typeof rec === "object" && !Array.isArray(rec)) {
      const crops = (rec as { crops?: unknown }).crops;
      if (Array.isArray(crops) && crops.length > 0) {
        const first = crops[0];
        if (
          first &&
          typeof first === "object" &&
          typeof (first as { name?: unknown }).name === "string"
        ) {
          ctx.lastCropRecommendation = (first as { name: string }).name;
        }
      }
    }
    if (Object.keys(ctx).length === 0) return undefined;
    return JSON.stringify(ctx);
  }

  /* ---------------------------------------------------------------- */
  /* Send flow                                                         */
  /* ---------------------------------------------------------------- */

  function replacePlaceholder(next: ChatMsg) {
    const pid = placeholderIdRef.current;
    setMessages((prev) => prev.map((m) => (pid && m.id === pid ? next : m)));
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pendingRef.current) return; // double-send guard
    activityRef.current = true;
    pendingRef.current = true;
    setPending(true);
    setInput("");
    stopSpeaking(); // new message stops any playing answer

    const userMsg: ChatMsg = {
      id: uid(),
      role: "user",
      content: trimmed,
      at: Date.now(),
    };
    const placeholder: ChatMsg = {
      id: uid(),
      role: "assistant",
      content: "",
      at: Date.now() + 1,
    };
    placeholderIdRef.current = placeholder.id;
    setMessages((prev) => [...prev, userMsg, placeholder]);

    const context = await buildContext();
    try {
      const res = await post<{ reply: string; replyLanguage?: Lang }>("/api/chat", {
        message: trimmed,
        language: langRef.current,
        context,
      });
      const reply = typeof res?.reply === "string" ? res.reply.trim() : "";
      if (!reply) throw new ApiError("empty_reply", 200);
      replacePlaceholder({
        id: placeholder.id,
        role: "assistant",
        content: reply,
        at: Date.now(),
      });
      if (ttsEnabledRef.current) void speak(reply, res.replyLanguage);
    } catch {
      replacePlaceholder({
        id: placeholder.id,
        role: "assistant",
        content: TXT[langRef.current].errorGeneric,
        at: Date.now(),
        error: true,
        retryText: trimmed,
      });
    } finally {
      placeholderIdRef.current = null;
      pendingRef.current = false;
      setPending(false);
    }
  }

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  function retryMessage(msg: ChatMsg) {
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    void sendMessage(msg.retryText ?? "");
  }

  async function clearHistory() {
    stopSpeaking();
    setMessages([makeWelcome(langRef.current)]);
    if (user) {
      try {
        await del("/api/chat");
      } catch {
        // local reset already applied
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* Voice input: Tier 1 SpeechRecognition / Tier 2 MediaRecorder      */
  /* ---------------------------------------------------------------- */

  function startSpeechRecognition(): boolean {
    const Ctor = getRecognitionCtor();
    if (!Ctor || listeningRef.current) return false; // already-started guard
    let rec: RecognitionLike;
    try {
      rec = new Ctor();
    } catch {
      return false;
    }
    recognitionRef.current = rec;
    cancelledRef.current = false;
    const l = langRef.current;
    rec.lang = l === "kn" ? "kn-IN" : l === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (ev) => {
      let finalText = "";
      for (let i = 0; i < ev.results.length; i += 1) {
        const result = ev.results[i];
        if (!result || !result.isFinal) continue;
        for (let j = 0; j < result.length; j += 1) {
          finalText += result[j]?.transcript ?? "";
        }
      }
      finalText = finalText.trim();
      if (finalText && !cancelledRef.current && aliveRef.current) {
        sendMessageRef.current(finalText);
      }
    };
    rec.onerror = () => {
      listeningRef.current = false;
      setListening(false);
      if (!cancelledRef.current && aliveRef.current) {
        toast.error(TXT[langRef.current].micError);
      }
    };
    rec.onend = () => {
      listeningRef.current = false;
      setListening(false);
    };
    try {
      rec.start();
    } catch {
      recognitionRef.current = null;
      return false;
    }
    listeningRef.current = true;
    setListening(true);
    return true;
  }

  async function startRecorder(): Promise<boolean> {
    if (listeningRef.current) return true;
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return false;
    }
    if (typeof window === "undefined" || typeof window.MediaRecorder === "undefined") {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = window.MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      );
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e: BlobEvent) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (recorderRef.current === recorder) recorderRef.current = null;
        streamRef.current = null;
        if (cancelledRef.current || !aliveRef.current) {
          listeningRef.current = false;
          setListening(false);
          setRecordingState("idle");
          return;
        }
        setRecordingState("processing");
        (async () => {
          try {
            const blob = new Blob(chunks, {
              type: recorder.mimeType || "audio/webm",
            });
            if (blob.size === 0) {
              toast.error(TXT[langRef.current].noSpeech);
              return;
            }
            const audioBase64 = await blobToBase64(blob);
            const data = await post<{ text: string }>("/api/ai/asr", {
              audioBase64,
              mimeType: (recorder.mimeType || "audio/webm").split(";")[0],
              language: langRef.current,
            });
            const heard = typeof data?.text === "string" ? data.text.trim() : "";
            if (heard) {
              sendMessageRef.current(heard);
            } else {
              toast.error(TXT[langRef.current].noSpeech);
            }
          } catch (err) {
            if (err instanceof ApiError && err.status === 400) {
              toast.error(TXT[langRef.current].noSpeech);
            } else {
              toast.error(TXT[langRef.current].micError);
            }
          } finally {
            setRecordingState("idle");
          }
        })();
      };
      recorderRef.current = recorder;
      streamRef.current = stream;
      cancelledRef.current = false;
      recorder.start();
      listeningRef.current = true;
      setListening(true);
      setRecordingState("recording");
      return true;
    } catch {
      toast.error(TXT[langRef.current].micDenied);
      return false;
    }
  }

  function stopListening(sendResult: boolean) {
    if (!sendResult) cancelledRef.current = true; // discard transcript
    listeningRef.current = false;
    setListening(false);
    const rec = recognitionRef.current;
    if (rec) {
      recognitionRef.current = null;
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // noop
        }
      }
    }
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        // noop
      }
    }
  }

  function onMicClick() {
    if (pendingRef.current) return;
    if (listeningRef.current) {
      stopListening(true); // stop and send what was heard
      return;
    }
    if (getRecognitionCtor() && startSpeechRecognition()) return;
    void startRecorder(); // Tier 2 fallback
  }

  /* ---------------------------------------------------------------- */
  /* Composer                                                          */
  /* ---------------------------------------------------------------- */

  function submitInput() {
    const text = input.trim();
    if (!text || pending) return;
    void sendMessage(text);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submitInput();
  }

  const canSend = input.trim().length > 0 && !pending;
  const micDisabled =
    pending || micMode === null || recordingState === "processing";

  return (
    <div className="mx-auto flex h-[calc(100vh-8.5rem)] min-h-[480px] w-full max-w-3xl flex-col gap-2">
      {/* header row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Leaf className="h-4 w-4 text-primary" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight">
              {s.title}
            </p>
            <p className="truncate text-xs leading-tight text-muted-foreground">
              {s.subtitle}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={toggleTts}
            aria-label={s.ttsAria}
            aria-pressed={ttsEnabled}
          >
            {ttsEnabled ? (
              <Volume2 className="h-5 w-5" aria-hidden />
            ) : (
              <VolumeX className="h-5 w-5" aria-hidden />
            )}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                disabled={pending}
                aria-label={s.clearAria}
              >
                <Trash2 className="h-5 w-5" aria-hidden />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{s.clearTitle}</AlertDialogTitle>
                <AlertDialogDescription>{s.clearDesc}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    void clearHistory();
                  }}
                >
                  {s.clearAction}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* guest note */}
      {!user && (
        <div className="flex items-center gap-2 rounded-xl border border-dashed bg-muted/40 px-3 py-2">
          <Info className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <p className="min-w-0 flex-1 text-xs leading-snug text-muted-foreground">
            {s.loginNote}
          </p>
          <Button
            size="sm"
            variant="outline"
            className="h-8 shrink-0"
            onClick={() => setView("profile")}
          >
            {t("login")}
          </Button>
        </div>
      )}

      {/* messages */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto py-1 pr-1"
        role="log"
        aria-label={s.logLabel}
      >
        {messages.map((m) => (
          <MessageRow
            key={m.id}
            msg={m}
            lang={lang}
            typingLabel={s.thinking}
            retryLabel={t("retry")}
            onRetry={retryMessage}
          />
        ))}
      </div>

      {/* listening / transcribing pill with cancel */}
      {listening || recordingState === "processing" ? (
        <div
          className="flex items-center gap-2 rounded-full border bg-muted/50 px-3 py-1.5 text-sm"
          role="status"
        >
          {recordingState === "processing" ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden />
          ) : (
            <span className="relative flex h-3 w-3 shrink-0">
              <span
                className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive/60"
                aria-hidden
              />
              <span
                className="relative inline-flex h-3 w-3 rounded-full bg-destructive"
                aria-hidden
              />
            </span>
          )}
          <span className="min-w-0 flex-1 truncate">
            {recordingState === "processing" ? s.transcribing : s.listening}
          </span>
          {recordingState !== "processing" && (
            <button
              type="button"
              onClick={() => stopListening(false)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-accent"
              aria-label={s.cancelAria}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>
      ) : null}

      {/* quick chips */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {s.chips.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={pending}
            onClick={() => void sendMessage(chip)}
            className="shrink-0 whitespace-nowrap rounded-full border bg-background px-3.5 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* composer */}
      <form onSubmit={onSubmit} className="flex items-end gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submitInput();
            }
          }}
          placeholder={s.placeholder}
          aria-label={s.placeholder}
          disabled={pending}
          className="min-h-11 flex-1 rounded-full px-4 text-base"
        />
        <Button
          type="button"
          onClick={onMicClick}
          disabled={micDisabled}
          aria-label={listening ? s.stopAria : s.speakAria}
          className={cn(
            "relative h-12 w-12 shrink-0 isolate overflow-visible rounded-full",
            listening && "bg-destructive text-white hover:bg-destructive/90"
          )}
        >
          {listening && (
            <span
              className="absolute inset-0 -z-10 animate-ping rounded-full bg-destructive/40"
              aria-hidden
            />
          )}
          {recordingState === "processing" ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
          ) : listening ? (
            <Square className="h-5 w-5" aria-hidden />
          ) : (
            <Mic className="h-5 w-5" aria-hidden />
          )}
        </Button>
        <Button
          type="submit"
          disabled={!canSend}
          aria-label={s.sendAria}
          className="h-12 w-12 shrink-0 rounded-full"
        >
          <Send className="h-5 w-5" aria-hidden />
        </Button>
      </form>

      {/* mic unavailable hint */}
      {micMode === null && (
        <p className="px-1 text-xs text-muted-foreground">{s.micHint}</p>
      )}
    </div>
  );
}
