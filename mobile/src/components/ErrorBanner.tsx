import {useTestId} from "@/lib/testId";
import { Pressable, Text, View } from "react-native";

type Props = {
  message: string | null | undefined;
  /** When given, a Retry button is shown (failed loads). */
  onRetry?: () => void;
};

/** Red box with the server message. A failed load shows this, never an empty list. */
export function ErrorBanner({ message, onRetry }: Props) {
  const id=useTestId("retry");
  if (!message) return null;
  return (
    <View className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3">
      <Text className="text-sm text-red-700">{message}</Text>
      {onRetry ? (
        <Pressable testID={id} accessibilityRole="button" onPress={onRetry} className="mt-2 self-start rounded-md bg-red-600 px-3 py-1.5">
          <Text className="text-sm font-semibold text-white">Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Green box for a short success message. */
export function SuccessBanner({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <View className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3">
      <Text className="text-sm text-green-800">{message}</Text>
    </View>
  );
}
