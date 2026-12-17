import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import { useNavigation } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { errorMessage, fieldErrors } from "@/shared/api/client";
import { getProfile, saveProfile } from "@/api/profile";
import { useLoad } from "@/shared/lib/useLoad";
import { buildProfileInput, isBlankLink, MAX_LINKS, toProfileForm, type ProfileForm } from "@/lib/profileForm";

const EMPTY: ProfileForm = {
  fullName: "",
  contactEmail: "",
  phone: "",
  education: "",
  skills: "",
  experience: "",
  availability: "",
  links: [],
};

// expo-router's useNavigation() is typed without the stack's `beforeRemove` event; this is the part we use.
type GuardNavigation = {
  addListener(type: "beforeRemove", cb: (e: { preventDefault(): void; data: { action: unknown } }) => void): () => void;
  dispatch(action: unknown): void;
};

/** UC03 Manage profile: GET/PUT /profile. Leaving with unsaved edits asks first (A3); a failed save keeps the input (A4). */
export default function ProfileScreen() {
  const navigation = useNavigation() as unknown as GuardNavigation;
  const profile = useLoad(getProfile);
  const [form, setForm] = useState<ProfileForm>(EMPTY);
  // The last loaded or saved values; the form is "dirty" when it differs.
  const [baseline, setBaseline] = useState<ProfileForm>(EMPTY);
  const [complete, setComplete] = useState(false);
  const [filled, setFilled] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Fill the form once from the first successful load; later reloads keep the user's edits.
  useEffect(() => {
    if (profile.data && !filled) {
      const f = toProfileForm(profile.data);
      setForm(f);
      setBaseline(f);
      setComplete(profile.data.complete);
      setFilled(true);
    }
  }, [profile.data, filled]);

  const dirty = filled && JSON.stringify(form) !== JSON.stringify(baseline);

  // UC03 A3: confirm before leaving with unsaved changes. Off while a save is running.
  useEffect(() => {
    if (!dirty || saving) return;
    return navigation.addListener("beforeRemove", (e) => {
      e.preventDefault();
      Alert.alert("Discard changes?", "You have unsaved changes to your profile.", [
        { text: "Keep editing", style: "cancel" },
        { text: "Discard", style: "destructive", onPress: () => navigation.dispatch(e.data.action) },
      ]);
    });
  }, [dirty, saving, navigation]);

  const set = (key: Exclude<keyof ProfileForm, "links">) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  const setLink = (i: number, key: "label" | "url") => (value: string) =>
    setForm((f) => ({ ...f, links: f.links.map((l, j) => (j === i ? { ...l, [key]: value } : l)) }));

  function addLink() {
    setForm((f) => ({ ...f, links: [...f.links, { label: "", url: "" }] }));
  }
  function removeLink(i: number) {
    setForm((f) => ({ ...f, links: f.links.filter((_, j) => j !== i) }));
    setErrors({}); // error keys carry row numbers, which just changed
  }

  async function save() {
    setMessage(null);
    setSuccess(null);
    // Drop empty rows first so the index of each row is the same on screen, in the check and in the request.
    const cleaned: ProfileForm = { ...form, links: form.links.filter((l) => !isBlankLink(l)) };
    setForm(cleaned);
    const { input, errors: local } = buildProfileInput(cleaned);
    setErrors(local);
    if (!input) return;

    setSaving(true);
    try {
      const saved = await saveProfile(input);
      const f = toProfileForm(saved);
      setForm(f);
      setBaseline(f);
      setComplete(saved.complete);
      setSuccess("Profile saved.");
    } catch (e) {
      setMessage(errorMessage(e));
      setErrors(fieldErrors(e));
    } finally {
      setSaving(false);
    }
  }

  if (!filled) {
    if (profile.error) {
      return (
        <Screen>
          <ErrorBanner message={profile.error} onRetry={profile.reload} retryTestID="profile.retryButton" />
        </Screen>
      );
    }
    return <Loading />;
  }

  return (
    <Screen>
      <StateBadge label={complete ? "Profile complete" : "Profile incomplete"} tone={complete ? "green" : "amber"} />
      <Text className="mb-3 mt-1 text-sm text-slate-600">
        Your name and contact email are needed before you can apply. Recruiters see this information with your application.
      </Text>
      <SuccessBanner message={success} />
      <ErrorBanner message={message} />

      <TextField testID="profile.fullName" label="Full name *" value={form.fullName} onChangeText={set("fullName")} error={errors.fullName} />
      <TextField
        testID="profile.contactEmail"
        label="Contact email *"
        value={form.contactEmail}
        onChangeText={set("contactEmail")}
        autoCapitalize="none"
        keyboardType="email-address"
        error={errors.contactEmail}
      />
      <TextField
        testID="profile.phone"
        label="Phone"
        value={form.phone}
        onChangeText={set("phone")}
        keyboardType="phone-pad"
        placeholder="0901234567 or +84901234567"
        error={errors.phone}
      />
      <TextField testID="profile.education" label="Education" value={form.education} onChangeText={set("education")} multiline error={errors.education} />
      <TextField testID="profile.skills" label="Skills" value={form.skills} onChangeText={set("skills")} multiline error={errors.skills} />
      <TextField testID="profile.experience" label="Experience" value={form.experience} onChangeText={set("experience")} multiline error={errors.experience} />
      <TextField
        testID="profile.availability"
        label="Availability"
        value={form.availability}
        onChangeText={set("availability")}
        multiline
        error={errors.availability}
      />

      <Text className="mb-2 text-base font-semibold text-slate-900">Portfolio links</Text>
      {form.links.map((link, i) => (
        <Card key={i}>
          <TextField
            testID={`profile.linkLabel.${i}`}
            label="Label"
            value={link.label}
            onChangeText={setLink(i, "label")}
            placeholder="e.g. GitHub"
            error={errors[`portfolioLinks[${i}].label`]}
          />
          <TextField
            testID={`profile.linkUrl.${i}`}
            label="URL"
            value={link.url}
            onChangeText={setLink(i, "url")}
            autoCapitalize="none"
            keyboardType="url"
            placeholder="https://"
            error={errors[`portfolioLinks[${i}].url`]}
          />
          <Button testID={`profile.removeLink.${i}`} title="Remove link" variant="danger" onPress={() => removeLink(i)} />
        </Card>
      ))}
      {errors.portfolioLinks ? <Text className="mb-2 text-sm text-red-600">{errors.portfolioLinks}</Text> : null}
      <View className="mb-4">
        <Button testID="profile.addLink" title="Add link" variant="secondary" onPress={addLink} disabled={form.links.length >= MAX_LINKS} />
      </View>

      <Button testID="profile.saveButton" title="Save" onPress={save} loading={saving} />
    </Screen>
  );
}
