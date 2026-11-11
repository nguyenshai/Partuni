import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../auth/AuthContext";
import { Button } from "./Button";

interface Props {
  title: string;
  subtitle: string;
  showSignOut?: boolean;
}

/** Temporary screen for features that are not built yet. */
export function PlaceholderScreen({ title, subtitle, showSignOut = false }: Props) {
  const { session, signOut } = useAuth();

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="flex-1 px-6 pt-6">
        <Text className="text-2xl font-bold text-ink">{title}</Text>
        <Text className="mt-2 text-base text-muted">{subtitle}</Text>
        {showSignOut ? (
          <View className="mt-8">
            <Text className="mb-3 text-sm text-muted">Signed in as {session?.role}</Text>
            <Button
              title="Sign out"
              variant="secondary"
              onPress={() => {
                void signOut();
              }}
            />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
