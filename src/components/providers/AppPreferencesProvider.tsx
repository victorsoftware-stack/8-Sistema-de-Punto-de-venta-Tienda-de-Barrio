"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { TRANSLATIONS, type Locale, type TranslationKey } from "@/lib/i18n";

export type Theme = "light" | "dark";
export type UserRole = "OWNER" | "CASHIER";

interface AppPreferencesContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  locale: Locale;
  toggleLocale: () => void;
  setLocale: (locale: Locale) => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
  t: (key: TranslationKey) => string;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const [locale, setLocaleState] = useState<Locale>("es");
  const [role, setRoleState] = useState<UserRole>("OWNER");

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("pos-theme") as Theme | null;
      const savedLocale = localStorage.getItem("pos-locale") as Locale | null;
      const savedRole = localStorage.getItem("pos-role") as UserRole | null;

      const initialTheme: Theme =
        savedTheme === "dark" || savedTheme === "light" ? savedTheme : "light";
      const initialLocale: Locale =
        savedLocale === "en" || savedLocale === "es" ? savedLocale : "es";
      const initialRole: UserRole =
        savedRole === "CASHIER" || savedRole === "OWNER" ? savedRole : "OWNER";

      setThemeState(initialTheme);
      setLocaleState(initialLocale);
      setRoleState(initialRole);
      document.documentElement.classList.toggle("dark", initialTheme === "dark");
      document.documentElement.lang = initialLocale;
    } catch {
      // ignore storage errors in restricted environments
    }
  }, []);

  const setRole = useCallback((next: UserRole) => {
    setRoleState(next);
    try {
      localStorage.setItem("pos-role", next);
    } catch {
      // ignore
    }
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("pos-theme", next);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: Theme = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("pos-theme", next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem("pos-locale", next);
    } catch {
      // ignore
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === "es" ? "en" : "es";
      document.documentElement.lang = next;
      try {
        localStorage.setItem("pos-locale", next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey) => {
      return TRANSLATIONS[locale][key] ?? TRANSLATIONS.es[key];
    },
    [locale]
  );

  return (
    <AppPreferencesContext.Provider
      value={{ theme, toggleTheme, setTheme, locale, toggleLocale, setLocale, role, setRole, t }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error("useAppPreferences must be used within AppPreferencesProvider");
  }
  return ctx;
}
