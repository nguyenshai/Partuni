import {useTestId} from "@/lib/testId";
import { ActivityIndicator, Pressable, Text } from "react-native";

type Variant = "primary" | "secondary" | "danger";

type Props = {
  testID?: string;
  title: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  /** Shows a spinner and disables the button. */
  loading?: boolean;
  className?: string;
};

const box: Record<Variant, string> = {
  primary: "bg-blue-700 border-blue-700",
  secondary: "bg-white border-blue-700",
  danger: "bg-white border-red-600",
};

const label: Record<Variant, string> = {
  primary: "text-white",
  secondary: "text-blue-700",
  danger: "text-red-600",
};

export function Button({ testID, title, onPress, variant = "primary", disabled, loading, className = "" }: Props) {
  const id=useTestId(title);
  const off = disabled || loading;
  return (
    <Pressable testID={testID??id}
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      className={`flex-row items-center justify-center rounded-lg border px-4 py-3 ${box[variant]} ${
        off ? "opacity-50" : ""
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#ffffff" : "#1d4ed8"} style={{ marginRight: 8 }} />
      ) : null}
      <Text className={`text-base font-semibold ${label[variant]}`}>{title}</Text>
    </Pressable>
  );
}
