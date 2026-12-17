import * as SecureStore from "expo-secure-store";
import { loadSession } from "@/features/auth/session";
import { homeFor } from "@/shared/lib/routes";

jest.mock("expo-secure-store");
const getItem = SecureStore.getItemAsync as jest.MockedFunction<typeof SecureStore.getItemAsync>;

test("loadSession_administrator_loadsUnchanged", async () => {
  const stored = { token: "t", role: "ADMINISTRATOR", userId: "u" };
  getItem.mockResolvedValue(JSON.stringify(stored));
  expect(await loadSession()).toEqual(stored);
});

test("loadSession_unknownRole_null", async () => {
  getItem.mockResolvedValue(JSON.stringify({ token: "t", role: "GUEST", userId: "u" }));
  expect(await loadSession()).toBeNull();
});

test("homeFor_administrator_usersScreen", () => {
  expect(homeFor("ADMINISTRATOR")).toBe("/(admin)/users");
});

test("loadSession_storedBeforeTheMove_stillSignedIn", async () => {
  const stored = { token: "t", role: "STUDENT", userId: "u" };
  getItem.mockImplementation(async (key) => (key === "partuni.session" ? JSON.stringify(stored) : null));
  expect(await loadSession()).toEqual(stored);
});
