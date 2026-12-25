import { fireEvent, render, screen } from "@testing-library/react-native";
import { Alert } from "react-native";

import { SignOutButton } from "@/features/auth/components/SignOutButton";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useRegisterForm } from "@/features/auth/hooks/useRegisterForm";
import { useSignInForm } from "@/features/auth/hooks/useSignInForm";
import RegisterScreen from "@/features/auth/screens/RegisterScreen";
import SignInScreen from "@/features/auth/screens/SignInScreen";

jest.mock("expo-router", () => require("../../../__tests__/helpers/ui"));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/features/auth/context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("@/features/auth/hooks/useRegisterForm", () => ({ useRegisterForm: jest.fn() }));
jest.mock("@/features/auth/hooks/useSignInForm", () => ({ useSignInForm: jest.fn() }));

const use = (hook: unknown, value: object) => (hook as jest.Mock).mockReturnValue(value);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));

test("register submits, picks a role and offers Sign in for a taken email", async () => {
  const s = { fullName: "", setFullName: jest.fn(), email: "", setEmail: jest.fn(), password: "", setPassword: jest.fn(), role: "RECRUITER", setRole: jest.fn(), errors: {}, message: "Taken", emailTaken: true, submitting: false, submit: jest.fn() };
  use(useRegisterForm, s);
  await render(<RegisterScreen />);
  await press("register.role.STUDENT");
  await press("register.submitButton");
  expect(s.setRole).toHaveBeenCalledWith("STUDENT");
  expect(s.submit).toHaveBeenCalled();
  expect(screen.getByTestId("register.signInInsteadLink")).toBeTruthy();
});

test("sign in shows the notices and submits", async () => {
  const s = { registered: true, expiredNotice: "Expired", email: "", setEmail: jest.fn(), password: "", setPassword: jest.fn(), errors: {}, message: "Wrong password", submitting: false, submit: jest.fn() };
  use(useSignInForm, s);
  await render(<SignInScreen />);
  await press("signIn.submitButton");
  expect(s.submit).toHaveBeenCalled();
  for (const text of ["Account created. You can sign in now.", "Expired", "Wrong password"]) expect(screen.getByText(text)).toBeTruthy();
});

test("sign out asks first", async () => {
  const signOut = jest.fn().mockRejectedValue(new Error("x"));
  use(useAuth, { signOut });
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  await render(<SignOutButton testID="out" />);
  await press("out");
  expect(signOut).not.toHaveBeenCalled();
  alert.mock.calls[0][2]?.[1].onPress?.();
  expect(signOut).toHaveBeenCalled();
});
