# PartUni PA5 Automated Testing Report

| Revision | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-13 | Nguyễn Sơn Hải | Unit agents, system scenarios and coverage results |

## Execution summary

- Backend unit agents passed **64/64** cases.
- Mobile unit tests passed **105/105** cases.
- System tests passed **91/91** scenarios.
- Functional coverage across all modeled features is **95.16% (59/62)**.
- Functional coverage for Sprint 5 scope is **100.00% (59/59)**.
- Each feature counts once when at least one mapped scenario passed. UC05, UC18 and UC19 are deferred and stay in the full denominator.
- Application checkout before report generation was `55d2272`. The system environment uses Spring Boot, a disposable PostgreSQL 16 database, and the Expo Web client. Native Android flows require APK verification. UC16-U05 uses a legacy snapshot response fixture to exercise the missing-contact UI.

## Code coverage

| Execution | Statements or Java instructions | Lines | Methods or functions | Branches |
| --- | --- | --- | --- | --- |
| Backend unit agents | 48.90% (3029/6194) | 50.14% (553/1103) | 45.36% (181/399) | 51.57% (214/415) |
| Mobile unit tests for src/api and src/lib | 80.35% (507/631) | 84.10% (439/522) | 74.53% (120/161) | 75.00% (360/480) |
| Backend during system tests | 89.89% (5568/6194) | 90.39% (997/1103) | 89.72% (358/399) | 70.12% (291/415) |

Java instruction and line percentages use all production classes in the measured build. JUnit integration tests are excluded from the unit figures. The Playwright coverage row measures the running Java service.

The 80% threshold is checked independently for each execution.

| Measurement | 80% threshold |
| --- | --- |
| Backend unit lines | Below target |
| Mobile unit statements | Met |
| Backend system lines | Met |

JaCoCo exports and the mobile coverage counters are in [evidence](evidence/). Reproduction commands and report locations are in [TEST.md](../../docs/TEST.md).

## Scenario counts per use case

| Use case | Executed | Passed |
| --- | --- | --- |
| UC01 | 7 | 7 |
| UC02 | 6 | 6 |
| UC03 | 6 | 6 |
| UC04 | 5 | 5 |
| UC06 | 5 | 5 |
| UC07 | 5 | 5 |
| UC08 | 5 | 5 |
| UC09 | 6 | 6 |
| UC10 | 6 | 6 |
| UC11 | 5 | 5 |
| UC12 | 7 | 7 |
| UC13 | 5 | 5 |
| UC14 | 6 | 6 |
| UC15 | 5 | 5 |
| UC16 | 5 | 5 |
| UC17 | 7 | 7 |

## Feature inventory

