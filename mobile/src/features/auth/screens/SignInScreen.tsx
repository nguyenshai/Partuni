import { Text, View } from "react-native";
import { Link } from "expo-router";
import { colors } from "@/shared/theme";
import { BrandMark } from "@/features/auth/components/BrandMark";
import { useSignInForm } from "@/features/auth/hooks/useSignInForm";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";

export default function SignInScreen() {
  const { registered, expiredNotice, email, setEmail, password, setPassword, errors, message, submitting, submit } =
    useSignInForm();

  return (
    <Screen>
      <View className="mb-6 mt-6">
        <BrandMark />
        <Text className="text-title text-ink">Welcome back</Text>
        <Text className="mt-1 text-body text-muted">Sign in to continue to PartUni.</Text>
      </View>

      {registered ? <SuccessBanner message="Account created. You can sign in now." /> : null}
      <ErrorBanner message={expiredNotice} />
      <ErrorBanner message={message} />

      <TextField
        testID="signIn.email"
        label="Email address"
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

      <Button testID="signIn.submitButton" title="Sign in" onPress={submit} loading={submitting} />

      <View className="mt-6 flex-row justify-center">
        <Text className="text-muted">New to PartUni? </Text>
        <Link testID="signIn.registerLink" href="/(auth)/register" className="font-semibold" style={{ color: colors.primary }}>
          Create an account
        </Link>
      </View>
    </Screen>
  );
}
