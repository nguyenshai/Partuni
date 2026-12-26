import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { login, register } from "@/features/auth/api";
import { BrandMark } from "@/features/auth/components/BrandMark";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import { AuthProvider, useAuth } from "@/features/auth/context/AuthContext";
import { useRegisterForm } from "@/features/auth/hooks/useRegisterForm";
import { useSignInForm } from "@/features/auth/hooks/useSignInForm";
import RegisterScreen from "@/features/auth/screens/RegisterScreen";
import SignInScreen from "@/features/auth/screens/SignInScreen";
import { clearSession, loadSession, saveSession, type Session } from "@/features/auth/session";
import type { LoginRequest, LoginResponse, RegisterRequest } from "@/features/auth/types";
import { registerProblems, signInProblems } from "@/features/auth/validation";
import { ApiError, request, setToken, setUnauthorizedHandler } from "@/shared/api/client";

jest.mock("@/shared/api/client", () => ({
  ...jest.requireActual("@/shared/api/client"),
  request: jest.fn(),
  setToken: jest.fn(),
  setUnauthorizedHandler: jest.fn(),
}));

jest.mock("expo-router", () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
  // A plain Text is enough to read the link's testID, href and label.
  Link: require("react-native").Text,
}));

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const mockRequest = request as jest.Mock;
const mockSetToken = setToken as jest.Mock;
const mockSetHandler = setUnauthorizedHandler as jest.Mock;
const mockGetItem = SecureStore.getItemAsync as jest.Mock;
const mockSetItem = SecureStore.setItemAsync as jest.Mock;
const mockDeleteItem = SecureStore.deleteItemAsync as jest.Mock;
const mockParams = useLocalSearchParams as jest.Mock;
const mockReplace = router.replace as jest.Mock;

const KEY = "partuni.session";
const SESSION: Session = { token: "tok", role: "STUDENT", userId: "u1" };
const EXPIRED = "Your session has expired. Please sign in again.";

beforeEach(() => {
  jest.clearAllMocks();
  mockRequest.mockReset();
  mockGetItem.mockReset().mockResolvedValue(null);
  mockSetItem.mockReset().mockResolvedValue(undefined);
  mockDeleteItem.mockReset().mockResolvedValue(undefined);
  mockParams.mockReset().mockReturnValue({});
});

afterEach(() => {
  jest.restoreAllMocks();
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function unauthorizedHandler(): () => void {
  const handlers = mockSetHandler.mock.calls.map((c) => c[0]).filter(Boolean);
  return handlers[handlers.length - 1];
}

describe("@/features/auth/api", () => {
  const body: RegisterRequest = { fullName: "An", email: "an@uni.vn", password: "password1", role: "STUDENT" };

  test("api register posts the body without a token and resolves with nothing", async () => {
    mockRequest.mockResolvedValue({ ignored: true });
    await expect(register(body)).resolves.toBeUndefined();
    expect(mockRequest).toHaveBeenCalledWith("/auth/register", { method: "POST", body, auth: false });
  });

  test("api register passes on a 409 error", async () => {
    const error = new ApiError(409, "Email already exists");
    mockRequest.mockRejectedValue(error);
    await expect(register(body)).rejects.toBe(error);
  });

  test("api login posts the credentials and returns the response", async () => {
    mockRequest.mockResolvedValue(SESSION);
    const credentials = { email: "an@uni.vn", password: "password1" };
    await expect(login(credentials)).resolves.toEqual(SESSION);
    expect(mockRequest).toHaveBeenCalledWith("/auth/login", { method: "POST", body: credentials, auth: false });
  });

  test("api login passes on a 401 error", async () => {
    mockRequest.mockRejectedValue(new ApiError(401, "Wrong credentials"));
    await expect(login({ email: "an@uni.vn", password: "x" })).rejects.toMatchObject({ status: 401 });
  });
});

describe("@/features/auth/components/BrandMark", () => {
  test("BrandMark shows the letter P", async () => {
    await render(<BrandMark />);
    expect(screen.getByText("P")).toBeTruthy();
  });
});

describe("@/features/auth/components/SignOutButton", () => {
  async function pressSignOut() {
    mockGetItem.mockResolvedValue(JSON.stringify(SESSION));
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await render(
      <AuthProvider>
        <SignOutButton testID="out" />
      </AuthProvider>,
    );
    await fireEvent.press(screen.getByTestId("out"));
    return alert;
  }

  test("SignOutButton asks for confirmation and keeps the session until confirmed", async () => {
    const alert = await pressSignOut();
    expect(alert).toHaveBeenCalledWith("Sign out", "Do you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: expect.any(Function) },
    ]);
    expect(mockDeleteItem).not.toHaveBeenCalled();
  });

  test("SignOutButton deletes the session when confirmed", async () => {
    const alert = await pressSignOut();
    const buttons = alert.mock.calls[0][2]!;
    await act(async () => {
      buttons[1].onPress?.();
    });
    expect(mockDeleteItem).toHaveBeenCalledWith(KEY);
    expect(mockSetToken).toHaveBeenLastCalledWith(null);
  });

  test("SignOutButton throws outside AuthProvider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(render(<SignOutButton />)).rejects.toThrow("useAuth must be used inside AuthProvider");
  });
});

