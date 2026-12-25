import { act, renderHook } from "@testing-library/react-native";

import { register } from "@/features/auth/api";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useRegisterForm } from "@/features/auth/hooks/useRegisterForm";
import { useSignInForm } from "@/features/auth/hooks/useSignInForm";
import { ApiError } from "@/shared/api/client";
import { routeParams, router } from "../../../__tests__/helpers/router";

jest.mock("expo-router", () => require("../../../__tests__/helpers/router"));
jest.mock("@/features/auth/api", () => ({ register: jest.fn() }));
jest.mock("@/features/auth/context/AuthContext", () => ({ useAuth: jest.fn() }));

const signIn = jest.fn();
const clearExpiredNotice = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  routeParams.current = {};
  jest.mocked(useAuth).mockReturnValue({ signIn, clearExpiredNotice, expiredNotice: null } as never);
});

async function fillRegister() {
  const hook = await renderHook(() => useRegisterForm());
  await act(async () => {
    hook.result.current.setFullName(" An ");
    hook.result.current.setEmail(" a@b.com ");
    hook.result.current.setPassword("password1");
    hook.result.current.setRole("STUDENT");
  });
  return hook;
}

test("register reports local problems and calls nothing", async () => {
  const { result } = await renderHook(() => useRegisterForm());
  await act(async () => result.current.submit());
  expect(Object.keys(result.current.errors)).toEqual(expect.arrayContaining(["fullName", "email", "password", "role"]));
  expect(register).not.toHaveBeenCalled();
});

test("register trims the input and opens Sign In", async () => {
  jest.mocked(register).mockResolvedValue({} as never);
  const { result } = await fillRegister();
  await act(async () => result.current.submit());
  expect(register).toHaveBeenCalledWith({ fullName: "An", email: "a@b.com", password: "password1", role: "STUDENT" });
  expect(router.replace).toHaveBeenCalledWith({ pathname: "/(auth)/sign-in", params: { email: "a@b.com", registered: "1" } });
});

test("register flags a taken email", async () => {
  jest.mocked(register).mockRejectedValue(new ApiError(409, "Email already registered"));
  const { result } = await fillRegister();
  await act(async () => result.current.submit());
  expect(result.current.emailTaken).toBe(true);
  expect(result.current.message).toBe("Email already registered");
  expect(result.current.submitting).toBe(false);
});

test("sign in validates, then signs in with the prefilled email", async () => {
  routeParams.current = { email: "a@b.com", registered: "1" };
  const { result } = await renderHook(() => useSignInForm());
  expect(result.current.email).toBe("a@b.com");
  expect(result.current.registered).toBe(true);
  await act(async () => result.current.submit());
  expect(result.current.errors.password).toBeTruthy();
  expect(signIn).not.toHaveBeenCalled();
  await act(async () => result.current.setPassword("password1"));
  await act(async () => result.current.submit());
  expect(clearExpiredNotice).toHaveBeenCalled();
  expect(signIn).toHaveBeenCalledWith("a@b.com", "password1");
});

test("sign in shows the server message", async () => {
  signIn.mockRejectedValue(new ApiError(401, "Wrong email or password"));
  const { result } = await renderHook(() => useSignInForm());
  await act(async () => {
    result.current.setEmail("a@b.com");
    result.current.setPassword("x");
  });
  await act(async () => result.current.submit());
  expect(result.current.message).toBe("Wrong email or password");
  expect(result.current.submitting).toBe(false);
});
