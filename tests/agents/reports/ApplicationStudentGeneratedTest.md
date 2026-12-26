# Unit testing agent: application/student

- Component: `backend/src/main/java/com/partuni/application/student/ApplicationController.java`, `backend/src/main/java/com/partuni/application/student/ApplicationListItem.java`, `backend/src/main/java/com/partuni/application/student/ApplicationResponse.java`, `backend/src/main/java/com/partuni/application/student/ApplicationService.java`, `backend/src/main/java/com/partuni/application/student/ApplyRequest.java`, `backend/src/main/java/com/partuni/application/student/ApplyResult.java`, `backend/src/main/java/com/partuni/application/student/StudentApplicationDetail.java`
- Test script: `backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest.java`
- Run at: 2026-12-26 10:59, 2.5 minutes
- Repairs used: 0 of 2
- Cases: 45/45 passed, 7 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| ApplicationControllerTests: applicationControllerApplyPassesOnServiceErrors | Passed |
| ApplicationControllerTests: applicationControllerApplyAnswers201ForANewApplication | Passed |
| ApplicationControllerTests: applicationControllerApplyTurnsAMissingBodyIntoAnEmptyRequest | Passed |
| ApplicationControllerTests: applicationControllerGetReturnsTheDetail | Passed |
| ApplicationControllerTests: applicationControllerCvReturnsAPdfAttachment | Passed |
| ApplicationControllerTests: applicationControllerApplyAnswers200ForAnExistingApplication | Passed |
| ApplicationControllerTests: applicationControllerListPassesTheStatusFilter | Passed |
| ApplicationControllerTests: applicationControllerGetPassesOnNotFound | Passed |
| ApplicationControllerTests: applicationControllerCvPassesOnNotFound | Passed |
| ApplicationControllerTests: applicationControllerListWithoutAStatusAsksForEverything | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresAName(String)[1] | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresAName(String)[2] | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresAName(String)[3] | Passed |
| ApplicationServiceTests: applicationServiceSubmittedCvHidesApplicationsOfOthers | Passed |
| ApplicationServiceTests: applicationServiceApplyRejectsACoverNoteOf1001Characters | Passed |
| ApplicationServiceTests: applicationServiceApplyRethrowsAnIntegrityErrorThatIsNotADuplicate | Passed |
| ApplicationServiceTests: applicationServiceApplyAcceptsACoverNoteOf1000CharactersAfterTrimming | Passed |
| ApplicationServiceTests: applicationServiceListOwnFiltersByStatus | Passed |
| ApplicationServiceTests: applicationServiceApplyReturnsTheExistingApplicationWithoutFurtherChecks | Passed |
| ApplicationServiceTests: applicationServiceApplyReportsAMissingJobFirst | Passed |
| ApplicationServiceTests: applicationServiceApplyStoresTheSnapshotAndTheFirstHistoryEvent | Passed |
| ApplicationServiceTests: applicationServiceListOwnKeepsTheRepositoryOrderAndMapsEveryField | Passed |
| ApplicationServiceTests: applicationServiceGetOwnAssemblesTheDetail | Passed |
| ApplicationServiceTests: applicationServiceApplyPassesOnAnUnusableCv | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresAValidContactEmail(String)[1] | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresAValidContactEmail(String)[2] | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresAValidContactEmail(String)[3] | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresAValidContactEmail(String)[4] | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresAValidContactEmail(String)[5] | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresAProfile | Passed |
| ApplicationServiceTests: applicationServiceListOwnFailsWhenAJobIsMissing | Passed |
| ApplicationServiceTests: applicationServiceGetOwnHidesApplicationsOfOthers | Passed |
| ApplicationServiceTests: applicationServiceApplyRejectsAClosedJobBeforeCheckingTheCv | Passed |
| ApplicationServiceTests: applicationServiceApplyFailsWhenTheSnapshotCannotBeSerialized | Passed |
| ApplicationServiceTests: applicationServiceApplyCreatesAPendingApplication | Passed |
| ApplicationServiceTests: applicationServiceSubmittedCvReturnsTheStoredFile | Passed |
| ApplicationServiceTests: applicationServiceApplyStoresAMissingOrBlankCoverNoteAsNull(String)[1] | Passed |
| ApplicationServiceTests: applicationServiceApplyStoresAMissingOrBlankCoverNoteAsNull(String)[2] | Passed |
| ApplicationServiceTests: applicationServiceApplyStoresAMissingOrBlankCoverNoteAsNull(String)[3] | Passed |
| ApplicationServiceTests: applicationServiceApplyStoresAMissingOrBlankCoverNoteAsNull(String)[4] | Passed |
| ApplicationServiceTests: applicationServiceApplyRequiresACv | Passed |
| ApplicationServiceTests: applicationServiceApplyReturnsTheWinnerOfAConcurrentDuplicate | Passed |
| ApplicationServiceTests: applicationServiceListOwnIsEmptyWithoutApplications | Passed |
| ApplicationResponseTests: applicationResponseOfNullIsRejected | Passed |
| ApplicationResponseTests: applicationResponseCopiesTheFieldsOfTheApplication | Passed |
