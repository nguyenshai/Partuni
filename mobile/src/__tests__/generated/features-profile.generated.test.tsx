import { act, fireEvent, render, renderHook, screen, userEvent, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { getProfile, saveProfile } from "@/features/profile/api";
import { useProfile } from "@/features/profile/hooks/useProfile";
import { buildProfileInput, isBlankLink, MAX_LINKS, toProfileForm, type ProfileForm } from "@/features/profile/profileForm";
import ProfileScreen from "@/features/profile/screens/ProfileScreen";
import { ApiError } from "@/shared/api/client";
import { PHONE_MESSAGE } from "@/shared/lib/validation";
import type { StudentProfile } from "@/shared/types/api";

const mockRequest = jest.fn();
const mockUnsubscribe = jest.fn();
const mockNavigation = { addListener: jest.fn((..._args: unknown[]) => mockUnsubscribe), dispatch: jest.fn() };

jest.mock("@/shared/api/client", () => ({
  ...jest.requireActual("@/shared/api/client"),
  request: (...args: unknown[]) => mockRequest(...args),
}));

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    useNavigation: () => mockNavigation,
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const full: StudentProfile = {
  fullName: "An Nguyen",
  contactEmail: "an@example.com",
  phone: "0901234567",
  education: "HCMUT",
  skills: "React",
  experience: "Intern",
  availability: "Weekends",
  portfolioLinks: [{ label: "GitHub", url: "https://github.com/an" }],
  complete: true,
};

const emptyProfile: StudentProfile = {
  fullName: "",
  contactEmail: "",
  phone: null,
  education: null,
  skills: null,
  experience: null,
  availability: null,
  portfolioLinks: [],
  complete: false,
};

const valid: ProfileForm = {
  fullName: "An",
  contactEmail: "an@example.com",
  phone: "",
  education: "",
  skills: "",
  experience: "",
  availability: "",
  links: [],
};

const link = { label: "Site", url: "https://example.com" };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRequest.mockReset();
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

describe("@/features/profile/api", () => {
  test("api getProfile requests /profile and returns the profile", async () => {
    mockRequest.mockResolvedValueOnce(full);
    await expect(getProfile()).resolves.toEqual(full);
    expect(mockRequest).toHaveBeenCalledWith("/profile");
  });

  test("api saveProfile sends a PUT with the body", async () => {
    const { complete: _complete, ...body } = full;
    mockRequest.mockResolvedValueOnce(full);
    await expect(saveProfile(body)).resolves.toEqual(full);
    expect(mockRequest).toHaveBeenCalledWith("/profile", { method: "PUT", body });
  });

  test("api getProfile and saveProfile pass request errors through", async () => {
    const error = new ApiError(400, "Invalid data.", { fullName: "Required" });
    mockRequest.mockRejectedValue(error);
    await expect(getProfile()).rejects.toBe(error);
    await expect(saveProfile(full)).rejects.toBe(error);
  });
});

describe("@/features/profile/profileForm", () => {
  test("profileForm toProfileForm turns nulls and missing links into empty values", () => {
    const profile = { ...emptyProfile, fullName: null, contactEmail: null, portfolioLinks: undefined } as never;
    expect(toProfileForm(profile)).toEqual({ ...valid, fullName: "", contactEmail: "" });
  });

  test("profileForm toProfileForm copies values and only label and url of each link", () => {
    const profile = { ...full, portfolioLinks: [{ ...link, id: "1" }] };
    const { complete: _complete, portfolioLinks: _links, ...text } = full;
    expect(toProfileForm(profile)).toStrictEqual({ ...text, links: [link] });
  });

  test("profileForm isBlankLink is true only when both fields are blank", () => {
    expect(isBlankLink({ label: "  ", url: "" })).toBe(true);
    expect(isBlankLink({ label: "a", url: "" })).toBe(false);
    expect(isBlankLink({ label: "", url: "a" })).toBe(false);
  });

  test("profileForm buildProfileInput trims, normalizes the phone and nulls blank text", () => {
    const result = buildProfileInput({
      ...valid,
      fullName: "  An  ",
      contactEmail: " an@example.com ",
      phone: "+84 (901) 234-567",
      education: "  ",
      skills: " React ",
      links: [{ label: " Site ", url: " HTTPS://example.com " }, { label: " ", url: " " }],
    });
    expect(result.errors).toEqual({});
    expect(result.input).toEqual({
      fullName: "An",
      contactEmail: "an@example.com",
      phone: "+84901234567",
      education: null,
      skills: "React",
      experience: null,
      availability: null,
      portfolioLinks: [{ label: "Site", url: "HTTPS://example.com" }],
    });
    expect(buildProfileInput(valid).input?.phone).toBeNull();
  });

  test("profileForm buildProfileInput requires name and email and rejects a bad phone", () => {
    const result = buildProfileInput({ ...valid, fullName: " ", contactEmail: "bad", phone: "12345" });
    expect(result.input).toBeNull();
    expect(result.errors).toEqual({
      fullName: "Full name is required",
      contactEmail: "Enter a valid email",
      phone: PHONE_MESSAGE,
    });
  });

  test("profileForm buildProfileInput accepts name, email and text at their limits", () => {
    const text = "x".repeat(2000);
    const result = buildProfileInput({
      ...valid,
      fullName: "n".repeat(200),
      contactEmail: `${"a".repeat(248)}@ex.co`,
      education: text,
      skills: text,
      experience: text,
      availability: text,
    });
    expect(result.errors).toEqual({});
    expect(result.input?.contactEmail).toHaveLength(254);
  });

  test("profileForm buildProfileInput rejects values one over their limits", () => {
    const text = "x".repeat(2001);
    const result = buildProfileInput({
      ...valid,
      fullName: "n".repeat(201),
      contactEmail: `${"a".repeat(249)}@ex.co`,
      education: text,
      skills: text,
      experience: text,
      availability: text,
    });
    const tooLong = "At most 2000 characters";
    expect(result.input).toBeNull();
    expect(result.errors).toEqual({
      fullName: "At most 200 characters",
      contactEmail: "Enter a valid email",
      education: tooLong,
      skills: tooLong,
      experience: tooLong,
      availability: tooLong,
    });
  });

  test("profileForm buildProfileInput checks link label and url limits", () => {
    const base = "https://";
    const atLimit = { label: "l".repeat(100), url: base + "u".repeat(2048 - base.length) };
    expect(buildProfileInput({ ...valid, links: [atLimit] }).errors).toEqual({});
    const over = { label: atLimit.label + "l", url: atLimit.url + "u" };
    expect(buildProfileInput({ ...valid, links: [over] }).errors).toEqual({
      "portfolioLinks[0].label": "At most 100 characters",
      "portfolioLinks[0].url": "At most 2048 characters",
    });
  });

  test("profileForm buildProfileInput keys link errors by the row index, blank rows included", () => {
    const links = [{ label: "", url: "" }, { label: "", url: "https://a.b" }, { label: "FTP", url: "ftp://a.b" }];
    expect(buildProfileInput({ ...valid, links }).errors).toEqual({
      "portfolioLinks[1].label": "Label is required",
      "portfolioLinks[2].url": "Enter an http:// or https:// link",
    });
  });

  test("profileForm buildProfileInput accepts a link that is only a scheme", () => {
    // Likely defect: "https://" has no host, yet only the prefix is checked.
    const result = buildProfileInput({ ...valid, links: [{ label: "Empty", url: "https://" }] });
    expect(result.errors).toEqual({});
  });

  test("profileForm buildProfileInput allows MAX_LINKS links and rejects one more", () => {
    const links = Array.from({ length: MAX_LINKS }, () => link);
    expect(MAX_LINKS).toBe(10);
    expect(buildProfileInput({ ...valid, links: [...links, { label: "", url: "" }] }).errors).toEqual({});
    const result = buildProfileInput({ ...valid, links: [...links, link] });
    expect(result.input).toBeNull();
    expect(result.errors).toEqual({ portfolioLinks: "At most 10 links" });
  });
});

describe("@/features/profile/hooks/useProfile", () => {
  async function load(profile: StudentProfile = full) {
    mockRequest.mockResolvedValueOnce(profile);
    const hook = await renderHook(() => useProfile());
    await waitFor(() => expect(hook.result.current.filled).toBe(true));
    return hook;
  }

  test("useProfile fills the form from the loaded profile without guarding navigation", async () => {
    const { result } = await load();
    expect(result.current.form).toEqual(toProfileForm(full));
    expect(result.current.complete).toBe(true);
    expect(result.current.saving).toBe(false);
    expect(mockNavigation.addListener).not.toHaveBeenCalled();
  });

  test("useProfile stays unfilled when loading fails", async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(503, "Down"));
    const { result } = await renderHook(() => useProfile());
    await waitFor(() => expect(result.current.profile.error).toBe("Down"));
    expect(result.current.filled).toBe(false);
    expect(result.current.form.fullName).toBe("");
  });

  test("useProfile keeps the user's edits on reload", async () => {
    const { result } = await load();
    await act(() => result.current.set("fullName")("Edited"));
    mockRequest.mockResolvedValueOnce({ ...full, fullName: "Server" });
    await act(() => result.current.profile.reload());
    await waitFor(() => expect(result.current.profile.data?.fullName).toBe("Server"));
    expect(result.current.form.fullName).toBe("Edited");
  });

  test("useProfile adds, edits and removes link rows", async () => {
    const { result } = await load();
    await act(() => result.current.addLink());
    expect(result.current.form.links[1]).toEqual({ label: "", url: "" });
    await act(() => result.current.setLink(1, "label")("Blog"));
    await act(() => result.current.setLink(1, "url")("https://blog.dev"));
    expect(result.current.form.links[1]).toEqual({ label: "Blog", url: "https://blog.dev" });
    await act(() => result.current.removeLink(0));
    expect(result.current.form.links).toEqual([{ label: "Blog", url: "https://blog.dev" }]);
  });

  test("useProfile asks before leaving with unsaved edits and dispatches on Discard", async () => {
    const { result } = await load();
    await act(() => result.current.set("skills")("Jest"));
    expect(mockNavigation.addListener).toHaveBeenCalledWith("beforeRemove", expect.any(Function));
    const listener = mockNavigation.addListener.mock.calls[0][1] as (e: unknown) => void;
    const event = { preventDefault: jest.fn(), data: { action: { type: "GO_BACK" } } };
    listener(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith("Discard changes?", "You have unsaved changes to your profile.", expect.any(Array));
    const buttons = jest.mocked(Alert.alert).mock.calls[0][2]!;
    expect(buttons[0]).toEqual({ text: "Keep editing", style: "cancel" });
    expect(mockNavigation.dispatch).not.toHaveBeenCalled();
    buttons[1].onPress?.();
    expect(mockNavigation.dispatch).toHaveBeenCalledWith({ type: "GO_BACK" });
  });

  test("useProfile removes the leave guard when the edit is reverted", async () => {
    const { result } = await load();
    await act(() => result.current.set("skills")("Jest"));
    expect(mockUnsubscribe).not.toHaveBeenCalled();
    await act(() => result.current.set("skills")("React"));
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  });

  test("useProfile save drops blank rows, stores the server values and clears the guard", async () => {
    const { result } = await load();
    await act(() => result.current.set("fullName")("  Binh  "));
    await act(() => result.current.addLink());
    mockRequest.mockResolvedValueOnce({ ...full, fullName: "Binh", complete: false });
    await act(() => result.current.save());
    expect(mockRequest).toHaveBeenLastCalledWith("/profile", {
      method: "PUT",
      body: expect.objectContaining({ fullName: "Binh", portfolioLinks: full.portfolioLinks }),
    });
    expect(result.current.form.fullName).toBe("Binh");
    expect(result.current.form.links).toHaveLength(1);
    expect(result.current.complete).toBe(false);
    expect(result.current.success).toBe("Profile saved.");
    expect(result.current.saving).toBe(false);
    expect(mockUnsubscribe).toHaveBeenCalled();
  });

  test("useProfile save with invalid input sets errors and sends nothing", async () => {
    const { result } = await load(emptyProfile);
    await act(() => result.current.save());
    expect(result.current.errors).toEqual({ fullName: "Full name is required", contactEmail: "Enter a valid email" });
    expect(result.current.success).toBeNull();
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  test("useProfile removeLink clears every error, including errors of other fields", async () => {
    const { result } = await load();
    await act(() => result.current.set("fullName")(""));
    await act(() => result.current.save());
    expect(result.current.errors).toEqual({ fullName: "Full name is required" });
    // Possible defect: the name error has no row number but is cleared as well.
    await act(() => result.current.removeLink(0));
    expect(result.current.errors).toEqual({});
  });

  test("useProfile failed save keeps the input and shows the server errors", async () => {
    const { result } = await load();
    await act(() => result.current.set("fullName")("Binh"));
    mockRequest.mockRejectedValueOnce(new ApiError(400, "Invalid data.", { fullName: "Not allowed" }));
    await act(() => result.current.save());
    expect(result.current.form.fullName).toBe("Binh");
    expect(result.current.message).toBe("Invalid data.");
    expect(result.current.errors).toEqual({ fullName: "Not allowed" });
    expect(result.current.success).toBeNull();
    expect(result.current.saving).toBe(false);
  });

  test("useProfile failed save with an unknown value shows the generic message", async () => {
    const { result } = await load();
    mockRequest.mockRejectedValueOnce("boom");
    await act(() => result.current.save());
    expect(result.current.message).toBe("Something went wrong. Please try again.");
    expect(result.current.errors).toEqual({});
  });

  test("useProfile turns the guard off while saving and overwrites edits made meanwhile", async () => {
    const { result } = await load();
    await act(() => result.current.set("fullName")("Binh"));
    const response = deferred<StudentProfile>();
    mockRequest.mockReturnValueOnce(response.promise);
    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.save();
    });
    expect(result.current.saving).toBe(true);
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
    await act(() => result.current.set("fullName")("Typed during save"));
    await act(async () => {
      response.resolve({ ...full, fullName: "Binh" });
      await pending;
    });
    // Likely defect: text typed while the save was running is lost without warning.
    expect(result.current.form.fullName).toBe("Binh");
    expect(result.current.saving).toBe(false);
  });
});

