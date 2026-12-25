import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Keyboard, Platform, Text } from "react-native";

import { BottomSheet } from "@/shared/components/BottomSheet";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { HeaderButton } from "@/shared/components/HeaderButton";
import { History } from "@/shared/components/History";
import { InfoRow, Loading, PageTitle, Screen } from "@/shared/components/Screen";
import { ServerWakingBanner } from "@/shared/components/ServerWakingBanner";
import { SlotPicker } from "@/shared/components/SlotPicker";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { subscribeToSlowRequests } from "@/shared/api/client";

jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/shared/api/client", () => ({ subscribeToSlowRequests: jest.fn() }));

test("Button calls onPress, and ignores presses while loading", async () => {
  const onPress = jest.fn();
  await render(<><Button title="Go" onPress={onPress} /><Button title="Busy" onPress={onPress} loading variant="danger" /></>);
  await fireEvent.press(screen.getByText("Go"));
  await fireEvent.press(screen.getByText("Busy"));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("TextField shows the error instead of the hint and toggles a password", async () => {
  await render(<><TextField testID="pw" label="Password" secureTextEntry value="x" hint="hint" /><TextField label="Name" error="Required" hint="unused" /></>);
  expect(screen.getByText("Required")).toBeTruthy();
  expect(screen.queryByText("unused")).toBeNull();
  expect(screen.getByTestId("pw").props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByTestId("pw.toggle"));
  expect(screen.getByTestId("pw").props.secureTextEntry).toBe(false);
});

test("banners render nothing without a message; Retry calls back", async () => {
  const onRetry = jest.fn();
  await render(<><ErrorBanner message={null} /><SuccessBanner message={undefined} /><ErrorBanner message="Broke" onRetry={onRetry} /><SuccessBanner message="Saved" /></>);
  await fireEvent.press(screen.getByText("Retry"));
  expect(onRetry).toHaveBeenCalled();
  expect(screen.getByText("Saved")).toBeTruthy();
});

test("Choice and SlotPicker report the picked value", async () => {
  const onChoice = jest.fn();
  const onSlots = jest.fn();
  await render(
    <>
      <Choice testID="c" label="Pick" value="a" error="Bad" onChange={onChoice} options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />
      <SlotPicker testID="s" label="Times" hint="Pick some" value={["SAT_MORNING"]} onChange={onSlots} />
    </>,
  );
  await fireEvent.press(screen.getByTestId("c.b"));
  expect(onChoice).toHaveBeenCalledWith("b");
  await fireEvent.press(screen.getByTestId("s.SAT_MORNING"));
  expect(onSlots).toHaveBeenCalledWith([]);
});

test("BottomSheet follows the Android keyboard and closes from the backdrop", async () => {
  const listeners: Record<string, (e?: unknown) => void> = {};
  const os = Platform.OS;
  Platform.OS = "android";
  const spy = jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, cb: () => void) => {
    listeners[name] = cb;
    return { remove: jest.fn() };
  }) as never);
  const onClose = jest.fn();
  await render(<BottomSheet visible title="Sheet" onClose={onClose}><Text>body</Text></BottomSheet>);
  await act(async () => listeners.keyboardDidShow({ endCoordinates: { height: 300 } }));
  await act(async () => listeners.keyboardDidHide());
  await fireEvent.press(screen.getByLabelText("Close"));
  expect(onClose).toHaveBeenCalled();
  spy.mockRestore();
  Platform.OS = os;
});

test("ServerWakingBanner appears only while a request is slow", async () => {
  await render(<ServerWakingBanner />);
  expect(screen.queryByTestId("server-waking-banner")).toBeNull();
  const notify = jest.mocked(subscribeToSlowRequests).mock.calls[0][0] as (waiting: boolean) => void;
  await act(async () => notify(true));
  expect(screen.getByTestId("server-waking-banner")).toBeTruthy();
});

test("layout pieces and history", async () => {
  await render(
    <Screen topInset footer={<HeaderButton title="Foot" onPress={() => {}} />}>
      <PageTitle title="T" subtitle="S" />
      <Loading />
      <InfoRow label="Empty" value="  " />
      <StateBadge label="Default" />
      <History entries={[{ status: "PENDING", changedAt: "2026-12-01T00:00:00Z", message: null }, { status: "ACCEPTED", changedAt: "2026-12-02T00:00:00Z", message: "Welcome" }]} />
    </Screen>,
  );
  expect(screen.getByText("—")).toBeTruthy();
  expect(screen.getByText("Welcome")).toBeTruthy();
});

test.each([
  ["PUBLISHED", "green"], ["DRAFT", "gray"], ["CLOSED", "red"], ["PENDING", "amber"],
  ["ACCEPTED", "green"], ["REJECTED", "red"], ["OTHER", "blue"],
])("stateTone(%s) is %s", (state, tone) => expect(stateTone(state)).toBe(tone));
