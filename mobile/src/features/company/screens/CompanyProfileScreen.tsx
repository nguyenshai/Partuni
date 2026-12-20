import { Text } from "react-native";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Loading, PageTitle, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { useCompanyProfile } from "@/features/company/hooks/useCompanyProfile";

export default function CompanyProfileScreen() {
  const { company, form, complete, filled, errors, message, success, saving, set, save } = useCompanyProfile();

  if (!filled) {
    if (company.error) {
      return (
        <Screen topInset>
          <ErrorBanner message={company.error} onRetry={company.reload} retryTestID="company.retryButton" />
        </Screen>
      );
    }
    return <Loading />;
  }
  return (
    <Screen topInset footer={<Button testID="company.saveButton" title="Save company profile" onPress={save} loading={saving} />}>
      <PageTitle title="Company Profile" subtitle="A complete company profile is required to publish." />
      <StateBadge label={complete ? "Profile complete" : "Profile incomplete"} tone={complete ? "green" : "amber"} />
      {!complete ? (
        <Text className="mb-3 mt-1 text-sm text-muted">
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

    </Screen>
  );
}
