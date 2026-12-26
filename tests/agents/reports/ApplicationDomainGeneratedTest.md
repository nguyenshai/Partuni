# Unit testing agent: application/domain

- Component: `backend/src/main/java/com/partuni/application/domain/Application.java`, `backend/src/main/java/com/partuni/application/domain/ApplicationRepository.java`, `backend/src/main/java/com/partuni/application/domain/ApplicationsOfJobs.java`, `backend/src/main/java/com/partuni/application/domain/ApplicationStatus.java`, `backend/src/main/java/com/partuni/application/domain/ApplicationStatusHistory.java`, `backend/src/main/java/com/partuni/application/domain/ApplicationStatusHistoryRepository.java`, `backend/src/main/java/com/partuni/application/domain/ApplicationViews.java`, `backend/src/main/java/com/partuni/application/domain/HistoryEntry.java`, `backend/src/main/java/com/partuni/application/domain/Pdf.java`, `backend/src/main/java/com/partuni/application/domain/SubmittedInformation.java`, `backend/src/main/java/com/partuni/application/domain/SubmittedInformationRepository.java`
- Test script: `backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest.java`
- Run at: 2026-12-26 10:54, 1.9 minutes
- Repairs used: 0 of 2
- Cases: 52/52 passed, 11 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| RepositoryTest: ApplicationStatusHistoryRepository_declaresTheOrderedFinder | Passed |
| RepositoryTest: ApplicationRepository_countByJobIdsGroupsByJob | Passed |
| RepositoryTest: SubmittedInformationRepository_isAJpaRepositoryKeyedByUuid | Passed |
| RepositoryTest: ApplicationRepository_declaresItsFinders | Passed |
| PdfTest: Pdf_attachmentAllowsAnEmptyFile | Passed |
| PdfTest: Pdf_attachmentOfNoFileIsAnError | Passed |
| PdfTest: Pdf_attachmentReturnsTheBytesAsAPdfDownload | Passed |
| PdfTest: Pdf_attachmentEncodesANonAsciiFilename | Passed |
| HistoryEntryTest: HistoryEntry_exposesItsValuesAndComparesByValue | Passed |
| ApplicationViewsTest: ApplicationViews_cvDisplayNamePrefersTheNameAsSubmitted | Passed |
| ApplicationViewsTest: ApplicationViews_applicantNamesOfNoApplicationsIsEmpty | Passed |
| ApplicationViewsTest: ApplicationViews_cvFailsWhenTheVersionIsMissing | Passed |
| ApplicationViewsTest: ApplicationViews_infoReturnsTheSnapshot | Passed |
| ApplicationViewsTest: ApplicationViews_cvDisplayNameKeepsAnEmptySubmittedName | Passed |
| ApplicationViewsTest: ApplicationViews_cvFileReturnsTheStoredBytesEvenWhenArchived | Passed |
| ApplicationViewsTest: ApplicationViews_applicantNamesFailsOnOneUnreadableSnapshot | Passed |
| ApplicationViewsTest: ApplicationViews_cvDisplayNameFailsWithoutASnapshot | Passed |
| ApplicationViewsTest: ApplicationViews_applicantNamesFailsOnAJsonNullProfile | Passed |
| ApplicationViewsTest: ApplicationViews_profileWithANullStringIsAnIllegalArgument | Passed |
| ApplicationViewsTest: ApplicationViews_historyMapsEventsInRepositoryOrder | Passed |
| ApplicationViewsTest: ApplicationViews_profileRejectsUnreadableJson | Passed |
| ApplicationViewsTest: ApplicationViews_linksReadsTheList | Passed |
| ApplicationViewsTest: ApplicationViews_profileOfJsonNullIsNull | Passed |
| ApplicationViewsTest: ApplicationViews_applicantNamesMapsIdsToNamesAndSkipsMissingNames | Passed |
| ApplicationViewsTest: ApplicationViews_profileReadsTheJsonInItsOriginalOrder | Passed |
| ApplicationViewsTest: ApplicationViews_historyCanBeEmpty | Passed |
| ApplicationViewsTest: ApplicationViews_cvFileFailsWhenNothingIsStored | Passed |
| ApplicationViewsTest: ApplicationViews_linksCanBeEmpty | Passed |
| ApplicationViewsTest: ApplicationViews_infoFailsWithoutASnapshot | Passed |
| ApplicationViewsTest: ApplicationViews_linksRejectsAnObjectInsteadOfAList | Passed |
| ApplicationViewsTest: ApplicationViews_cvDisplayNameFallsBackToTheLibraryNameForOldRows | Passed |
| ApplicationViewsTest: ApplicationViews_cvFileDoesNotReadStorageWhenTheVersionIsMissing | Passed |
| ApplicationViewsTest: ApplicationViews_cvReturnsTheSubmittedVersion | Passed |
| ApplicationsOfJobsTest: ApplicationsOfJobs_duplicateRowsForOneJobFail | Passed |
| ApplicationsOfJobsTest: ApplicationsOfJobs_findsTheIdOfTheStudentsApplication | Passed |
| ApplicationsOfJobsTest: ApplicationsOfJobs_nullJobIdsAreAnError | Passed |
| ApplicationsOfJobsTest: ApplicationsOfJobs_returnsEmptyWhenTheStudentHasNotApplied | Passed |
| ApplicationsOfJobsTest: ApplicationsOfJobs_countsApplicationsPerJobAndOmitsJobsWithoutAny | Passed |
| ApplicationsOfJobsTest: ApplicationsOfJobs_countingNoJobsDoesNotQuery | Passed |
| SubmittedInformationTest: SubmittedInformation_allowsNoCoverNoteAndNoCvName | Passed |
| SubmittedInformationTest: SubmittedInformation_doesNotLimitTheCoverNoteLength | Passed |
| SubmittedInformationTest: SubmittedInformation_keepsAllValues | Passed |
| ApplicationStatusHistoryTest: ApplicationStatusHistory_keepsAllValues | Passed |
| ApplicationStatusHistoryTest: ApplicationStatusHistory_theSubmissionEventHasNoPreviousStatusOrMessage | Passed |
| ApplicationStatusTest: ApplicationStatus_hasExactlyThreeValuesInOrder | Passed |
| ApplicationStatusTest: ApplicationStatus_rejectsAnUnknownName | Passed |
| ApplicationTest: Application_submitDoesNotValidateNullArguments | Passed |
| ApplicationTest: Application_everySubmissionGetsItsOwnId | Passed |
| ApplicationTest: Application_decideAcceptsNull | Passed |
| ApplicationTest: Application_decideAlsoOverwritesAFinalDecision | Passed |
| ApplicationTest: Application_decideAcceptsOrRejects | Passed |
| ApplicationTest: Application_submitCreatesAPendingApplicationWithTheGivenValues | Passed |
