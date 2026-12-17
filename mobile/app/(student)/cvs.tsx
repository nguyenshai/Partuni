import { useState } from "react";
import { Alert, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { deleteCv, listCvs, uploadCv, type PickedFile } from "@/api/cvs";
import type { CVResponse } from "@/types/api";
import { formatDateTime, formatSize } from "@/shared/lib/format";
import { useLoad } from "@/shared/lib/useLoad";
import { MAX_CV_BYTES } from "@/shared/lib/validation";

/** UC04 (v0.1.0 part): list CVs, upload a PDF ≤ 10 MB, remove a CV. */
export default function CvsScreen() {
  const cvs = useLoad(listCvs);
  const [picked, setPicked] = useState<(PickedFile & { size?: number }) | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function pick() {
    setMessage(null);
    setSuccess(null);
    setErrors({});
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets || result.assets.length === 0) return;
      const asset = result.assets[0];
      const name = asset.name || "cv.pdf";
      const isPdf = asset.mimeType === "application/pdf" || name.toLowerCase().endsWith(".pdf");
      if (!isPdf) {
        setPicked(null);
        setErrors({ file: "Choose a PDF file" });
        return;
      }
      if (typeof asset.size === "number" && asset.size > MAX_CV_BYTES) {
        setPicked(null);
        setErrors({ file: "The file is larger than 10 MB" });
        return;
      }
      setPicked({ uri: asset.uri, name, mimeType: asset.mimeType ?? "application/pdf", size: asset.size });
      setDisplayName(name.replace(/\.pdf$/i, ""));
    } catch (e) {
      setMessage(`Could not open the file picker: ${errorMessage(e)}`);
    }
  }

  async function upload() {
    if (!picked) return;
    setUploading(true);
    setMessage(null);
    setSuccess(null);
    setErrors({});
    try {
      const cv = await uploadCv(picked, displayName);
      setPicked(null);
      setDisplayName("");
      setSuccess(`"${cv.displayName}" was added to your library.`);
      cvs.reload();
    } catch (e) {
      setMessage(errorMessage(e));
      setErrors(fieldErrors(e));
    } finally {
      setUploading(false);
    }
  }

  function confirmDelete(cv: CVResponse) {
    Alert.alert(
      "Remove CV",
      `Remove "${cv.displayName}" from your library? Applications already sent with it are not affected.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => remove(cv) },
      ],
    );
  }

  async function remove(cv: CVResponse) {
    setDeletingId(cv.id);
    setMessage(null);
    setSuccess(null);
    try {
      await deleteCv(cv.id);
      setSuccess(`"${cv.displayName}" was removed.`);
      cvs.reload();
    } catch (e) {
      setMessage(errorMessage(e));
      // Already removed elsewhere: refresh so the stale row disappears.
      if (e instanceof ApiError && e.status === 404) cvs.reload();
    } finally {
      setDeletingId(null);
    }
  }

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
