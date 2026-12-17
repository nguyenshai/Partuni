import { Alert } from "react-native";
import { useAuth } from "@/features/auth/context/AuthContext";
import { HeaderButton } from "@/shared/components/HeaderButton";

/** Asks for confirmation, then deletes the session on the device (D4). */
export function SignOutButton({ testID }: { testID?: string } = {}) {
  const { signOut } = useAuth();
  return (
    <HeaderButton
      title="Sign out"
      testID={testID}
      onPress={() =>
        Alert.alert("Sign out", "Do you want to sign out?", [
          { text: "Cancel", style: "cancel" },
          { text: "Sign out", style: "destructive", onPress: () => signOut().catch(() => {}) },
        ])
      }
    />
  );
}