| Feature | Behavior | Passing scenarios |
| --- | --- | --- |
| F-UC01-1 | Account registration | UC01-S01, UC01-S02, UC01-U01 |
| F-UC01-2 | Validate registration fields and roles | UC01-S03, UC01-S04, UC01-S06 |
| F-UC01-3 | Detect duplicate emails | UC01-S05 |
| F-UC02-1 | Sign in and route by role | UC02-S01, UC02-S02, UC02-S06 |
| F-UC02-2 | Reject invalid credentials | UC02-S03, UC02-S04 |
| F-UC02-3 | Block suspended accounts | UC02-S05 |
| F-UC03-1 | Read student profile | UC03-S01 |
| F-UC03-2 | Edit profile and portfolio links | UC03-S02, UC03-U01 |
| F-UC03-3 | Validate profile changes | UC03-S03, UC03-S04, UC03-S05 |
| F-UC04-1 | Upload and list CVs | UC04-S01 |
| F-UC04-2 | Reject invalid CVs | UC04-S02 |
| F-UC04-3 | Download an owned CV | UC04-S03, UC04-S05 |
| F-UC04-4 | Archive a CV | UC04-S04 |
| F-UC05-1 | Capture CV photos and make a PDF | None |
| F-UC06-1 | Search title, company or description | UC06-S01, UC06-S02, UC06-S03 |
| F-UC06-2 | Show no-result state | UC06-S04 |
| F-UC06-3 | Show open postings only | UC06-S05 |
| F-UC07-1 | Filter by city | UC07-S01 |
| F-UC07-2 | Filter by skills | UC07-S02 |
| F-UC07-3 | Filter by overlapping salary | UC07-S03 |
| F-UC07-4 | Validate filter bounds | UC07-S04 |
| F-UC07-5 | Combine search filters | UC07-S05 |
| F-UC08-1 | Read job and company details | UC08-S01 |
| F-UC08-2 | Display unavailable job | UC08-S02 |
| F-UC08-3 | Handle a missing or draft job | UC08-S03, UC08-S04 |
| F-UC08-4 | Link to an existing application | UC08-S05 |
| F-UC09-1 | Submit application with CV and snapshot | UC09-S01 |
| F-UC09-2 | Prevent duplicate applications | UC09-S02 |
| F-UC09-3 | Block applications to unavailable postings | UC09-S03 |
| F-UC09-4 | Validate CV and cover note | UC09-S04, UC09-S05, UC09-S06 |
| F-UC10-1 | List and filter own applications | UC10-S01, UC10-S02, UC10-U01 |
| F-UC10-2 | View status, message and availability | UC10-S03 |
| F-UC10-3 | Download the submitted PDF | UC10-S04 |
| F-UC10-4 | Restrict access to own applications | UC10-S05 |
| F-UC11-1 | Read company profile | UC11-S01 |
| F-UC11-2 | Create or update company profile | UC11-S02, UC11-S03 |
| F-UC11-3 | Validate company contact fields | UC11-S04, UC11-S05 |
| F-UC12-1 | Create or edit a draft | UC12-S01 |
| F-UC12-2 | Validate salary and publication fields | UC12-S02, UC12-S03 |
| F-UC12-3 | Publish and list postings | UC12-S04 |
| F-UC12-4 | Close and reopen a posting | UC12-S05 |
| F-UC12-5 | Delete drafts | UC12-S06 |
| F-UC12-6 | Restrict editing to the owner | UC12-S07 |
| F-UC13-1 | List applicants for an owned job | UC13-S01, UC13-S02 |
| F-UC13-2 | Filter applicants by status | UC13-S03, UC13-S04 |
| F-UC13-3 | Restrict the list to the owner | UC13-S05 |
| F-UC14-1 | Review candidate and submitted snapshots | UC14-S01, UC14-S02, UC14-U01 |
| F-UC14-2 | Download candidate CV | UC14-S03 |
| F-UC14-3 | Restrict access to owned postings | UC14-S04, UC14-S05 |
| F-UC15-1 | Accept or reject a candidate with optional message | UC15-S01, UC15-S02 |
| F-UC15-2 | Validate decision and message | UC15-S03, UC15-S04 |
| F-UC15-3 | Reject repeat decisions | UC15-S05 |
| F-UC16-1 | Compose a candidate email | UC16-U01, UC16-U02 |
| F-UC16-2 | Start a call or hide the action without a phone | UC16-U03, UC16-U04 |
| F-UC16-3 | Show fallback when both contacts are missing | UC16-U05 |
| F-UC17-1 | Search and filter users | UC17-S01, UC17-U01 |
| F-UC17-2 | Read user status history | UC17-S02 |
| F-UC17-3 | Suspend users and enforce access changes | UC17-S03, UC17-S06 |
| F-UC17-4 | Reactivate users | UC17-S04 |
| F-UC17-5 | Restrict administration and self-suspension | UC17-S05 |
| F-UC18-1 | Moderate job postings | None |
| F-UC19-1 | Verify a company account | None |

## System test results

