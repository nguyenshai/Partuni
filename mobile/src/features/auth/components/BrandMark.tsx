import { Text, View } from "react-native";

/** The rounded "P" tile above the auth titles (Figma 03 — Authentication). */
export function BrandMark() {
  return (
    <View className="mb-6 h-14 w-14 items-center justify-center rounded-2xl bg-primary-container">
      <Text className="text-2xl font-bold text-primary">P</Text>
    </View>
  );
}
