import * as SecureStore from "expo-secure-store";
import type { Session } from "../types/auth";

const KEY = "partuni.session";

/** Keeps the login session (token + role) in the device's secure storage. */
export const SessionStore = {
  async load(): Promise<Session | null> {
    try {
      const raw = await SecureStore.getItemAsync(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<Session>;
      if (parsed.token && parsed.role && parsed.userId) return parsed as Session;
      return null;
    } catch {
      return null;
    }
  },

  async save(session: Session): Promise<void> {
    await SecureStore.setItemAsync(KEY, JSON.stringify(session));
  },

  async clear(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(KEY);
    } catch {
      // nothing to clear
    }
  },
};
