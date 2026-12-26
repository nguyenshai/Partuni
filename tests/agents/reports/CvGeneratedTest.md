# Unit testing agent: cv

- Component: `backend/src/main/java/com/partuni/cv/CVController.java`, `backend/src/main/java/com/partuni/cv/CVFile.java`, `backend/src/main/java/com/partuni/cv/CVResponse.java`, `backend/src/main/java/com/partuni/cv/CVService.java`, `backend/src/main/java/com/partuni/cv/CVVersion.java`, `backend/src/main/java/com/partuni/cv/CVVersionRepository.java`, `backend/src/main/java/com/partuni/cv/PdfValidator.java`, `backend/src/main/java/com/partuni/cv/RenameRequest.java`
- Test script: `backend/src/test/java/com/partuni/cv/CvGeneratedTest.java`
- Run at: 2026-12-26 10:36, 1.6 minutes
- Repairs used: 0 of 2
- Cases: 45/45 passed, 8 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| CVControllerTests: CVControllerUploadPropagatesAReadFailure | Passed |
| CVControllerTests: CVControllerDownloadReturnsAPdfAttachment | Passed |
| CVControllerTests: CVControllerDeleteArchivesTheCv | Passed |
| CVControllerTests: CVControllerDeletePropagatesNotFound | Passed |
| CVControllerTests: CVControllerUploadPassesTheBytesAndNames | Passed |
| CVControllerTests: CVControllerListUsesTheCallersAccount | Passed |
| CVControllerTests: CVControllerRenamePassesTheNewName | Passed |
| PdfValidatorTests: PdfValidatorRejectsAFileOneByteOverTheLimit | Passed |
| PdfValidatorTests: PdfValidatorRejectsContentWithoutThePdfHeader | Passed |
| PdfValidatorTests: PdfValidatorAcceptsAReadablePdfAndClosesIt | Passed |
| PdfValidatorTests: PdfValidatorRejectsNullAndEmptyFiles | Passed |
| PdfValidatorTests: PdfValidatorReportsAParseErrorAsNotReadable | Passed |
| PdfValidatorTests: PdfValidatorRejectsADocumentWithoutPages | Passed |
| PdfValidatorTests: PdfValidatorReportsAPasswordErrorAsPasswordProtected | Passed |
| PdfValidatorTests: PdfValidatorAcceptsAFileExactlyAtTheLimit | Passed |
| PdfValidatorTests: PdfValidatorRejectsAnEncryptedDocument | Passed |
| CVServiceTests: CVServiceRequireUsableOwnedCvRejectsARemovedCv | Passed |
| CVServiceTests: CVServiceBaseNameDropsUnixAndWindowsPaths | Passed |
| CVServiceTests: CVServiceArchiveOfAMissingCvIsNotFound | Passed |
| CVServiceTests: CVServiceBaseNameKeepsTheTailOfALongName | Passed |
| CVServiceTests: CVServiceUploadRejectsADisplayNameOf256Characters | Passed |
| CVServiceTests: CVServiceRenameAllows255CharactersButNot256 | Passed |
| CVServiceTests: CVServiceListMapsTheRepositoryResultInOrder | Passed |
| CVServiceTests: CVServiceDownloadFailsWhenTheStoredFileIsMissing | Passed |
| CVServiceTests: CVServiceUploadFallsBackToCvWhenNothingIsLeftOfTheFilename | Passed |
| CVServiceTests: CVServiceUploadWithoutDisplayNameUsesTheFilenameWithoutPdf | Passed |
| CVServiceTests: CVServiceDownloadOfAnArchivedCvIsNotFound | Passed |
| CVServiceTests: CVServiceUploadValidatesThenSavesThenStores | Passed |
| CVServiceTests: CVServiceListIsEmptyWhenThereAreNoCvs | Passed |
| CVServiceTests: CVServiceRequireUsableOwnedCvIsNotFoundForAnUnownedCv | Passed |
| CVServiceTests: CVServiceRenameTrimsAndAppliesTheName | Passed |
| CVServiceTests: CVServiceRenameOfAnArchivedCvIsNotFound | Passed |
| CVServiceTests: CVServiceBaseNameDefaultsWhenThereIsNoName | Passed |
| CVServiceTests: CVServiceArchiveSetsTheClockTime | Passed |
| CVServiceTests: CVServiceBaseNameDoesNotSplitASurrogatePair | Passed |
| CVServiceTests: CVServiceUploadStoresNothingWhenValidationFails | Passed |
| CVServiceTests: CVServiceRenameRejectsAMissingOrBlankName | Passed |
| CVServiceTests: CVServiceDownloadReturnsTheOriginalFilenameAndBytes | Passed |
| CVServiceTests: CVServiceUploadAcceptsADisplayNameOf255Characters | Passed |
| CVServiceTests: CVServiceRequireUsableOwnedCvReturnsAnActiveCv | Passed |
| CVResponseTests: CVResponseFromCopiesTheVisibleFields | Passed |
| CVVersionTests: CVVersionRenameChangesOnlyTheDisplayName | Passed |
| CVVersionTests: CVVersionNoArgumentConstructorLeavesTheFieldsEmpty | Passed |
| CVVersionTests: CVVersionArchiveRecordsTheTime | Passed |
| CVVersionTests: CVVersionConstructorSetsTheFieldsAndTheStorageKey | Passed |
