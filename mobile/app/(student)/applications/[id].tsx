import {SubmittedCv} from "@/components/SubmittedCv";
import { Text, View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Button } from "@/components/Button";
import { ErrorBanner, SuccessBanner } from "@/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/components/Screen";
import { StateBadge, stateTone } from "@/components/StateBadge";
import { getApplication } from "@/api/applications";
import { formatDateTime, STATUS_LABELS } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";

/** UC09 step 7: confirmation of the submitted application (status Pending). */
export default function ApplicationScreen() {
  const { id, justSubmitted } = useLocalSearchParams<{ id: string; justSubmitted?: string }>();
  const app = useLoad(() => getApplication(String(id)));

  if (app.loading && !app.data) return <Loading />;
  if (app.error || !app.data) {
    return (
      <Screen>
        <ErrorBanner message={app.error ?? "The application could not be loaded."} onRetry={app.reload} />
      </Screen>
    );
  }

  const a = app.data;
  return (
    <Screen>
      {justSubmitted === "new" ? <SuccessBanner message="Your application has been submitted." /> : null}
      {justSubmitted === "existing" ? (
        <SuccessBanner message="You had already applied to this job. This is your existing application." />
      ) : null}

      <Card>
        <Text className="text-xl font-bold text-slate-900">{a.jobTitle ?? "Job"}</Text>
        <Text className="mb-3 text-base text-blue-700">{a.companyName ?? ""}</Text>
        <View className="mb-2 flex-row">
          <StateBadge label={STATUS_LABELS[a.status] ?? a.status} tone={stateTone(a.status)} />
        </View>
        <InfoRow label="Submitted" value={formatDateTime(a.submittedAt)} />
        <InfoRow label="Cover note" value={a.coverNote || "(none)"} />
      </Card>

      {a.history?.map((h,i)=><InfoRow key={i} label={h.status} value={[formatDateTime(h.changedAt),h.message].filter(Boolean).join(" · ")}/>)}
      <InfoRow label="Job availability" value={a.jobAvailability}/>
      {a.cvDisplayName&&<SubmittedCv path={"/applications/"+id+"/cv"}/>}
      {a.status === "PENDING" ? (
        <Text className="mb-4 text-sm text-slate-600">
          The recruiter will review your application. Its status stays Pending until they decide.
        </Text>
      ) : null}

      <Button
        title="View job"
        variant="secondary"
        className="mb-3"
        // navigate (not push) reuses the job screen if it is already on the stack.
        onPress={() => router.navigate({ pathname: "/(student)/jobs/[id]", params: { id: a.jobId } } as Href)}
      />
      <Button title="Back to jobs" onPress={() => router.dismissTo("/(student)/jobs" as Href)} />
    </Screen>
  );
}
