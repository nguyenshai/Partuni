import { useState } from "react";
import { router, type Href } from "expo-router";
import { register } from "@/features/auth/api";
import { registerProblems } from "@/features/auth/validation";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import type { Role } from "@/shared/types/api";

/** UC01 Register account. 400 shows field errors, 409 means the email is already used. */
export function useRegisterForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const local = registerProblems({ fullName, email, password, role });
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

  return {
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
  };
}
