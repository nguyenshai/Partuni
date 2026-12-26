# Unit testing agent: application/recruiter

- Component: `backend/src/main/java/com/partuni/application/recruiter/ApplicantSummary.java`, `backend/src/main/java/com/partuni/application/recruiter/DecisionRequest.java`, `backend/src/main/java/com/partuni/application/recruiter/RecruiterApplicationController.java`, `backend/src/main/java/com/partuni/application/recruiter/RecruiterApplicationDetail.java`, `backend/src/main/java/com/partuni/application/recruiter/RecruiterApplicationService.java`
- Test script: `backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest.java`
- Run at: 2026-12-26 10:56, 2.3 minutes
- Repairs used: 0 of 2
- Cases: 46/46 passed, 5 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| RecordTests: DecisionRequest_keepsRawValuesWithoutValidation | Passed |
| RecordTests: RecruiterApplicationDetail_cvInfoKeepsItsComponents | Passed |
| RecordTests: ApplicantSummary_keepsItsComponents | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_listRejectsAPageSizeOutOfRange(int)[1] | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_listRejectsAPageSizeOutOfRange(int)[2] | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_getPropagatesNotFound | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_listWithoutPagingAsksForTheFullList | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_cvIsAPdfAttachment | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_getReturnsTheServiceDetail | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_listRejectsANegativePage | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_decidePassesAMissingBodyToTheService | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_listPassesTheStatusAndPage | Passed |
| RecruiterApplicationControllerTests: RecruiterApplicationController_decideDelegatesTheRequest | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideSavesTheStatusAndItsHistoryRow(String)[1] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideSavesTheStatusAndItsHistoryRow(String)[2] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideSavesTheStatusAndItsHistoryRow(String)[3] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideAccepts500CharactersMeasuredAfterTrimming | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideChecksExistenceBeforeTheBody | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideHidesAnotherRecruitersApplication | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_listForJobReturnsNothingForAPageStartingAtTheEnd | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_listForJobRejectsAnotherRecruitersJob | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideRefusesASecondDecision(String)[1] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideRefusesASecondDecision(String)[2] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[1] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[2] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[3] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[4] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[5] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideTurnsAConcurrentSaveIntoAConflict | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideChecksTheBodyBeforeTheConflict | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_listForJobReturnsEveryApplicationInRepositoryOrder | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideReportsBothInvalidFields | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_getReportsAMissingApplication | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideTurnsALockingFailureAtCommitIntoAConflict | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_listForJobFiltersByStatusBeforeCuttingThePage | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_submittedCvReturnsTheStoredFile | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideStoresNoMessageWhenItIsMissingOrBlank(String)[1] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideStoresNoMessageWhenItIsMissingOrBlank(String)[2] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideStoresNoMessageWhenItIsMissingOrBlank(String)[3] | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideRejects501Characters | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_getBuildsTheDetailWithoutChangingTheStatus | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_getPropagatesAMissingSnapshot | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_getHidesAnotherRecruitersApplication | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_decideRejectsAMissingBody | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_submittedCvHidesAnotherRecruitersFile | Passed |
| RecruiterApplicationServiceTests: RecruiterApplicationService_listForJobReportsAnUnknownJob | Passed |
