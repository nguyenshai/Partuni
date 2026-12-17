import { Text, View } from "react-native";
import { Link } from "expo-router";
import { useRegisterForm } from "@/features/auth/hooks/useRegisterForm";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import type { Role } from "@/shared/types/api";

export default function RegisterScreen() {
  const {
    fullName,
    setFullName,
    email,
    setEmail,
    password,
    setPassword,
    role,
    setRole,
    errors,
    message,
    emailTaken,
    submitting,
    submit,
  } = useRegisterForm();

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