describe("@/features/auth/context/AuthContext", () => {
  async function renderAuth() {
    const hook = await renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    return hook;
  }

  test("AuthContext is loading until the stored session has been read", async () => {
    const read = deferred<string | null>();
    mockGetItem.mockReturnValue(read.promise);
    const { result } = await renderHook(() => useAuth(), { wrapper: AuthProvider });
    expect(result.current.loading).toBe(true);
    await act(async () => read.resolve(JSON.stringify(SESSION)));
    expect(result.current.loading).toBe(false);
    expect(result.current.session).toEqual(SESSION);
    expect(mockSetToken).toHaveBeenCalledWith("tok");
  });

  test("AuthContext is signed out when nothing is stored", async () => {
    const { result } = await renderAuth();
    expect(result.current.session).toBeNull();
    expect(result.current.expiredNotice).toBeNull();
    expect(mockSetToken).toHaveBeenCalledWith(null);
  });

  test("AuthContext ignores a session read that finishes after unmount", async () => {
    const read = deferred<string | null>();
    mockGetItem.mockReturnValue(read.promise);
    const { unmount } = await renderHook(() => useAuth(), { wrapper: AuthProvider });
    await unmount();
    await act(async () => read.resolve(JSON.stringify(SESSION)));
    expect(mockSetToken).not.toHaveBeenCalled();
    expect(mockSetHandler).toHaveBeenLastCalledWith(null);
  });

  test("AuthContext signIn trims the email, stores the session and returns it", async () => {
    mockRequest.mockResolvedValue(SESSION);
    const { result } = await renderAuth();
    let returned: Session | undefined;
    await act(async () => {
      returned = await result.current.signIn("  an@uni.vn  ", " password1 ");
    });
    expect(returned).toEqual(SESSION);
    expect(result.current.session).toEqual(SESSION);
    expect(mockRequest.mock.calls[0][1].body).toEqual({ email: "an@uni.vn", password: " password1 " });
    expect(mockSetToken).toHaveBeenLastCalledWith("tok");
    expect(mockSetItem).toHaveBeenCalledWith(KEY, JSON.stringify(SESSION));
  });

  test("AuthContext signIn throws the ApiError and stays signed out", async () => {
    mockRequest.mockRejectedValue(new ApiError(403, "Suspended"));
    const { result } = await renderAuth();
    await act(async () => {
      await expect(result.current.signIn("an@uni.vn", "password1")).rejects.toMatchObject({ status: 403 });
    });
    expect(result.current.session).toBeNull();
    expect(mockSetItem).not.toHaveBeenCalled();
  });

  test("AuthContext signOut clears the token, session and storage", async () => {
    mockGetItem.mockResolvedValue(JSON.stringify(SESSION));
    const { result } = await renderAuth();
    await act(async () => {
      await result.current.signOut();
    });
    expect(result.current.session).toBeNull();
    expect(result.current.expiredNotice).toBeNull();
    expect(mockSetToken).toHaveBeenLastCalledWith(null);
    expect(mockDeleteItem).toHaveBeenCalledWith(KEY);
  });

  test("AuthContext signs out with a notice on a 401 and can clear the notice", async () => {
    mockGetItem.mockResolvedValue(JSON.stringify(SESSION));
    const { result } = await renderAuth();
    await act(async () => unauthorizedHandler()());
    expect(result.current.session).toBeNull();
    expect(result.current.expiredNotice).toBe(EXPIRED);
    expect(mockDeleteItem).toHaveBeenCalledWith(KEY);
    await act(async () => result.current.clearExpiredNotice());
    expect(result.current.expiredNotice).toBeNull();
  });

  test("AuthContext signIn removes the expired notice", async () => {
    mockRequest.mockResolvedValue(SESSION);
    const { result } = await renderAuth();
    await act(async () => unauthorizedHandler()());
    await act(async () => {
      await result.current.signIn("an@uni.vn", "password1");
    });
    expect(result.current.expiredNotice).toBeNull();
  });

  test("AuthContext useAuth throws outside AuthProvider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useAuth())).rejects.toThrow("useAuth must be used inside AuthProvider");
  });
});

