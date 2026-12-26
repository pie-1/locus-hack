import { createContext, useContext, useState, useEffect } from 'react';

const translations = {
  en: {
    nav_home: "Home",
    nav_citizen: "Citizen Help",
    nav_track: "Track Case",
    nav_login: "Login",
    nav_profile: "Profile",
    nav_workspace: "Workspace",
    nav_signout: "Sign out",
    nav_signup: "Sign up",

    btn_report: "File a Complaint",
    btn_submit: "Submit Complaint",

    title_find_unit: "Find the right department.",
    subtitle_find_unit: "Describe what happened in Nepali or English. We will show the right unit, the legal card, and your rights — before you travel anywhere.",
    label_emergency: "Emergency? Call 100 directly. Do not wait for this page.",

    form_placeholder: "Example: My Facebook was hacked and money was taken from my bank...",

    status_draft: "Draft",
    status_pending: "Pending",
    status_approved: "Approved",
    status_referred: "Referred",
  },
  ne: {
    nav_home: "गृह",
    nav_citizen: "नागरिक सहायता",
    nav_track: "उजुरी पछ्याउनुहोस्",
    nav_login: "लगइन",
    nav_profile: "प्रोफाइल",
    nav_workspace: "कार्यालय",
    nav_signout: "लगआउट गर्नुहोस्",
    nav_signup: "दर्ता गर्नुहोस्",

    btn_report: "उजुरी दिनुहोस्",
    btn_submit: "उजुरी पेश गर्नुहोस्",

    title_find_unit: "सही विभाग खोज्नुहोस्।",
    subtitle_find_unit: "नेपाली वा अंग्रेजीमा के भियो वर्णन गर्नुहोस्। हामी तपाईंलाई कतै जानु अघि सही इकाई, कानूनी कार्ड र तपाईंको अधिकार देखाउनेछौं।",
    label_emergency: "आपतकालीन? सिधै १०० मा कल गर्नुहोस्। यो पृष्ठको प्रतीक्षा नगर्नुहोस्।",

    form_placeholder: "उदाहरण: मेरो फेसबुक ह्याक भयो र बैंकबाट पैसा काटियो...",

    status_draft: "मस्यौदा",
    status_pending: "विचाराधीन",
    status_approved: "स्वीकृत",
    status_referred: "पठाइएको",
  },
  mixed: {
    nav_home: "गृह (Home)",
    nav_citizen: "नागरिक सहायता (Help)",
    nav_track: "पछ्याउनुहोस् (Track)",
    nav_login: "लगइन (Login)",
    nav_profile: "प्रोफाइल (Profile)",
    nav_workspace: "कार्यालय (Workspace)",
    nav_signout: "लगआउट (Sign out)",
    nav_signup: "दर्ता गर्नुहोस् (Sign up)",

    btn_report: "उजुरी दिनुहोस् (Report)",
    btn_submit: "उजुरी पेश गर्नुहोस् (Submit)",

    title_find_unit: "सही विभाग खोज्नुहोस् (Find unit)",
    subtitle_find_unit: "के भियो वर्णन गर्नुहोस्। हामी तपाईंलाई सही इकाई र कानूनी कार्ड देखाउनेछौं। (Describe what happened in Nepali/English).",
    label_emergency: "Emergency? Call 100 | आपतकालीन? १०० मा कल गर्नुहोस्।",

    form_placeholder: "उदाहरण: मेरो फेसबुक ह्याक भयो... My account was hacked...",

    status_draft: "मस्यौदा (Draft)",
    status_pending: "विचाराधीन (Pending)",
    status_approved: "स्वीकृत (Approved)",
    status_referred: "पठाइएको (Referred)",
  }
};

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem('hp_lang') || 'mixed');

  useEffect(() => {
    localStorage.setItem('hp_lang', lang);
  }, [lang]);

  const t = (key) => {
    return translations[lang]?.[key] || translations['en'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  return useContext(LanguageContext);
}