import { Text, View } from "react-native";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { formatDateTime, formatSize } from "@/shared/lib/format";
import { useCvList } from "@/features/cvs/hooks/useCvList";

export default function CvListScreen() {
  const { cvs, picked, displayName, setDisplayName, uploading, deletingId, errors, message, success, pick, upload, confirmDelete } = useCvList();

  return (
    <Screen>
      <Card>
        <Text className="mb-2 text-base font-semibold text-slate-900">Upload a CV</Text>
        <Text className="mb-3 text-sm text-slate-600">PDF only, readable, not password-protected, at most 10 MB.</Text>
        {picked ? (
          <>
            <Text className="mb-2 text-sm text-slate-800">
              Selected: {picked.name}
              {typeof picked.size === "number" ? ` (${formatSize(picked.size)})` : ""}
            </Text>
            <TextField
              testID="cvs.displayName"
              label="Document name (optional)"
              value={displayName}
              onChangeText={setDisplayName}
              maxLength={255}
              error={errors.displayName}
              editable={!uploading}
            />
            <Button testID="cvs.uploadButton" title="Upload" onPress={upload} loading={uploading} className="mb-2" />
            <Button testID="cvs.chooseAnotherButton" title="Choose another file" variant="secondary" onPress={pick} disabled={uploading} />
          </>
        ) : (
          <Button testID="cvs.chooseButton" title="Choose PDF" variant="secondary" onPress={pick} />
        )}
        {errors.file ? <Text className="mt-2 text-sm text-red-600">{errors.file}</Text> : null}
      </Card>

      <SuccessBanner message={success} />
      <ErrorBanner message={message} />

      <Text className="mb-2 mt-2 text-base font-semibold text-slate-900">My CVs</Text>
      <ErrorBanner message={cvs.error} onRetry={cvs.reload} retryTestID="cvs.retryButton" />
      {cvs.loading ? <Text className="text-slate-500">Loading CVs…</Text> : null}
      {!cvs.loading && !cvs.error && cvs.data ? (
        cvs.data.length === 0 ? (
          <Text className="text-slate-500">You have not uploaded any CV yet.</Text>
        ) : (
          cvs.data.map((cv) => (
            <Card key={cv.id} testID={`cvs.item.${cv.id}`}>
              <View className="flex-row items-center">
                <View className="mr-3 flex-1">
                  <Text className="text-base font-medium text-slate-900">{cv.displayName}</Text>
                  <Text className="text-xs text-slate-500">
                    {cv.originalFilename} · {formatSize(cv.sizeBytes)}
                  </Text>
                  <Text className="text-xs text-slate-500">Uploaded {formatDateTime(cv.uploadedAt)}</Text>
                </View>
                <Button
                  testID={`cvs.removeButton.${cv.id}`}
                  title="Remove"
                  variant="danger"
                  onPress={() => confirmDelete(cv)}
                  loading={deletingId === cv.id}
                  disabled={deletingId !== null}
                />
              </View>
            </Card>
          ))
        )
      ) : null}
    </Screen>
  );
}
