"use client";

import React from "react";
import { useI18n, type Lang } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Siren,
  PhoneCall,
  Leaf,
  CloudRain,
  Sun,
  FlaskConical,
  MapPin,
  ShieldCheck,
} from "lucide-react";

type Trilingual = Record<Lang, string>;

interface Helpline {
  number: string;
  name: Trilingual;
  note: Trilingual;
  primary?: boolean;
}

interface SituationGuide {
  id: string;
  title: Trilingual;
  icon: React.ElementType;
  steps: Trilingual[];
}

const TXT = {
  en: {
    title: "Farming emergency help",
    subtitle: "Free helplines - call any time",
    primaryNote: "Tap to call",
    guides: "Situation guide",
    whatToDo: "What to do",
    localHelpTitle: "Your nearest help",
    localHelpBody:
      "Raitha Samparka Kendra (RSK) at your taluk, Gram Panchayat office, Krishi Mithra.",
    findSteps: "How to find them: ask at the taluk office, or ask fellow farmers.",
    footer:
      "Numbers verified from public government sources, December 2024. In life-threatening emergencies always call 108 first.",
  },
  kn: {
    title: "ಕೃಷಿ ತುರ್ತು ಸಹಾಯ",
    subtitle: "ಉಚಿತ ದೂರವಾಣಿ ಸಂಖ್ಯೆಗಳು - ಯಾವಾಗ ಬೇಕಾದರೂ ಕರೆ ಮಾಡಿ",
    primaryNote: "ಕರೆ ಮಾಡಲು ಒತ್ತಿ",
    guides: "ಪರಿಸ್ಥಿತಿ ಮಾರ್ಗದರ್ಶಿ",
    whatToDo: "ಏನು ಮಾಡಬೇಕು",
    localHelpTitle: "ನಿಮ್ಮ ಹತ್ತಿರದ ಸಹಾಯ",
    localHelpBody: "ನಿಮ್ಮ ತಾಲೂಕಿನ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (ಆರ್‌ಎಸ್‌ಕೆ), ಗ್ರಾಮ ಪಂಚಾಯತಿ ಕಚೇರಿ, ಕೃಷಿ ಮಿತ್ರ.",
    findSteps: "ಹೇಗೆ ಹುಡುಕುವುದು: ತಾಲೂಕು ಕಚೇರಿಯಲ್ಲಿ ಕೇಳಿ, ಅಥವಾ ಇತರ ರೈತರಲ್ಲಿ ಕೇಳಿ.",
    footer:
      "ಸಂಖ್ಯೆಗಳನ್ನು ಸಾರ್ವಜನಿಕ ಸರ್ಕಾರಿ ಮೂಲಗಳಿಂದ ಡಿಸೆಂಬರ್ 2024 ರಲ್ಲಿ ದೃಢೀಕರಿಸಲಾಗಿದೆ. ಜೀವಕ್ಕೆ ಅಪಾಯವಿರುವ ತುರ್ತು ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ ಯಾವಾಗಲೂ ಮೊದಲು 108 ಗೆ ಕರೆ ಮಾಡಿ.",
  },
  hi: {
    title: "कृषि आपात सहायता",
    subtitle: "मुफ्त हेल्पलाइन - कभी भी कॉल करें",
    primaryNote: "कॉल के लिए दबाएं",
    guides: "स्थिति गाइड",
    whatToDo: "क्या करें",
    localHelpTitle: "आपकी नज़दीकी मदद",
    localHelpBody: "आपकी तहसील का रैथा संपर्क केंद्र (RSK), ग्राम पंचायत कार्यालय, कृषि मित्र.",
    findSteps: "कैसे खोजें: तहसील कार्यालय में पूछें, या अन्य किसानों से पूछें.",
    footer:
      "नंबर सार्वजनिक सरकारी स्रोतों से दिसंबर 2024 में सत्यापित हैं। जानलेवा आपात स्थिति में हमेशा पहले 108 पर कॉल करें.",
  },
} as const;

