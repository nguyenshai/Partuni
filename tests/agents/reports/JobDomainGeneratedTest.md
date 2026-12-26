# Unit testing agent: job/domain

- Component: `backend/src/main/java/com/partuni/job/domain/EmploymentType.java`, `backend/src/main/java/com/partuni/job/domain/JobAccess.java`, `backend/src/main/java/com/partuni/job/domain/JobApplications.java`, `backend/src/main/java/com/partuni/job/domain/JobAvailability.java`, `backend/src/main/java/com/partuni/job/domain/JobDetail.java`, `backend/src/main/java/com/partuni/job/domain/JobInput.java`, `backend/src/main/java/com/partuni/job/domain/JobModerations.java`, `backend/src/main/java/com/partuni/job/domain/JobPosting.java`, `backend/src/main/java/com/partuni/job/domain/JobRepository.java`, `backend/src/main/java/com/partuni/job/domain/JobSearchCriteria.java`, `backend/src/main/java/com/partuni/job/domain/JobSpecifications.java`, `backend/src/main/java/com/partuni/job/domain/JobStatus.java`, `backend/src/main/java/com/partuni/job/domain/PayPeriod.java`, `backend/src/main/java/com/partuni/job/domain/SalaryText.java`, `backend/src/main/java/com/partuni/job/domain/Visibility.java`, `backend/src/main/java/com/partuni/job/domain/WorkArrangement.java`, `backend/src/main/java/com/partuni/job/domain/WorkSlot.java`
- Test script: `backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest.java`
- Run at: 2026-12-26 11:04, 5.6 minutes
- Repairs used: 1 of 2
- Cases: 61/61 passed, 17 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| InterfaceTests: JobModerations_declaresAHideReasonMap | Passed |
| InterfaceTests: JobRepository_ownedJobQueriesFilterByRecruiterNewestFirst | Passed |
| InterfaceTests: JobApplications_declaresAnOptionalLookupAndACountMap | Passed |
| ValueTypeTests: Visibility_isVisibleOrHidden | Passed |
| ValueTypeTests: JobAvailability_hasTheFourOutcomes | Passed |
| ValueTypeTests: WorkArrangement_hasTheThreeArrangements | Passed |
| ValueTypeTests: JobInput_declaresItsSizeAndSalaryLimits | Passed |
| ValueTypeTests: PayPeriod_isHourOrMonth | Passed |
| ValueTypeTests: JobStatus_hasTheThreeStates | Passed |
| ValueTypeTests: EmploymentType_hasTheThreeTypes | Passed |
| JobSpecificationsTests: JobSpecifications_aSingleSalaryBoundAddsOnlyThatComparisonForTheAskedPeriod | Passed |
| JobSpecificationsTests: JobSpecifications_cityAndEachSkillAreComparedIgnoringCase | Passed |
| JobSpecificationsTests: JobSpecifications_bothSalaryBoundsRequireAnOverlapAndDefaultToMonthly | Passed |
| JobSpecificationsTests: JobSpecifications_withoutFiltersOnlyMatchesOpenJobs | Passed |
| JobSpecificationsTests: JobSpecifications_keywordIsMatchedLiterallyInTitleCompanyAndDescription | Passed |
| JobSpecificationsTests: JobSpecifications_slotFilterRequiresSlotsAndNoneOutsideTheSelection | Passed |
| JobSearchCriteriaTests: JobSearchCriteria_rejectsUnknownPayPeriodAndSlot | Passed |
| JobSearchCriteriaTests: JobSearchCriteria_parsesAndNormalisesEveryParameter | Passed |
| JobSearchCriteriaTests: JobSearchCriteria_blankValuesMeanNoFilter | Passed |
| JobSearchCriteriaTests: JobSearchCriteria_rejectsBadSalaryBounds | Passed |
| WorkSlotTests: WorkSlot_parseAllDropsBlanksAndDuplicatesAndSorts | Passed |
| WorkSlotTests: WorkSlot_compareToOrdersByDayThenPeriod | Passed |
| WorkSlotTests: WorkSlot_parseReadsDayAndPeriodIgnoringOuterSpaces | Passed |
| WorkSlotTests: WorkSlot_parseRejectsMalformedValues | Passed |
| SalaryTextTests: SalaryText_isNullWithoutAnySalary | Passed |
| SalaryTextTests: SalaryText_formatsEqualBoundsRangesZeroAndAMissingPeriod | Passed |
| SalaryTextTests: SalaryText_formatsOneSidedRanges | Passed |
| JobDetailTests: JobDetail_fromCopiesTheJobAndComputesSalaryAndOpenness | Passed |
| JobDetailTests: JobDetail_fromReportsVerifiedCompanyAndInactiveOwner | Passed |
| JobAccessTests: JobAccess_availabilitiesRejectsTheSameJobTwice | Passed |
| JobAccessTests: JobAccess_getJobReturnsAnyNonDraft | Passed |
| JobAccessTests: JobAccess_availabilitiesOfNothingIsEmpty | Passed |
| JobAccessTests: JobAccess_getJobHidesDraftsAndUnknownIds | Passed |
| JobAccessTests: JobAccess_isOwnerActiveIsFalseForSuspendedOrMissingAccounts | Passed |
| JobAccessTests: JobAccess_getJobAnyStateReturnsDraftsAndRejectsUnknownIds | Passed |
| JobAccessTests: JobAccess_availabilitiesResolvesEveryOwner | Passed |
| JobAccessTests: JobAccess_requireOwnedChecksExistenceThenOwnership | Passed |
| JobAccessTests: JobAccess_getAllAnyStateMapsJobsById | Passed |
| JobAccessTests: JobAccess_availabilityDistinguishesOpenClosedExpiredAndUnavailable | Passed |
| JobAccessTests: JobAccess_isOpenCombinesTheJobAndItsOwner | Passed |
| JobPostingTests: JobPosting_validateForPublishRejectsNegativeSalaries | Passed |
| JobPostingTests: JobPosting_applyClearsBlankFieldsButKeepsPayPeriodAndSlotsWhenMissing | Passed |
| JobPostingTests: JobPosting_isExpiredFromTheDeadlineOnAndNeverWithoutOne | Passed |
| JobPostingTests: JobPosting_applyWithAnEmptySlotListClearsTheSlots | Passed |
| JobPostingTests: JobPosting_hideAndRestoreOnlyChangeVisibility | Passed |
| JobPostingTests: JobPosting_publishMovesADraftToPublishedAndStampsTheTime | Passed |
| JobPostingTests: JobPosting_requirePublishableNamesTheProblems | Passed |
| JobPostingTests: JobPosting_validateForPublishListsEveryMissingFieldInOrder | Passed |
| JobPostingTests: JobPosting_validateForPublishReportsMinAboveMaxOnSalaryMin | Passed |
| JobPostingTests: JobPosting_applyWithAnUnknownSlotChangesNothing | Passed |
| JobPostingTests: JobPosting_reopenNeedsAFutureDeadlineAtMinutePrecision | Passed |
| JobPostingTests: JobPosting_aDraftIsDeletableAndAPublishedJobCanBeClosed | Passed |
| JobPostingTests: JobPosting_salaryOrderAllowsEqualOrMissingBoundsAndRejectsMinAboveMax | Passed |
| JobPostingTests: JobPosting_acceptsApplicationsOnlyWhenPublishedOwnedByAnActiveAccountAndBeforeTheDeadline | Passed |
| JobPostingTests: JobPosting_applyTrimsTextCleansSkillsSortsSlotsAndCutsTheDeadlineToTheMinute | Passed |
| JobPostingTests: JobPosting_publishFailureLeavesTheDraft | Passed |
| JobPostingTests: JobPosting_validateForPublishRequiresADeadlineStrictlyAfterNow | Passed |
| JobPostingTests: JobPosting_createDraftStartsAsAVisibleDraftPaidMonthly | Passed |
| JobPostingTests: JobPosting_skillsCannotBeChangedThroughTheGetter | Passed |
| JobPostingTests: JobPosting_validateForPublishAcceptsACompleteDraft | Passed |
| JobPostingTests: JobPosting_publishCloseAndDeleteRejectTheWrongState | Passed |
