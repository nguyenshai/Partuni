import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "expo-router";
import { errorMessage, fieldErrors } from "@/shared/api/client";
import { getProfile, saveProfile } from "@/features/profile/api";
import { useLoad } from "@/shared/lib/useLoad";
import { buildProfileInput, isBlankLink, toProfileForm, type ProfileForm } from "@/features/profile/profileForm";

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
export function useProfile() {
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

  return { profile, form, complete, filled, errors, message, success, saving, set, setLink, addLink, removeLink, save };
}
