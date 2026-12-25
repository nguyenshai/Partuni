import { act, renderHook, waitFor } from "@testing-library/react-native";

import { setToken, setUnauthorizedHandler } from "@/shared/api/client";
import { login } from "@/features/auth/api";
import { AuthProvider, useAuth } from "@/features/auth/context/AuthContext";
import { clearSession, loadSession, saveSession } from "@/features/auth/session";

jest.mock("@/shared/api/client", () => ({ setToken: jest.fn(), setUnauthorizedHandler: jest.fn() }));
jest.mock("@/features/auth/api", () => ({ login: jest.fn() }));
jest.mock("@/features/auth/session", () => ({ loadSession: jest.fn(), saveSession: jest.fn(), clearSession: jest.fn() }));

const stored = { token: "t", role: "STUDENT" as const, userId: "u" };
const open = () => renderHook(() => useAuth(), { wrapper: AuthProvider });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(clearSession).mockResolvedValue(undefined);
});

test("restores the stored session and token", async () => {
  jest.mocked(loadSession).mockResolvedValue(stored);
  const { result } = await open();
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.session).toEqual(stored);
  expect(setToken).toHaveBeenCalledWith("t");
});

test("stays signed out when reading the session fails, then signs in and out", async () => {
  jest.mocked(loadSession).mockRejectedValue(new Error("no store"));
  jest.mocked(login).mockResolvedValue(stored);
  const { result } = await open();
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.session).toBeNull();

  await act(async () => void (await result.current.signIn("  a@b.com ", "pw")));
  expect(login).toHaveBeenCalledWith({ email: "a@b.com", password: "pw" });
  expect(saveSession).toHaveBeenCalledWith(stored);
  expect(result.current.session).toEqual(stored);

  await act(async () => void (await result.current.signOut()));
  expect(result.current.session).toBeNull();
  expect(clearSession).toHaveBeenCalled();
});

test("a 401 signs out and leaves a notice that can be cleared", async () => {
  jest.mocked(loadSession).mockResolvedValue(stored);
  const { result } = await open();
  await waitFor(() => expect(result.current.session).not.toBeNull());
  const onUnauthorized = jest.mocked(setUnauthorizedHandler).mock.calls[0][0] as () => void;
  await act(async () => onUnauthorized());
  expect(result.current.session).toBeNull();
  expect(result.current.expiredNotice).toContain("expired");
  await act(async () => result.current.clearExpiredNotice());
  expect(result.current.expiredNotice).toBeNull();
});

test("useAuth outside the provider throws", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  await expect(renderHook(() => useAuth())).rejects.toThrow("AuthProvider");
});
