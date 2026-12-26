# Unit testing agent: job/student

- Component: `backend/src/main/java/com/partuni/job/student/JobController.java`, `backend/src/main/java/com/partuni/job/student/JobSummary.java`, `backend/src/main/java/com/partuni/job/student/StudentJobService.java`
- Test script: `backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest.java`
- Run at: 2026-12-26 11:09, 1.9 minutes
- Repairs used: 0 of 2
- Cases: 27/27 passed, 3 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| JobControllerTests: jobControllerDetailPropagatesNotFound | Passed |
| JobControllerTests: jobControllerSearchReturnsWhatTheServiceFinds | Passed |
| JobControllerTests: jobControllerDetailFailsWithoutAPrincipal | Passed |
| JobControllerTests: jobControllerDetailReadsTheJobForTheSignedInAccount | Passed |
| JobControllerTests: jobControllerSearchRejectsAnUnknownPayPeriod | Passed |
| JobControllerTests: jobControllerSearchWithoutParametersAsksForTheFullUnfilteredList | Passed |
| JobControllerTests: jobControllerSearchNormalisesTheFiltersAndPassesThePage | Passed |
| JobControllerTests: jobControllerSearchAcceptsTheSmallestAndLargestPageSize | Passed |
| JobControllerTests: jobControllerSearchRejectsInvalidSalaryFilters | Passed |
| JobControllerTests: jobControllerSearchRejectsPageAndSizeOutOfRange | Passed |
| StudentJobServiceTests: studentJobServiceSearchReturnsAnEmptyListWhenNothingMatches | Passed |
| StudentJobServiceTests: studentJobServicePassesAnInactiveOwnerToTheAvailabilityCheck | Passed |
| StudentJobServiceTests: studentJobServiceShowsAHiddenJobToAStudentWhoApplied | Passed |
| StudentJobServiceTests: studentJobServiceReturnsAnOpenJobTheStudentHasNotAppliedTo | Passed |
| StudentJobServiceTests: studentJobServiceHidesAHiddenJobFromAStudentWhoDidNotApply | Passed |
| StudentJobServiceTests: studentJobServiceDoesNotLookUpApplicationsForAMissingOrDraftJob | Passed |
| StudentJobServiceTests: studentJobServiceSearchWithoutAPageReturnsAllMatchesInRepositoryOrder | Passed |
| StudentJobServiceTests: studentJobServiceReturnsAClosedJobWithApplyDisabled | Passed |
| StudentJobServiceTests: studentJobServiceSearchWithAPageKeepsPageAndSizeButForcesNewestFirst | Passed |
| StudentJobServiceTests: studentJobServiceSearchPropagatesRepositoryFailures | Passed |
| JobSummaryTests: jobSummaryHasNoSalaryTextWhenBothBoundsAreMissing | Passed |
| JobSummaryTests: jobSummaryKeepsAnUnmodifiableCopyOfTheSkills | Passed |
| JobSummaryTests: jobSummaryFailsForAPostingWithoutACompany | Passed |
| JobSummaryTests: jobSummaryFormatsAMaximumOnly | Passed |
| JobSummaryTests: jobSummaryFormatsEqualZeroBoundsAsOneAmount | Passed |
| JobSummaryTests: jobSummaryMapsEveryFieldOfThePosting | Passed |
| JobSummaryTests: jobSummaryFormatsAnHourlyMinimumOnly | Passed |
