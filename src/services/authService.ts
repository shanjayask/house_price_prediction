import type { User } from "@supabase/supabase-js";
import { setRememberSession, supabaseClient } from "./supabaseClient";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  provider: "supabase";
  createdAt: string;
}

export interface AuthResult {
  ok: boolean;
  user?: AuthUser;
  error?: string;
  message?: string;
  isUiOnly?: boolean;
  needsEmailConfirmation?: boolean;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Too Short" | "Weak" | "Fair" | "Good" | "Strong";
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };
  if (password.length < 6) return { score: 0, label: "Too Short", checks };

  let points = 0;
  if (checks.minLength) points += 1;
  if (checks.hasUpper && checks.hasLower) points += 1;
  if (checks.hasNumber) points += 1;
  if (checks.hasSymbol) points += 1;
  const score = Math.min(4, Math.max(1, points)) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, PasswordStrength["label"]> = {
    1: "Weak", 2: "Fair", 3: "Good", 4: "Strong",
  };
  return { score, label: labels[score], checks };
}

export function mapSupabaseUser(user: User): AuthUser {
  const metadataName = user.user_metadata?.full_name;
  return {
    id: user.id,
    fullName: typeof metadataName === "string" && metadataName.trim()
      ? metadataName.trim()
      : user.email?.split("@")[0] || "SquareFootIQ Member",
    email: user.email || "",
    provider: "supabase",
    createdAt: user.created_at,
  };
}

function missingConfig(): AuthResult {
  return {
    ok: false,
    error: "Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local, then restart the frontend.",
  };
}

function authErrorMessage(message: string): string {
  if (message.toLowerCase().includes("invalid api key")) {
    return "Supabase rejected the configured API key. Confirm that the publishable or legacy anon key was copied from the same project as VITE_SUPABASE_URL in the Supabase dashboard, then restart Vite.";
  }
  return message;
}

export async function loginWithEmail(
  email: string,
  password: string,
  rememberMe: boolean
): Promise<AuthResult> {
  const client = supabaseClient;
  if (!client) return missingConfig();
  const normalizedEmail = email.trim().toLowerCase();
  if (!validateEmail(normalizedEmail)) return { ok: false, error: "Please enter a valid email address." };
  if (!password) return { ok: false, error: "Please enter your password." };

  try {
    setRememberSession(rememberMe);
    const { data, error } = await client.auth.signInWithPassword({ email: normalizedEmail, password });
    if (error) return { ok: false, error: authErrorMessage(error.message) };
    if (!data.user) return { ok: false, error: "Supabase did not return a signed-in user." };
    return { ok: true, user: mapSupabaseUser(data.user), message: "Welcome back. Signed in to SquareFootIQ." };
  } catch {
    return { ok: false, error: "Could not reach Supabase Authentication. Check your connection and project settings." };
  }
}

export async function signUpWithEmail(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}): Promise<AuthResult> {
  const client = supabaseClient;
  if (!client) return missingConfig();
  const fullName = payload.fullName.trim();
  const email = payload.email.trim().toLowerCase();
  if (fullName.length < 2) return { ok: false, error: "Please enter your full name (at least 2 characters)." };
  if (!validateEmail(email)) return { ok: false, error: "Please enter a valid email address." };
  if (payload.password.length < 6) return { ok: false, error: "Password must be at least 6 characters long." };
  if (payload.password !== payload.confirmPassword) return { ok: false, error: "Passwords do not match. Please re-enter carefully." };
  if (!payload.acceptedTerms) return { ok: false, error: "Please accept the Terms and Conditions to continue." };

  try {
    const { data, error } = await client.auth.signUp({
      email,
      password: payload.password,
      options: { data: { full_name: fullName } },
    });
    if (error) return { ok: false, error: authErrorMessage(error.message) };
    const needsEmailConfirmation = !data.session;
    return {
      ok: true,
      user: data.session && data.user ? mapSupabaseUser(data.user) : undefined,
      needsEmailConfirmation,
      message: needsEmailConfirmation
        ? "Your account was created. Check your email to confirm your address, then log in."
        : "Your SquareFootIQ account is ready.",
    };
  } catch {
    return { ok: false, error: "Could not reach Supabase Authentication. Check your connection and project settings." };
  }
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const client = supabaseClient;
  if (!client) return missingConfig();
  const normalizedEmail = email.trim().toLowerCase();
  if (!validateEmail(normalizedEmail)) return { ok: false, error: "Please enter a valid email address." };
  try {
    const { error } = await client.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: typeof window === "undefined" ? undefined : window.location.origin,
    });
    if (error) return { ok: false, error: authErrorMessage(error.message) };
    return { ok: true, message: "If an account exists for that email, a password reset link has been sent." };
  } catch {
    return { ok: false, error: "Could not reach Supabase Authentication. Check your connection and project settings." };
  }
}

export function getGoogleSignInUiNotice(): AuthResult {
  return {
    ok: false,
    isUiOnly: true,
    message: "Google Sign-In is not configured yet. Use your email and password to sign in.",
  };
}
