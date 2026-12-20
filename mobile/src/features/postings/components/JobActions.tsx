import { Text } from "react-native";
import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import type { useJobEditor } from "@/features/postings/hooks/useJobEditor";
import type { JobState } from "@/shared/types/api";

type Editor = ReturnType<typeof useJobEditor>;
type Props = Pick<
  Editor,
  "busy" | "errors" | "reopenDeadline" | "setReopenDeadline" | "save" | "publish" | "confirmClose" | "reopen" | "confirmDelete"
> & { state: JobState | null };

/** The main action of the editor, shown in the fixed bottom bar: Publish for a draft, Save otherwise. */
export function JobPrimaryAction({ state, busy, save, publish }: Pick<Props, "state" | "busy" | "save" | "publish">) {
  const disabled = busy !== null;
  return state === null || state === "DRAFT" ? (
    <Button testID="jobEditor.publishButton" title="Publish job" onPress={publish} loading={busy === "publish"} disabled={disabled} />
  ) : (
    <Button testID="jobEditor.saveButton" title="Save changes" onPress={save} loading={busy === "save"} disabled={disabled} />
  );
}

/** The other buttons of the job editor, under the form; which ones show depends on the posting's state. */
export function JobActions(props: Props) {
  const { state, busy, errors, reopenDeadline, setReopenDeadline, save, confirmClose, reopen, confirmDelete } = props;
  const disabled = busy !== null;
  return (
    <>
      {state === null || state === "DRAFT" ? (
        <>
          <Button testID="jobEditor.saveDraftButton" title="Save draft" variant="secondary" onPress={save} loading={busy === "save"} disabled={disabled} className="mb-3" />
          {state === "DRAFT" ? (
            <Button testID="jobEditor.deleteButton" title="Delete draft" variant="danger" onPress={confirmDelete} loading={busy === "delete"} disabled={disabled} />
          ) : null}
        </>
      ) : null}

      {state === "PUBLISHED" ? (
        <Button testID="jobEditor.closeButton" title="Close posting" variant="danger" onPress={confirmClose} loading={busy === "close"} disabled={disabled} />
      ) : null}

      {state === "CLOSED" ? (
        <Card>
          <Text className="mb-2 text-card text-ink">Reopen posting</Text>
          <TextField
            testID="jobEditor.reopenDeadline"
            label="New deadline"
            value={reopenDeadline}
            onChangeText={setReopenDeadline}
            placeholder="YYYY-MM-DD"
            hint="Must be in the future. Closes at 23:59 Vietnam time."
            error={errors.reopenDeadline}
            editable={!disabled}
          />
          <Button testID="jobEditor.reopenButton" title="Reopen" onPress={reopen} loading={busy === "reopen"} disabled={disabled} />
        </Card>
      ) : null}
    </>
  );
}
