/**
 * Curated baseline of government schemes (central + Karnataka), used to seed
 * the Scheme table on first boot and as an offline fallback for the UI.
 * The daily sync engine (src/lib/scheme-sync.ts) appends newly announced
 * schemes on top of this baseline.
 */

export type Lang = "en" | "kn" | "hi";

export type Trilingual = Record<Lang, string>;

export type SchemeLevel = "central" | "karnataka";

export interface SchemeDetailSections {
  eligibility: Trilingual[];
  benefits: Trilingual[];
  documents: Trilingual[];
  applySteps: Trilingual[];
}

export interface SchemeSeed {
  slug: string;
  name: string;
  nameKn: string;
  nameHi: string;
  short: string;
  shortKn: string;
  shortHi: string;
  level: SchemeLevel;
  website: string;
  details: SchemeDetailSections;
}

export const SCHEME_SEED: SchemeSeed[] = [
  {
    slug: "pm-kisan",
    name: "PM-KISAN",
    nameKn: "ಪಿಎಂ-ಕಿಸಾನ",
    nameHi: "पीएम-किसान",
    short: "₹6,000 per year paid directly to farmer families' bank accounts in 3 installments of ₹2,000.",
    shortKn: "ರೈತ ಕುಟುಂಬಗಳ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ವರ್ಷಕ್ಕೆ ₹6,000 ನೇರ ಪಾವತಿ - ₹2,000 ಮೂರು ಕಂತುಗಳಲ್ಲಿ.",
    shortHi: "किसान परिवारों के बैंक खाते में साल में ₹6,000 सीधे - ₹2,000 की तीन किस्तों में.",
    level: "central",
    website: "https://www.pmkisan.gov.in",
    details: {
      eligibility: [
        { en: "All landholding farmer families", kn: "ಭೂಮಿ ಹೊಂದಿರುವ ಎಲ್ಲಾ ರೈತ ಕುಟುಂಬಗಳು", hi: "भूमि रखने वाले सभी किसान परिवार" },
        { en: "Not for income tax payers", kn: "ಆದಾಯ ತೆರಿಗೆ ಪಾವತಿಸುವವರಿಗೆ ಅಲ್ಲ", hi: "आयकर दाताओं के लिए नहीं" },
        { en: "Not for institutional landholders", kn: "ಸಂಸ್ಥಾಗತ ಭೂಮಾಲೀಕರಿಗೆ ಅಲ್ಲ", hi: "संस्थागत भूस्वामियों के लिए नहीं" },
        { en: "Not for serving or retired government employees", kn: "ಸೇವಾರತ ಅಥವಾ ನಿವೃತ್ತ ಸರ್ಕಾರಿ ನೌಕರರಿಗೆ ಅಲ್ಲ", hi: "सेवारत या सेवानिवृत्त सरकारी कर्मचारियों के लिए नहीं" },
      ],
      benefits: [
        { en: "₹6,000 per year in 3 installments of ₹2,000", kn: "ವರ್ಷಕ್ಕೆ ₹6,000 - ₹2,000 ಮೂರು ಕಂತುಗಳಲ್ಲಿ", hi: "साल में ₹6,000 - ₹2,000 की तीन किस्तें" },
        { en: "Money goes directly to the bank account", kn: "ಹಣ ನೇರವಾಗಿ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಬರುತ್ತದೆ", hi: "राशि सीधे बैंक खाते में आती है" },
      ],
      documents: [
        { en: "Aadhaar card", kn: "ಆಧಾರ್ ಚೀಟಿ", hi: "आधार कार्ड" },
        { en: "Bank passbook", kn: "ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್", hi: "बैंक पासबुक" },
        { en: "Land records", kn: "ಭೂಮಿ ದಾಖಲೆಗಳು", hi: "भूमि दस्तावेज़" },
      ],
      applySteps: [
        { en: "Apply online on the PM-KISAN portal (Farmers Corner)", kn: "ಪಿಎಂ-ಕಿಸಾನ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಆನ್‌ಲೈನ್ ಅರ್ಜಿ (ಫಾರ್ಮರ್ಸ್ ಕಾರ್ನರ್)", hi: "पीएम-किसान पोर्टल पर ऑनलाइन आवेदन करें (फार्मर्स कॉर्नर)" },
        { en: "Or visit your nearest CSC or Gram Panchayat", kn: "ಅಥವಾ ಹತ್ತಿರದ ಸಿಎಸ್‌ಸಿ ಅಥವಾ ಗ್ರಾಮ ಪಂಚಾಯತಿಗೆ ಭೇಟಿ ನೀಡಿ", hi: "या नज़दीकी CSC या ग्राम पंचायत जाएं" },
        { en: "Complete your e-KYC", kn: "ಇ-ಕೆವೈಸಿ ಪೂರ್ಣಗೊಳಿಸಿ", hi: "ई-केवाईसी पूरा करें" },
      ],
    },
  },
  {
    slug: "pmfby",
    name: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
    nameKn: "ಪ್ರಧಾನ ಮಂತ್ರಿ ಫಸಲ್ ಬೀಮಾ ಯೋಜನೆ (ಪಿಎಂಎಫ್‌ಬಿವೈ)",
    nameHi: "प्रधान मंत्री फसल बीमा योजना (पीएमएफबीवाई)",
    short: "Crop insurance against drought, flood, pests and other natural calamities.",
    shortKn: "ಬರ, ಪ್ರವಾಹ, ಕೀಟ ಮತ್ತು ಇತರ ನೈಸರ್ಗಿಕ ವಿಪತ್ತುಗಳ ವಿರುದ್ಧ ಬೆಳೆ ವಿಮೆ.",
    shortHi: "सूखा, बाढ़, कीट और अन्य प्राकृतिक आपदाओं के खिलाफ फसल बीमा.",
    level: "central",
    website: "https://agriinsurance.gov.in",
    details: {
      eligibility: [
        { en: "Farmers growing notified crops in notified areas", kn: "ಸೂಚಿತ ಪ್ರದೇಶದಲ್ಲಿ ಸೂಚಿತ ಬೆಳೆ ಬೆಳೆಯುವ ರೈತರು", hi: "सूचित क्षेत्र में सूचित फसल उगाने वाले किसान" },
        { en: "Sharecroppers and tenant farmers can also join", kn: "ಗೇಣಿದಾರ ಮತ್ತು ಬತ್ತಾ ರೈತರು ಸಹ ಸೇರಬಹುದು", hi: "बटाईदार और काश्तकार किसान भी जुड़ सकते हैं" },
      ],
      benefits: [
        { en: "Farmer premium: 2% for kharif, 1.5% for rabi, 5% for commercial and horticulture crops", kn: "ರೈತರ ಪ್ರೀಮಿಯಮ್: ಖಾರೀಫ್ 2%, ರಬಿ 1.5%, ವಾಣಿಜ್ಯ ಮತ್ತು ತೋಟಗಾರಿಕೆ ಬೆಳೆಗಳಿಗೆ 5%", hi: "किसान प्रीमियम: खरीफ 2%, रबी 1.5%, वाणिज्य व बागवानी फसलों के लिए 5%" },
        { en: "The government pays the rest of the premium", kn: "ಉಳಿದ ಪ್ರೀಮಿಯಮ್ ಸರ್ಕಾರ ಪಾವತಿಸುತ್ತದೆ", hi: "बाकी प्रीमियम सरकार चुकाती है" },
        { en: "Payout when crops are lost to natural calamities", kn: "ನೈಸರ್ಗಿಕ ವಿಪತ್ತಿನಿಂದ ಬೆಳೆ ನಷ್ಟವಾದಾಗ ಪರಿಹಾರ", hi: "प्राकृतिक आपदा से फसल नुकसान पर मुआवजा" },
      ],
      documents: [
        { en: "Land record or crop sowing certificate", kn: "ಭೂಮಿ ದಾಖಲೆ ಅಥವಾ ಬಿತ್ತನೆ ಪ್ರಮಾಣಪತ್ರ", hi: "भूमि दस्तावेज़ या बुवाई प्रमाण" },
        { en: "Aadhaar card", kn: "ಆಧಾರ್ ಚೀಟಿ", hi: "आधार कार्ड" },
        { en: "Bank account", kn: "ಬ್ಯಾಂಕ್ ಖಾತೆ", hi: "बैंक खाता" },
      ],
      applySteps: [
        { en: "Apply through your bank or CSC within the enrollment season", kn: "ನೋಂದಣಿ ಅವಧಿಯಲ್ಲಿ ಬ್ಯಾಂಕ್ ಅಥವಾ ಸಿಎಸ್‌ಸಿ ಮೂಲಕ ಅರ್ಜಿ", hi: "नामांकन सीज़न में बैंक या CSC से आवेदन करें" },
        { en: "Or apply on the PMFBY portal", kn: "ಅಥವಾ ಪಿಎಂಎಫ್‌ಬಿವೈ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿ", hi: "या पीएमएफबीवाई पोर्टल पर आवेदन करें" },
      ],
    },
  },
  {
    slug: "kcc",
    name: "Kisan Credit Card (KCC)",
    nameKn: "ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ (ಕೆಸಿಸಿ)",
    nameHi: "किसान क्रेडिट कार्ड (केसीसी)",
    short: "Working capital loan for crop cultivation and allied activities like dairy and fisheries.",
    shortKn: "ಬೆಳೆ ಬೇಸಾಯ ಮತ್ತು ಡೇರಿ, ಮೀನುಗಾರಿಕೆಯಂತಹ ಚಟುವಟಿಕೆಗಳಿಗೆ ಸಾಲ.",
    shortHi: "फसल उत्पादन और डेयरी, मत्स्य पालन जैसे कामों के लिए ऋण.",
    level: "central",
    website: "https://www.myscheme.gov.in/schemes/kcc",
    details: {
      eligibility: [
        { en: "Farmers, tenant farmers and sharecroppers", kn: "ರೈತರು, ಗೇಣಿದಾರ ಮತ್ತು ಬತ್ತಾ ರೈತರು", hi: "किसान, काश्तकार और बटाईदार" },
        { en: "SHG members involved in farming", kn: "ಬೇಸಾಯದಲ್ಲಿರುವ ಸ್ವಯಂ ಸಹಾಯಕ ಗುಂಪಿನ ಸದಸ್ಯರು", hi: "खेती से जुड़े स्वयं सहायता समूह के सदस्य" },
      ],
      benefits: [
        { en: "Loan for seeds, fertilizer, irrigation and other farm needs", kn: "ಬೀಜ, ಗೊಬ್ಬರ, ನೀರಾವರಿ ಮತ್ತು ಇತರ ಹೊಲದ ಅಗತ್ಯಗಳಿಗೆ ಸಾಲ", hi: "बीज, खाद, सिंचाई व अन्य खेती ज़रूरतों के लिए ऋण" },
        { en: "4% effective interest up to ₹3 lakh with prompt repayment", kn: "ತಕ್ಷಣ ಮರುಪಾವತಿಯಿಂದ ₹3 ಲಕ್ಷದವರೆಗೆ 4% ಪರಿಣಾಮಕಾರಿ ಬಡ್ಡಿ", hi: "समय पर भुगतान पर ₹3 लाख तक 4% प्रभावी ब्याज" },
        { en: "7% base rate with 3% government subvention", kn: "7% ಮೂಲ ದರ - 3% ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ", hi: "7% आधार दर पर 3% सरकारी सब्सिडी" },
      ],
      documents: [
        { en: "Land documents", kn: "ಭೂಮಿ ದಾಖಲೆಗಳು", hi: "भूमि दस्तावेज़" },
        { en: "Identity proof", kn: "ಗುರುತಿನ ಚೀಟಿ", hi: "पहचान पत्र" },
        { en: "Passport size photos", kn: "ಪಾಸ್‌ಪೋರ್ಟ್ ಗಾತ್ರದ ಫೋಟೋಗಳು", hi: "पासपोर्ट साइज़ फोटो" },
      ],
      applySteps: [
        { en: "Visit any bank branch", kn: "ಯಾವುದೇ ಬ್ಯಾಂಕ್ ಶಾಖೆಗೆ ಭೇಟಿ ನೀಡಿ", hi: "किसी भी बैंक शाखा जाएं" },
        { en: "Or apply at your nearest CSC", kn: "ಅಥವಾ ಹತ್ತಿರದ ಸಿಎಸ್‌ಸಿಯಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ", hi: "या नज़दीकी CSC में आवेदन करें" },
      ],
    },
  },
  {
    slug: "soil-health-card",
    name: "Soil Health Card Scheme",
    nameKn: "ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಚೀಟಿ ಯೋಜನೆ",
    nameHi: "मृदा स्वास्थ्य कार्ड योजना",
    short: "Free soil testing with fertilizer recommendations for 12 nutrients, delivered every 2-3 years.",
    shortKn: "12 ಪೋಷಕಾಂಶಗಳ ಮಾಹಿತಿಯೊಂದಿಗೆ ಉಚಿತ ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ ಮತ್ತು ಗೊಬ್ಬರ ಶಿಫಾರಸು - ಪ್ರತಿ 2-3 ವರ್ಷಕ್ಕೆ.",
    shortHi: "12 पोषक तत्वों की जानकारी के साथ मुफ्त मिट्टी जांच और खाद सलाह - हर 2-3 साल में.",
    level: "central",
    website: "https://soilhealth.dac.gov.in",
    details: {
      eligibility: [
        { en: "All farmers", kn: "ಎಲ್ಲಾ ರೈತರು", hi: "सभी किसान" },
      ],
      benefits: [
        { en: "Free soil test for 12 nutrients", kn: "12 ಪೋಷಕಾಂಶಗಳ ಉಚಿತ ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ", hi: "12 पोषक तत्वों की मुफ्त मिट्टी जांच" },
        { en: "Fertilizer recommendation for your soil", kn: "ನಿಮ್ಮ ಮಣ್ಣಿಗೆ ಗೊಬ್ಬರ ಶಿಫಾರಸು", hi: "आपकी मिट्टी के लिए खाद की सलाह" },
        { en: "Card delivered every 2-3 years", kn: "ಚೀಟಿ ಪ್ರತಿ 2-3 ವರ್ಷಕ್ಕೆ ಸಿಗುತ್ತದೆ", hi: "कार्ड हर 2-3 साल में मिलता है" },
      ],
      documents: [
        { en: "None - soil sample is collected by officials", kn: "ಬೇಕಿಲ್ಲ - ಮಣ್ಣಿನ ಮಾದರಿಯನ್ನು ಅಧಿಕಾರಿಗಳು ಸಂಗ್ರಹಿಸುತ್ತಾರೆ", hi: "कुछ नहीं - मिट्टी का नमूना अधिकारी लेते हैं" },
      ],
      applySteps: [
        { en: "Join the village soil sample campaign", kn: "ಹಳ್ಳಿಯ ಮಣ್ಣಿನ ಮಾದರಿ ಸಂಗ್ರಹ ಅಭಿಯಾನದಲ್ಲಿ ಭಾಗವಹಿಸಿ", hi: "गांव के मिट्टी नमूना अभियान में भाग लें" },
        { en: "Or contact your Krishi Kendra", kn: "ಅಥವಾ ನಿಮ್ಮ ಕೃಷಿ ಕೇಂದ್ರವನ್ನು ಸಂಪರ್ಕಿಸಿ", hi: "या अपने कृषि केंद्र से संपर्क करें" },
        { en: "Or visit the taluk agriculture office", kn: "ಅಥವಾ ತಾಲೂಕು ಕೃಷಿ ಕಚೇರಿಗೆ ಭೇಟಿ ನೀಡಿ", hi: "या तहसील कृषि कार्यालय जाएं" },
      ],
    },
  },
  {
    slug: "pmksy",
    name: "PM Krishi Sinchayee Yojana (PMKSY)",
    nameKn: "ಪಿಎಂ ಕೃಷಿ ಸಿಂಚಾಯ್ ಯೋಜನೆ (ಪಿಎಂಕೆಎಸ್‌ವೈ)",
    nameHi: "पीएम कृषि सिंचाई योजना (पीएमकेएसवाई)",
    short: "'Per Drop More Crop' - subsidy for drip and sprinkler micro-irrigation: 55% for small and marginal farmers, 45% for others.",
    shortKn: "'ಪರ್ ಡ್ರಾಪ್ ಮೋರ್ ಕ್ರಾಪ್' - ಹನಿ ಮತ್ತು ಸಿಂಪರಣಾ ನೀರಾವರಿಗೆ ಸಬ್ಸಿಡಿ: ಸಣ್ಣ/ಅತಿ ಸಣ್ಣ ರೈತರಿಗೆ 55%, ಇತರರಿಗೆ 45%.",
    shortHi: "'पर ड्रॉप मोर क्रॉप' - ड्रिप व स्प्रिंकलर सिंचाई पर सब्सिडी: छोटे/सीमांत किसानों को 55%, बाकी को 45%.",
    level: "central",
    website: "https://pmksy.gov.in",
    details: {
      eligibility: [
        { en: "Farmers with a water source", kn: "ನೀರಿನ ಆಕರವಿರುವ ರೈತರು", hi: "पानी के स्रोत वाले किसान" },
      ],
      benefits: [
        { en: "55% subsidy for small and marginal farmers", kn: "ಸಣ್ಣ ಮತ್ತು ಅತಿ ಸಣ್ಣ ರೈತರಿಗೆ 55% ಸಬ್ಸಿಡಿ", hi: "छोटे व सीमांत किसानों को 55% सब्सिडी" },
        { en: "45% subsidy for other farmers", kn: "ಇತರ ರೈತರಿಗೆ 45% ಸಬ್ಸಿಡಿ", hi: "अन्य किसानों को 45% सब्सिडी" },
        { en: "Drip and sprinkler systems save water", kn: "ಹನಿ ಮತ್ತು ಸಿಂಪರಣಾ ವ್ಯವಸ್ಥೆ ನೀರನ್ನು ಉಳಿಸುತ್ತದೆ", hi: "ड्रिप व स्प्रिंकलर पानी बचाते हैं" },
      ],
      documents: [
        { en: "Land record", kn: "ಭೂಮಿ ದಾಖಲೆ", hi: "भूमि दस्तावेज़" },
        { en: "Bank details", kn: "ಬ್ಯಾಂಕ್ ವಿವರಗಳು", hi: "बैंक विवरण" },
        { en: "Aadhaar card", kn: "ಆಧಾರ್ ಚೀಟಿ", hi: "आधार कार्ड" },
      ],
      applySteps: [
        { en: "Apply at the district agriculture office", kn: "ಜಿಲ್ಲಾ ಕೃಷಿ ಕಚೇರಿಯಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ", hi: "जिला कृषि कार्यालय में आवेदन करें" },
        { en: "Or apply at your taluk office", kn: "ಅಥವಾ ತಾಲೂಕು ಕಚೇರಿಯಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ", hi: "या तहसील कार्यालय में आवेदन करें" },
      ],
    },
  },
  {
    slug: "enam",
    name: "e-NAM (National Agriculture Market)",
    nameKn: "ಇ-ನಾಮ್ (ರಾಷ್ಟ್ರೀಯ ಕೃಷಿ ಮಾರುಕಟ್ಟೆ)",
    nameHi: "ई-नाम (राष्ट्रीय कृषि बाज़ार)",
    short: "National online mandi trading platform - transparent prices, direct online payment.",
    shortKn: "ರಾಷ್ಟ್ರೀಯ ಆನ್‌ಲೈನ್ ಮಂಡಿ ವ್ಯಾಪಾರ ವೇದಿಕೆ - ಪಾರದರ್ಶಕ ಬೆಲೆಗಳು, ನೇರ ಆನ್‌ಲೈನ್ ಪಾವತಿ.",
    shortHi: "राष्ट्रीय ऑनलाइन मंडी प्लेटफॉर्म - पारदर्शी भाव, सीधा ऑनलाइन भुगतान.",
    level: "central",
    website: "https://enam.gov.in",
    details: {
      eligibility: [
        { en: "Any farmer can register", kn: "ಯಾವುದೇ ರೈತ ನೋಂದಣಿ ಮಾಡಬಹುದು", hi: "कोई भी किसान पंजीकृत हो सकता है" },
        { en: "Registration is free", kn: "ನೋಂದಣಿ ಉಚಿತ", hi: "पंजीकरण मुफ्त" },
      ],
      benefits: [
        { en: "Transparent price discovery", kn: "ಪಾರದರ್ಶಕ ಬೆಲೆ ವ್ಯವಸ್ಥೆ", hi: "पारदर्शी भाव व्यवस्था" },
        { en: "Direct online payment to your bank", kn: "ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ಗೆ ನೇರ ಆನ್‌ಲೈನ್ ಪಾವತಿ", hi: "आपके बैंक में सीधा ऑनलाइन भुगतान" },
        { en: "Access to more buyers", kn: "ಹೆಚ್ಚಿನ ಖರೀದಿದಾರರಿಗೆ ಪ್ರವೇಶ", hi: "ज़्यादा खरीदारों तक पहुंच" },
      ],
      documents: [
        { en: "Bank account", kn: "ಬ್ಯಾಂಕ್ ಖಾತೆ", hi: "बैंक खाता" },
        { en: "Aadhaar card", kn: "ಆಧಾರ್ ಚೀಟಿ", hi: "आधार कार्ड" },
      ],
      applySteps: [
        { en: "Register on the eNAM portal or mobile app", kn: "ಇನಾಮ್ ಪೋರ್ಟಲ್ ಅಥವಾ ಮೊಬೈಲ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ", hi: "ईनाम पोर्टल या मोबाइल ऐप पर पंजीकरण करें" },
        { en: "Or register at the eNAM mandi gate", kn: "ಅಥವಾ ಇನಾಮ್ ಮಂಡಿ ಗೇಟ್‌ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ", hi: "या ईनाम मंडी गेट पर पंजीकरण करें" },
      ],
    },
  },
  {
    slug: "raitha-siri",
    name: "Raitha Siri",
    nameKn: "ರೈತ ಸಿರಿ",
    nameHi: "रैथा सिरी",
    short: "Direct financial assistance to rainfed crop farmers (per-hectare support varies by crop and year).",
    shortKn: "ಮಳೆ ಆಧಾರಿತ ಬೆಳೆ ರೈತರಿಗೆ ನೇರ ಹಣಕಾಸಿನ ಸಹಾಯ (ಬೆಳೆ ಮತ್ತು ವರ್ಷವನ್ನು ಅವಲಂಬಿಸಿ ಹೆಕ್ಟೇರಿಗೆ ಮೊತ್ತ ಬದಲಾಗುತ್ತದೆ).",
    shortHi: "बारानी फसल के किसानों को सीधी आर्थिक सहायता (फसल और वर्ष के अनुसार प्रति हेक्टेयर राशि बदलती है).",
    level: "karnataka",
    website: "https://raitamitra.karnataka.gov.in",
    details: {
      eligibility: [
        { en: "Karnataka farmers growing notified rainfed crops", kn: "ಸೂಚಿತ ಮಳೆ ಆಧಾರಿತ ಬೆಳೆಗಳನ್ನು ಬೆಳೆಯುವ ಕರ್ನಾಟಕದ ರೈತರು", hi: "सूचित बारानी फसलें उगाने वाले कर्नाटक के किसान" },
      ],
      benefits: [
        { en: "Direct money to your bank account", kn: "ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ನೇರ ಪಾವತಿ", hi: "आपके बैंक खाते में सीधी राशि" },
        { en: "Support per hectare of rainfed crop", kn: "ಮಳೆ ಆಧಾರಿತ ಬೆಳೆಯ ಹೆಕ್ಟೇರಿಗೆ ಸಹಾಯಧನ", hi: "बारानी फसल के प्रति हेक्टेयर सहायता" },
      ],
      documents: [
        { en: "Aadhaar-linked bank account", kn: "ಆಧಾರ್ ಜೋಡಿಸಿದ ಬ್ಯಾಂಕ್ ಖಾತೆ", hi: "आधार से जुड़ा बैंक खाता" },
        { en: "Land record (Pahani / RTC)", kn: "ಭೂಮಿ ದಾಖಲೆ (ಪಹಾಣಿ / ಆರ್‌ಟಿಸಿ)", hi: "भूमि दस्तावेज़ (पहानी / आरटीसी)" },
      ],
      applySteps: [
        { en: "Apply through Raitha Samparka Kendra (RSK)", kn: "ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (ಆರ್‌ಎಸ್‌ಕೆ) ಮೂಲಕ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ", hi: "रैथा संपर्क केंद्र (RSK) से आवेदन करें" },
        { en: "Or through CSC or the Raithamitra portal", kn: "ಅಥವಾ ಸಿಎಸ್‌ಸಿ ಅಥವಾ ರೈತಮಿತ್ರ ಪೋರ್ಟಲ್ ಮೂಲಕ", hi: "या CSC या रैथामित्र पोर्टल से" },
        { en: "Verify the current year rules before applying", kn: "ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಈ ವರ್ಷದ ನಿಯಮಗಳನ್ನು ದೃಢೀಕರಿಸಿ", hi: "आवेदन से पहले चालू साल के नियम जांच लें" },
      ],
    },
  },
  {
    slug: "krishi-yantra-dhare",
    name: "Krishi Yantra Dhare",
    nameKn: "ಕೃಷಿ ಯಂತ್ರ ಧರೆ",
    nameHi: "कृषि यंत्र धरे",
    short: "Farm machinery rental at subsidized rates through Custom Hiring Centres; purchase subsidy for farmer groups.",
    shortKn: "ಗ್ರಾಮೀಣ ಯಂತ್ರ ಬಾಡಿಗೆ ಕೇಂದ್ರಗಳ ಮೂಲಕ ಸಬ್ಸಿಡಿ ದರದಲ್ಲಿ ಯಂತ್ರೋಪಕರಣ ಬಾಡಿಗೆ; ರೈತ ಗುಂಪುಗಳಿಗೆ ಖರೀದಿ ಸಬ್ಸಿಡಿ.",
    shortHi: "कस्टम हायरिंग केंद्रों से सब्सिडी दर पर कृषि यंत्र किराया; किसान समूहों को खरीद सब्सिडी.",
    level: "karnataka",
    website: "https://raitamitra.karnataka.gov.in",
    details: {
      eligibility: [
        { en: "Individual farmers", kn: "ವೈಯಕ್ತಿಕ ರೈತರು", hi: "व्यक्तिगत किसान" },
        { en: "FPOs and farmer groups", kn: "ರೈತ ಉತ್ಪನ್ನ ಸಂಸ್ಥೆಗಳು (ಎಫ್‌ಪಿಒ) ಮತ್ತು ರೈತ ಗುಂಪುಗಳು", hi: "एफपीओ और किसान समूह" },
      ],
      benefits: [
        { en: "Rent tractors, harvesters and other machines at low rates", kn: "ಟ್ರ್ಯಾಕ್ಟರ್, ಕೊಯ್ಲು ಯಂತ್ರ ಮತ್ತು ಇತರ ಯಂತ್ರಗಳನ್ನು ಕಡಿಮೆ ದರದಲ್ಲಿ ಬಾಡಿಗೆ", hi: "ट्रैक्टर, हार्वेस्टर व अन्य यंत्र कम किराए पर" },
        { en: "Purchase subsidy for groups buying machines", kn: "ಯಂತ್ರ ಖರೀದಿಸುವ ಗುಂಪುಗಳಿಗೆ ಸಬ್ಸಿಡಿ", hi: "यंत्र खरीदने वाले समूहों को सब्सिडी" },
      ],
      documents: [
        { en: "Land record", kn: "ಭೂಮಿ ದಾಖಲೆ", hi: "भूमि दस्तावेज़" },
        { en: "Group registration (for the purchase route)", kn: "ಗುಂಪಿನ ನೋಂದಣಿ (ಖರೀದಿ ಮಾರ್ಗಕ್ಕೆ)", hi: "समूह पंजीकरण (खरीद हेतु)" },
      ],
      applySteps: [
        { en: "Contact your local Raitha Samparka Kendra (RSK)", kn: "ನಿಮ್ಮ ಹತ್ತಿರದ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (ಆರ್‌ಎಸ್‌ಕೆ) ಸಂಪರ್ಕಿಸಿ", hi: "अपने नज़दीकी रैथा संपर्क केंद्र (RSK) से संपर्क करें" },
        { en: "Or visit the taluk agriculture office", kn: "ಅಥವಾ ತಾಲೂಕು ಕೃಷಿ ಕಚೇರಿಗೆ ಭೇಟಿ ನೀಡಿ", hi: "या तहसील कृषि कार्यालय जाएं" },
      ],
    },
  },
  {
    slug: "yashaswini",
    name: "Yashaswini Health Insurance",
    nameKn: "ಯಶಸ್ವಿನಿ ಆರೋಗ್ಯ ವಿಮೆ",
    nameHi: "यशस्विनी स्वास्थ्य बीमा",
    short: "Health insurance for farmers' cooperative members and families at cooperative hospitals.",
    shortKn: "ರೈತರ ಸಹಕಾರಿ ಸಂಘದ ಸದಸ್ಯರು ಮತ್ತು ಕುಟುಂಬಗಳಿಗೆ ಸಹಕಾರಿ ಆಸ್ಪತ್ರೆಗಳಲ್ಲಿ ಆರೋಗ್ಯ ವಿಮೆ.",
    shortHi: "किसान सहकारिता सदस्यों और परिवारों के लिए सहकारी अस्पतालों में स्वास्थ्य बीमा.",
    level: "karnataka",
    website: "https://raitamitra.karnataka.gov.in",
    details: {
      eligibility: [
        { en: "Members of agricultural cooperatives in Karnataka", kn: "ಕರ್ನಾಟಕದ ಕೃಷಿ ಸಹಕಾರಿ ಸಂಘಗಳ ಸದಸ್ಯರು", hi: "कर्नाटक के कृषि सहकारिता सदस्य" },
      ],
      benefits: [
        { en: "Treatment at cooperative hospitals", kn: "ಸಹಕಾರಿ ಆಸ್ಪತ್ರೆಗಳಲ್ಲಿ ಚಿಕಿತ್ಸೆ", hi: "सहकारी अस्पतालों में इलाज" },
        { en: "Cover for members and their families", kn: "ಸದಸ್ಯರು ಮತ್ತು ಕುಟುಂಬಗಳಿಗೆ ರಕ್ಷಣೆ", hi: "सदस्य व परिवार के लिए कवर" },
      ],
      documents: [
        { en: "Cooperative membership ID", kn: "ಸಹಕಾರಿ ಸದಸ್ಯತ್ವ ಚೀಟಿ", hi: "सहकारिता सदस्यता पहचान पत्र" },
        { en: "Aadhaar card", kn: "ಆಧಾರ್ ಚೀಟಿ", hi: "आधार कार्ड" },
      ],
      applySteps: [
        { en: "Apply through your cooperative society", kn: "ನಿಮ್ಮ ಸಹಕಾರಿ ಸಂಘದ ಮೂಲಕ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ", hi: "अपनी सहकारिता समिति से आवेदन करें" },
        { en: "Verify the latest details before applying", kn: "ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಇತ್ತೀಚಿನ ವಿವರಗಳನ್ನು ದೃಢೀಕರಿಸಿ", hi: "आवेदन से पहले नवीनतम विवरण जांच लें" },
      ],
    },
  },
];

export function slugifyScheme(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097F\u0C80-\u0CFF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
