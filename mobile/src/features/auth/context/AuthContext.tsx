import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setToken, setUnauthorizedHandler } from "@/shared/api/client";
import { login as loginRequest } from "@/features/auth/api";
import { clearSession, loadSession, saveSession, type Session } from "@/features/auth/session";

type AuthState = {
  /** null when signed out. */
  session: Session | null;
  /** true while the stored session is being read at start-up. */
  loading: boolean;
  /** Throws ApiError on failure (400/401/403 or network). */
  signIn: (email: string, password: string) => Promise<Session>;
  signOut: () => Promise<void>;
  /** Set when the last sign-out was caused by a 401, shown once on Sign In. */
  expiredNotice: string | null;
  clearExpiredNotice: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadSession()
      .then((stored) => {
        if (!active) return;
        setToken(stored?.token ?? null);
        setSession(stored);
      })
      .catch(() => {
        // loadSession never throws, but stay safe.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    setToken(null);
    setSession(null);
    await clearSession();
  }, []);

  useEffect(() => {
    // Any 401 on an authenticated call: the token is invalid or expired → back to Sign In.
    setUnauthorizedHandler(() => {
      setExpiredNotice("Your session has expired. Please sign in again.");
      signOut().catch(() => {});
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await loginRequest({ email: email.trim(), password });
    const next: Session = { token: res.token, role: res.role, userId: res.userId };
    setToken(next.token);
    await saveSession(next);
    setExpiredNotice(null);
    setSession(next);
    return next;
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      signIn,
      signOut,
      expiredNotice,
      clearExpiredNotice: () => setExpiredNotice(null),
    }),
    [session, loading, signIn, signOut, expiredNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
