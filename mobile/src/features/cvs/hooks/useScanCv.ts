import { useRef, useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import * as Print from "expo-print";
import { uploadCv } from "@/features/cvs/api";
import { MAX_SCAN_PAGES, movePage, removePage, SCAN_QUALITY, uploadScan, type ScanDeps } from "@/features/cvs/scan";
import { errorMessage } from "@/shared/api/client";

const deps: ScanDeps = {
  // A4 in points; the HTML puts one picture on each sheet.
  print: (html) => Print.printToFileAsync({ html, width: 595, height: 842 }),
  sizeOf: async (uri) => {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists && typeof info.size === "number" ? info.size : null;
  },
  upload: uploadCv,
};

/** UC05 Scan CV: capture pages with the camera, arrange them, build one PDF on the device and upload it as a CV. */
export function useScanCv() {
  const [pages, setPages] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  // Set synchronously, so a fast double tap cannot open the camera or send twice.
  const working = useRef(false);

  /** Takes one picture; `replaceIndex` swaps that page (retake) instead of adding one. */
  async function capture(replaceIndex?: number) {
    if (working.current) return;
    if (replaceIndex === undefined && pages.length >= MAX_SCAN_PAGES) {
      setMessage(`A scan can have at most ${MAX_SCAN_PAGES} pages.`);
      return;
    }
    working.current = true;
    setMessage(null);
    setFileError(null);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        // A1: say why, then leave the screen.
        Alert.alert("Camera access needed", "Allow camera access in the phone settings to scan a CV.", [
          { text: "OK", onPress: () => router.back() },
        ]);
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: SCAN_QUALITY, base64: true });
      if (result.canceled || !result.assets?.[0]?.base64) return;
      const data = result.assets[0].base64;
      setPages((old) => (replaceIndex === undefined ? [...old, data] : old.map((p, i) => (i === replaceIndex ? data : p))));
    } catch (e) {
      setMessage(`Could not use the camera: ${errorMessage(e)}`);
    } finally {
      working.current = false;
    }
  }

  const remove = (index: number) => setPages((old) => removePage(old, index));
  const move = (from: number, to: number) => setPages((old) => movePage(old, from, to));

  async function upload() {
    if (working.current || pages.length === 0) return;
    working.current = true;
    setBusy(true);
    setMessage(null);
    setFileError(null);
    // The pages stay as they are unless the upload works (Review Focus 5).
    const result = await uploadScan(pages, displayName, deps);
    if (result.ok) {
      router.back();
    } else {
      setMessage(result.message);
      setFileError(result.fileError);
    }
    working.current = false;
    setBusy(false);
  }

  return { pages, displayName, setDisplayName, busy, message, fileError, capture, remove, move, upload };
}
