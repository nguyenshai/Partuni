import { Pressable, Text, View } from "react-native";

interface Props {
  label: string;
  selected?: boolean;
  /** Without onPress the chip is only a label (for example a skill tag). */
  onPress?: () => void;
}

export function Chip({ label, selected = false, onPress }: Props) {
  const box = `rounded-full border px-3 py-1 ${selected ? "border-primary bg-primary-soft" : "border-gray-200 bg-white"}`;
  const text = `text-sm ${selected ? "font-semibold text-primary" : "text-ink"}`;

  if (!onPress) {
    return (
      <View className={box}>
        <Text className={text}>{label}</Text>
      </View>
    );
  }

  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} className={box}>
      <Text className={text}>{label}</Text>
    </Pressable>
  );
}