import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

let parsedUrl: URL | null = null;
try {
  if (supabaseUrl) parsedUrl = new URL(supabaseUrl);
} catch {
  // Invalid URL; the diagnostic below reports the missing valid URL.
}
const isUrlValid = Boolean(parsedUrl && parsedUrl.protocol === "https:" && parsedUrl.hostname);
const keyFormat: "publishable" | "legacy-anon" | "missing" | "unsupported" = !supabaseKey
  ? "missing"
  : /^sb_publishable_[A-Za-z0-9_-]+$/.test(supabaseKey)
    ? "publishable"
    : /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(supabaseKey)
      ? "legacy-anon"
      : "unsupported";

export const isSupabaseConfigured = isUrlValid && keyFormat !== "missing" && keyFormat !== "unsupported";

// This report deliberately contains no key material, only local shape checks.
export const supabaseConfigDiagnostics = {
  urlPresent: Boolean(supabaseUrl),
  urlValid: isUrlValid,
  projectRef: parsedUrl?.hostname.endsWith(".supabase.co")
    ? parsedUrl.hostname.split(".")[0]
    : "custom-domain",
  keyPresent: Boolean(supabaseKey),
  keyFormat,
  keyLength: supabaseKey?.length || 0,
};

let rememberSession = false;
const authStorage = {
  getItem(key: string) {
    if (typeof window === "undefined") return null;
    const sessionValue = window.sessionStorage.getItem(key);
    if (sessionValue !== null) {
      rememberSession = false;
      return sessionValue;
    }
    const localValue = window.localStorage.getItem(key);
    if (localValue !== null) rememberSession = true;
    return localValue;
  },
  setItem(key: string, value: string) {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
    (rememberSession ? window.localStorage : window.sessionStorage).setItem(key, value);
  },
  removeItem(key: string) {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};

export function setRememberSession(remember: boolean) {
  rememberSession = remember;
}

export const supabaseClient = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
        storage: authStorage,
      },
    })
  : null;
