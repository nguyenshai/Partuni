import { useEffect, useState } from "react";
import { errorMessage, fieldErrors } from "@/shared/api/client";
import { getCompany, requestVerification, saveCompany } from "@/features/company/api";
import type { CompanyResponse, VerificationStatus } from "@/features/company/types";
import { verificationErrors } from "@/features/company/verification";
import { useLoad } from "@/shared/lib/useLoad";
import { blankToNull, isValidEmail, isValidPhone, normalizePhone, PHONE_MESSAGE } from "@/shared/lib/validation";

/** UC11 (minimal): GET/PUT /recruiter/company. Publishing a job needs a complete company. */
export function useCompanyProfile() {
  const company = useLoad(getCompany);
  const [form, setForm] = useState({
    name: "",
    description: "",
    city: "",
    contactEmail: "",
    website: "",
    phone: "",
    industry: "",
  });
  const [complete, setComplete] = useState(false);
  const [filled, setFilled] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // UC19: status of the newest verification request and the sheet that creates one.
  const [verification, setVerification] = useState<VerificationStatus | null>(null);
  const [verificationNote, setVerificationNote] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [businessReference, setBusinessReference] = useState("");
  const [vErrors, setVErrors] = useState<Record<string, string>>({});
  const [vMessage, setVMessage] = useState<string | null>(null);
  const [vBusy, setVBusy] = useState(false);
  function fill(c: CompanyResponse) {
    setForm({
      name: c.name ?? "",
      description: c.description ?? "",
      city: c.city ?? "",
      contactEmail: c.contactEmail ?? "",
      website: c.website ?? "",
      phone: c.phone ?? "",
      industry: c.industry ?? "",
    });
    setComplete(c.complete);
    setVerification(c.verificationStatus ?? null);
    setVerificationNote(c.verificationNote ?? null);
  }
  // Fill the form once from the first successful load; later reloads keep the user's edits (A1).
  useEffect(() => {
    if (company.data && !filled) {
      fill(company.data);
      setFilled(true);
    }
  }, [company.data, filled]);
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  async function save() {
    const local: Record<string, string> = {};
    if (!form.name.trim()) local.name = "Company name is required";
    if (!form.description.trim()) local.description = "Description is required";
    if (!form.city.trim()) local.city = "City is required";
    if (!form.contactEmail.trim()) local.contactEmail = "Contact email is required";
    else if (!isValidEmail(form.contactEmail)) local.contactEmail = "Invalid email";
    if (form.phone.trim() && !isValidPhone(form.phone)) local.phone = PHONE_MESSAGE;
    setErrors(local);
    setMessage(null);
    setSuccess(null);
    if (Object.keys(local).length > 0) return;

    setSaving(true);
    try {
      const saved = await saveCompany({
        name: form.name.trim(),
        description: form.description.trim(),
        city: form.city.trim(),
        contactEmail: form.contactEmail.trim(),
        website: blankToNull(form.website),
        phone: form.phone.trim() ? normalizePhone(form.phone) : null,
        industry: blankToNull(form.industry),
      });
      fill(saved);
      setSuccess("Company profile saved.");
    } catch (e) {
      setMessage(errorMessage(e));
      setErrors(fieldErrors(e));
    } finally {
      setSaving(false);
    }
  }

  function openSheet() {
    setVErrors({});
    setVMessage(null);
    // The registered name usually equals the company name: a starting point the recruiter can change.
    if (!businessName) setBusinessName(form.name);
    setSheet(true);
  }
  async function submitVerification() {
    const local = verificationErrors(businessName, businessReference);
    setVErrors(local);
    setVMessage(null);
    if (Object.keys(local).length > 0) return;
    setVBusy(true);
    try {
      await requestVerification({ businessName: businessName.trim(), businessReference: businessReference.trim() });
      setVerification("PENDING");
      setVerificationNote(null);
      setSheet(false);
      setSuccess("Verification requested. An administrator will review it.");
    } catch (e) {
      setVMessage(errorMessage(e));
      setVErrors(fieldErrors(e));
    } finally {
      setVBusy(false);
    }
  }

  return {
    company, form, complete, filled, errors, message, success, saving, set, save,
    verification, verificationNote, sheet, setSheet, openSheet, businessName, setBusinessName,
    businessReference, setBusinessReference, vErrors, vMessage, vBusy, submitVerification,
  };
}
