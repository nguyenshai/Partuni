import { useState } from "react";
import { Pressable, Text, TextInput, View, type TextInputProps } from "react-native";

import { colors } from "@/shared/theme";

type Props = Omit<TextInputProps, "className"> & {
  label: string;
  /** Error shown under the input (client check or server `fields[name]`). */
  error?: string | null;
  hint?: string;
};

export function TextField({ label, error, hint, multiline, secureTextEntry, ...input }: Props) {
  // A password field gets a Show / Hide switch (Figma has an eye icon; text is used until an icon package is installed).
  const [hidden, setHidden] = useState(true);
  const isPassword = !!secureTextEntry;
  const border = error ? "border-error" : "border-outline";
  const box = `rounded-xl border bg-surface px-4 py-3 text-base text-ink ${multiline ? "min-h-24" : "min-h-field"} ${border}`;
  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm font-medium text-ink">{label}</Text>
      <View>
        <TextInput
          placeholderTextColor={colors.muted}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          secureTextEntry={isPassword && hidden}
          className={`${box} ${isPassword ? "pr-20" : ""}`}
          {...input}
        />
        {isPassword ? (
          <Pressable
            testID={input.testID ? `${input.testID}.toggle` : undefined}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
            onPress={() => setHidden((v) => !v)}
            hitSlop={8}
            className="absolute bottom-0 right-4 top-0 justify-center"
          >
            <Text className="text-sm font-semibold text-primary">{hidden ? "Show" : "Hide"}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text className="mt-1 text-sm text-error">{error}</Text>
      ) : hint ? (
        <Text className="mt-1 text-xs text-muted">{hint}</Text>
      ) : null}
    </View>
  );
}
