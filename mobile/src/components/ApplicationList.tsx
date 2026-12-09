import { useState } from "react";
import { Text } from "react-native";
import { router, type Href } from "expo-router";
import { applicants, myApplications } from "@/api/sprint5";
import { useLoad } from "@/lib/useLoad";
import { formatDateTime } from "@/lib/format";
import { Loaded } from "./Loaded";
import { Card, InfoRow } from "./Screen";
import { Choice } from "./Choice";
import { Button } from "./Button";
const statuses = ["All", "PENDING", "ACCEPTED", "REJECTED"];
export function ApplicationList({ jobId }: { jobId?: string }) {
  const [filter, set] = useState("All");
  const state = useLoad(async () =>
    jobId
      ? (await applicants(jobId)).map((x) => ({
          ...x,
          title: x.applicantName,
          subtitle: "",
        }))
      : (await myApplications()).map((x) => ({
          ...x,
          title: x.jobTitle,
          subtitle: x.companyName + " · " + x.jobAvailability,
        })),
  );
  return (
    <Loaded state={state}>
      {(rows) => {
        const shown = rows.filter(
          (r) => filter === "All" || filter === r.status,
        );
        return (
          <>
            <Choice
              label="Application status"
              value={filter}
              onChange={set}
              options={statuses.map((value) => ({ value, label: value }))}
            />
            {!shown.length && <Text>No applications match this status.</Text>}
            {shown.map((r) => (
              <Card key={r.applicationId}>
                <Text className="text-lg font-semibold">{r.title}</Text>
                {!!r.subtitle && <Text>{r.subtitle}</Text>}
                <InfoRow
                  label={r.status}
                  value={formatDateTime(r.submittedAt)}
                />
                <Button
                  testID={
                    (jobId ? "applicants" : "myApplications") +
                    ".view." +
                    r.applicationId
                  }
                  title="View application"
                  onPress={() =>
                    router.push({
                      pathname: jobId
                        ? "/(recruiter)/candidate"
                        : "/(student)/applications/[id]",
                      params: { id: r.applicationId },
                    } as Href)
                  }
                />
              </Card>
            ))}
          </>
        );
      }}
    </Loaded>
  );
}
