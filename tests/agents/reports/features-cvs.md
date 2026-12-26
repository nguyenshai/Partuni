# Unit testing agent: features/cvs

- Component: `mobile/src/features/cvs/api.ts`, `mobile/src/features/cvs/hooks/useCvList.ts`, `mobile/src/features/cvs/hooks/useScanCv.ts`, `mobile/src/features/cvs/scan.ts`, `mobile/src/features/cvs/screens/CvListScreen.tsx`, `mobile/src/features/cvs/screens/ScanCvScreen.tsx`
- Test script: `mobile/src/__tests__/generated/features-cvs.generated.test.tsx`
- Run at: 2026-12-26 11:27, 2.1 minutes
- Repairs used: 0 of 2
- Cases: 82/82 passed, 6 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| api api listCvs returns the server list | Passed |
| api api uploadCv posts the file and the trimmed name | Passed |
| api api uploadCv omits a blank name (undefined) and defaults the type | Passed |
| api api uploadCv omits a blank name ("") and defaults the type | Passed |
| api api uploadCv omits a blank name ("   ") and defaults the type | Passed |
| api api renameCv patches an encoded id | Passed |
| api api deleteCv resolves with nothing | Passed |
| api api deleteCv passes on a failure | Passed |
| api api cvDownloadPath encodes the id | Passed |
| useCvList useCvList loads the list | Passed |
| useCvList useCvList pick selects a PDF and suggests a name | Passed |
| useCvList useCvList pick falls back to cv.pdf when the asset has no name | Passed |
| useCvList useCvList pick accepts a .pdf name with another MIME type | Passed |
| useCvList useCvList pick rejects {"mimeType": "image/png", "name": "a.png"} | Passed |
| useCvList useCvList pick rejects {"name": "a.pdf", "size": 10485761} | Passed |
| useCvList useCvList pick ignores an empty result {"assets": null, "canceled": true} | Passed |
| useCvList useCvList pick ignores an empty result {"assets": [Array], "canceled": false} | Passed |
| useCvList useCvList pick ignores an empty result {"canceled": false} | Passed |
| useCvList useCvList pick reports a picker failure | Passed |
| useCvList useCvList upload does nothing without a file | Passed |
| useCvList useCvList upload clears the selection and reloads | Passed |
| useCvList useCvList upload keeps the selection and shows field errors | Passed |
| useCvList useCvList openCv ignores a double tap while opening | Passed |
| useCvList useCvList openCv shows a failure and allows another try | Passed |
| useCvList useCvList saveName does nothing when no CV is being renamed | Passed |
| useCvList useCvList saveName rejects a blank name | Passed |
| useCvList useCvList saveName sends the trimmed name and reloads | Passed |
| useCvList useCvList saveName ignores a second call once saving is rendered | Passed |
| useCvList useCvList saveName handles [ApiError: Invalid data.] | Passed |
| useCvList useCvList saveName handles [ApiError: Server error.] | Passed |
| useCvList useCvList saveName handles [ApiError: Not found.] | Passed |
| useCvList useCvList confirmDelete asks first and removes on confirm | Passed |
| useCvList useCvList remove failure [ApiError: Not found.] | Passed |
| useCvList useCvList remove failure [ApiError: In use.] | Passed |
| useScanCv useScanCv capture adds and retakes pages | Passed |
| useScanCv useScanCv move and remove rearrange pages | Passed |
| useScanCv useScanCv capture ignores a result without a picture {"canceled": true} | Passed |
| useScanCv useScanCv capture ignores a result without a picture {"assets": [Array], "canceled": false} | Passed |
| useScanCv useScanCv capture ignores a result without a picture {"assets": [Array], "canceled": false} | Passed |
| useScanCv useScanCv capture explains a denied permission and leaves | Passed |
| useScanCv useScanCv capture reports a camera failure | Passed |
| useScanCv useScanCv capture stops at the page limit but still allows a retake | Passed |
| useScanCv useScanCv upload does nothing without pages | Passed |
| useScanCv useScanCv upload prints A4, uploads and goes back with file info {"exists": true, "size": 100} | Passed |
| useScanCv useScanCv upload prints A4, uploads and goes back with file info {"exists": false} | Passed |
| useScanCv useScanCv upload prints A4, uploads and goes back with file info {"exists": true} | Passed |
| useScanCv useScanCv upload failure keeps the pages | Passed |
| useScanCv useScanCv upload blocks a double send and the camera while busy | Passed |
| scan scan movePage moves a page without changing the input | Passed |
| scan scan movePage returns the same list for -1 to 0 | Passed |
| scan scan movePage returns the same list for 0 to 3 | Passed |
| scan scan movePage returns the same list for 1 to 1 | Passed |
| scan scan movePage returns the same list for 0.5 to 1 | Passed |
| scan scan removePage removes first and last | Passed |
| scan scan removePage returns the same list for index -1 | Passed |
| scan scan removePage returns the same list for index 3 | Passed |
| scan scan removePage returns the same list for index 1.5 | Passed |
| scan scan pagesHtml breaks before every page after the first | Passed |
| scan scan scanName trims the typed name | Passed |
| scan scan scanName defaults to the UTC date | Passed |
| scan scan uploadScan accepts exactly 10 MB | Passed |
| scan scan uploadScan refuses more than 10 MB | Passed |
| scan scan uploadScan uploads when the size is unknown | Passed |
| scan scan uploadScan returns a print failure instead of throwing | Passed |
| scan scan uploadScan returns the server file error | Passed |
| CvListScreen CvListScreen lists CVs with size and date | Passed |
| CvListScreen CvListScreen shows the empty state | Passed |
| CvListScreen CvListScreen shows a load error and retries | Passed |
| CvListScreen CvListScreen opens the scan screen | Passed |
| CvListScreen CvListScreen picks and uploads a file | Passed |
| CvListScreen CvListScreen shows a file error | Passed |
| CvListScreen CvListScreen disables Open while a CV is opening | Passed |
| CvListScreen CvListScreen renames a CV in the sheet | Passed |
| CvListScreen CvListScreen closes the rename sheet with Cancel | Passed |
| CvListScreen CvListScreen removes a CV after confirmation | Passed |
| ScanCvScreen ScanCvScreen starts without pages or upload button | Passed |
| ScanCvScreen ScanCvScreen shows, moves and removes pages | Passed |
| ScanCvScreen ScanCvScreen retakes a page | Passed |
| ScanCvScreen ScanCvScreen notes the page limit | Passed |
| ScanCvScreen ScanCvScreen disables controls while uploading | Passed |
| ScanCvScreen ScanCvScreen shows a separate file error | Passed |
| ScanCvScreen ScanCvScreen does not repeat a file error equal to the message | Passed |
