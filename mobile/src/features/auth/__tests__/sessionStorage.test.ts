import * as SecureStore from "expo-secure-store";

import { clearSession, loadSession, saveSession } from "@/features/auth/session";

jest.mock("expo-secure-store", () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn(), deleteItemAsync: jest.fn() }));

const session = { token: "t", role: "STUDENT" as const, userId: "u" };
const stored = (value: string | null) => jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce(value);

test("reads a valid session and rejects anything else", async () => {
  stored(JSON.stringify(session));
  expect(await loadSession()).toEqual(session);
  for (const bad of [null, "not json", JSON.stringify({ ...session, role: "ROOT" })]) {
    stored(bad);
    expect(await loadSession()).toBeNull();
  }
});

test("saving and clearing never throw", async () => {
  await saveSession(session);
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith("partuni.session", JSON.stringify(session));
  jest.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(new Error("full"));
  jest.mocked(SecureStore.deleteItemAsync).mockRejectedValueOnce(new Error("locked"));
  await expect(saveSession(session)).resolves.toBeUndefined();
  await expect(clearSession()).resolves.toBeUndefined();
});
