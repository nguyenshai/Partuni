import { Pressable, Text } from "react-native";

/** White text button for the blue header. */
export function HeaderButton({ title, onPress, testID }: { title: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} hitSlop={8} className="ml-4 px-1 py-1">
      <Text className="text-base font-semibold text-white">{title}</Text>
    </Pressable>
  );
}