describe("@/features/profile/screens/ProfileScreen", () => {
  async function open(profile: StudentProfile = full) {
    mockRequest.mockResolvedValueOnce(profile);
    await render(<ProfileScreen />);
    await waitFor(() => expect(screen.getByText("My Profile")).toBeTruthy());
  }

  test("ProfileScreen shows a spinner during the first load", async () => {
    mockRequest.mockReturnValueOnce(new Promise(() => {}));
    await render(<ProfileScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    expect(screen.queryByText("My Profile")).toBeNull();
  });

  test("ProfileScreen shows the load error and recovers on Retry", async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(0, "Cannot reach the server."));
    await render(<ProfileScreen />);
    await waitFor(() => expect(screen.getByText("Cannot reach the server.")).toBeTruthy());
    mockRequest.mockResolvedValueOnce(full);
    await fireEvent.press(screen.getByTestId("profile.retryButton"));
    await waitFor(() => expect(screen.getByText("My Profile")).toBeTruthy());
    expect(screen.queryByText("Cannot reach the server.")).toBeNull();
  });

  test("ProfileScreen shows the loaded values and the complete badge", async () => {
    await open();
    expect(screen.getByText("Profile complete")).toBeTruthy();
    expect(screen.getByTestId("profile.fullName").props.value).toBe("An Nguyen");
    expect(screen.getByTestId("profile.contactEmail").props.value).toBe("an@example.com");
    expect(screen.getByTestId("profile.linkUrl.0").props.value).toBe("https://github.com/an");
  });

  test("ProfileScreen shows the incomplete badge and validation errors", async () => {
    await open(emptyProfile);
    expect(screen.getByText("Profile incomplete")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("profile.phone"), "123");
    await fireEvent.press(screen.getByTestId("profile.saveButton"));
    expect(screen.getByText("Full name is required")).toBeTruthy();
    expect(screen.getByText("Enter a valid email")).toBeTruthy();
    expect(screen.getByText(PHONE_MESSAGE)).toBeTruthy();
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  test("ProfileScreen adds a link, shows its errors and removes it", async () => {
    await open(emptyProfile);
    await fireEvent.press(screen.getByTestId("profile.addLink"));
    await fireEvent.changeText(screen.getByTestId("profile.linkUrl.0"), "example.com");
    await fireEvent.press(screen.getByTestId("profile.saveButton"));
    expect(screen.getByText("Label is required")).toBeTruthy();
    expect(screen.getByText("Enter an http:// or https:// link")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("profile.removeLink.0"));
    expect(screen.queryByTestId("profile.linkUrl.0")).toBeNull();
  });

  test("ProfileScreen disables Add link at the limit", async () => {
    await open({ ...full, portfolioLinks: Array.from({ length: MAX_LINKS }, () => link) });
    expect(screen.getByTestId("profile.addLink")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("profile.addLink"));
    expect(screen.queryByTestId(`profile.linkLabel.${MAX_LINKS}`)).toBeNull();
  });

  test("ProfileScreen shows the too many links error", async () => {
    await open({ ...full, portfolioLinks: Array.from({ length: MAX_LINKS + 1 }, () => link) });
    await fireEvent.press(screen.getByTestId("profile.saveButton"));
    expect(screen.getByText("At most 10 links")).toBeTruthy();
  });

  test("ProfileScreen disables Save while saving and then shows success", async () => {
    await open();
    const response = deferred<StudentProfile>();
    mockRequest.mockReturnValueOnce(response.promise);
    // fireEvent.press waits for the promise returned by save, which stays pending here; userEvent does not.
    const user = userEvent.setup();
    await user.press(screen.getByTestId("profile.saveButton"));
    await waitFor(() => expect(screen.getByTestId("profile.saveButton")).toBeDisabled());
    await act(async () => {
      response.resolve(full);
    });
    await waitFor(() => expect(screen.getByText("Profile saved.")).toBeTruthy());
    expect(screen.getByTestId("profile.saveButton")).not.toBeDisabled();
  });

  test("ProfileScreen shows the server message and field errors after a failed save", async () => {
    await open();
    mockRequest.mockRejectedValueOnce(new ApiError(400, "Invalid data.", { skills: "Too many skills" }));
    await fireEvent.press(screen.getByTestId("profile.saveButton"));
    await waitFor(() => expect(screen.getByText("Invalid data.")).toBeTruthy());
    expect(screen.getByText("Too many skills")).toBeTruthy();
    expect(screen.queryByText("Profile saved.")).toBeNull();
  });
});
