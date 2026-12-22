import type { HideCategory } from "@/features/admin/types";

export const HIDE_CATEGORIES: { value: HideCategory; label: string }[] = [
  { value: "MISLEADING", label: "Misleading" },
  { value: "PROHIBITED", label: "Prohibited" },
  { value: "FRAUD", label: "Fraud" },
];

/** The hide sheet needs a category; a restore needs a non-blank reason. Returns the field message or null. */
export function hideError(category: HideCategory | null): string | null {
  return category ? null : "Choose a reason category";
}

export function restoreError(reason: string): string | null {
  return reason.trim() ? null : "Give a reason for restoring this job";
}
