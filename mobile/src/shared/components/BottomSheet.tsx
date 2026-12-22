import { useEffect, useState, type ReactNode } from "react";
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from "react-native";

/**
 * Height of the on-screen keyboard on Android, 0 when it is hidden.
 * The sheet's Modal is edge-to-edge (translucent bars), and in that mode Android does not shrink the
 * window when the keyboard opens, so KeyboardAvoidingView never sees a change and the sheet stays
 * under the keyboard. iOS keeps using KeyboardAvoidingView.
 */
function useAndroidKeyboardHeight(active: boolean): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "android" || !active) {
      setHeight(0);
      return;
    }
    const show = Keyboard.addListener("keyboardDidShow", (event) => setHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener("keyboardDidHide", () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [active]);
  return height;
}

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
  const keyboardHeight = useAndroidKeyboardHeight(visible);
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView enabled={Platform.OS === "ios"} behavior="padding" className="flex-1 justify-end">
        <Pressable accessibilityLabel="Close" className="flex-1 bg-black/40" onPress={onClose} />
        <View className="rounded-t-3xl bg-surface px-screen pb-8 pt-5">
          <Text className="mb-3 text-section text-ink">{title}</Text>
          {children}
          {keyboardHeight > 0 ? <View style={{ height: keyboardHeight }} /> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
