# Unit testing agent: job/recruiter

- Component: `backend/src/main/java/com/partuni/job/recruiter/RecruiterJobController.java`, `backend/src/main/java/com/partuni/job/recruiter/RecruiterJobService.java`, `backend/src/main/java/com/partuni/job/recruiter/RecruiterJobSummary.java`, `backend/src/main/java/com/partuni/job/recruiter/ReopenRequest.java`
- Test script: `backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest.java`
- Run at: 2026-12-26 11:07, 2.2 minutes
- Repairs used: 0 of 2
- Cases: 44/44 passed, 4 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| ReopenRequestTests: ReopenRequestKeepsTheDeadline | Passed |
| ReopenRequestTests: ReopenRequestMarksTheDeadlineAsRequired | Passed |
| SummaryTests: RecruiterJobSummaryWithoutADeadlineIsNotExpired | Passed |
| SummaryTests: RecruiterJobSummaryIsExpiredAtTheDeadlineButNotBefore | Passed |
| SummaryTests: RecruiterJobSummaryCopiesTheJobFields | Passed |
| ControllerTests: RecruiterJobControllerDeletePropagatesServiceErrors | Passed |
| ControllerTests: RecruiterJobControllerCloseReturnsTheServiceResult | Passed |
| ControllerTests: RecruiterJobControllerUpdateReturnsTheServiceResult | Passed |
| ControllerTests: RecruiterJobControllerDeclaresCreatedAndNoContentStatuses | Passed |
| ControllerTests: RecruiterJobControllerCreateReturnsTheServiceResult | Passed |
| ControllerTests: RecruiterJobControllerDeleteCallsTheService | Passed |
| ControllerTests: RecruiterJobControllerGetReturnsTheServiceResult | Passed |
| ControllerTests: RecruiterJobControllerReopenPassesTheRequestedDeadline | Passed |
| ControllerTests: RecruiterJobControllerListsForTheSignedInAccount | Passed |
| ControllerTests: RecruiterJobControllerPublishReturnsTheServiceResult | Passed |
| ServiceTests: RecruiterJobServiceUpdateLetsAClosedJobKeepAPastDeadline | Passed |
| ServiceTests: RecruiterJobServiceReopensWithADeadlineOneMinuteAhead | Passed |
| ServiceTests: RecruiterJobServiceClosesAPublishedJob | Passed |
| ServiceTests: RecruiterJobServiceUpdatesAPublishedJobThatStaysPublishable | Passed |
| ServiceTests: RecruiterJobServiceReopenRejectsAMissingDeadline | Passed |
| ServiceTests: RecruiterJobServiceUpdateRejectsAPublishedJobOfAnIncompleteCompany | Passed |
| ServiceTests: RecruiterJobServiceUpdateRejectsWrongSalaryOrder | Passed |
| ServiceTests: RecruiterJobServiceUpdatePropagatesForbidden | Passed |
| ServiceTests: RecruiterJobServiceCreatesAndSavesADraft | Passed |
| ServiceTests: RecruiterJobServiceReturnsTheOwnedJobDetail | Passed |
| ServiceTests: RecruiterJobServiceListsNothingForARecruiterWithoutJobs | Passed |
| ServiceTests: RecruiterJobServiceDeletePropagatesNotFound | Passed |
| ServiceTests: RecruiterJobServiceCloseRejectsADraft | Passed |
| ServiceTests: RecruiterJobServiceUpdateRejectsADeadlineOfNowOnAPublishedJob | Passed |
| ServiceTests: RecruiterJobServiceListsAllJobsWithCountsAndHideReasons | Passed |
| ServiceTests: RecruiterJobServiceReopenRejectsAPublishedJob | Passed |
| ServiceTests: RecruiterJobServiceCreateRequiresACompanyProfile | Passed |
| ServiceTests: RecruiterJobServiceDeletesADraft | Passed |
| ServiceTests: RecruiterJobServiceUpdateLetsAClosedJobDropItsDeadline | Passed |
| ServiceTests: RecruiterJobServiceListsOnlyTheRequestedState | Passed |
| ServiceTests: RecruiterJobServicePublishRejectsAPublishedJob | Passed |
| ServiceTests: RecruiterJobServiceCreateRejectsAMinimumSalaryAboveTheMaximum | Passed |
| ServiceTests: RecruiterJobServiceDeleteRejectsAPublishedJob | Passed |
| ServiceTests: RecruiterJobServicePublishesADraft | Passed |
| ServiceTests: RecruiterJobServiceReopenRejectsADeadlineWithinTheCurrentMinute | Passed |
| ServiceTests: RecruiterJobServiceUpdateStillValidatesOtherFieldsOfAClosedJob | Passed |
| ServiceTests: RecruiterJobServicePublishRejectsAnIncompleteCompany | Passed |
| ServiceTests: RecruiterJobServiceGetPropagatesNotFound | Passed |
| ServiceTests: RecruiterJobServiceUpdatesADraftThatIsIncomplete | Passed |