| Scenario | Feature | Test case | Script | Result |
| --- | --- | --- | --- | --- |
| UC01-S01 | F-UC01-1 | Register a student and initialize the profile | tests/system/api.spec.mjs:27 | Passed |
| UC01-S02 | F-UC01-1 | Register a recruiter without a company | tests/system/api.spec.mjs:27 | Passed |
| UC01-S03 | F-UC01-2 | Reject invalid email | tests/system/api.spec.mjs:27 | Passed |
| UC01-S04 | F-UC01-2 | Reject a seven-character password | tests/system/api.spec.mjs:27 | Passed |
| UC01-S05 | F-UC01-3 | Reject a case-insensitive duplicate email | tests/system/api.spec.mjs:27 | Passed |
| UC01-S06 | F-UC01-2 | Reject public admin registration | tests/system/api.spec.mjs:27 | Passed |
| UC01-U01 | F-UC01-1 | Register a student in Expo Web and sign in | tests/system/ui.spec.mjs:36 | Passed |
| UC02-S01 | F-UC02-1 | Issue a token for a student | tests/system/api.spec.mjs:27 | Passed |
| UC02-S02 | F-UC02-1 | Issue a token for a recruiter | tests/system/api.spec.mjs:27 | Passed |
| UC02-S03 | F-UC02-2 | Reject incorrect password | tests/system/api.spec.mjs:27 | Passed |
| UC02-S04 | F-UC02-2 | Reject malformed credentials | tests/system/api.spec.mjs:27 | Passed |
| UC02-S05 | F-UC02-3 | Block suspended account with correct password | tests/system/api.spec.mjs:27 | Passed |
| UC02-S06 | F-UC02-1 | Issue an admin token | tests/system/api.spec.mjs:27 | Passed |
| UC03-S01 | F-UC03-1 | Read initialized profile | tests/system/api.spec.mjs:27 | Passed |
| UC03-S02 | F-UC03-2 | Persist profile, normalize phone, and save portfolio | tests/system/api.spec.mjs:27 | Passed |
| UC03-S03 | F-UC03-3 | Reject blank required fields | tests/system/api.spec.mjs:27 | Passed |
| UC03-S04 | F-UC03-3 | Reject invalid portfolio URLs | tests/system/api.spec.mjs:27 | Passed |
| UC03-S05 | F-UC03-3 | Reject an eleventh portfolio link | tests/system/api.spec.mjs:27 | Passed |
| UC03-U01 | F-UC03-2 | Update profile in Expo Web and verify it through the API | tests/system/ui.spec.mjs:52 | Passed |
| UC04-S01 | F-UC04-1 | Upload a PDF and list it | tests/system/api.spec.mjs:27 | Passed |
| UC04-S02 | F-UC04-2 | Reject invalid PDF content | tests/system/api.spec.mjs:27 | Passed |
| UC04-S03 | F-UC04-3 | Download the original PDF bytes | tests/system/api.spec.mjs:27 | Passed |
| UC04-S04 | F-UC04-4 | Archive a CV and remove it from the library | tests/system/api.spec.mjs:27 | Passed |
| UC04-S05 | F-UC04-3 | Keep CV downloads private to their owner | tests/system/api.spec.mjs:27 | Passed |
| UC06-S01 | F-UC06-1 | Find an open job by case-insensitive title | tests/system/api.spec.mjs:27 | Passed |
| UC06-S02 | F-UC06-1 | Find an open job by company name | tests/system/api.spec.mjs:27 | Passed |
| UC06-S03 | F-UC06-1 | Find an open job by description | tests/system/api.spec.mjs:27 | Passed |
| UC06-S04 | F-UC06-2 | Return an empty search result | tests/system/api.spec.mjs:27 | Passed |
| UC06-S05 | F-UC06-3 | Exclude closed and draft postings from the feed | tests/system/api.spec.mjs:27 | Passed |
| UC07-S01 | F-UC07-1 | Filter by exact city ignoring case | tests/system/api.spec.mjs:27 | Passed |
| UC07-S02 | F-UC07-2 | Require all skill tags | tests/system/api.spec.mjs:27 | Passed |
| UC07-S03 | F-UC07-3 | Include salary range that overlaps exactly at a boundary | tests/system/api.spec.mjs:27 | Passed |
| UC07-S04 | F-UC07-4 | Reject inverted salary bounds | tests/system/api.spec.mjs:27 | Passed |
| UC07-S05 | F-UC07-5 | Combine criteria using AND | tests/system/api.spec.mjs:27 | Passed |
| UC08-S01 | F-UC08-1 | Show published job requirements and company details | tests/system/api.spec.mjs:27 | Passed |
| UC08-S02 | F-UC08-2 | Disable applications to closed jobs | tests/system/api.spec.mjs:27 | Passed |
| UC08-S03 | F-UC08-3 | Return not found for a draft | tests/system/api.spec.mjs:27 | Passed |
| UC08-S04 | F-UC08-3 | Return not found for an unknown job | tests/system/api.spec.mjs:27 | Passed |
| UC08-S05 | F-UC08-4 | Link to an existing application in job details | tests/system/api.spec.mjs:27 | Passed |
| UC09-S01 | F-UC09-1 | Submit an owned CV and cover note | tests/system/api.spec.mjs:27 | Passed |
| UC09-S02 | F-UC09-2 | Return the existing application on resubmission | tests/system/api.spec.mjs:27 | Passed |
| UC09-S03 | F-UC09-3 | Refuse an application to a closed job | tests/system/api.spec.mjs:27 | Passed |
| UC09-S04 | F-UC09-4 | Refuse a CV belonging to someone else | tests/system/api.spec.mjs:27 | Passed |
| UC09-S05 | F-UC09-4 | Reject a cover note over 1000 characters | tests/system/api.spec.mjs:27 | Passed |
| UC09-S06 | F-UC09-4 | Reject an archived CV when applying | tests/system/api.spec.mjs:27 | Passed |
| UC10-S01 | F-UC10-1 | Display an empty application list for a new student | tests/system/api.spec.mjs:27 | Passed |
| UC10-S02 | F-UC10-1 | Filter my applications by decision status | tests/system/api.spec.mjs:27 | Passed |
| UC10-S03 | F-UC10-2 | Show status history, availability and decision message | tests/system/api.spec.mjs:27 | Passed |
| UC10-S04 | F-UC10-3 | Download a submitted CV even after archiving the library copy | tests/system/api.spec.mjs:27 | Passed |
| UC10-S05 | F-UC10-4 | Hide another student application | tests/system/api.spec.mjs:27 | Passed |
| UC10-U01 | F-UC10-1 | Navigate from Jobs to the empty Applications screen | tests/system/ui.spec.mjs:63 | Passed |
| UC11-S01 | F-UC11-1 | Read an unconfigured company | tests/system/api.spec.mjs:27 | Passed |
| UC11-S02 | F-UC11-2 | Create and reload a complete company profile | tests/system/api.spec.mjs:27 | Passed |
| UC11-S03 | F-UC11-2 | Update the company industry | tests/system/api.spec.mjs:27 | Passed |
| UC11-S04 | F-UC11-3 | Reject a malformed contact email | tests/system/api.spec.mjs:27 | Passed |
| UC11-S05 | F-UC11-3 | Reject a malformed phone number | tests/system/api.spec.mjs:27 | Passed |
| UC12-S01 | F-UC12-1 | Create and update a draft | tests/system/api.spec.mjs:27 | Passed |
| UC12-S02 | F-UC12-2 | Reject invalid salary bounds even on a draft | tests/system/api.spec.mjs:27 | Passed |
| UC12-S03 | F-UC12-2 | Reject publication of an incomplete draft | tests/system/api.spec.mjs:27 | Passed |
| UC12-S04 | F-UC12-3 | Publish a complete draft and list it | tests/system/api.spec.mjs:27 | Passed |
| UC12-S05 | F-UC12-4 | Close then reopen without changing the first publication time | tests/system/api.spec.mjs:27 | Passed |
| UC12-S06 | F-UC12-5 | Delete a draft and reject deletion of a published job | tests/system/api.spec.mjs:27 | Passed |
| UC12-S07 | F-UC12-6 | Block editing another recruiter posting | tests/system/api.spec.mjs:27 | Passed |
| UC13-S01 | F-UC13-1 | List an applicant by submission snapshot name | tests/system/api.spec.mjs:27 | Passed |
| UC13-S02 | F-UC13-1 | List zero applicants for a closed posting with no submissions | tests/system/api.spec.mjs:27 | Passed |
| UC13-S03 | F-UC13-2 | Filter applicants by rejected status | tests/system/api.spec.mjs:27 | Passed |
| UC13-S04 | F-UC13-2 | Reject an invalid application status filter | tests/system/api.spec.mjs:27 | Passed |
| UC13-S05 | F-UC13-3 | Restrict list access to the posting owner | tests/system/api.spec.mjs:27 | Passed |
| UC14-S01 | F-UC14-1 | Review the submitted profile without changing status | tests/system/api.spec.mjs:27 | Passed |
| UC14-S02 | F-UC14-1 | Preserve the submitted name after a profile update | tests/system/api.spec.mjs:27 | Passed |
| UC14-S03 | F-UC14-2 | Download the applicant PDF | tests/system/api.spec.mjs:27 | Passed |
| UC14-S04 | F-UC14-3 | Return not found for an unknown application | tests/system/api.spec.mjs:27 | Passed |
| UC14-S05 | F-UC14-3 | Hide the application details and PDF from another recruiter | tests/system/api.spec.mjs:27 | Passed |
| UC14-U01 | F-UC14-1 | Open a submitted candidate profile as the recruiter | tests/system/ui.spec.mjs:69 | Passed |
| UC15-S01 | F-UC15-1 | Accept a pending candidate and persist the history entry | tests/system/api.spec.mjs:27 | Passed |
| UC15-S02 | F-UC15-1 | Reject a pending candidate without a message | tests/system/api.spec.mjs:27 | Passed |
| UC15-S03 | F-UC15-2 | Reject an unsupported decision | tests/system/api.spec.mjs:27 | Passed |
| UC15-S04 | F-UC15-2 | Reject a decision message over 500 characters | tests/system/api.spec.mjs:27 | Passed |
| UC15-S05 | F-UC15-3 | Refuse a second decision on an already decided application | tests/system/api.spec.mjs:27 | Passed |
| UC16-U01 | F-UC16-1 | Show email and call actions for a candidate with both contacts | tests/system/ui.spec.mjs:75 | Passed |
| UC16-U02 | F-UC16-1 | Open email with the submitted address and job title | tests/system/ui.spec.mjs:81 | Passed |
| UC16-U03 | F-UC16-2 | Open the phone handler for the submitted phone number | tests/system/ui.spec.mjs:90 | Passed |
| UC16-U04 | F-UC16-2 | Hide the call action for a real submission with only email | tests/system/ui.spec.mjs:100 | Passed |
| UC16-U05 | F-UC16-3 | Show the empty-contact fallback for a legacy snapshot | tests/system/ui.spec.mjs:115 | Passed |
| UC17-S01 | F-UC17-1 | Combine admin search, role and state filters | tests/system/api.spec.mjs:27 | Passed |
| UC17-S02 | F-UC17-2 | Read state history on the user detail | tests/system/api.spec.mjs:27 | Passed |
| UC17-S03 | F-UC17-3 | Suspend a user and invalidate their previous token | tests/system/api.spec.mjs:27 | Passed |
| UC17-S04 | F-UC17-4 | Reactivate a suspended user and allow login | tests/system/api.spec.mjs:27 | Passed |
| UC17-S05 | F-UC17-5 | Refuse self-suspension and access by a student | tests/system/api.spec.mjs:27 | Passed |
| UC17-S06 | F-UC17-3 | Hide open jobs from a suspended recruiter and keep prior applications | tests/system/api.spec.mjs:27 | Passed |
| UC17-U01 | F-UC17-1 | Find a suspended seed account in the admin UI | tests/system/ui.spec.mjs:130 | Passed |