const HELPLINES: Helpline[] = [
  {
    number: "1800-180-1551",
    primary: true,
    name: { en: "Kisan Call Centre", kn: "ಕಿಸಾನ್ ಕಾಲ್ ಸೆಂಟರ್", hi: "किसान कॉल सेंटर" },
    note: {
      en: "Central government. Free. 7AM-10PM daily. Answers in 22 languages.",
      kn: "ಕೇಂದ್ರ ಸರ್ಕಾರ. ಉಚಿತ. ಪ್ರತಿದಿನ ಬೆಳಗ್ಗೆ 7 - ರಾತ್ರಿ 10. 22 ಭಾಷೆಗಳಲ್ಲಿ ಉತ್ತರ.",
      hi: "केंद्र सरकार। मुफ्त। रोज़ सुबह 7 - रात 10। 22 भाषाओं में जवाब.",
    },
  },
  {
    number: "1078",
    name: { en: "National Disaster Helpline", kn: "ರಾಷ್ಟ್ರೀಯ ವಿಪತ್ತು ಸಹಾಯವಾಣಿ", hi: "राष्ट्रीय आपदा हेल्पलाइन" },
    note: { en: "24x7", kn: "24 ಗಂಟೆ", hi: "24x7" },
  },
  {
    number: "1077",
    name: { en: "Karnataka State Helpline", kn: "ಕರ್ನಾಟಕ ರಾಜ್ಯ ಸಹಾಯವಾಣಿ", hi: "कर्नाटक राज्य हेल्पलाइन" },
    note: { en: "State disaster helpline. 24x7", kn: "ರಾಜ್ಯ ವಿಪತ್ತು ಸಹಾಯವಾಣಿ. 24 ಗಂಟೆ", hi: "राज्य आपदा हेल्पलाइन। 24x7" },
  },
  {
    number: "100",
    name: { en: "Police", kn: "ಪೊಲೀಸ್", hi: "पुलिस" },
    note: { en: "24x7", kn: "24 ಗಂಟೆ", hi: "24x7" },
  },
  {
    number: "108",
    name: { en: "Ambulance", kn: "ಆಂಬ್ಯುಲೆನ್ಸ್", hi: "एम्बुलेंस" },
    note: { en: "Medical emergency. 24x7", kn: "ವೈದ್ಯಕೀಯ ತುರ್ತು. 24 ಗಂಟೆ", hi: "चिकित्सा आपात। 24x7" },
  },
  {
    number: "1091",
    name: { en: "Women Helpline", kn: "ಮಹಿಳಾ ಸಹಾಯವಾಣಿ", hi: "महिला हेल्पलाइन" },
    note: { en: "24x7", kn: "24 ಗಂಟೆ", hi: "24x7" },
  },
  {
    number: "1098",
    name: { en: "Child Helpline", kn: "ಮಕ್ಕಳ ಸಹಾಯವಾಣಿ", hi: "चाइल्ड हेल्पलाइन" },
    note: { en: "24x7", kn: "24 ಗಂಟೆ", hi: "24x7" },
  },
];

