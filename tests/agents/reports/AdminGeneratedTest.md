# Unit testing agent: admin

- Component: `backend/src/main/java/com/partuni/admin/AccountStateChange.java`, `backend/src/main/java/com/partuni/admin/AccountStateChangeRepository.java`, `backend/src/main/java/com/partuni/admin/AdminJobController.java`, `backend/src/main/java/com/partuni/admin/AdminJobDetail.java`, `backend/src/main/java/com/partuni/admin/AdminJobService.java`, `backend/src/main/java/com/partuni/admin/AdminJobSummary.java`, `backend/src/main/java/com/partuni/admin/AdminUserController.java`, `backend/src/main/java/com/partuni/admin/AdminUserService.java`, `backend/src/main/java/com/partuni/admin/AdminVerificationController.java`, `backend/src/main/java/com/partuni/admin/HideJobRequest.java`, `backend/src/main/java/com/partuni/admin/JobModeration.java`, `backend/src/main/java/com/partuni/admin/JobModerationReasons.java`, `backend/src/main/java/com/partuni/admin/JobModerationRepository.java`, `backend/src/main/java/com/partuni/admin/RestoreJobRequest.java`, `backend/src/main/java/com/partuni/admin/StateChangeRequest.java`, `backend/src/main/java/com/partuni/admin/UserDetail.java`, `backend/src/main/java/com/partuni/admin/UserSummary.java`
- Test script: `backend/src/test/java/com/partuni/admin/AdminGeneratedTest.java`
- Run at: 2026-12-26 10:43, 2.7 minutes
- Repairs used: 0 of 2
- Cases: 80/80 passed, 17 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| JobModerationReasonsTests: JobModerationReasons_aNullCollectionIsNotAccepted | Passed |
| JobModerationReasonsTests: JobModerationReasons_aSingleJobWithoutARecordIsAbsent | Passed |
| JobModerationReasonsTests: JobModerationReasons_onlyJobsWhoseNewestRowIsAHideAreReturned | Passed |
| JobModerationReasonsTests: JobModerationReasons_emptyInputDoesNotQueryTheDatabase | Passed |
| AdminVerificationControllerTests: AdminVerificationController_decideUsesTheCallersAccountId | Passed |
| AdminVerificationControllerTests: AdminVerificationController_listPassesTheStatusThrough | Passed |
| AdminVerificationControllerTests: AdminVerificationController_getReturnsTheServiceDetail | Passed |
| AdminVerificationControllerTests: AdminVerificationController_decidePropagatesConflicts | Passed |
| AdminUserServiceTests: AdminUserService_summaryRowMapperReadsEveryColumn | Passed |
| AdminUserServiceTests: AdminUserService_suspendSavesTheStateAndTheTrimmedReason | Passed |
| AdminUserServiceTests: AdminUserService_reactivateChecksTheReasonLengthBeforeTheState | Passed |
| AdminUserServiceTests: AdminUserService_suspendAcceptsAReasonOf500Characters | Passed |
| AdminUserServiceTests: AdminUserService_getThrowsNotFoundWhenNoRowMatches | Passed |
| AdminUserServiceTests: AdminUserService_suspendRejectsAReasonOf501Characters | Passed |
| AdminUserServiceTests: AdminUserService_suspendUsesTheDefaultReasonForABlankOne | Passed |
| AdminUserServiceTests: AdminUserService_listIgnoresABlankQuery | Passed |
| AdminUserServiceTests: AdminUserService_reactivateThrowsNotFoundForAnUnknownAccount | Passed |
| AdminUserServiceTests: AdminUserService_getReturnsTheSummaryWithItsHistory | Passed |
| AdminUserServiceTests: AdminUserService_reactivateRejectsAnActiveAccount | Passed |
| AdminUserServiceTests: AdminUserService_suspendRejectsAnAlreadySuspendedAccount | Passed |
| AdminUserServiceTests: AdminUserService_historyRowMapperReadsEveryColumn | Passed |
| AdminUserServiceTests: AdminUserService_reactivateSavesTheStateWithTheDefaultReason | Passed |
| AdminUserServiceTests: AdminUserService_listWithoutFiltersPassesNoArguments | Passed |
| AdminUserServiceTests: AdminUserService_suspendThrowsNotFoundForAnUnknownAccount | Passed |
| AdminUserServiceTests: AdminUserService_listAppliesEveryFilterInOrderAndEscapesTheQuery | Passed |
| AdminUserServiceTests: AdminUserService_suspendRejectsTheAdminsOwnAccount | Passed |
| AdminUserControllerTests: AdminUserController_listPassesTheFiltersThrough | Passed |
| AdminUserControllerTests: AdminUserController_getReturnsTheServiceDetail | Passed |
| AdminUserControllerTests: AdminUserController_reactivatePassesTheReason | Passed |
| AdminUserControllerTests: AdminUserController_suspendWithoutABodyPassesANullReason | Passed |
| AdminUserControllerTests: AdminUserController_reactivateWithoutABodyPassesANullReason | Passed |
| AdminUserControllerTests: AdminUserController_suspendPassesTheReason | Passed |
| AdminJobServiceTests: AdminJobService_hideTreatsAMissingJobVersionAsStale | Passed |
| AdminJobServiceTests: AdminJobService_hideChecksNotFoundBeforeTheBody | Passed |
| AdminJobServiceTests: AdminJobService_listTrimsLowercasesAndEscapesTheKeyword | Passed |
| AdminJobServiceTests: AdminJobService_hideNamesEveryMissingField | Passed |
| AdminJobServiceTests: AdminJobService_restoreRejectsAnAlreadyVisibleJob | Passed |
| AdminJobServiceTests: AdminJobService_listIgnoresABlankKeyword | Passed |
| AdminJobServiceTests: AdminJobService_getFailsOnAJobWithoutAVersion | Passed |
| AdminJobServiceTests: AdminJobService_listRowMapperAcceptsMissingDates | Passed |
| AdminJobServiceTests: AdminJobService_getBuildsTheDetailWithFormattedSalary | Passed |
| AdminJobServiceTests: AdminJobService_listRowMapperReadsEveryColumn | Passed |
| AdminJobServiceTests: AdminJobService_restoreRejectsAStaleVersion | Passed |
| AdminJobServiceTests: AdminJobService_listWithoutFiltersExcludesDraftsAndOrdersNewestFirst | Passed |
| AdminJobServiceTests: AdminJobService_restoreThrowsNotFoundForAnUnknownJob | Passed |
| AdminJobServiceTests: AdminJobService_getHistoryRowMapperReadsEveryColumn | Passed |
| AdminJobServiceTests: AdminJobService_getThrowsNotFoundForAnUnknownJob | Passed |
| AdminJobServiceTests: AdminJobService_restoreMakesTheJobVisibleAndSavesTheTrimmedReason | Passed |
| AdminJobServiceTests: AdminJobService_hideRejectsAnAlreadyHiddenJob | Passed |
| AdminJobServiceTests: AdminJobService_getHidesDraftsAsNotFound | Passed |
| AdminJobServiceTests: AdminJobService_hideAcceptsANoteOf500CharactersAfterTrimming | Passed |
| AdminJobServiceTests: AdminJobService_hideSavesTheJobThenTheAuditRow | Passed |
| AdminJobServiceTests: AdminJobService_restoreAcceptsAReasonOf500Characters | Passed |
| AdminJobServiceTests: AdminJobService_hideWithoutANoteSavesOnlyTheCategoryLabel | Passed |
| AdminJobServiceTests: AdminJobService_hideRejectsAStaleVersion | Passed |
| AdminJobServiceTests: AdminJobService_restoreRejectsAReasonOf501Characters | Passed |
| AdminJobServiceTests: AdminJobService_hideDoesNotWriteTheAuditRowWhenSavingTheJobFails | Passed |
| AdminJobServiceTests: AdminJobService_restoreRequiresAReasonAndAVersion | Passed |
| AdminJobServiceTests: AdminJobService_hideRejectsANoteOf501Characters | Passed |
| AdminJobControllerTests: AdminJobController_getReturnsTheServiceDetail | Passed |
| AdminJobControllerTests: AdminJobController_listPassesTheFiltersThrough | Passed |
| AdminJobControllerTests: AdminJobController_getPropagatesNotFound | Passed |
| AdminJobControllerTests: AdminJobController_hideUsesTheCallersAccountId | Passed |
| AdminJobControllerTests: AdminJobController_restoreUsesTheCallersAccountId | Passed |
| RecordTests: UserDetail_keepsItsStateHistory | Passed |
| RecordTests: StateChangeRequest_reasonIsOptional | Passed |
| RecordTests: UserSummary_displayNameMayBeNull | Passed |
| RecordTests: HideJobRequest_keepsItsValuesIncludingNulls | Passed |
| RecordTests: HideJobRequest_everyCategoryHasItsLabel | Passed |
| RecordTests: RestoreJobRequest_keepsItsValues | Passed |
| RecordTests: AdminJobDetail_keepsVersionAndHistory | Passed |
| RecordTests: AdminJobSummary_equalValuesMakeEqualRows | Passed |
| RepositoryTests: AccountStateChangeRepository_isAJpaRepositoryOfAccountStateChangeByUuid | Passed |
| RepositoryTests: JobModerationRepository_isAJpaRepositoryOfJobModerationByUuid | Passed |
| JobModerationTests: JobModeration_jpaConstructorLeavesFieldsEmpty | Passed |
| JobModerationTests: JobModeration_constructorKeepsEveryValueAndGeneratesAnId | Passed |
| JobModerationTests: JobModeration_actionsAreHideAndRestoreOnly | Passed |
| AccountStateChangeTests: AccountStateChange_constructorKeepsEveryValueAndGeneratesAnId | Passed |
| AccountStateChangeTests: AccountStateChange_eachRowGetsItsOwnId | Passed |
| AccountStateChangeTests: AccountStateChange_jpaConstructorLeavesFieldsEmpty | Passed |
