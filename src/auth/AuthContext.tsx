import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as AuthService from "../api/AuthService";
import { api } from "../api/client";
import type { LoginRequest, RegisterRequest, Session } from "../types/auth";
import { SessionStore } from "./SessionStore";

type Status = "loading" | "signedIn" | "signedOut";

interface AuthValue {
  status: Status;
  session: Session | null;
  signIn: (req: LoginRequest) => Promise<void>;
  register: (req: RegisterRequest) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [session, setSession] = useState<Session | null>(null);

  const applySession = useCallback((next: Session | null) => {
    api.setToken(next?.token ?? null);
    setSession(next);
    setStatus(next ? "signedIn" : "signedOut");
  }, []);

  // Restore the saved session when the app starts.
  useEffect(() => {
    let active = true;
    SessionStore.load().then((saved) => {
      if (active) applySession(saved);
    });
    return () => {
      active = false;
    };
  }, [applySession]);

  const signOut = useCallback(async () => {
    await SessionStore.clear();
    applySession(null);
  }, [applySession]);

  // If the server says the token is no longer valid, sign out.
  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      void signOut();
    });
    return () => api.setUnauthorizedHandler(null);
  }, [signOut]);

  const signIn = useCallback(
    async (req: LoginRequest) => {
      const next = await AuthService.login(req);
      await SessionStore.save(next);
      applySession(next);
    },
    [applySession],
  );

  const register = useCallback(async (req: RegisterRequest) => {
    await AuthService.register(req);
  }, []);

  const value = useMemo(
    () => ({ status, session, signIn, register, signOut }),
    [status, session, signIn, register, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