const GUIDES: SituationGuide[] = [
  {
    id: "disease",
    icon: Leaf,
    title: { en: "Crop disease outbreak", kn: "ಬೆಳೆ ರೋಗ ಹರಡುವಿಕೆ", hi: "फसल रोग फैलना" },
    steps: [
      { en: "Photograph the affected plants", kn: "ರೋಗದ ಗಿಡಗಳ ಫೋಟೋ ತೆಗೆಯಿರಿ", hi: "प्रभावित पौधों की फोटो लें" },
      { en: "Use Disease Detection in this app", kn: "ಈ ಆ್ಯಪ್‌ನ ರೋಗ ಪತ್ತೆ ಬಳಸಿ", hi: "इस ऐप की रोग पहचान सुविधा इस्तेमाल करें" },
      { en: "Call the Kisan Call Centre", kn: "ಕಿಸಾನ್ ಕಾಲ್ ಸೆಂಟರ್‌ಗೆ ಕರೆ ಮಾಡಿ", hi: "किसान कॉल सेंटर पर कॉल करें" },
      { en: "Contact your RSK officer", kn: "ನಿಮ್ಮ ಆರ್‌ಎಸ್‌ಕೆ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ", hi: "अपने RSK अधिकारी से संपर्क करें" },
      { en: "Do not spray random chemicals", kn: "ಯಾವುದೇ ರಾಸಾಯನಿಕ ಸಿಂಪರಣೆ ಮಾಡಬೇಡಿ", hi: "बिना सोचे रसायन छिड़काव न करें" },
    ],
  },
  {
    id: "flood",
    icon: CloudRain,
    title: { en: "Flood / heavy rain", kn: "ಪ್ರವಾಹ / ಭಾರೀ ಮಳೆ", hi: "बाढ़ / भारी बारिश" },
    steps: [
      { en: "Drain excess water from the field", kn: "ಹೊಲದಿಂದ ಹೆಚ್ಚುವರಿ ನೀರನ್ನು ಹರಿಸಿ", hi: "खेत से अतिरिक्त पानी निकालें" },
      { en: "Support fallen plants", kn: "ಬಿದ್ದ ಗಿಡಗಳಿಗೆ ಆಧಾರ ಕೊಡಿ", hi: "गिरे पौधों को सहारा दें" },
      { en: "After water recedes, wash the leaves", kn: "ನೀರು ಕಡಿಮೆಯಾದ ನಂತರ ಎಲೆಗಳನ್ನು ತೊಳೆಯಿರಿ", hi: "पानी कम होने के बाद पत्तियां धोएं" },
      { en: "Apply light nitrogen fertilizer later", kn: "ನಂತರ ಸ್ವಲ್ಪ ಸಾರಜನಕ ಗೊಬ್ಬರ ಹಾಕಿ", hi: "बाद में हल्की नाइट्रोजन खाद डालें" },
      {
        en: "Contact the agriculture officer within 72 hours for damage assessment (PMFBY claim)",
        kn: "ನಷ್ಟ ಮೌಲ್ಯಮಾಪನಕ್ಕೆ 72 ಗಂಟೆಗಳೊಳಗೆ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ (ಪಿಎಂಎಫ್‌ಬಿವೈ ದಾವೆ)",
        hi: "नुकसान आकलन के लिए 72 घंटे में कृषि अधिकारी से संपर्क करें (पीएमएफबीवाई दावा)",
      },
    ],
  },
  {
    id: "drought",
    icon: Sun,
    title: { en: "Drought / no rain", kn: "ಬರ / ಮಳೆ ಇಲ್ಲ", hi: "सूखा / बारिश नहीं" },
    steps: [
      { en: "Mulch around plants to save moisture", kn: "ತೇವ ಉಳಿಸಲು ಗಿಡಗಳ ಸುತ್ತ ಒದ್ದೆ ಹಾಸು ಹಾಕಿ", hi: "नमी बचाने के लिए पौधों के पास मल्चिंग करें" },
      { en: "Reduce plant population if needed", kn: "ಅಗತ್ಯವಿದ್ದರೆ ಗಿಡಗಳ ಸಂಖ್ಯೆ ಕಡಿಮೆ ಮಾಡಿ", hi: "ज़रूरत हो तो पौधों की संख्या घटाएं" },
      { en: "Prioritize irrigation to standing crops", kn: "ನಿಂತಿರುವ ಬೆಳೆಗಳಿಗೆ ಮೊದಲು ನೀರು ಕೊಡಿ", hi: "खड़ी फसलों को पहले सिंचाई दें" },
      { en: "Ask about the PMFBY claim process for sowing failure", kn: "ಬಿತ್ತನೆ ವಿಫಲವಾದರೆ ಪಿಎಂಎಫ್‌ಬಿವೈ ದಾವೆ ಪ್ರಕ್ರಿಯೆ ಕೇಳಿ", hi: "बुवाई विफल होने पर पीएमएफबीवाई दावा प्रक्रिया पूछें" },
    ],
  },
  {
    id: "chemical",
    icon: FlaskConical,
    title: { en: "Wrong chemical exposure", kn: "ತಪ್ಪಾದ ರಾಸಾಯನಿಕ ಸಂಪರ್ಕ", hi: "गलत रसायन से संपर्क" },
    steps: [
      { en: "Move the person to fresh air", kn: "ವ್ಯಕ್ತಿಯನ್ನು ತೆರೆದ ಗಾಳಿ ಇರುವ ಜಾಗಕ್ಕೆ ಕರೊಗೊಂಡು ಹೋಗಿ", hi: "व्यक्ति को खुली हवा में ले जाएं" },
      { en: "Remove contaminated clothes", kn: "ಕಲುಷಿತ ಬಟ್ಟೆಗಳನ್ನು ಬಿಡಿಸಿ", hi: "दूषित कपड़े उतारें" },
      { en: "Wash the skin with water for 15 minutes", kn: "ಚರ್ಮವನ್ನು 15 ನಿಮಿಷ ನೀರಿನಿಂದ ತೊಳೆಯಿರಿ", hi: "त्वचा को 15 मिनट पानी से धोएं" },
      { en: "Take the product bottle to the hospital", kn: "ಔಷಧದ ಬಾಟಲಿಯನ್ನು ಆಸ್ಪತ್ರೆಗೆ ಕೊಂಡೊಯ್ಯಿರಿ", hi: "दवा की बोतल अस्पताल ले जाएं" },
      { en: "Call 108 immediately", kn: "ತಕ್ಷಣ 108 ಗೆ ಕರೆ ಮಾಡಿ", hi: "तुरंत 108 पर कॉल करें" },
    ],
  },
];

