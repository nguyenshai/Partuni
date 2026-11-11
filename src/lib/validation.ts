const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Assumption: minimum password length. Confirm with the backend (Trung/Thái).
export const MIN_PASSWORD_LENGTH = 8;

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return "Email is required.";
  if (!EMAIL_RE.test(v)) return "Enter a valid email address.";
  return null;
}

export function validateFullName(value: string): string | null {
  return value.trim() ? null : "Full name is required.";
}

export function validatePasswordRequired(value: string): string | null {
  return value ? null : "Password is required.";
}

export function validateNewPassword(value: string): string | null {
  if (!value) return "Password is required.";
  if (value.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  return null;
}
