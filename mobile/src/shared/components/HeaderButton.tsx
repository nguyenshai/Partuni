import { Pressable, Text } from "react-native";

/** Text button for the header. */
export function HeaderButton({ title, onPress, testID }: { title: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} hitSlop={8} className="ml-4 px-1 py-1">
      <Text className="text-base font-semibold text-primary">{title}</Text>
    </Pressable>
  );
}
