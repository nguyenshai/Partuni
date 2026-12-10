import { useState } from "react";
import { Text, View } from "react-native";
import { getProfile, saveProfile } from "@/api/sprint5";
import { errorMessage, fieldErrors } from "@/api/client";
import { Loaded } from "@/components/Loaded";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { ErrorBanner, SuccessBanner } from "@/components/ErrorBanner";
import { useLoad } from "@/lib/useLoad";
import type { StudentProfile } from "@/types/api";

const labels = {
  fullName: "Full name",
  contactEmail: "Contact email",
  phone: "Phone",
  education: "Education",
  skills: "Skills",
  experience: "Experience",
  availability: "Availability",
};
function ProfileForm({ initial }: { initial: StudentProfile }) {
  const [form, set] = useState(initial),
    [busy, lock] = useState(false),
    [error, fail] = useState(""),
    [saved, success] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  function change(next: StudentProfile) {
    set(next);
    success(false);
  }
  async function submit() {
    lock(true);
    fail("");
    success(false);
    setErrors({});
    try {
      const { complete: _complete, ...payload } = form;
      set(await saveProfile(payload));
      success(true);
    } catch (e) {
      fail(errorMessage(e));
      setErrors(fieldErrors(e));
    } finally {
      lock(false);
    }
  }
  return (
    <View pointerEvents={busy ? "none" : "auto"}>
      {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
        <TextField
          key={key}
          testID={"profile." + key}
          label={labels[key]}
          value={form[key] ?? ""}
          error={errors[key]}
          onChangeText={(value) => change({ ...form, [key]: value })}
        />
      ))}
      <Text className="mb-2 font-semibold">Portfolio links</Text>
      {form.portfolioLinks.map((link, i) => (
        <View key={i}>
          {(["label", "url"] as const).map((key) => (
            <TextField
              key={key}
              label={key === "url" ? "URL" : "Link title"}
              testID={`profile.${key}${i}`}
              value={link[key]}
              error={errors[`portfolioLinks[${i}].${key}`]}
              onChangeText={(value) =>
                change({
                  ...form,
                  portfolioLinks: form.portfolioLinks.map((p, j) =>
                    j === i ? { ...p, [key]: value } : p,
                  ),
                })
              }
            />
          ))}
          <Button
            title="Remove link"
            onPress={() =>
              change({
                ...form,
                portfolioLinks: form.portfolioLinks.filter((_, j) => j !== i),
              })
            }
          />
        </View>
      ))}
      <Button
        title="Add link"
        disabled={form.portfolioLinks.length >= 10}
        onPress={() =>
          change({
            ...form,
            portfolioLinks: [...form.portfolioLinks, { label: "", url: "" }],
          })
        }
      />
      <ErrorBanner message={error} onRetry={submit} />
      {saved && <SuccessBanner message="Profile saved." />}
      <Button title="Save profile" onPress={submit} loading={busy} />
    </View>
  );
}
export default function Profile() {
  const state = useLoad(getProfile);
  return <Loaded state={state}>{(p) => <ProfileForm initial={p} />}</Loaded>;
}
