import { useState } from "react";
import { Text, View } from "react-native";
import { Link, useLocalSearchParams } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { errorMessage, fieldErrors } from "@/shared/api/client";
import { useAuth } from "@/context/AuthContext";
import { isValidEmail } from "@/shared/lib/validation";

/** UC02 Log in. Server messages: 400 invalid input, 401 wrong credentials, 403 suspended account. */
export default function SignIn() {
  const params = useLocalSearchParams<{ email?: string; registered?: string }>();
  const { signIn, expiredNotice, clearExpiredNotice } = useAuth();
  const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const local: Record<string, string> = {};
    if (!email.trim()) local.email = "Email is required";
    else if (!isValidEmail(email)) local.email = "Invalid email";
    if (!password) local.password = "Password is required";
    setErrors(local);
    setMessage(null);
    if (Object.keys(local).length > 0) return;

    setSubmitting(true);
    clearExpiredNotice();
    try {
      await signIn(email, password);
      // The (auth) layout redirects to the role's home once the session is set.
    } catch (e) {
      setMessage(errorMessage(e));
      setErrors(fieldErrors(e));
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <View className="mb-6 mt-4">
        <Text className="text-3xl font-bold text-blue-700">PartUni</Text>
        <Text className="mt-1 text-base text-slate-600">Part-time jobs and internships for students</Text>
      </View>

      {params.registered ? <SuccessBanner message="Account created. You can sign in now." /> : null}
      <ErrorBanner message={expiredNotice} />
      <ErrorBanner message={message} />

      <TextField
        testID="signIn.email"
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="you@example.com"
        error={errors.email}
        editable={!submitting}
      />
      <TextField
        testID="signIn.password"
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        error={errors.password}
        editable={!submitting}
        onSubmitEditing={submit}
      />

      <Button testID="signIn.submitButton" title="Log in" onPress={submit} loading={submitting} />

      <View className="mt-6 flex-row justify-center">
        <Text className="text-slate-600">No account yet? </Text>
        <Link testID="signIn.registerLink" href="/(auth)/register" className="font-semibold text-blue-700">
          Create one
        </Link>
      </View>
    </Screen>
  );
}