export default function EmergencyView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];

  const primary = HELPLINES.find((h) => h.primary);
  const rest = HELPLINES.filter((h) => !h.primary);

  return (
    <div className="flex flex-col gap-4">
      {/* Header card */}
      <Card className="border-red-300 bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-100 dark:border-red-800">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Siren className="size-6 animate-pulse" />
            {s.title}
          </CardTitle>
          <CardDescription className="text-red-800 dark:text-red-200">{s.subtitle}</CardDescription>
        </CardHeader>
      </Card>

      {/* Primary helpline */}
      {primary && (
        <a
          href={`tel:${primary.number}`}
          className="block w-full rounded-lg border-2 border-primary bg-primary text-primary-foreground p-4 min-h-14 shadow-md transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/15">
              <PhoneCall className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold">{primary.name[lang]}</span>
                <Badge className="bg-white text-primary border-0">{s.primaryNote}</Badge>
              </div>
              <div className="text-xl font-extrabold tracking-wide">{primary.number}</div>
              <div className="text-xs opacity-90">{primary.note[lang]}</div>
            </div>
          </div>
        </a>
      )}

      {/* Other helplines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {rest.map((h) => (
          <a
            key={h.number}
            href={`tel:${h.number}`}
            className="flex items-center gap-3 rounded-lg border bg-card p-3 min-h-14 shadow-sm transition-colors hover:bg-accent"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <PhoneCall className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold leading-tight">{h.name[lang]}</div>
              <div className="text-lg font-bold text-primary">{h.number}</div>
              <div className="text-xs text-muted-foreground">{h.note[lang]}</div>
            </div>
          </a>
        ))}
      </div>

      {/* Situation guides */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{s.guides}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <Accordion type="single" collapsible className="w-full">
            {GUIDES.map((g) => {
              const Icon = g.icon;
              return (
                <AccordionItem key={g.id} value={g.id}>
                  <AccordionTrigger className="min-h-12 text-sm font-semibold">
                    <span className="flex items-center gap-2">
                      <Icon className="size-4 text-primary" />
                      {g.title[lang]}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                      {s.whatToDo}
                    </p>
                    <ol className="space-y-2">
                      {g.steps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                            {i + 1}
                          </span>
                          <span>{step[lang]}</span>
                        </li>
                      ))}
                    </ol>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </CardContent>
      </Card>

      {/* Local help */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="size-5 text-primary" />
            {s.localHelpTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 flex flex-col gap-2">
          <p className="text-sm">{s.localHelpBody}</p>
          <p className="text-sm text-muted-foreground">{s.findSteps}</p>
        </CardContent>
      </Card>

      {/* Footer note */}
      <p className="flex items-start gap-2 text-xs text-muted-foreground px-1 pb-2">
        <ShieldCheck className="size-4 shrink-0" />
        {s.footer}
      </p>
    </div>
  );
}
