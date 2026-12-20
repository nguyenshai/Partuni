import { Text, View } from "react-native";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, Loading, PageTitle, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { MAX_LINKS } from "@/features/profile/profileForm";
import { useProfile } from "@/features/profile/hooks/useProfile";

export default function ProfileScreen() {
  const { profile, form, complete, filled, errors, message, success, saving, set, setLink, addLink, removeLink, save } = useProfile();

  if (!filled) {
    if (profile.error) {
      return (
        <Screen topInset>
          <ErrorBanner message={profile.error} onRetry={profile.reload} retryTestID="profile.retryButton" />
        </Screen>
      );
    }
    return <Loading />;
  }
  return (
    <Screen topInset>
      <PageTitle title="My Profile" />
      <StateBadge label={complete ? "Profile complete" : "Profile incomplete"} tone={complete ? "green" : "amber"} />
      <Text className="mb-3 mt-1 text-sm text-muted">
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

      <Text className="mb-2 text-base font-semibold text-ink">Portfolio links</Text>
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
      {errors.portfolioLinks ? <Text className="mb-2 text-sm text-error">{errors.portfolioLinks}</Text> : null}
      <View className="mb-4">
        <Button testID="profile.addLink" title="Add link" variant="secondary" onPress={addLink} disabled={form.links.length >= MAX_LINKS} />
      </View>

      <Button testID="profile.saveButton" title="Save" onPress={save} loading={saving} />
    </Screen>
  );
}