describe("@/features/auth/hooks/useRegisterForm", () => {
  async function filledForm() {
    const hook = await renderHook(() => useRegisterForm());
    await act(async () => {
      hook.result.current.setFullName("  An Nguyen  ");
      hook.result.current.setEmail("  an@uni.vn  ");
      hook.result.current.setPassword("password1");
      hook.result.current.setRole("RECRUITER");
    });
    return hook;
  }

  async function submit(result: { current: ReturnType<typeof useRegisterForm> }) {
    await act(async () => {
      await result.current.submit();
    });
  }

  test("useRegisterForm shows local errors and does not call the server", async () => {
    const { result } = await renderHook(() => useRegisterForm());
    await submit(result);
    expect(result.current.errors).toEqual({
      fullName: "Full name is required",
      email: "Email is required",
      password: "Password is required",
      role: "Choose Student or Recruiter",
    });
    expect(result.current.submitting).toBe(false);
    expect(mockRequest).not.toHaveBeenCalled();
  });

  test("useRegisterForm sends trimmed values and goes to sign in", async () => {
    mockRequest.mockResolvedValue(undefined);
    const { result } = await filledForm();
    await submit(result);
    expect(mockRequest.mock.calls[0][1].body).toEqual({
      fullName: "An Nguyen",
      email: "an@uni.vn",
      password: "password1",
      role: "RECRUITER",
    });
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: "/(auth)/sign-in",
      params: { email: "an@uni.vn", registered: "1" },
    });
    // submitting is never reset after success; it relies on the screen being replaced.
    expect(result.current.submitting).toBe(true);
  });

  test("useRegisterForm flags a used email on 409", async () => {
    mockRequest.mockRejectedValue(new ApiError(409, "Email already exists"));
    const { result } = await filledForm();
    await submit(result);
    expect(result.current.message).toBe("Email already exists");
    expect(result.current.emailTaken).toBe(true);
    expect(result.current.errors).toEqual({});
    expect(result.current.submitting).toBe(false);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test("useRegisterForm shows server field errors on 400", async () => {
    mockRequest.mockRejectedValue(new ApiError(400, "Invalid data.", { email: "Bad domain" }));
    const { result } = await filledForm();
    await submit(result);
    expect(result.current.errors).toEqual({ email: "Bad domain" });
    expect(result.current.message).toBe("Invalid data.");
    expect(result.current.emailTaken).toBe(false);
  });

  test("useRegisterForm shows a generic message for an unknown failure", async () => {
    mockRequest.mockRejectedValue("boom");
    const { result } = await filledForm();
    await submit(result);
    expect(result.current.message).toBe("Something went wrong. Please try again.");
    expect(result.current.emailTaken).toBe(false);
  });
});

