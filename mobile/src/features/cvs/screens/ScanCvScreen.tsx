import { Image, Text, View } from "react-native";
import { Button } from "@/shared/components/Button";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, PageTitle, Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { MAX_SCAN_PAGES } from "@/features/cvs/scan";
import { useScanCv } from "@/features/cvs/hooks/useScanCv";

export default function ScanCvScreen() {
  const { pages, displayName, setDisplayName, busy, message, fileError, capture, remove, move, upload } = useScanCv();
  const footer =
    pages.length > 0 ? (
      <Button testID="scanCv.uploadButton" title="Create PDF and upload" onPress={upload} loading={busy} disabled={busy} />
    ) : null;
  return (
    <Screen footer={footer}>
      <PageTitle title="Scan a paper CV" subtitle="Take one photo per page. They are joined into a single PDF on this phone." />
      <ErrorBanner message={message} />
      {fileError && fileError !== message ? (
        <Text testID="scanCv.fileError" className="mb-3 text-sm text-error">
          {fileError}
        </Text>
      ) : null}

      <Button
        testID="scanCv.captureButton"
        title={pages.length === 0 ? "Take first photo" : "Add another page"}
        variant={pages.length === 0 ? "primary" : "secondary"}
        onPress={() => capture()}
        disabled={busy}
        className="mb-4"
      />

      {pages.map((data, i) => (
        <Card key={`${i}-${data.length}`} testID={`scanCv.page.${i}`}>
          <Text className="mb-2 text-base font-semibold text-ink">
            Page {i + 1} of {pages.length}
          </Text>
          <Image source={{ uri: `data:image/jpeg;base64,${data}` }} resizeMode="contain" className="mb-3 h-64 w-full rounded-lg bg-panel" />
          <View className="flex-row flex-wrap">
            <Button testID={`scanCv.moveUp.${i}`} title="Move up" variant="secondary" disabled={busy || i === 0} onPress={() => move(i, i - 1)} className="mb-2 mr-2" />
            <Button
              testID={`scanCv.moveDown.${i}`}
              title="Move down"
              variant="secondary"
              disabled={busy || i === pages.length - 1}
              onPress={() => move(i, i + 1)}
              className="mb-2 mr-2"
            />
            <Button testID={`scanCv.retake.${i}`} title="Retake" variant="secondary" disabled={busy} onPress={() => capture(i)} className="mb-2 mr-2" />
            <Button testID={`scanCv.remove.${i}`} title="Remove" variant="danger" disabled={busy} onPress={() => remove(i)} className="mb-2" />
          </View>
        </Card>
      ))}
      {pages.length >= MAX_SCAN_PAGES ? <Text className="mb-3 text-sm text-muted">That is the most pages a scan can have.</Text> : null}

      {pages.length > 0 ? (
        <TextField
          testID="scanCv.displayName"
          label="CV name"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Scanned CV"
          maxLength={100}
          editable={!busy}
        />
      ) : null}
    </Screen>
  );
}
