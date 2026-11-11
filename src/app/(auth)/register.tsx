import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError } from "../../api/errors";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { TextField } from "../../components/TextField";
import { validateEmail, validateFullName, validateNewPassword } from "../../lib/validation";
import type { RegisterRole } from "../../types/auth";

const ROLES: { value: RegisterRole; label: string }[] = [
  { value: "STUDENT", label: "Student" },
  { value: "RECRUITER", label: "Recruiter" },
];

// UC01 Register account
export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  const [role, setRole] = useState<RegisterRole>("STUDENT");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ fullName?: string | null; email?: string | null; password?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    const next = {
      fullName: validateFullName(fullName),
      email: validateEmail(email),
      password: validateNewPassword(password),
    };
    setErrors(next);
    setFormError(null);
    if (next.fullName || next.email || next.password) return;

    setSubmitting(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password, role });
      // Per the UI design: successful registration returns to Sign In.
      router.replace({ pathname: "/sign-in", params: { registered: "1" } });
    } catch (e) {
      if (e instanceof ApiError && e.kind === "conflict") {
        setErrors((prev) => ({ ...prev, email: "This email is already registered." }));
      } else {
        setFormError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      }
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerClassName="px-6 pt-10 pb-8" keyboardShouldPersistTaps="handled">
          <Text className="text-3xl font-bold text-ink">Create an account</Text>
          <Text className="mb-6 mt-1 text-base text-muted">Find opportunities or hire student talent.</Text>

          <Text className="mb-2 text-sm font-medium text-ink">I am joining as</Text>
          <View className="mb-4 flex-row gap-3">
            {ROLES.map((r) => {
              const selected = role === r.value;
              return (
                <Pressable
                  key={r.value}
                  onPress={() => setRole(r.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  className={`h-12 flex-1 items-center justify-center rounded-xl border ${
                    selected ? "border-primary bg-primary-soft" : "border-gray-200 bg-white"
                  }`}
                >
                  <Text className={`text-base ${selected ? "font-semibold text-primary" : "text-ink"}`}>{r.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <TextField
            label="Full name"
            placeholder="Your full name"
            autoCapitalize="words"
            autoComplete="name"
            value={fullName}
            onChangeText={setFullName}
            error={errors.fullName}
          />
          <TextField
            label="Email address"
            placeholder="you@example.com"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
          />
          <TextField
            label="Password"
            placeholder="Create a password"
            secure
            autoComplete="new-password"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
          />

          {formError ? <Text className="mb-4 text-sm text-danger">{formError}</Text> : null}

          <Button title="Create account" onPress={onSubmit} loading={submitting} />

          <View className="mt-6 flex-row justify-center">
            <Text className="text-sm text-muted">Already registered? </Text>
            <Pressable onPress={() => router.replace("/sign-in")} accessibilityRole="link">
              <Text className="text-sm font-semibold text-primary">Sign in</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
