import { useRef, useState } from "react";
import { Alert } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { cvDownloadPath, deleteCv, listCvs, renameCv, uploadCv, type PickedFile } from "@/features/cvs/api";
import { openPdf } from "@/shared/lib/pdf";
import type { CVResponse } from "@/shared/types/api";
import { useLoad } from "@/shared/lib/useLoad";
import { MAX_CV_BYTES } from "@/shared/lib/validation";

/** UC04 (v0.1.0 part): list CVs, upload a PDF ≤ 10 MB, remove a CV. */
export function useCvList() {
  const cvs = useLoad(listCvs);
  const [picked, setPicked] = useState<(PickedFile & { size?: number }) | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  // Set synchronously, so a fast double tap cannot open the CV twice before the state updates.
  const openInFlight = useRef(false);

  const [renaming, setRenaming] = useState<CVResponse | null>(null);
  const [newName, setNewName] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  async function openCv(cv: CVResponse) {
    if (openInFlight.current) return;
    openInFlight.current = true;
    setOpeningId(cv.id);
    setMessage(null);
    setSuccess(null);
    try {
      await openPdf(cvDownloadPath(cv.id), cv.displayName);
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      openInFlight.current = false;
      setOpeningId(null);
    }
  }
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
  function startRename(cv: CVResponse) {
    setRenaming(cv);
    setNewName(cv.displayName);
    setRenameError(null);
    setMessage(null);
    setSuccess(null);
  }

  async function saveName() {
    if (!renaming || savingName) return;
    if (!newName.trim()) {
      setRenameError("Enter a name");
      return;
    }
    setSavingName(true);
    setRenameError(null);
    try {
      const cv = await renameCv(renaming.id, newName.trim());
      setRenaming(null);
      setSuccess(`Renamed to "${cv.displayName}".`);
      cvs.reload();
    } catch (e) {
      setRenameError(fieldErrors(e).displayName ?? errorMessage(e));
      // Removed elsewhere: refresh the list behind the sheet.
      if (e instanceof ApiError && e.status === 404) cvs.reload();
    } finally {
      setSavingName(false);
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

  return { cvs, picked, displayName, setDisplayName, uploading, deletingId, errors, message, success, openingId, openCv, pick, upload, confirmDelete, renaming, setRenaming, newName, setNewName, renameError, savingName, startRename, saveName };
}
