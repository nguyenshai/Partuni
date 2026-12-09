import { Platform } from "react-native";
import { useState } from "react";
import * as FS from "expo-file-system/legacy";
import { startActivityAsync } from "expo-intent-launcher";
import { useAuth } from "@/context/AuthContext";
import { API_URL, errorMessage } from "@/api/client";
import { Button } from "./Button";
import { ErrorBanner } from "./ErrorBanner";
const samplePdf =
  "JVBERi0xLjMKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSCj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMSAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL0NvbnRlbnRzIDcgMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUuMjc1NiA4NDEuODg5OCBdIC9QYXJlbnQgNiAwIFIgL1Jlc291cmNlcyA8PAovRm9udCAxIDAgUiAvUHJvY1NldCBbIC9QREYgL1RleHQgL0ltYWdlQiAvSW1hZ2VDIC9JbWFnZUkgXQo+PiAvUm90YXRlIDAgL1RyYW5zIDw8Cgo+PiAKICAvVHlwZSAvUGFnZQo+PgplbmRvYmoKNCAwIG9iago8PAovUGFnZU1vZGUgL1VzZU5vbmUgL1BhZ2VzIDYgMCBSIC9UeXBlIC9DYXRhbG9nCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9BdXRob3IgKGFub255bW91cykgL0NyZWF0aW9uRGF0ZSAoRDoyMDI2MTIwODE5MDgxOSswMCcwMCcpIC9DcmVhdG9yIChhbm9ueW1vdXMpIC9LZXl3b3JkcyAoKSAvTW9kRGF0ZSAoRDoyMDI2MTIwODE5MDgxOSswMCcwMCcpIC9Qcm9kdWNlciAoUmVwb3J0TGFiIFBERiBMaWJyYXJ5IC0gXChvcGVuc291cmNlXCkpIAogIC9TdWJqZWN0ICh1bnNwZWNpZmllZCkgL1RpdGxlICh1bnRpdGxlZCkgL1RyYXBwZWQgL0ZhbHNlCj4+CmVuZG9iago2IDAgb2JqCjw8Ci9Db3VudCAxIC9LaWRzIFsgMyAwIFIgXSAvVHlwZSAvUGFnZXMKPj4KZW5kb2JqCjcgMCBvYmoKPDwKL0ZpbHRlciBbIC9BU0NJSTg1RGVjb2RlIC9GbGF0ZURlY29kZSBdIC9MZW5ndGggMTI0Cj4+CnN0cmVhbQpHYXBRaDBFPUYsMFVcSDNUXHBOWVReUUtrP3RjPklQLDtXI1UxXjIzaWhQRU1fP0NXNEtJU2k8O0Q6JGE6XkcwQ2NqMy9uLkxGQUM8KEtVKmJ1YDdsLW5cNjpicSg7ODlpNWo+ZG82VXA7QChZT2t1SFhDIS86QGdDXX4+ZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgOAowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwNjEgMDAwMDAgbiAKMDAwMDAwMDA5MiAwMDAwMCBuIAowMDAwMDAwMTk5IDAwMDAwIG4gCjAwMDAwMDA0MDIgMDAwMDAgbiAKMDAwMDAwMDQ3MCAwMDAwMCBuIAowMDAwMDAwNzMxIDAwMDAwIG4gCjAwMDAwMDA3OTAgMDAwMDAgbiAKdHJhaWxlcgo8PAovSUQgCls8Zjc2Njk3MjZjOTg3NWJhYzY5ODEwMjk3ZmRiZjQ5NGQ+PGY3NjY5NzI2Yzk4NzViYWM2OTgxMDI5N2ZkYmY0OTRkPl0KJSBSZXBvcnRMYWIgZ2VuZXJhdGVkIFBERiBkb2N1bWVudCAtLSBkaWdlc3QgKG9wZW5zb3VyY2UpCgovSW5mbyA1IDAgUgovUm9vdCA0IDAgUgovU2l6ZSA4Cj4+CnN0YXJ0eHJlZgoxMDA0CiUlRU9GCg==";
export function SubmittedCv({ path }: { path: string }) {
  const { session } = useAuth();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function open() {
    setBusy(true);
    setError("");
    try {
      if (!session) throw Error("Please sign in.");
      if (Platform.OS === "web") {
        let blob: Blob;
        if (process.env.EXPO_PUBLIC_USE_MOCKS === "true") {
          blob = new Blob(
            [Uint8Array.from(atob(samplePdf), (c) => c.charCodeAt(0))],
            { type: "application/pdf" },
          );
        } else {
          const response = await fetch(API_URL + path, {
            headers: { Authorization: "Bearer " + session.token },
          });
          if (!response.ok)
            throw Error("CV download failed (" + response.status + ").");
          blob = await response.blob();
        }
        const url = URL.createObjectURL(blob),
          link = document.createElement("a");
        link.href = url;
        link.download = "submitted-cv.pdf";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        return;
      }
      if (!FS.cacheDirectory) throw Error("Sign in to view the submitted CV.");
      const local = FS.cacheDirectory + "cv-" + Date.now() + ".pdf";
      if (process.env.EXPO_PUBLIC_USE_MOCKS === "true") {
        await FS.writeAsStringAsync(local, samplePdf, {
          encoding: FS.EncodingType.Base64,
        });
      } else {
        const result = await FS.downloadAsync(API_URL + path, local, {
          headers: { Authorization: "Bearer " + session.token },
        });
        if (result.status !== 200) {
          await FS.deleteAsync(local, { idempotent: true });
          throw Error("CV download failed (" + result.status + ").");
        }
      }
      const uri = await FS.getContentUriAsync(local);
      await startActivityAsync("android.intent.action.VIEW", {
        data: uri,
        type: "application/pdf",
        flags: 1,
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <ErrorBanner message={error} onRetry={open} />
      <Button title="Open submitted PDF" loading={busy} onPress={open} />
    </>
  );
}
