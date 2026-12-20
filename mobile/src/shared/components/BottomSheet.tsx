import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from "react-native";

/** Panel that slides up from the bottom (Figma sheets). Tapping outside or pressing Back closes it. */
export function BottomSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1 justify-end">
        <Pressable accessibilityLabel="Close" className="flex-1 bg-black/40" onPress={onClose} />
        <View className="rounded-t-3xl bg-surface px-screen pb-8 pt-5">
          <Text className="mb-3 text-section text-ink">{title}</Text>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
