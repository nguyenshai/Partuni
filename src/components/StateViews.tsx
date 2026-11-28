import { ActivityIndicator, Text, View } from "react-native";
import { Button } from "./Button";

/**
 * The three states every data screen needs: loading, error, empty.
 * Use these instead of writing new ones for each screen.
 */

export function LoadingView({ message = "Loading…" }: { message?: string }) {
  return (
    <View className="flex-1 items-center justify-center px-6">
      <ActivityIndicator color="#2358A6" />
      <Text className="mt-3 text-sm text-muted">{message}</Text>
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View className="flex-1 items-center justify-center px-6">
      <Text className="mb-4 text-center text-base text-danger">{message}</Text>
      <Button title="Try again" variant="secondary" onPress={onRetry} />
    </View>
  );
}

interface EmptyProps {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyView({ title, message, actionLabel, onAction }: EmptyProps) {
  return (
    <View className="flex-1 items-center justify-center px-6">
      <Text className="text-center text-lg font-semibold text-ink">{title}</Text>
      {message ? <Text className="mt-1 text-center text-sm text-muted">{message}</Text> : null}
      {actionLabel && onAction ? (
        <View className="mt-4">
          <Button title={actionLabel} variant="secondary" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}