import type { PortfolioLink, StudentProfile, StudentProfileInput } from "@/shared/types/api";
import { blankToNull, isValidEmail, isValidPhone, normalizePhone, PHONE_MESSAGE } from "@/shared/lib/validation";

export const MAX_LINKS = 10;

export type ProfileForm = {
  fullName: string;
  contactEmail: string;
  phone: string;
  education: string;
  skills: string;
  experience: string;
  availability: string;
  links: PortfolioLink[];
};

export function toProfileForm(p: StudentProfile): ProfileForm {
  return {
    fullName: p.fullName ?? "",
    contactEmail: p.contactEmail ?? "",
    phone: p.phone ?? "",
    education: p.education ?? "",
    skills: p.skills ?? "",
    experience: p.experience ?? "",
    availability: p.availability ?? "",
    links: (p.portfolioLinks ?? []).map((l) => ({ label: l.label, url: l.url })),
  };
}

/** True for a link row the user left empty (both fields blank). Such rows are not sent. */
export function isBlankLink(l: PortfolioLink): boolean {
  return !l.label.trim() && !l.url.trim();
}

const OPTIONAL_TEXT = ["education", "skills", "experience", "availability"] as const;

/**
 * Checks the form against the api.md limits and builds the PUT body.
 * Error keys match the server's: `fullName`, `portfolioLinks[1].url`, ...
 * Link keys use the row's index in `f.links`; the screen drops blank rows before saving so this equals the sent index.
 */
export function buildProfileInput(f: ProfileForm): { input: StudentProfileInput | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  const name = f.fullName.trim();
  if (!name) errors.fullName = "Full name is required";
  else if (name.length > 200) errors.fullName = "At most 200 characters";

  const email = f.contactEmail.trim();
  if (!isValidEmail(email) || email.length > 254) errors.contactEmail = "Enter a valid email";

  if (f.phone.trim() && !isValidPhone(f.phone)) errors.phone = PHONE_MESSAGE;

  for (const key of OPTIONAL_TEXT) {
    if (f[key].trim().length > 2000) errors[key] = "At most 2000 characters";
  }

  const links: PortfolioLink[] = [];
  f.links.forEach((l, i) => {
    if (isBlankLink(l)) return;
    const label = l.label.trim();
    const url = l.url.trim();
    if (!label) errors[`portfolioLinks[${i}].label`] = "Label is required";
    else if (label.length > 100) errors[`portfolioLinks[${i}].label`] = "At most 100 characters";
    if (!/^https?:\/\//i.test(url)) errors[`portfolioLinks[${i}].url`] = "Enter an http:// or https:// link";
    else if (url.length > 2048) errors[`portfolioLinks[${i}].url`] = "At most 2048 characters";
    links.push({ label, url });
  });
  if (links.length > MAX_LINKS) errors.portfolioLinks = "At most 10 links";

  if (Object.keys(errors).length > 0) return { input: null, errors };
  return {
    input: {
      fullName: name,
      contactEmail: email,
      phone: f.phone.trim() ? normalizePhone(f.phone) : null,
      education: blankToNull(f.education),
      skills: blankToNull(f.skills),
      experience: blankToNull(f.experience),
      availability: blankToNull(f.availability),
      portfolioLinks: links,
    },
    errors,
  };
}