describe("@/features/auth/hooks/useSignInForm", () => {
  async function renderForm() {
    return renderHook(() => useSignInForm(), { wrapper: AuthProvider });
  }

  async function fillAndSubmit(result: { current: ReturnType<typeof useSignInForm> }) {
    await act(async () => {
      result.current.setEmail("an@uni.vn");
      result.current.setPassword("password1");
    });
    await act(async () => {
      await result.current.submit();
    });
  }

  test("useSignInForm starts empty without params", async () => {
    const { result } = await renderForm();
    expect(result.current.email).toBe("");
    expect(result.current.password).toBe("");
    expect(result.current.registered).toBe(false);
  });

  test("useSignInForm prefills the email after registration", async () => {
    mockParams.mockReturnValue({ email: "an@uni.vn", registered: "1" });
    const { result } = await renderForm();
    expect(result.current.email).toBe("an@uni.vn");
    expect(result.current.registered).toBe(true);
  });

  test("useSignInForm ignores a non-string email and treats any registered text as true", async () => {
    mockParams.mockReturnValue({ email: ["a@b.co"], registered: "0" });
    const { result } = await renderForm();
    expect(result.current.email).toBe("");
    // Possible defect: "0" counts as registered because only truthiness is checked.
    expect(result.current.registered).toBe(true);
  });

  test("useSignInForm shows local errors and does not call the server", async () => {
    const { result } = await renderForm();
    await act(async () => {
      await result.current.submit();
    });
    expect(result.current.errors).toEqual({ email: "Email is required", password: "Password is required" });
    expect(mockRequest).not.toHaveBeenCalled();
  });

  test("useSignInForm signs in and stays submitting", async () => {
    mockRequest.mockResolvedValue(SESSION);
    const { result } = await renderForm();
    await fillAndSubmit(result);
    expect(mockSetItem).toHaveBeenCalledWith(KEY, JSON.stringify(SESSION));
    expect(result.current.message).toBeNull();
    // submitting is not reset on success; the (auth) layout is expected to redirect.
    expect(result.current.submitting).toBe(true);
  });

  test("useSignInForm shows the server message and allows a retry", async () => {
    mockRequest.mockRejectedValue(new ApiError(401, "Wrong email or password"));
    const { result } = await renderForm();
    await fillAndSubmit(result);
    expect(result.current.message).toBe("Wrong email or password");
    expect(result.current.errors).toEqual({});
    expect(result.current.submitting).toBe(false);
  });

  test("useSignInForm clears the expired notice when a valid form is sent", async () => {
    mockRequest.mockRejectedValue(new ApiError(0, "Offline"));
    const { result } = await renderForm();
    await act(async () => unauthorizedHandler()());
    expect(result.current.expiredNotice).toBe(EXPIRED);
    await fillAndSubmit(result);
    expect(result.current.expiredNotice).toBeNull();
    expect(result.current.message).toBe("Offline");
  });
});

