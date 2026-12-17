import * as SecureStore from "expo-secure-store";
import type { Role } from "@/shared/types/api";

/** The signed-in user. Stored in secure storage (D4: logout deletes it; no refresh token). */
export type Session = { token: string; role: Role; userId: string };

const KEY = "partuni.session";

export async function loadSession(): Promise<Session | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session>;
    if (
      typeof parsed.token === "string" &&
      typeof parsed.userId === "string" &&
      (parsed.role === "STUDENT" || parsed.role === "RECRUITER" || parsed.role === "ADMINISTRATOR")
    ) {
      return { token: parsed.token, role: parsed.role, userId: parsed.userId };
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveSession(session: Session): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(session));
  } catch {
    // The session still works in memory for this run of the app.
  }
}

export async function clearSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(KEY);
  } catch {
    // Nothing else to do: the in-memory session is cleared by the caller.
  }
}
