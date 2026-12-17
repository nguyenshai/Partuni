import { useEffect, useState } from "react";
import { Text } from "react-native";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Loading, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { errorMessage, fieldErrors } from "@/shared/api/client";
import { getCompany, saveCompany } from "@/api/company";
import type { CompanyResponse } from "@/types/api";
import { useLoad } from "@/shared/lib/useLoad";
import { blankToNull, isValidEmail, isValidPhone, normalizePhone, PHONE_MESSAGE } from "@/shared/lib/validation";

/** UC11 (minimal): GET/PUT /recruiter/company. Publishing a job needs a complete company. */
export default function CompanyScreen() {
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

  if (!filled) {
    if (company.error) {
      return (
        <Screen>
          <ErrorBanner message={company.error} onRetry={company.reload} retryTestID="company.retryButton" />
        </Screen>
      );
    }
    return <Loading />;
  }

  return (
    <Screen>
      <StateBadge label={complete ? "Profile complete" : "Profile incomplete"} tone={complete ? "green" : "amber"} />
      {!complete ? (
        <Text className="mb-3 mt-1 text-sm text-slate-600">
          Name, description, city and a valid contact email are needed before you can publish jobs.
        </Text>
      ) : (
        <Text className="mb-3" />
      )}
      <SuccessBanner message={success} />
      <ErrorBanner message={message} />

      <TextField testID="company.name" label="Company name *" value={form.name} onChangeText={set("name")} error={errors.name} maxLength={200} />
      <TextField
        testID="company.description"
        label="Description *"
        value={form.description}
        onChangeText={set("description")}
        multiline
        error={errors.description}
      />
      <TextField testID="company.city" label="City or province *" value={form.city} onChangeText={set("city")} error={errors.city} maxLength={100} />
      <TextField
        testID="company.contactEmail"
        label="Contact email *"
        value={form.contactEmail}
        onChangeText={set("contactEmail")}
        autoCapitalize="none"
        keyboardType="email-address"
        error={errors.contactEmail}
      />
      <TextField
        testID="company.website"
        label="Website"
        value={form.website}
        onChangeText={set("website")}
        autoCapitalize="none"
        keyboardType="url"
        error={errors.website}
      />
      <TextField
        testID="company.phone"
        label="Phone"
        value={form.phone}
        onChangeText={set("phone")}
        keyboardType="phone-pad"
        placeholder="0901234567 or +84901234567"
        error={errors.phone}
      />
      <TextField testID="company.industry" label="Industry" value={form.industry} onChangeText={set("industry")} error={errors.industry} maxLength={100} />

      <Button testID="company.saveButton" title="Save" onPress={save} loading={saving} />
    </Screen>
  );
}
