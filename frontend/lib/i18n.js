"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import enMessages from "@/messages/en.json";
import neMessages from "@/messages/ne.json";

const messages = {
  en: enMessages,
  ne: neMessages,
};

const I18nContext = createContext({
  locale: "en",
  setLocale: () => {},
  t: (key) => key,
});

export function I18nProvider({ children }) {
  const [locale, setLocaleState] = useState("en");

  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem("sahayog_lang");
      if (savedLocale === "ne" || savedLocale === "en") {
        setLocaleState(savedLocale);
        document.documentElement.lang = savedLocale;
      } else {
        document.documentElement.lang = "en";
      }
    } catch {
      // LocalStorage unavailable
      document.documentElement.lang = "en";
    }
  }, []);

  const setLocale = useCallback((newLocale) => {
    if (newLocale !== "en" && newLocale !== "ne") return;
    setLocaleState(newLocale);
    try {
      localStorage.setItem("sahayog_lang", newLocale);
      document.documentElement.lang = newLocale;
    } catch {}
  }, []);

  const t = useCallback(
    (key) => {
      const keys = key.split(".");
      let current = messages[locale];

      for (const k of keys) {
        if (!current || typeof current !== "object") {
          current = undefined;
          break;
        }
        current = current[k];
      }

      // Fallback to English if translation missing in Nepali
      if (current === undefined && locale !== "en") {
        let fallback = messages.en;
        for (const k of keys) {
          if (!fallback || typeof fallback !== "object") {
            fallback = undefined;
            break;
          }
          fallback = fallback[k];
        }
        return fallback || key;
      }

      return current || key;
    },
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
