import { fireEvent, render, screen, act } from "@testing-library/react-native";
import { Keyboard, Platform, StyleSheet, Text, type ViewStyle } from "react-native";

import { subscribeToSlowRequests } from "@/shared/api/client";
import { BottomSheet } from "@/shared/components/BottomSheet";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { HeaderButton } from "@/shared/components/HeaderButton";
import { History } from "@/shared/components/History";
import { Card, InfoRow, Loading, PageTitle, Screen } from "@/shared/components/Screen";
import { ServerWakingBanner } from "@/shared/components/ServerWakingBanner";
import { SlotPicker } from "@/shared/components/SlotPicker";
import * as badge from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { colors } from "@/shared/theme";

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@/shared/api/client", () => ({ subscribeToSlowRequests: jest.fn() }));

const hosts = (pattern: RegExp) => screen.container.queryAll((n) => pattern.test(String(n.type)));

afterEach(() => {
  jest.restoreAllMocks();
});

describe("BottomSheet", () => {
  let subs: { name: string; cb: (event: unknown) => void; remove: jest.Mock }[] = [];

  beforeEach(() => {
    subs = [];
    jest.spyOn(Keyboard, "addListener").mockImplementation((name, cb) => {
      const sub = { name, cb: cb as (event: unknown) => void, remove: jest.fn() };
      subs.push(sub);
      return sub as never;
    });
  });

  const emit = async (name: string, height: number) => {
    await act(async () => {
      subs
        .filter((s) => s.name === name)
        .forEach((s) =>
          s.cb({ duration: 0, easing: "keyboard", endCoordinates: { height, width: 400, screenX: 0, screenY: 500 } }),
        );
    });
  };

  const spacers = (height: number) =>
    screen.container.queryAll((n) => StyleSheet.flatten(n.props.style as ViewStyle)?.height === height);

  const sheet = (visible: boolean, onClose = jest.fn()) => (
    <BottomSheet visible={visible} title="Filters" onClose={onClose}>
      <Text>Sheet body</Text>
    </BottomSheet>
  );

  test("BottomSheet shows the title and children when visible", async () => {
    await render(sheet(true));
    expect(screen.getByText("Filters")).toBeOnTheScreen();
    expect(screen.getByText("Sheet body")).toBeOnTheScreen();
  });

  test("BottomSheet shows nothing when not visible", async () => {
    await render(sheet(false));
    expect(screen.queryByText("Filters")).toBeNull();
    expect(screen.queryByText("Sheet body")).toBeNull();
  });

  test("BottomSheet closes on a backdrop press and on the Back request", async () => {
    const onClose = jest.fn();
    await render(sheet(true, onClose));
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(onClose).toHaveBeenCalledTimes(1);
    await fireEvent(hosts(/Modal/)[0], "requestClose");
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  test("BottomSheet adds keyboard space on Android and removes it when the keyboard hides", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    await render(sheet(true));
    expect(spacers(300)).toHaveLength(0);
    await emit("keyboardDidShow", 300);
    expect(spacers(300)).toHaveLength(1);
    await emit("keyboardDidHide", 0);
    expect(spacers(300)).toHaveLength(0);
  });

  test("BottomSheet removes its keyboard listeners and forgets the height when closed", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    await render(sheet(true));
    await emit("keyboardDidShow", 300);
    await screen.rerender(sheet(false));
    expect(subs.length).toBeGreaterThanOrEqual(2);
    subs.forEach((s) => expect(s.remove).toHaveBeenCalled());
    await screen.rerender(sheet(true));
    expect(spacers(300)).toHaveLength(0);
  });

  test("BottomSheet does not listen for Android keyboard events on iOS", async () => {
    jest.replaceProperty(Platform, "OS", "ios");
    await render(sheet(true));
    expect(subs.map((s) => s.name)).not.toContain("keyboardDidShow");
    expect(subs.map((s) => s.name)).not.toContain("keyboardDidHide");
  });
});

describe("Button", () => {
  test("Button calls onPress when enabled", async () => {
    const onPress = jest.fn();
    await render(<Button title="Save" onPress={onPress} testID="save" />);
    await fireEvent.press(screen.getByTestId("save"));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    expect(hosts(/ActivityIndicator/)).toHaveLength(0);
  });

  test("Button ignores presses when disabled", async () => {
    const onPress = jest.fn();
    await render(<Button title="Save" onPress={onPress} disabled />);
    const button = screen.getByRole("button", { name: "Save" });
    await fireEvent.press(button);
    expect(button).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
  });

  test.each([
    ["primary", colors.surface],
    ["secondary", colors.primary],
    ["danger", colors.primary],
  ] as const)("Button loading %s variant is disabled and shows a spinner", async (variant, color) => {
    const onPress = jest.fn();
    await render(<Button title="Save" onPress={onPress} variant={variant} loading />);
    const button = screen.getByRole("button", { name: "Save" });
    await fireEvent.press(button);
    expect(button).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
    expect(hosts(/ActivityIndicator/)[0].props.color).toBe(color);
  });
});

