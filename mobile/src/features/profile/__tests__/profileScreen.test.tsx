import { fireEvent, render, screen } from "@testing-library/react-native";

import { useProfile } from "@/features/profile/hooks/useProfile";
import ProfileScreen from "@/features/profile/screens/ProfileScreen";

jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/features/profile/hooks/useProfile", () => ({ useProfile: jest.fn() }));

const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const form = { fullName: "An", contactEmail: "", phone: "", education: "", skills: "", experience: "", availability: "", links: [{ label: "Git", url: "https://x.y" }] };
const state = (over: object = {}) => ({
  profile: { error: null, reload: jest.fn() }, form, complete: false, filled: true, errors: { portfolioLinks: "Too many" }, message: null, success: null,
  saving: false, set: jest.fn(() => jest.fn()), setLink: jest.fn(() => jest.fn()), addLink: jest.fn(), removeLink: jest.fn(), save: jest.fn(), ...over,
});
const show = async (s: object) => {
  (useProfile as jest.Mock).mockReturnValue(s);
  await render(<ProfileScreen />);
};

test("adds, removes and saves", async () => {
  const s = state();
  await show(s);
  await press("profile.addLink");
  await press("profile.removeLink.0");
  await press("profile.saveButton");
  expect(s.addLink).toHaveBeenCalled();
  expect(s.removeLink).toHaveBeenCalledWith(0);
  expect(s.save).toHaveBeenCalled();
  expect(screen.getByText("Too many")).toBeTruthy();
});

test("loading and failed loads", async () => {
  await show(state({ filled: false }));
  expect(screen.getByText("Loading…")).toBeTruthy();
  await show(state({ filled: false, profile: { error: "Down", reload: jest.fn() } }));
  expect(screen.getByTestId("profile.retryButton")).toBeTruthy();
});
