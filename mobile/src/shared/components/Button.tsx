import { ActivityIndicator, Pressable, Text } from "react-native";

import { colors } from "@/shared/theme";

type Variant = "primary" | "secondary" | "danger";

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  /** Shows a spinner and disables the button. */
  loading?: boolean;
  className?: string;
  testID?: string;
};

const box: Record<Variant, string> = {
  primary: "bg-primary border-primary",
  secondary: "bg-primary-container border-primary-container",
  danger: "bg-error-container border-error-container",
};

const label: Record<Variant, string> = {
  primary: "text-white",
  secondary: "text-primary",
  danger: "text-error",
};

export function Button({ title, onPress, variant = "primary", disabled, loading, className = "", testID }: Props) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      onPress={onPress}
      disabled={off}
      className={`min-h-button flex-row items-center justify-center rounded-pill border px-6 py-3 ${box[variant]} ${
        off ? "opacity-50" : ""
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? colors.surface : colors.primary} style={{ marginRight: 8 }} />
      ) : null}
      <Text className={`text-base font-semibold ${label[variant]}`}>{title}</Text>
    </Pressable>
  );
}