describe("Choice", () => {
  const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
  ];

  test("Choice marks the selected option and reports the pressed value", async () => {
    const onChange = jest.fn();
    await render(<Choice label="Pick" options={options} value="a" onChange={onChange} testID="pick" fill />);
    expect(screen.getByText("Pick")).toBeOnTheScreen();
    expect(screen.getByTestId("pick.a")).toBeSelected();
    expect(screen.getByTestId("pick.b")).not.toBeSelected();
    await fireEvent.press(screen.getByTestId("pick.b"));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  test("Choice with no value, testID or options error selects nothing", async () => {
    await render(<Choice label="Pick" options={options} value={null} onChange={jest.fn()} error={null} />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(2);
    radios.forEach((r) => {
      expect(r).not.toBeSelected();
      expect(r.props.testID).toBeUndefined();
    });
  });

  test("Choice with an empty option list renders no radios", async () => {
    await render(<Choice label="Pick" options={[]} value={null} onChange={jest.fn()} />);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });

  test("Choice shows the error and ignores presses when disabled", async () => {
    const onChange = jest.fn();
    await render(<Choice label="Pick" options={options} value={null} onChange={onChange} error="Required" disabled />);
    const radio = screen.getByRole("radio", { name: "Alpha" });
    await fireEvent.press(radio);
    expect(radio).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText("Required")).toBeOnTheScreen();
  });
});

describe("ErrorBanner", () => {
  test.each([null, undefined, ""])("ErrorBanner renders nothing for message %p", async (message) => {
    await render(<ErrorBanner message={message} onRetry={jest.fn()} />);
    // With nothing rendered, screen.root is undefined (not null).
    expect(screen.root).toBeUndefined();
  });

  test("ErrorBanner shows the message without a Retry button", async () => {
    await render(<ErrorBanner message="Load failed" />);
    expect(screen.getByText("Load failed")).toBeOnTheScreen();
    expect(screen.queryByText("Retry")).toBeNull();
  });

  test("ErrorBanner retries when Retry is pressed", async () => {
    const onRetry = jest.fn();
    await render(<ErrorBanner message="Load failed" onRetry={onRetry} retryTestID="retry" />);
    await fireEvent.press(screen.getByTestId("retry"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test("ErrorBanner SuccessBanner shows its message", async () => {
    await render(<SuccessBanner message="Saved" />);
    expect(screen.getByText("Saved")).toBeOnTheScreen();
  });

  test.each([null, undefined, ""])("ErrorBanner SuccessBanner renders nothing for %p", async (message) => {
    await render(<SuccessBanner message={message} />);
    expect(screen.root).toBeUndefined();
  });
});

describe("HeaderButton", () => {
  test("HeaderButton shows its title and handles a press", async () => {
    const onPress = jest.fn();
    await render(<HeaderButton title="Edit" onPress={onPress} testID="edit" />);
    expect(screen.getByRole("button", { name: "Edit" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("edit"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("History", () => {
  test("History lists entries in the given order with labels, dates and messages", async () => {
    const tone = jest.spyOn(badge, "stateTone");
    await render(
      <History
        entries={[
          { status: "PENDING", changedAt: "2026-11-30T16:59:00Z", message: null },
          { status: "ACCEPTED", changedAt: "2026-12-01T00:00:00Z", message: "Welcome" },
        ]}
      />,
    );
    expect(screen.getByTestId("application.history")).toBeOnTheScreen();
    expect(screen.getAllByText(/^(Pending|Accepted)$/).map((n) => n.props.children)).toEqual(["Pending", "Accepted"]);
    expect(screen.getByText("30/11/2026 23:59 (UTC+7)")).toBeOnTheScreen();
    expect(screen.getByText("01/12/2026 07:00 (UTC+7)")).toBeOnTheScreen();
    expect(screen.getByText("Welcome")).toBeOnTheScreen();
    expect(tone.mock.calls.map((c) => c[0])).toEqual(["PENDING", "ACCEPTED"]);
  });

  test("History with no entries shows only the heading", async () => {
    await render(<History entries={[]} testID="h" />);
    expect(screen.getByTestId("h")).toBeOnTheScreen();
    expect(hosts(/^Text$/)).toHaveLength(1);
  });

  test("History falls back to the raw status and a dash for an invalid date", async () => {
    await render(<History entries={[{ status: "WITHDRAWN" as never, changedAt: "bad", message: null }]} />);
    expect(screen.getByText("WITHDRAWN")).toBeOnTheScreen();
    expect(screen.getByText("—")).toBeOnTheScreen();
  });

  test("History renders an empty line for an empty message", async () => {
    // Possible defect: only null is skipped, so "" still adds a blank Text (heading, badge, date, message).
    await render(<History entries={[{ status: "REJECTED", changedAt: "2026-12-01T00:00:00Z", message: "" }]} />);
    expect(hosts(/^Text$/)).toHaveLength(4);
  });
});

describe("Screen", () => {
  test("Screen renders children and footer with the top inset", async () => {
    await render(
      <Screen topInset footer={<Text>Footer</Text>}>
        <Text>Content</Text>
      </Screen>,
    );
    expect(screen.getByText("Content")).toBeOnTheScreen();
    expect(screen.getByText("Footer")).toBeOnTheScreen();
    expect(StyleSheet.flatten(screen.root!.props.style as ViewStyle)?.paddingTop).toBe(24);
  });

  test("Screen on Android without footer or inset adds no top padding", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    await render(
      <Screen>
        <Text>Content</Text>
      </Screen>,
    );
    expect(screen.getByText("Content")).toBeOnTheScreen();
    expect(screen.queryByText("Footer")).toBeNull();
    expect(StyleSheet.flatten(screen.root!.props.style as ViewStyle)?.paddingTop).toBeUndefined();
  });

  test("Screen PageTitle shows the title and subtitle", async () => {
    await render(<PageTitle title="Jobs" subtitle="Find work" />);
    expect(screen.getByText("Jobs")).toBeOnTheScreen();
    expect(screen.getByText("Find work")).toBeOnTheScreen();
  });

  test("Screen PageTitle omits an empty subtitle", async () => {
    await render(<PageTitle title="Jobs" subtitle="" />);
    expect(hosts(/^Text$/)).toHaveLength(1);
  });

  test("Screen Loading uses the default label and a primary spinner", async () => {
    await render(<Loading />);
    expect(screen.getByText("Loading…")).toBeOnTheScreen();
    expect(hosts(/ActivityIndicator/)[0].props.color).toBe(colors.primary);
  });

  test("Screen Loading shows a custom label", async () => {
    await render(<Loading label="Please wait" />);
    expect(screen.getByText("Please wait")).toBeOnTheScreen();
  });

  test("Screen Card renders its children and testID", async () => {
    await render(
      <Card testID="card">
        <Text>Inside</Text>
      </Card>,
    );
    expect(screen.getByTestId("card")).toBeOnTheScreen();
    expect(screen.getByText("Inside")).toBeOnTheScreen();
  });

  test("Screen InfoRow shows a selectable value", async () => {
    await render(<InfoRow label="Email" value="a@example.com" selectable />);
    expect(screen.getByText("Email")).toBeOnTheScreen();
    expect(screen.getByText("a@example.com").props.selectable).toBe(true);
  });

  test.each([null, undefined, "", "   "])("Screen InfoRow shows a dash for value %p", async (value) => {
    await render(<InfoRow label="Phone" value={value} />);
    expect(screen.getByText("—")).toBeOnTheScreen();
  });
});

describe("ServerWakingBanner", () => {
  const subscribe = jest.mocked(subscribeToSlowRequests);

  beforeEach(() => subscribe.mockReset());

  test("ServerWakingBanner is hidden until a request is slow, then hides again", async () => {
    await render(<ServerWakingBanner />);
    expect(screen.queryByTestId("server-waking-banner")).toBeNull();
    const listener = subscribe.mock.calls[0][0]!;
    await act(async () => listener(true));
    expect(screen.getByTestId("server-waking-banner").props.accessibilityRole).toBe("alert");
    expect(screen.getByText(/Connecting to the server/)).toBeOnTheScreen();
    await act(async () => listener(false));
    expect(screen.queryByTestId("server-waking-banner")).toBeNull();
  });

  test("ServerWakingBanner unsubscribes on unmount", async () => {
    await render(<ServerWakingBanner />);
    await screen.unmount();
    expect(subscribe).toHaveBeenLastCalledWith(null);
  });
});

describe("SlotPicker", () => {
  test("SlotPicker renders a 7 by 3 grid with the selected cells checked", async () => {
    await render(<SlotPicker label="When" value={["SAT_MORNING"]} onChange={jest.fn()} testID="s" hint="Pick times" />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(21);
    expect(screen.getByTestId("s.SAT_MORNING")).toBeChecked();
    expect(screen.getByTestId("s.SUN_EVENING")).not.toBeChecked();
    expect(screen.getAllByText("✓")).toHaveLength(1);
    expect(screen.getByText("Pick times")).toBeOnTheScreen();
  });

  test("SlotPicker adds a slot in week order", async () => {
    const onChange = jest.fn();
    await render(<SlotPicker label="When" value={["SUN_EVENING"]} onChange={onChange} />);
    await fireEvent.press(screen.getByLabelText("Mon morning"));
    expect(onChange).toHaveBeenCalledWith(["MON_MORNING", "SUN_EVENING"]);
    expect(screen.getByLabelText("Mon morning").props.testID).toBeUndefined();
  });

  test("SlotPicker removes a selected slot", async () => {
    const onChange = jest.fn();
    await render(<SlotPicker label="When" value={["SAT_MORNING"]} onChange={onChange} />);
    await fireEvent.press(screen.getByLabelText("Sat morning"));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  test("SlotPicker drops invalid slots when a cell is toggled", async () => {
    // Unknown values are silently discarded by toggleSlot.
    const onChange = jest.fn();
    await render(<SlotPicker label="When" value={["BAD"]} onChange={onChange} />);
    await fireEvent.press(screen.getByLabelText("Tue afternoon"));
    expect(onChange).toHaveBeenCalledWith(["TUE_AFTERNOON"]);
  });

  test("SlotPicker ignores presses when disabled", async () => {
    const onChange = jest.fn();
    await render(<SlotPicker label="When" value={[]} onChange={onChange} disabled />);
    const cell = screen.getByLabelText("Fri evening");
    await fireEvent.press(cell);
    expect(cell).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("StateBadge", () => {
  test.each(["blue", "green", "gray", "red", "amber"] as const)("StateBadge shows its label with tone %s", async (tone) => {
    await render(<badge.StateBadge label="Hidden" tone={tone} />);
    expect(screen.getByText("Hidden")).toBeOnTheScreen();
  });

  test("StateBadge shows its label with the default tone", async () => {
    await render(<badge.StateBadge label="Expired" />);
    expect(screen.getByText("Expired")).toBeOnTheScreen();
  });

  test.each([
    ["PUBLISHED", "green"],
    ["OPEN", "green"],
    ["ACTIVE", "green"],
    ["ACCEPTED", "green"],
    ["DRAFT", "gray"],
    ["EXPIRED", "gray"],
    ["UNAVAILABLE", "gray"],
    ["CLOSED", "red"],
    ["SUSPENDED", "red"],
    ["REJECTED", "red"],
    ["PENDING", "amber"],
    ["OTHER", "blue"],
    ["", "blue"],
    ["open", "blue"],
  ])("StateBadge stateTone maps %p to %s", (state, tone) => {
    expect(badge.stateTone(state)).toBe(tone);
  });
});

describe("TextField", () => {
  test("TextField shows the label and hint and forwards text changes", async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Name" hint="Full name" testID="name" onChangeText={onChangeText} />);
    const input = screen.getByTestId("name");
    await fireEvent.changeText(input, "An");
    expect(onChangeText).toHaveBeenCalledWith("An");
    expect(input.props.secureTextEntry).toBe(false);
    expect(input.props.placeholderTextColor).toBe(colors.muted);
    expect(screen.getByText("Name")).toBeOnTheScreen();
    expect(screen.getByText("Full name")).toBeOnTheScreen();
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("TextField shows the error instead of the hint", async () => {
    await render(<TextField label="Name" hint="Full name" error="Required" />);
    expect(screen.getByText("Required")).toBeOnTheScreen();
    expect(screen.queryByText("Full name")).toBeNull();
  });

  test("TextField passes multiline to the input", async () => {
    await render(<TextField label="About" testID="about" multiline />);
    expect(screen.getByTestId("about").props.multiline).toBe(true);
  });

  test("TextField password can be shown and hidden again", async () => {
    await render(<TextField label="Password" testID="pw" secureTextEntry />);
    expect(screen.getByTestId("pw").props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByTestId("pw.toggle"));
    expect(screen.getByTestId("pw").props.secureTextEntry).toBe(false);
    expect(screen.getByText("Hide")).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText("Hide password"));
    expect(screen.getByTestId("pw").props.secureTextEntry).toBe(true);
    expect(screen.getByLabelText("Show password")).toBeOnTheScreen();
  });

  test("TextField password toggle has no testID when the input has none", async () => {
    await render(<TextField label="Password" secureTextEntry />);
    expect(screen.getByRole("button", { name: "Show password" }).props.testID).toBeUndefined();
  });
});
