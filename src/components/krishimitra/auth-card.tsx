"use client";

import React, { useState } from "react";
import { AlertCircle, Loader2, LockKeyhole, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useAppStore, type FarmerInfo, type Lang } from "@/lib/stores";
import { post, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

/** Shared login/register card used by Farm view and Profile view. */
export function AuthCard({ onSuccess }: { onSuccess?: () => void }) {
  const { lang, t } = useI18n();
  const setUser = useAppStore((s) => s.setUser);
  const setLang = useAppStore((s) => s.setLang);
  const storeLang = useAppStore((s) => s.lang);

  const [tab, setTab] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // login fields
  const [liPhone, setLiPhone] = useState("");
  const [liPin, setLiPin] = useState("");

  // register fields
  const [rName, setRName] = useState("");
  const [rPhone, setRPhone] = useState("");
  const [rPin, setRPin] = useState("");
  const [rLang, setRLang] = useState<Lang>(storeLang);

  const TXT = {
    kn: {
      phonePh: "10 ಅಂಕಿಯ ಸಂಖ್ಯೆ",
      phone: "ಫೋನ್ ಸಂಖ್ಯೆ",
      pin: "PIN",
      pinPh: "ನಿಮ್ಮ PIN",
      name: "ನಿಮ್ಮ ಹೆಸರು",
      namePh: "ಉದಾ: ರಮೇಶ್",
      chooseLang: "ಭಾಷೆ ಆಯ್ಕೆ ಮಾಡಿ",
      pinNote: "ನಿಮ್ಮ PIN ಈ ಸಾಧನದಲ್ಲಿಯೇ ಇರುತ್ತದೆ. ನೆನಪಿಡುವ 4 ಅಂಕಿಯ PIN ಆಯ್ಕೆ ಮಾಡಿ.",
      welcome: (n: string) => `ಸ್ವಾಗತ, ${n}`,
      ePhoneExists: "ಈ ಸಂಖ್ಯೆ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲಾಗಿದೆ - ಲಾಗಿನ್ ಮಾಡಿ",
      eInvalid: "ಫೋನ್ ಸಂಖ್ಯೆ ಅಥವಾ PIN ತಪ್ಪಾಗಿದೆ",
      eNetwork: "ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಇಲ್ಲ",
      eGeneric: "ಏನೋ ತಪ್ಪಾಗಿದೆ - ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
      ePhoneLen: "10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ",
      ePinLen: "PIN 4-6 ಅಂಕಿಗಳದ್ದಾಗಿರಬೇಕು",
      eName: "ನಿಮ್ಮ ಹೆಸರು ನಮೂದಿಸಿ",
    },
    hi: {
      phonePh: "10 अंकों का नंबर",
      phone: "फोन नंबर",
      pin: "PIN",
      pinPh: "आपका PIN",
      name: "आपका नाम",
      namePh: "जैसे: रमेश",
      chooseLang: "भाषा चुनें",
      pinNote: "आपका PIN इसी डिवाइस पर रहता है। याद रखने योग्य 4 अंकों का PIN चुनें।",
      welcome: (n: string) => `स्वागत है, ${n}`,
      ePhoneExists: "यह नंबर पहले से रजिस्टर है - लॉगिन करें",
      eInvalid: "फोन नंबर या PIN गलत है",
      eNetwork: "इंटरनेट कनेक्शन नहीं है",
      eGeneric: "कुछ गड़बड़ हो गई - फिर कोशिश करें",
      ePhoneLen: "10 अंकों का मोबाइल नंबर डालें",
      ePinLen: "PIN 4-6 अंकों का होना चाहिए",
      eName: "अपना नाम डालें",
    },
    en: {
      phonePh: "10-digit number",
      phone: "Phone number",
      pin: "PIN",
      pinPh: "Your PIN",
      name: "Your name",
      namePh: "e.g. Ramesh",
      chooseLang: "Choose language",
      pinNote: "Your PIN stays on this device. Choose a 4-digit PIN you remember.",
      welcome: (n: string) => `Welcome, ${n}`,
      ePhoneExists: "This number is already registered - please login",
      eInvalid: "Wrong phone number or PIN",
      eNetwork: "No internet connection",
      eGeneric: "Something went wrong - try again",
      ePhoneLen: "Enter a 10-digit mobile number",
      ePinLen: "PIN must be 4-6 digits",
      eName: "Enter your name",
    },
  } as const;
  const s = TXT[lang];

  function mapError(e: unknown): string {
    const msg = e instanceof ApiError ? e.message : "";
    if (msg === "phone_exists") return s.ePhoneExists;
    if (msg === "invalid_credentials") return s.eInvalid;
    if (msg === "network_error") return s.eNetwork;
    return s.eGeneric;
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const phone = liPhone.replace(/\D/g, "");
    const pin = liPin.replace(/\D/g, "");
    if (phone.length < 10 || phone.length > 13) return setError(s.ePhoneLen);
    if (pin.length < 4 || pin.length > 6) return setError(s.ePinLen);
    setBusy(true);
    post<{ farmer: FarmerInfo }>("/api/auth/login", { phone, pin })
      .then((data) => {
        const farmer = data.farmer;
        setUser(farmer);
        if (farmer.language === "kn" || farmer.language === "hi" || farmer.language === "en") {
          setLang(farmer.language);
        }
        toast.success(s.welcome(farmer.name));
        onSuccess?.();
      })
      .catch((err) => setError(mapError(err)))
      .finally(() => setBusy(false));
  }

  function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const name = rName.trim();
    const phone = rPhone.replace(/\D/g, "");
    const pin = rPin.replace(/\D/g, "");
    if (!name) return setError(s.eName);
    if (phone.length < 10 || phone.length > 13) return setError(s.ePhoneLen);
    if (pin.length < 4 || pin.length > 6) return setError(s.ePinLen);
    setBusy(true);
    post<{ farmer: FarmerInfo }>("/api/auth/register", { name, phone, pin, language: rLang })
      .then((data) => {
        const farmer = data.farmer;
        setUser(farmer);
        if (farmer.language === "kn" || farmer.language === "hi" || farmer.language === "en") {
          setLang(farmer.language);
        }
        toast.success(s.welcome(farmer.name));
        onSuccess?.();
      })
      .catch((err) => setError(mapError(err)))
      .finally(() => setBusy(false));
  }

  const langPills: { code: Lang; native: string }[] = [
    { code: "kn", native: "ಕನ್ನಡ" },
    { code: "hi", native: "हिंदी" },
    { code: "en", native: "English" },
  ];

  return (
    <div className="w-full">
      <Tabs value={tab} onValueChange={(v) => { setTab(v as "login" | "register"); setError(null); }}>
        <TabsList className="grid w-full grid-cols-2 h-12">
          <TabsTrigger value="login" className="text-base">{t("login")}</TabsTrigger>
          <TabsTrigger value="register" className="text-base">{t("register")}</TabsTrigger>
        </TabsList>

        {/* ---------- LOGIN ---------- */}
        <TabsContent value="login">
          <form onSubmit={handleLogin} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="li-phone" className="text-base">{s.phone}</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
                <Input
                  id="li-phone"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={s.phonePh}
                  className="pl-9 min-h-11 text-base"
                  value={liPhone}
                  onChange={(e) => setLiPhone(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="li-pin" className="text-base">{s.pin}</Label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
                <Input
                  id="li-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder={s.pinPh}
                  className="pl-9 min-h-11 text-base"
                  value={liPin}
                  onChange={(e) => setLiPin(e.target.value)}
                />
              </div>
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-base">{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={busy} className="w-full min-h-12 text-base">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {t("login")}
            </Button>
          </form>
        </TabsContent>

        {/* ---------- REGISTER ---------- */}
        <TabsContent value="register">
          <form onSubmit={handleRegister} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="r-name" className="text-base">{s.name}</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
                <Input
                  id="r-name"
                  placeholder={s.namePh}
                  className="pl-9 min-h-11 text-base"
                  value={rName}
                  onChange={(e) => setRName(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-phone" className="text-base">{s.phone}</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
                <Input
                  id="r-phone"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={s.phonePh}
                  className="pl-9 min-h-11 text-base"
                  value={rPhone}
                  onChange={(e) => setRPhone(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-pin" className="text-base">{s.pin}</Label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
                <Input
                  id="r-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="4-6"
                  className="pl-9 min-h-11 text-base"
                  value={rPin}
                  onChange={(e) => setRPin(e.target.value)}
                />
              </div>
              <p className="text-xs text-muted-foreground">4-6 digits</p>
            </div>
            <div className="space-y-2">
              <Label className="text-base">{s.chooseLang}</Label>
              <RadioGroup
                value={rLang}
                onValueChange={(v) => setRLang(v as Lang)}
                className="grid grid-cols-3 gap-2"
              >
                {langPills.map((l) => (
                  <Label
                    key={l.code}
                    htmlFor={`lang-${l.code}`}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border-2 text-base font-medium transition-colors",
                      rLang === l.code
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground"
                    )}
                  >
                    <RadioGroupItem id={`lang-${l.code}`} value={l.code} className="sr-only" />
                    {l.native}
                  </Label>
                ))}
              </RadioGroup>
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-base">{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={busy} className="w-full min-h-12 text-base">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {t("register")}
            </Button>
          </form>
        </TabsContent>
      </Tabs>

      <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">{s.pinNote}</p>
    </div>
  );
}
