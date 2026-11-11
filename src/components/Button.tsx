import { ActivityIndicator, Pressable, Text } from "react-native";

interface Props {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}

export function Button({ title, onPress, loading = false, disabled = false, variant = "primary" }: Props) {
  const inactive = disabled || loading;
  const bg = variant === "primary" ? "bg-primary" : "bg-primary-soft";
  const fg = variant === "primary" ? "text-white" : "text-primary";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      className={`h-12 items-center justify-center rounded-full px-6 ${bg} ${inactive ? "opacity-60" : ""}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#FFFFFF" : "#2358A6"} />
      ) : (
        <Text className={`text-base font-semibold ${fg}`}>{title}</Text>
      )}
    </Pressable>
  );
}