## Backend component agents

The JUnit agents generate cases from parameterized inputs and exercise service and domain logic. Mockito isolates repositories and transaction infrastructure; no PostgreSQL connection is used by these suites.

| Agent | Test case | Script | Result |
| --- | --- | --- | --- |
| auth | unknownEmailStillRunsAPasswordCheck | backend/src/test/java/com/partuni/auth/AuthServiceTest.java | Passed |
| auth | garbageIsRejected | backend/src/test/java/com/partuni/auth/JwtServiceTest.java | Passed |
| auth | issuedTokenParsesToAccountIdAndRole | backend/src/test/java/com/partuni/auth/JwtServiceTest.java | Passed |
| auth | tokenExpiresAfter24Hours | backend/src/test/java/com/partuni/auth/JwtServiceTest.java | Passed |
| auth | tokenSignedWithAnotherSecretIsRejected | backend/src/test/java/com/partuni/auth/JwtServiceTest.java | Passed |
| job | publishFromDraftSetsPublishedAt | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | reopenWithPastDeadlineIs400AndKeepsOldDeadline | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | deadlineIsTruncatedToTheMinute | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | reopenOnlyFromClosedAndKeepsPublishedAt | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | salaryRules | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | eachRequiredFieldIsReported | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | incompleteCompanyIsReported | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | skillsAreTrimmedAndDeduplicatedIgnoringCase | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | deadlineEqualToNowIsRejected | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | publishFromPublishedOrClosedIsConflict | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | closeOnlyFromPublished | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | publishKeepsVisibility | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | acceptsApplicationsOnlyWhenOpen | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | newDraftIsDraftAndVisible | backend/src/test/java/com/partuni/job/JobPostingTest.java | Passed |
| job | zeroIsAllowed | backend/src/test/java/com/partuni/job/JobSearchCriteriaTest.java | Passed |
| job | negativeSalaryFiltersAreRejected | backend/src/test/java/com/partuni/job/JobSearchCriteriaTest.java | Passed |
| job | draftCanBePublishedClosedUpdatedAndReopenedWithoutChangingFirstPublicationTime | backend/src/test/java/com/partuni/job/JobServiceTest.java | Passed |
| job | studentsCannotViewDraftsButTheOwnerCanReadAndDeleteThem | backend/src/test/java/com/partuni/job/JobServiceTest.java | Passed |
| job | createRequiresAnExistingCompanyAndLeavesTheRepositoryUnchangedOnFailure | backend/src/test/java/com/partuni/job/JobServiceTest.java | Passed |
| job | ownerListUsesTheApplicationCountAndSearchUsesDeterministicOrdering | backend/src/test/java/com/partuni/job/JobServiceTest.java | Passed |
| job | returnsAnExistingApplicationAndEvaluatesJobAvailability(boolean)[1] | backend/src/test/java/com/partuni/job/JobServiceTest.java | Passed |
| job | returnsAnExistingApplicationAndEvaluatesJobAvailability(boolean)[2] | backend/src/test/java/com/partuni/job/JobServiceTest.java | Passed |
| job | formatsEveryCombination | backend/src/test/java/com/partuni/job/SalaryTextTest.java | Passed |
| cv | pathIsStrippedFromFilename | backend/src/test/java/com/partuni/cv/CVServiceTest.java | Passed |
| cv | longNameIsCutOnACodePointBoundary | backend/src/test/java/com/partuni/cv/CVServiceTest.java | Passed |
| cv | emptyFileIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | validPdfPasses | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | nonPdfIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | corruptPdfIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | passwordProtectedPdfIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | exactlyTenMegabytesPasses | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | overTenMegabytesIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| application | generateApplicantFilterCases(ApplicationStatus)[1] | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| application | generateApplicantFilterCases(ApplicationStatus)[2] | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| application | decisionOneCharacterOverLimitDoesNotWrite | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| application | unknownApplicationFailsBeforeDecisionValidation | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| application | maximumLengthMessagePassesValidationAndDetectsPreviousDecision | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| profile/company | generateValidNameBoundaryCases(int)[1] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | generateValidNameBoundaryCases(int)[2] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | generateValidNameBoundaryCases(int)[3] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | generateInvalidNameBoundaryCases(int)[1] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | generateInvalidNameBoundaryCases(int)[2] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | firstCompanySaveNormalizesPhoneAndReturnsCompleteProfile | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | normalizeRemovesSeparatorsAndBlankIsNull | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | validNumbers(String)[1] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | validNumbers(String)[2] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | validNumbers(String)[3] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | validNumbers(String)[4] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | validNumbers(String)[5] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | invalidNumbers(String)[1] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | invalidNumbers(String)[2] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | invalidNumbers(String)[3] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | invalidNumbers(String)[4] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| profile/company | invalidNumbers(String)[5] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| admin | alreadyActiveAccountCannotBeReactivated | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | reasonOneCharacterOverLimitLeavesStateUnchanged | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | generateAcceptedReasonBoundaryCases(int)[1] | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | generateAcceptedReasonBoundaryCases(int)[2] | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | generateAcceptedReasonBoundaryCases(int)[3] | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |

## Mobile unit results

| Test case | Script | Result |
| --- | --- | --- |
| HTTP transport serializes public sign-in without forwarding a bearer token | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport serializes registration and accepts a bodyless response | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport encodes search parameters and keeps a zero salary boundary | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 400 when the server sends an unreadable error body | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 401 when the server sends an unreadable error body | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 403 when the server sends an unreadable error body | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 404 when the server sends an unreadable error body | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 409 when the server sends an unreadable error body | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 502 when the server sends an unreadable error body | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 500 when the server sends an unreadable error body | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 429 when the server sends an unreadable error body | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport propagates field errors without clearing a public sign-in session | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport turns a failed fetch into a transport error | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport interprets an apply response with status 200 | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport interprets an apply response with status 201 | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport loads and archives a CV by its encoded identifier | mobile/src/api/__tests__/transport.test.ts | Passed |
| HTTP transport form upload uses XHR and lets the platform set the multipart boundary | mobile/src/api/__tests__/transport.test.ts | Passed |
| loadSession_administrator_loadsUnchanged | mobile/src/lib/__tests__/session.test.ts | Passed |
| loadSession_unknownRole_null | mobile/src/lib/__tests__/session.test.ts | Passed |
| homeFor_administrator_usersScreen | mobile/src/lib/__tests__/session.test.ts | Passed |
| login_admin_returnsAdministratorRole | mobile/src/api/__tests__/mocks.test.ts | Passed |
| login_studentAndRecruiter_returnSeedIds | mobile/src/api/__tests__/mocks.test.ts | Passed |
| login_wrongPasswordOrUnknownEmail_401 | mobile/src/api/__tests__/mocks.test.ts | Passed |
| login_suspendedAccounts_403 | mobile/src/api/__tests__/mocks.test.ts | Passed |
| listApplications_asStudent_includesAcceptedOpenItem | mobile/src/api/__tests__/mocks.test.ts | Passed |
| listApplications_statusFilter_filters | mobile/src/api/__tests__/mocks.test.ts | Passed |
| getApplication_ownAndOthers | mobile/src/api/__tests__/mocks.test.ts | Passed |
| profile_getThenInvalidPutThenValidPut | mobile/src/api/__tests__/mocks.test.ts | Passed |
| recruiterJobs_listOwnJobs | mobile/src/api/__tests__/mocks.test.ts | Passed |
| listApplicants_filtersByStatusAndHandlesUnknownJob | mobile/src/api/__tests__/mocks.test.ts | Passed |
| decision_alreadyAccepted_409 | mobile/src/api/__tests__/mocks.test.ts | Passed |
| decision_pending_acceptsOnceAndKeepsHistory | mobile/src/api/__tests__/mocks.test.ts | Passed |
| decision_checkOrder_404Then400Then409 | mobile/src/api/__tests__/mocks.test.ts | Passed |
| suspendOwnAdminAccount_400 | mobile/src/api/__tests__/mocks.test.ts | Passed |
| suspendAndReactivate_defaultReasonsAndConflicts | mobile/src/api/__tests__/mocks.test.ts | Passed |
| listUsers_filtersByQueryRoleAndState | mobile/src/api/__tests__/mocks.test.ts | Passed |
| getUser_returnsStateHistoryNewestFirst | mobile/src/api/__tests__/mocks.test.ts | Passed |
| wrongRole_403 | mobile/src/api/__tests__/mocks.test.ts | Passed |
| resetMocks_restoresSeedState | mobile/src/api/__tests__/mocks.test.ts | Passed |
| unmockedPath_noToken_fallsThroughToRealRequest | mobile/src/api/__tests__/mocks.test.ts | Passed |
| unmockedPath_mockToken_failsWithoutCallingFetch | mobile/src/api/__tests__/mocks.test.ts | Passed |
| unmockedPath_realToken_fallsThroughToRealRequest | mobile/src/api/__tests__/mocks.test.ts | Passed |
| mocksOff_loginUsesRealPath | mobile/src/api/__tests__/mocks.test.ts | Passed |
| AVAILABILITY_LABELS_unavailable_label | mobile/src/lib/__tests__/format.test.ts | Passed |
| stateTone_open_green | mobile/src/lib/__tests__/format.test.ts | Passed |
| stateTone_expired_gray | mobile/src/lib/__tests__/format.test.ts | Passed |
| stateTone_unavailable_gray | mobile/src/lib/__tests__/format.test.ts | Passed |
| stateTone_closed_stillRed | mobile/src/lib/__tests__/format.test.ts | Passed |
| stateTone_active_green | mobile/src/lib/__tests__/format.test.ts | Passed |
| stateTone_suspended_red | mobile/src/lib/__tests__/format.test.ts | Passed |
| listApplicants_encodesJobIdAndSendsStatus | mobile/src/api/__tests__/api.test.ts | Passed |
| decide_postsDecisionAndMessage | mobile/src/api/__tests__/api.test.ts | Passed |
| getApplicant_getsById | mobile/src/api/__tests__/api.test.ts | Passed |
| suspendUser_blankReason_sendsEmptyBody | mobile/src/api/__tests__/api.test.ts | Passed |
| suspendUser_reason_isTrimmed | mobile/src/api/__tests__/api.test.ts | Passed |
| reactivateUser_noReason_sendsEmptyBody | mobile/src/api/__tests__/api.test.ts | Passed |
| listUsers_sendsQueryObject | mobile/src/api/__tests__/api.test.ts | Passed |
| getUser_getsById | mobile/src/api/__tests__/api.test.ts | Passed |
| saveProfile_putsProfile | mobile/src/api/__tests__/api.test.ts | Passed |
| getProfile_getsProfile | mobile/src/api/__tests__/api.test.ts | Passed |
| listApplications_sendsStatusQuery | mobile/src/api/__tests__/api.test.ts | Passed |
| cvPaths_areBuiltFromIds | mobile/src/api/__tests__/api.test.ts | Passed |
| openPdf openPdf_ok_sharesFile | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_404_throwsAndDeletes | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_401_triggersSignOut | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_403_and_other_statuses | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_networkError_status0 | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_sharingUnavailable_status0 | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the partial file after a network throw | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the file on status 401 | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the file on status 403 | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the file on status 500 | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup still throws the original ApiError when deleteAsync rejects | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup turns a shareAsync rejection into ApiError and deletes the file | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the file when sharing is unavailable | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| openPdf mock mode openPdf_mockMode_status0 | mobile/src/lib/__tests__/pdf.test.ts | Passed |
| buildProfileInput blankName_error | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput name201chars_error | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput badEmail_error | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput email255_error | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput phone_normalized | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput optionalBlank_null | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput emptyLinkRows_dropped | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput linkIndexKeys | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput linkLengths | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput elevenLinks_error | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| buildProfileInput valid_buildsInput | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| toProfileForm maps nulls to empty strings | mobile/src/lib/__tests__/profileForm.test.ts | Passed |
| isValidPhone_vnFormats_true | mobile/src/lib/__tests__/validation.test.ts | Passed |
| isValidPhone_eightDigits_false | mobile/src/lib/__tests__/validation.test.ts | Passed |
| normalizePhone_strips | mobile/src/lib/__tests__/validation.test.ts | Passed |
| parseMoney_decimal_NaN | mobile/src/lib/__tests__/validation.test.ts | Passed |
| parseMoney_groups | mobile/src/lib/__tests__/validation.test.ts | Passed |
| parseSkills_dedupIgnoreCase | mobile/src/lib/__tests__/validation.test.ts | Passed |
| MAX_REASON_is500 | mobile/src/lib/__tests__/validation.test.ts | Passed |
| jobForm emptyForm_allRequiredReported | mobile/src/lib/__tests__/jobForm.test.ts | Passed |
| jobForm deadlineToday_beforeCutoff_ok | mobile/src/lib/__tests__/jobForm.test.ts | Passed |
| jobForm deadlinePast_error | mobile/src/lib/__tests__/jobForm.test.ts | Passed |
| jobForm buildInput_minGreaterThanMax_error | mobile/src/lib/__tests__/jobForm.test.ts | Passed |
| jobForm complete_noProblems | mobile/src/lib/__tests__/jobForm.test.ts | Passed |
| contact builds a mailto link with the encoded job title as subject | mobile/src/lib/__tests__/contact.test.ts | Passed |
| contact falls back to a default subject without a job title | mobile/src/lib/__tests__/contact.test.ts | Passed |
| contact encodes + and ? in the address | mobile/src/lib/__tests__/contact.test.ts | Passed |
| contact builds a tel link | mobile/src/lib/__tests__/contact.test.ts | Passed |
| contact limits the decision message to 500 characters | mobile/src/lib/__tests__/contact.test.ts | Passed |
