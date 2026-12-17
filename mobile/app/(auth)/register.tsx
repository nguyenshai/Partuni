import { useState } from "react";
import { Text, View } from "react-native";
import { Link, router, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { register } from "@/api/auth";
import type { Role } from "@/types/api";
import { isValidEmail, passwordProblem } from "@/shared/lib/validation";

/** UC01 Register account. 400 shows field errors, 409 means the email is already used. */
export default function Register() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const local: Record<string, string> = {};
    if (!fullName.trim()) local.fullName = "Full name is required";
    if (!email.trim()) local.email = "Email is required";
    else if (!isValidEmail(email)) local.email = "Invalid email";
    const pw = passwordProblem(password);
    if (pw) local.password = pw;
    if (!role) local.role = "Choose Student or Recruiter";
    setErrors(local);
    setMessage(null);
    setEmailTaken(false);
    if (Object.keys(local).length > 0 || !role) return;

    setSubmitting(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password, role });
      router.replace({
        pathname: "/(auth)/sign-in",
        params: { email: email.trim(), registered: "1" },
      } as Href);
    } catch (e) {
      setMessage(errorMessage(e));
      setErrors(fieldErrors(e));
      setEmailTaken(e instanceof ApiError && e.status === 409);
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <ErrorBanner message={message} />
      {emailTaken ? (
        <View className="mb-4 flex-row">
          <Text className="text-slate-600">Already registered? </Text>
          <Link testID="register.signInInsteadLink" href="/(auth)/sign-in" className="font-semibold text-blue-700">
            Sign in instead
          </Link>
        </View>
      ) : null}

      <TextField testID="register.fullName" label="Full name" value={fullName} onChangeText={setFullName} error={errors.fullName} editable={!submitting} />
      <TextField
        testID="register.email"
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        error={errors.email}
        editable={!submitting}
      />
      <TextField
        testID="register.password"
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        hint="8 to 72 characters"
        error={errors.password}
        editable={!submitting}
      />
      <Choice<Role>
        testID="register.role"
        label="I am a"
        value={role}
        onChange={setRole}
        disabled={submitting}
        error={errors.role}
        options={[
          { value: "STUDENT", label: "Student" },
          { value: "RECRUITER", label: "Recruiter" },
        ]}
      />

      <Button testID="register.submitButton" title="Create account" onPress={submit} loading={submitting} />

      <View className="mt-6 flex-row justify-center">
        <Text className="text-slate-600">Have an account? </Text>
        <Link testID="register.signInLink" href="/(auth)/sign-in" className="font-semibold text-blue-700">
          Sign in
        </Link>
      </View>
    </Screen>
  );
}
