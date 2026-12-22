import { Text } from "react-native";
import { BottomSheet } from "@/shared/components/BottomSheet";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Loading, PageTitle, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import { canRequestVerification, VERIFICATION_LABELS } from "@/features/company/verification";
import { TextField } from "@/shared/components/TextField";
import { useCompanyProfile } from "@/features/company/hooks/useCompanyProfile";

export default function CompanyProfileScreen() {
  const {
    company, form, complete, filled, errors, message, success, saving, set, save,
    verification, verificationNote, sheet, setSheet, openSheet, businessName, setBusinessName,
    businessReference, setBusinessReference, vErrors, vMessage, vBusy, submitVerification,
  } = useCompanyProfile();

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

      <StateBadge
        label={verification ? VERIFICATION_LABELS[verification] : "Not verified"}
        tone={verification === "VERIFIED" ? "green" : verification === "PENDING" ? "amber" : verification === "REJECTED" ? "red" : "gray"}
      />
      {verification === "REJECTED" && verificationNote ? (
        <Text testID="company.verificationNote" className="mb-2 mt-1 text-sm text-error">
          Reviewer note: {verificationNote}
        </Text>
      ) : null}
      {verification === "PENDING" ? (
        <Text testID="company.verificationPending" className="mb-2 mt-1 text-sm text-muted">
          An administrator is reviewing your request. Changing the company name keeps it pending.
        </Text>
      ) : null}
      {verification === "VERIFIED" ? (
        <Text className="mb-2 mt-1 text-sm text-muted">Changing the company name removes the badge until it is reviewed again.</Text>
      ) : null}
      {canRequestVerification(complete, verification) ? (
        <Button
          testID="company.requestVerificationButton"
          title={verification === "REJECTED" ? "Request verification again" : "Request verification"}
          variant="secondary"
          onPress={openSheet}
          className="mb-3"
        />
      ) : null}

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

      <BottomSheet visible={sheet} title="Request verification" onClose={() => !vBusy && setSheet(false)}>
        <Text className="mb-3 text-body text-muted">
          An administrator compares these details with the business registry. A badge is optional and does not change who can apply.
        </Text>
        <ErrorBanner message={vMessage && !vErrors.businessName && !vErrors.businessReference ? vMessage : null} />
        <TextField
          testID="company.businessName"
          label="Registered business name *"
          value={businessName}
          onChangeText={setBusinessName}
          error={vErrors.businessName}
          maxLength={200}
          editable={!vBusy}
        />
        <TextField
          testID="company.businessReference"
          label="Business registration number *"
          value={businessReference}
          onChangeText={setBusinessReference}
          autoCapitalize="none"
          error={vErrors.businessReference}
          maxLength={100}
          editable={!vBusy}
        />
        <Button testID="company.submitVerificationButton" title="Send request" loading={vBusy} disabled={vBusy} onPress={submitVerification} className="mb-3" />
        <Button testID="company.cancelVerificationButton" title="Cancel" variant="secondary" disabled={vBusy} onPress={() => setSheet(false)} />
      </BottomSheet>
    </Screen>
  );
}