describe("@/features/auth/screens/RegisterScreen", () => {
  async function fillScreen() {
    await fireEvent.changeText(screen.getByTestId("register.fullName"), "An Nguyen");
    await fireEvent.changeText(screen.getByTestId("register.email"), "an@uni.vn");
    await fireEvent.changeText(screen.getByTestId("register.password"), "password1");
    await fireEvent.press(screen.getByTestId("register.role.STUDENT"));
  }

  test("RegisterScreen shows the title, hint and sign-in link", async () => {
    await render(<RegisterScreen />);
    expect(screen.getByText("Create an account")).toBeTruthy();
    expect(screen.getByText("Find opportunities or hire student talent.")).toBeTruthy();
    expect(screen.getByText("8 to 72 characters")).toBeTruthy();
    expect(screen.getByTestId("register.signInLink").props.href).toBe("/(auth)/sign-in");
    expect(screen.queryByTestId("register.signInInsteadLink")).toBeNull();
  });

  test("RegisterScreen changes the subtitle for recruiters", async () => {
    await render(<RegisterScreen />);
    await fireEvent.press(screen.getByTestId("register.role.RECRUITER"));
    expect(screen.getByText("Create an account to post jobs and hire students.")).toBeTruthy();
  });

  test("RegisterScreen shows validation errors on an empty submit", async () => {
    await render(<RegisterScreen />);
    await fireEvent.press(screen.getByTestId("register.submitButton"));
    expect(screen.getByText("Full name is required")).toBeTruthy();
    expect(screen.getByText("Choose Student or Recruiter")).toBeTruthy();
    expect(mockRequest).not.toHaveBeenCalled();
  });

  test("RegisterScreen locks the fields while sending", async () => {
    const call = deferred<void>();
    mockRequest.mockReturnValue(call.promise);
    await render(<RegisterScreen />);
    await fillScreen();
    const pressed = fireEvent.press(screen.getByTestId("register.submitButton"));
    await waitFor(() => expect(screen.getByTestId("register.email").props.editable).toBe(false));
    await act(async () => call.resolve());
    await pressed;
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  test("RegisterScreen offers sign in when the email is taken", async () => {
    mockRequest.mockRejectedValue(new ApiError(409, "Email already exists"));
    await render(<RegisterScreen />);
    await fillScreen();
    await fireEvent.press(screen.getByTestId("register.submitButton"));
    expect(screen.getByText("Email already exists")).toBeTruthy();
    expect(screen.getByTestId("register.signInInsteadLink").props.href).toBe("/(auth)/sign-in");
  });
});

describe("@/features/auth/screens/SignInScreen", () => {
  async function renderScreen() {
    await render(
      <AuthProvider>
        <SignInScreen />
      </AuthProvider>,
    );
  }

  test("SignInScreen shows the form and register link without banners", async () => {
    await renderScreen();
    expect(screen.getByText("Welcome back")).toBeTruthy();
    expect(screen.getByTestId("signIn.registerLink").props.href).toBe("/(auth)/register");
    expect(screen.queryByText("Account created. You can sign in now.")).toBeNull();
    expect(screen.queryByText(EXPIRED)).toBeNull();
  });

  test("SignInScreen shows the success and expired banners", async () => {
    mockParams.mockReturnValue({ registered: "1" });
    await renderScreen();
    await act(async () => unauthorizedHandler()());
    expect(screen.getByText("Account created. You can sign in now.")).toBeTruthy();
    expect(screen.getByText(EXPIRED)).toBeTruthy();
  });

  test("SignInScreen shows validation errors", async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId("signIn.email"), "bad");
    await fireEvent.press(screen.getByTestId("signIn.submitButton"));
    expect(screen.getByText("Invalid email")).toBeTruthy();
    expect(screen.getByText("Password is required")).toBeTruthy();
    expect(mockRequest).not.toHaveBeenCalled();
  });

  test("SignInScreen submits from the keyboard and shows the server error", async () => {
    mockRequest.mockRejectedValue(new ApiError(401, "Wrong email or password"));
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId("signIn.email"), "an@uni.vn");
    await fireEvent.changeText(screen.getByTestId("signIn.password"), "password1");
    await fireEvent(screen.getByTestId("signIn.password"), "submitEditing");
    await waitFor(() => expect(screen.getByText("Wrong email or password")).toBeTruthy());
    expect(screen.getByTestId("signIn.password").props.editable).toBe(true);
  });
});

