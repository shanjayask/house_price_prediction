<<<<<<< HEAD
import React, { createContext, useContext, useEffect, useState } from "react";
import {
  getGoogleSignInUiNotice,
  loginWithEmail,
  mapSupabaseUser,
  requestPasswordReset,
  signUpWithEmail,
  type AuthResult,
  type AuthUser,
} from "../services/authService";
import {
  isSupabaseConfigured,
  supabaseClient,
  supabaseConfigDiagnostics,
} from "../services/supabaseClient";
=======
import React, { createContext, useContext, useState } from "react";
import {
  clearDemoSession,
  getGoogleSignInUiNotice,
  loginWithEmailDemo,
  requestPasswordResetDemo,
  restoreDemoSession,
  signUpWithEmailDemo,
  type AuthResult,
  type AuthUser,
} from "../services/authService";
>>>>>>> origin/main

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
<<<<<<< HEAD
  isReady: boolean;
  isSupabaseConfigured: boolean;
  supabaseConfigDiagnostics: typeof supabaseConfigDiagnostics;
=======
>>>>>>> origin/main
  login: (email: string, password: string, rememberMe: boolean) => Promise<AuthResult>;
  signup: (payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
    acceptedTerms: boolean;
  }) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  triggerGoogleUiNotice: () => AuthResult;
<<<<<<< HEAD
  logout: () => Promise<AuthResult>;
=======
  logout: () => void;
>>>>>>> origin/main
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
<<<<<<< HEAD
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!supabaseClient) {
      setIsReady(true);
      return;
    }

    let active = true;
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user ? mapSupabaseUser(session.user) : null);
    });

    void supabaseClient.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Unable to restore Supabase session:", error.message);
      setUser(data.session?.user ? mapSupabaseUser(data.session.user) : null);
      setIsReady(true);
    }).catch((error: unknown) => {
      if (!active) return;
      console.error("Unable to restore Supabase session:", error);
      setIsReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = (email: string, password: string, rememberMe: boolean) =>
    loginWithEmail(email, password, rememberMe);

  const signup = (payload: {
=======
  const [user, setUser] = useState<AuthUser | null>(() => restoreDemoSession());

  const login = async (email: string, password: string, rememberMe: boolean) => {
    const res = await loginWithEmailDemo(email, password, rememberMe);
    if (res.ok && res.user) {
      setUser(res.user);
    }
    return res;
  };

  const signup = async (payload: {
>>>>>>> origin/main
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
    acceptedTerms: boolean;
<<<<<<< HEAD
  }) => signUpWithEmail(payload);

  const logout = async (): Promise<AuthResult> => {
    if (!supabaseClient) return { ok: false, error: "Supabase is not configured." };
    try {
      const { error } = await supabaseClient.auth.signOut();
      return error ? { ok: false, error: error.message } : { ok: true };
    } catch {
      return { ok: false, error: "Could not reach Supabase to sign out. Check your connection and retry." };
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: Boolean(user),
      isReady,
      isSupabaseConfigured,
      supabaseConfigDiagnostics,
      login,
      signup,
      requestPasswordReset,
      triggerGoogleUiNotice: getGoogleSignInUiNotice,
      logout,
    }}>
=======
  }) => {
    const res = await signUpWithEmailDemo(payload);
    if (res.ok && res.user) {
      setUser(res.user);
    }
    return res;
  };

  const requestPasswordReset = async (email: string) => {
    return requestPasswordResetDemo(email);
  };

  const triggerGoogleUiNotice = () => getGoogleSignInUiNotice();

  const logout = () => {
    clearDemoSession();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        signup,
        requestPasswordReset,
        triggerGoogleUiNotice,
        logout,
      }}
    >
>>>>>>> origin/main
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
