import {useTestId} from "@/lib/testId";
import { Alert, Pressable, Text } from "react-native";
import { useAuth } from "@/context/AuthContext";

/** White text button for the blue header. */
export function HeaderButton({ title, onPress }: { title: string; onPress: () => void }) {
  const id=useTestId(title);
  return (
    <Pressable testID={id} accessibilityRole="button" onPress={onPress} hitSlop={8} className="ml-4 px-1 py-1">
      <Text className="text-base font-semibold text-white">{title}</Text>
    </Pressable>
  );
}

/** Asks for confirmation, then deletes the session on the device (D4). */
export function SignOutButton() {
  const { signOut } = useAuth();
  return (
    <HeaderButton
      title="Sign out"
      onPress={() =>
        Alert.alert("Sign out", "Do you want to sign out?", [
          { text: "Cancel", style: "cancel" },
          { text: "Sign out", style: "destructive", onPress: () => signOut().catch(() => {}) },
        ])
      }
    />
  );
}