describe("@/features/auth/session", () => {
  test.each(["STUDENT", "RECRUITER", "ADMINISTRATOR"])("session loadSession accepts the role %s", async (role) => {
    mockGetItem.mockResolvedValue(JSON.stringify({ token: "t", userId: "u", role, extra: 1 }));
    await expect(loadSession()).resolves.toEqual({ token: "t", userId: "u", role });
    expect(mockGetItem).toHaveBeenCalledWith(KEY);
  });

  test.each([
    null,
    "",
    "not json",
    "null",
    "{}",
    JSON.stringify({ token: 1, userId: "u", role: "STUDENT" }),
    JSON.stringify({ token: "t", userId: 2, role: "STUDENT" }),
    JSON.stringify({ token: "t", userId: "u", role: "GUEST" }),
  ])("session loadSession returns null for stored value %p", async (raw) => {
    mockGetItem.mockResolvedValue(raw);
    await expect(loadSession()).resolves.toBeNull();
  });

  test("session loadSession accepts empty strings", async () => {
    const empty = { token: "", userId: "", role: "STUDENT" };
    mockGetItem.mockResolvedValue(JSON.stringify(empty));
    // Possible defect: an empty token or user id passes the type check.
    await expect(loadSession()).resolves.toEqual(empty);
  });

  test("session loadSession returns null when storage fails", async () => {
    mockGetItem.mockRejectedValue(new Error("locked"));
    await expect(loadSession()).resolves.toBeNull();
  });

  test("session saveSession writes JSON and swallows storage errors", async () => {
    await saveSession(SESSION);
    expect(mockSetItem).toHaveBeenCalledWith(KEY, JSON.stringify(SESSION));
    mockSetItem.mockRejectedValue(new Error("full"));
    await expect(saveSession(SESSION)).resolves.toBeUndefined();
  });

  test("session clearSession deletes the key and swallows storage errors", async () => {
    await clearSession();
    expect(mockDeleteItem).toHaveBeenCalledWith(KEY);
    mockDeleteItem.mockRejectedValue(new Error("locked"));
    await expect(clearSession()).resolves.toBeUndefined();
  });
});

describe("@/features/auth/types", () => {
  test("types module has no runtime exports", () => {
    expect(Object.keys(jest.requireActual("@/features/auth/types"))).toEqual([]);
  });

  test("types describe the login request and response shapes", () => {
    const req: LoginRequest = { email: "an@uni.vn", password: "password1" };
    const res: LoginResponse = { ...SESSION };
    expect(Object.keys(req)).toEqual(["email", "password"]);
    expect(Object.keys(res)).toEqual(["token", "role", "userId"]);
  });
});

describe("@/features/auth/validation", () => {
  const valid = { fullName: "An", email: "an@uni.vn", password: "password1", role: "STUDENT" as const };

  test("validation signInProblems accepts a valid email with spaces around it", () => {
    expect(signInProblems("  an@uni.vn  ", "x")).toEqual({});
  });

  test("validation signInProblems rejects blank and malformed input", () => {
    expect(signInProblems("   ", "")).toEqual({ email: "Email is required", password: "Password is required" });
    expect(signInProblems("an@uni", "x")).toEqual({ email: "Invalid email" });
  });

  test("validation signInProblems accepts a whitespace-only password", () => {
    // Inconsistent with registerProblems, which rejects it; the server has to refuse it.
    expect(signInProblems("an@uni.vn", "   ")).toEqual({});
  });

  test.each([8, 72])("validation registerProblems accepts a password of %i characters", (length) => {
    expect(registerProblems({ ...valid, password: "a".repeat(length) })).toEqual({});
  });

  test.each([7, 73])("validation registerProblems rejects a password of %i characters", (length) => {
    expect(registerProblems({ ...valid, password: "a".repeat(length) })).toEqual({
      password: "Password must be 8 to 72 characters",
    });
  });

  test("validation registerProblems reports blank fields and a missing role", () => {
    expect(registerProblems({ fullName: "  ", email: " ", password: "        ", role: null })).toEqual({
      fullName: "Full name is required",
      email: "Email is required",
      password: "Password is required",
      role: "Choose Student or Recruiter",
    });
  });
});
