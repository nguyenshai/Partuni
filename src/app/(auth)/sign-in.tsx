import { useRouter, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError } from "../../api/errors";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { TextField } from "../../components/TextField";
import { validateEmail, validatePasswordRequired } from "../../lib/validation";

// UC02 Log in
export default function SignInScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { registered } = useLocalSearchParams<{ registered?: string }>();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    const eErr = validateEmail(email);
    const pErr = validatePasswordRequired(password);
    setEmailError(eErr);
    setPasswordError(pErr);
    setFormError(null);
    if (eErr || pErr) return;

    setSubmitting(true);
    try {
      await signIn({ email: email.trim(), password });
      // On success the root layout switches to the role's screens.
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerClassName="px-6 pt-10 pb-8" keyboardShouldPersistTaps="handled">
          <View className="mb-6 h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft">
            <Text className="text-2xl font-bold text-primary">P</Text>
          </View>
          <Text className="text-3xl font-bold text-ink">Welcome back</Text>
          <Text className="mb-8 mt-1 text-base text-muted">Sign in to continue to PartUni.</Text>

          {registered === "1" ? (
            <Text className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-success">
              Account created. Please sign in.
            </Text>
          ) : null}

          <TextField
            label="Email address"
            placeholder="you@example.com"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            error={emailError}
          />
          <TextField
            label="Password"
            placeholder="Enter your password"
            secure
            autoComplete="password"
            value={password}
            onChangeText={setPassword}
            error={passwordError}
          />

          {formError ? <Text className="mb-4 text-sm text-danger">{formError}</Text> : null}

          <Button title="Sign in" onPress={onSubmit} loading={submitting} />

          <View className="mt-6 flex-row justify-center">
            <Text className="text-sm text-muted">New to PartUni? </Text>
            <Pressable onPress={() => router.push("/register")} accessibilityRole="link">
              <Text className="text-sm font-semibold text-primary">Create an account</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
