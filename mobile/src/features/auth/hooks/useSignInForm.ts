import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { useAuth } from "@/features/auth/context/AuthContext";
import { signInProblems } from "@/features/auth/validation";
import { errorMessage, fieldErrors } from "@/shared/api/client";

/** UC02 Log in. Server messages: 400 invalid input, 401 wrong credentials, 403 suspended account. */
export function useSignInForm() {
  const params = useLocalSearchParams<{ email?: string; registered?: string }>();
  const { signIn, expiredNotice, clearExpiredNotice } = useAuth();
  const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const local = signInProblems(email, password);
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

  return {
    registered: !!params.registered,
    expiredNotice,
    email,
    setEmail,
    password,
    setPassword,
    errors,
    message,
    submitting,
    submit,
  };
}
