import {
  DEFAULT_PREFERENCES,
  parsePreferences,
  type UserPreferences,
} from "@veritas/validation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { PREFERENCES_STORAGE_KEY } from "./boot-script";

export { PREFERENCES_BOOT_SCRIPT, PREFERENCES_STORAGE_KEY } from "./boot-script";

export function readStoredPreferences(storage: Storage | undefined = globalThis.localStorage): UserPreferences {
  try {
    const raw = storage?.getItem(PREFERENCES_STORAGE_KEY);
    return raw ? parsePreferences(JSON.parse(raw)) : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function prefersDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches === true;
}

/** Aplica las preferencias como atributos de <html>; el CSS del sistema de diseño hace el resto. */
export function applyPreferences(prefs: UserPreferences, root: HTMLElement = document.documentElement): void {
  const dark = prefs.theme === "dark" || (prefs.theme === "system" && prefersDark());
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.textSize = prefs.textSize;
  if (prefs.motion === "system") delete root.dataset.motion;
  else root.dataset.motion = prefs.motion;
  if (prefs.highContrast) root.dataset.contrast = "high";
  else delete root.dataset.contrast;
}

interface PreferencesContextValue {
  preferences: UserPreferences;
  /** false hasta haber leído el almacenamiento local (evita mostrar valores incorrectos al hidratar). */
  ready: boolean;
  setPreference: <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => void;
  /** Sustituye todas las preferencias (p. ej. al traerlas de la cuenta). */
  replacePreferences: (next: UserPreferences) => void;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPreferences(readStoredPreferences());
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === PREFERENCES_STORAGE_KEY) setPreferences(readStoredPreferences());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    applyPreferences(preferences);
    if (preferences.theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyPreferences(preferences);
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, [preferences, ready]);

  const persist = useCallback((next: UserPreferences) => {
    try {
      localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Almacenamiento no disponible (modo privado, cuota): las preferencias duran la sesión.
    }
  }, []);

  const setPreference = useCallback<PreferencesContextValue["setPreference"]>(
    (key, value) => {
      setPreferences((prev) => {
        const next = { ...prev, [key]: value };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const replacePreferences = useCallback(
    (next: UserPreferences) => {
      setPreferences(next);
      persist(next);
    },
    [persist],
  );

  const resetPreferences = useCallback(() => replacePreferences(DEFAULT_PREFERENCES), [replacePreferences]);

  const value = useMemo(
    () => ({ preferences, ready, setPreference, replacePreferences, resetPreferences }),
    [preferences, ready, setPreference, replacePreferences, resetPreferences],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences debe usarse dentro de <PreferencesProvider>.");
  return ctx;
}
