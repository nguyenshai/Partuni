import { BottomSheet } from "@/shared/components/BottomSheet";
import { Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { formatDateTime, formatSize } from "@/shared/lib/format";
import { useCvList } from "@/features/cvs/hooks/useCvList";

export default function CvListScreen() {
  const { cvs, picked, displayName, setDisplayName, uploading, deletingId, errors, message, success, openingId, openCv, pick, upload, confirmDelete, renaming, setRenaming, newName, setNewName, renameError, savingName, startRename, saveName } = useCvList();

  return (
    <Screen>
      <Card>
        <Text className="mb-2 text-base font-semibold text-ink">Upload a CV</Text>
        <Text className="mb-3 text-sm text-muted">PDF only, readable, not password-protected, at most 10 MB.</Text>
        {picked ? (
          <>
            <Text className="mb-2 text-sm text-ink">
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
        {errors.file ? <Text className="mt-2 text-sm text-error">{errors.file}</Text> : null}
      </Card>
      <Button
        testID="cvs.scanButton"
        title="Scan a paper CV with the camera"
        variant="secondary"
        onPress={() => router.push("/(student)/scan-cv" as Href)}
        className="mb-3"
      />

      <SuccessBanner message={success} />
      <ErrorBanner message={message} />

      <Text className="mb-2 mt-2 text-base font-semibold text-ink">My CVs</Text>
      <ErrorBanner message={cvs.error} onRetry={cvs.reload} retryTestID="cvs.retryButton" />
      {cvs.loading ? <Text className="text-muted">Loading CVs…</Text> : null}
      {!cvs.loading && !cvs.error && cvs.data ? (
        cvs.data.length === 0 ? (
          <Text className="text-muted">You have not uploaded any CV yet.</Text>
        ) : (
          cvs.data.map((cv) => (
            <Card key={cv.id} testID={`cvs.item.${cv.id}`}>
              <Text className="text-base font-medium text-ink">{cv.displayName}</Text>
              <Text className="text-xs text-muted">
                {cv.originalFilename} · {formatSize(cv.sizeBytes)}
              </Text>
              <Text className="text-xs text-muted">Uploaded {formatDateTime(cv.uploadedAt)}</Text>
              <View className="mt-3 flex-row gap-2">
                <Button
                  testID={`cvs.openButton.${cv.id}`}
                  title="Open"
                  variant="secondary"
                  onPress={() => openCv(cv)}
                  loading={openingId === cv.id}
                  disabled={openingId !== null}
                />
                <Button
                  testID={`cvs.renameButton.${cv.id}`}
                  title="Rename"
                  variant="secondary"
                  onPress={() => startRename(cv)}
                  disabled={deletingId !== null}
                />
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
      <BottomSheet visible={renaming !== null} title="Rename CV" onClose={() => setRenaming(null)}>
        <TextField
          testID="cvs.renameInput"
          label="Document name"
          value={newName}
          onChangeText={setNewName}
          maxLength={255}
          error={renameError ?? undefined}
          editable={!savingName}
        />
        <Button testID="cvs.renameSaveButton" title="Save name" onPress={saveName} loading={savingName} className="mb-2" />
        <Button testID="cvs.renameCancelButton" title="Cancel" variant="secondary" onPress={() => setRenaming(null)} disabled={savingName} />
      </BottomSheet>
    </Screen>
  );
}
