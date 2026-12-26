# PartUni PA5 Automated Testing Report

| Revision | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-13 | Nguyễn Sơn Hải | Unit agents, system scenarios and coverage results |
| 1.1 | 2026-12-25 | Châu Vũ Trung | Measured again on the rewrite branch with the added tests |

## Execution summary

- Backend unit agents passed **185/185** cases.
- Mobile unit tests passed **362/362** cases.
- System tests passed **161/161** scenarios.
- Functional coverage across all modeled features is **100.00% (85/85)**.
- Each feature counts once when at least one mapped scenario passed.
- Application checkout before report generation was `10a899f`. The system environment uses Spring Boot, a disposable PostgreSQL 16 database, and the Expo Web client. Native Android flows, including the UC05 camera and on-device PDF build, require APK verification. UC16-U05 uses a legacy snapshot response fixture to exercise the missing-contact UI.

## Code coverage

| Execution | Statements or Java instructions | Lines | Methods or functions | Branches |
| --- | --- | --- | --- | --- |
| Backend unit agents | 87.05% (7615/8748) | 88.58% (1319/1489) | 86.51% (449/519) | 81.83% (482/589) |
| Mobile unit tests for src/shared, src/features and app | 96.93% (1992/2055) | 98.66% (1761/1785) | 97.45% (534/548) | 87.60% (1441/1645) |
| Backend during system tests | 91.77% (8028/8748) | 92.48% (1377/1489) | 92.29% (479/519) | 73.85% (435/589) |

Java instruction and line percentages use all production classes in the measured build. JUnit integration tests are excluded from the unit figures. The Playwright coverage row measures the running Java service.

The 80% threshold is checked independently for each execution.

| Measurement | 80% threshold |
| --- | --- |
| Backend unit lines | Met |
| Mobile unit statements | Met |
| Backend system lines | Met |

JaCoCo exports and the mobile coverage counters are in [evidence](evidence/). Reproduction commands and report locations are in [TEST.md](../../docs/TEST.md).

## Scenario counts per use case

| Use case | Executed | Passed |
| --- | --- | --- |
| UC01 | 7 | 7 |
| UC02 | 8 | 8 |
| UC03 | 6 | 6 |
| UC04 | 8 | 8 |
| UC05 | 11 | 11 |
| UC06 | 7 | 7 |
| UC07 | 7 | 7 |
| UC08 | 6 | 6 |
| UC09 | 10 | 10 |
| UC10 | 6 | 6 |
| UC11 | 6 | 6 |
| UC12 | 10 | 10 |
| UC13 | 7 | 7 |
| UC14 | 6 | 6 |
| UC15 | 7 | 7 |
| UC16 | 5 | 5 |
| UC17 | 10 | 10 |
| UC18 | 17 | 17 |
| UC19 | 17 | 17 |

## Feature inventory

| Feature | Behavior | Passing scenarios |
| --- | --- | --- |
| F-UC01-1 | Account registration | UC01-S01, UC01-S02, UC01-U01 |
| F-UC01-2 | Validate registration fields and roles | UC01-S03, UC01-S04, UC01-S06 |
| F-UC01-3 | Detect duplicate emails | UC01-S05 |
| F-UC02-1 | Sign in and route by role | UC02-S01, UC02-S02, UC02-S06 |
| F-UC02-2 | Reject invalid credentials | UC02-S03, UC02-S04, UC02-U01 |
| F-UC02-3 | Block suspended accounts | UC02-S05, UC02-U02 |
| F-UC03-1 | Read student profile | UC03-S01 |
| F-UC03-2 | Edit profile and portfolio links | UC03-S02, UC03-U01 |
| F-UC03-3 | Validate profile changes | UC03-S03, UC03-S04, UC03-S05 |
| F-UC04-1 | Upload and list CVs | UC04-S01 |
| F-UC04-2 | Reject invalid CVs | UC04-S02, UC04-S07 |
| F-UC04-3 | Download an owned CV | UC04-S03, UC04-S05 |
| F-UC04-4 | Archive a CV | UC04-S04 |
| F-UC04-5 | Rename a CV | UC04-S06, UC04-U01 |
| F-UC05-1 | Capture and preview CV pages | UC05-U01, UC05-U05 |
| F-UC05-2 | Retake, remove and reorder pages | UC05-U02, UC05-U03, UC05-U04 |
| F-UC05-3 | Upload the scanned PDF as a CV | UC05-S01, UC05-S04 |
| F-UC05-4 | Handle a failed or rejected scan | UC05-S02, UC05-S03, UC05-U06 |
| F-UC05-5 | Restrict CV scanning to students | UC05-S05 |
| F-UC06-1 | Search title, company or description | UC06-S01, UC06-S02, UC06-S03 |
| F-UC06-2 | Show no-result state | UC06-S04 |
| F-UC06-3 | Show open postings only | UC06-S05 |
| F-UC06-4 | Load more results | UC06-S06, UC06-U01 |
| F-UC07-1 | Filter by city | UC07-S01 |
| F-UC07-2 | Filter by skills | UC07-S02 |
| F-UC07-3 | Filter by overlapping salary | UC07-S03 |
| F-UC07-4 | Validate filter bounds | UC07-S04 |
| F-UC07-5 | Combine search filters | UC07-S05 |
| F-UC07-6 | Filter by working slots and pay period | UC07-S06, UC07-U01 |
| F-UC08-1 | Read job and company details | UC08-S01 |
| F-UC08-2 | Display unavailable job | UC08-S02 |
| F-UC08-3 | Handle a missing or draft job | UC08-S03, UC08-S04 |
| F-UC08-4 | Link to an existing application | UC08-S05, UC08-U01 |
| F-UC09-1 | Submit application with CV and snapshot | UC09-S01, UC09-U01 |
| F-UC09-2 | Prevent duplicate applications | UC09-S02 |
| F-UC09-3 | Block applications to unavailable postings | UC09-S03, UC09-S08, UC09-S09 |
| F-UC09-4 | Validate CV and cover note | UC09-S04, UC09-S05, UC09-S06, UC09-S07 |
| F-UC10-1 | List and filter own applications | UC10-S01, UC10-S02, UC10-U01 |
| F-UC10-2 | View status, message and availability | UC10-S03 |
| F-UC10-3 | Download the submitted PDF | UC10-S04 |
| F-UC10-4 | Restrict access to own applications | UC10-S05 |
| F-UC11-1 | Read company profile | UC11-S01 |
| F-UC11-2 | Create or update company profile | UC11-S02, UC11-S03, UC11-U01 |
| F-UC11-3 | Validate company contact fields | UC11-S04, UC11-S05 |
| F-UC12-1 | Create or edit a draft | UC12-S01 |
| F-UC12-2 | Validate salary and publication fields | UC12-S02, UC12-S03, UC12-S08 |
| F-UC12-3 | Publish and list postings | UC12-S04, UC12-U01 |
| F-UC12-4 | Close and reopen a posting | UC12-S05, UC12-U02 |
| F-UC12-5 | Delete drafts | UC12-S06 |
| F-UC12-6 | Restrict editing to the owner | UC12-S07 |
| F-UC13-1 | List applicants for an owned job | UC13-S01, UC13-S02 |
| F-UC13-2 | Filter applicants by status | UC13-S03, UC13-S04 |
| F-UC13-3 | Restrict the list to the owner | UC13-S05 |
| F-UC13-4 | Load more applicants | UC13-S06, UC13-U01 |
| F-UC14-1 | Review candidate and submitted snapshots | UC14-S01, UC14-S02, UC14-U01 |
| F-UC14-2 | Download candidate CV | UC14-S03 |
| F-UC14-3 | Restrict access to owned postings | UC14-S04, UC14-S05 |
| F-UC15-1 | Accept or reject a candidate with optional message | UC15-S01, UC15-S02, UC15-U01, UC15-U02 |
| F-UC15-2 | Validate decision and message | UC15-S03, UC15-S04 |
| F-UC15-3 | Reject repeat decisions | UC15-S05 |
| F-UC16-1 | Compose a candidate email | UC16-U01, UC16-U02 |
| F-UC16-2 | Start a call or hide the action without a phone | UC16-U03, UC16-U04 |
| F-UC16-3 | Show fallback when both contacts are missing | UC16-U05 |
| F-UC17-1 | Search and filter users | UC17-S01, UC17-U01 |
| F-UC17-2 | Read user status history | UC17-S02 |
| F-UC17-3 | Suspend users and enforce access changes | UC17-S03, UC17-S06, UC17-S07, UC17-S09 |
| F-UC17-4 | Reactivate users | UC17-S04, UC17-S08 |
| F-UC17-5 | Restrict administration and self-suspension | UC17-S05 |
| F-UC18-1 | Find a posting and read its history | UC18-S01 |
| F-UC18-2 | Hide a posting with a reason | UC18-S02, UC18-U01, UC18-U05 |
| F-UC18-3 | Keep existing applications | UC18-S03, UC18-S10, UC18-U07 |
| F-UC18-4 | Restore a posting | UC18-S04, UC18-S05, UC18-S09, UC18-U02 |
| F-UC18-5 | Require a moderation reason | UC18-S06, UC18-U03 |
| F-UC18-6 | Detect a posting changed during review | UC18-S07, UC18-U04 |
| F-UC18-7 | Restrict moderation to administrators | UC18-S08 |
| F-UC18-8 | Report a failed moderation and change nothing | UC18-U06 |
| F-UC19-1 | Request company verification | UC19-S01, UC19-U01 |
| F-UC19-2 | Validate the request and refuse duplicates | UC19-S02, UC19-S03 |
| F-UC19-3 | Verify and show the badge | UC19-S04, UC19-U02 |
| F-UC19-4 | Reject and resubmit | UC19-S05, UC19-S10, UC19-U03, UC19-U05 |
| F-UC19-5 | Require a review note and a single decision | UC19-S06, UC19-U04, UC19-U06 |
| F-UC19-6 | Detect a request changed during review | UC19-S07 |
| F-UC19-7 | Remove the badge after a rename | UC19-S08 |
| F-UC19-8 | Restrict review to administrators | UC19-S09 |
| F-UC19-9 | Keep the request pending when saving fails | UC19-U07 |

## System test results

| Scenario | Feature | Test case | Script | Result |
| --- | --- | --- | --- | --- |
| UC01-S01 | F-UC01-1 | Register a student and initialize the profile | tests/system/api.spec.mjs:31 | Passed |
| UC01-S02 | F-UC01-1 | Register a recruiter without a company | tests/system/api.spec.mjs:31 | Passed |
| UC01-S03 | F-UC01-2 | Reject invalid email | tests/system/api.spec.mjs:31 | Passed |
| UC01-S04 | F-UC01-2 | Reject a seven-character password | tests/system/api.spec.mjs:31 | Passed |
| UC01-S05 | F-UC01-3 | Reject a case-insensitive duplicate email | tests/system/api.spec.mjs:31 | Passed |
| UC01-S06 | F-UC01-2 | Reject public admin registration | tests/system/api.spec.mjs:31 | Passed |
| UC01-U01 | F-UC01-1 | Register a student in Expo Web and sign in | tests/system/ui.spec.mjs:40 | Passed |
| UC02-S01 | F-UC02-1 | Issue a token for a student | tests/system/api.spec.mjs:31 | Passed |
| UC02-S02 | F-UC02-1 | Issue a token for a recruiter | tests/system/api.spec.mjs:31 | Passed |
| UC02-S03 | F-UC02-2 | Reject incorrect password | tests/system/api.spec.mjs:31 | Passed |
| UC02-S04 | F-UC02-2 | Reject malformed credentials | tests/system/api.spec.mjs:31 | Passed |
| UC02-S05 | F-UC02-3 | Block suspended account with correct password | tests/system/api.spec.mjs:31 | Passed |
| UC02-S06 | F-UC02-1 | Issue an admin token | tests/system/api.spec.mjs:31 | Passed |
| UC02-U01 | F-UC02-2 | Show the server message for a wrong password and stay on sign-in | tests/system/ui.spec.mjs:184 | Passed |
| UC02-U02 | F-UC02-3 | Keep a suspended account out of the app | tests/system/ui.spec.mjs:189 | Passed |
| UC03-S01 | F-UC03-1 | Read initialized profile | tests/system/api.spec.mjs:31 | Passed |
| UC03-S02 | F-UC03-2 | Persist profile, normalize phone, and save portfolio | tests/system/api.spec.mjs:31 | Passed |
| UC03-S03 | F-UC03-3 | Reject blank required fields | tests/system/api.spec.mjs:31 | Passed |
| UC03-S04 | F-UC03-3 | Reject invalid portfolio URLs | tests/system/api.spec.mjs:31 | Passed |
| UC03-S05 | F-UC03-3 | Reject an eleventh portfolio link | tests/system/api.spec.mjs:31 | Passed |
| UC03-U01 | F-UC03-2 | Update profile in Expo Web and verify it through the API | tests/system/ui.spec.mjs:56 | Passed |
| UC04-S01 | F-UC04-1 | Upload a PDF and list it | tests/system/api.spec.mjs:31 | Passed |
| UC04-S02 | F-UC04-2 | Reject invalid PDF content | tests/system/api.spec.mjs:31 | Passed |
| UC04-S03 | F-UC04-3 | Download the original PDF bytes | tests/system/api.spec.mjs:31 | Passed |
| UC04-S04 | F-UC04-4 | Archive a CV and remove it from the library | tests/system/api.spec.mjs:31 | Passed |
| UC04-S05 | F-UC04-3 | Keep CV downloads private to their owner | tests/system/api.spec.mjs:31 | Passed |
| UC04-S06 | F-UC04-5 | Rename a CV while an earlier application keeps the submitted name | tests/system/api.spec.mjs:31 | Passed |
| UC04-S07 | F-UC04-2 | Reject a password-protected PDF | tests/system/api.spec.mjs:31 | Passed |
| UC04-U01 | F-UC04-5 | Rename a CV in My CVs; the earlier application keeps its name | tests/system/ui.spec.mjs:518 | Passed |
| UC05-S01 | F-UC05-3 | Accept a multi-page picture PDF and return the same bytes | tests/system/api.spec.mjs:31 | Passed |
| UC05-S02 | F-UC05-4 | Reject a scan over 10 MB and keep no CV | tests/system/api.spec.mjs:31 | Passed |
| UC05-S03 | F-UC05-4 | Reject a captured picture that was not turned into a PDF | tests/system/api.spec.mjs:31 | Passed |
| UC05-S04 | F-UC05-3 | Retry after a rejected upload and create exactly one CV | tests/system/api.spec.mjs:31 | Passed |
| UC05-S05 | F-UC05-5 | Refuse a scan upload from a recruiter or a signed-out caller | tests/system/api.spec.mjs:31 | Passed |
| UC05-U01 | F-UC05-1 | Capture a page and preview it before uploading | tests/system/ui.spec.mjs:311 | Passed |
| UC05-U02 | F-UC05-2 | Reorder two captured pages | tests/system/ui.spec.mjs:321 | Passed |
| UC05-U03 | F-UC05-2 | Retake one page without changing the others | tests/system/ui.spec.mjs:333 | Passed |
| UC05-U04 | F-UC05-2 | Require at least one page after removing | tests/system/ui.spec.mjs:343 | Passed |
| UC05-U05 | F-UC05-1 | Discard the captured pages when the student leaves | tests/system/ui.spec.mjs:352 | Passed |
| UC05-U06 | F-UC05-4 | Keep the pages and upload nothing when the PDF cannot be built | tests/system/ui.spec.mjs:362 | Passed |
| UC06-S01 | F-UC06-1 | Find an open job by case-insensitive title | tests/system/api.spec.mjs:31 | Passed |
| UC06-S02 | F-UC06-1 | Find an open job by company name | tests/system/api.spec.mjs:31 | Passed |
| UC06-S03 | F-UC06-1 | Find an open job by description | tests/system/api.spec.mjs:31 | Passed |
| UC06-S04 | F-UC06-2 | Return an empty search result | tests/system/api.spec.mjs:31 | Passed |
| UC06-S05 | F-UC06-3 | Exclude closed and draft postings from the feed | tests/system/api.spec.mjs:31 | Passed |
| UC06-S06 | F-UC06-4 | Load the next page with the same keyword and filter, newest first | tests/system/api.spec.mjs:31 | Passed |
| UC06-U01 | F-UC06-4 | Load the next page of search results | tests/system/ui.spec.mjs:536 | Passed |
| UC07-S01 | F-UC07-1 | Filter by exact city ignoring case | tests/system/api.spec.mjs:31 | Passed |
| UC07-S02 | F-UC07-2 | Require all skill tags | tests/system/api.spec.mjs:31 | Passed |
| UC07-S03 | F-UC07-3 | Include salary range that overlaps exactly at a boundary | tests/system/api.spec.mjs:31 | Passed |
| UC07-S04 | F-UC07-4 | Reject inverted salary bounds | tests/system/api.spec.mjs:31 | Passed |
| UC07-S05 | F-UC07-5 | Combine criteria using AND | tests/system/api.spec.mjs:31 | Passed |
| UC07-S06 | F-UC07-6 | Filter by working day and time slots, then by hourly salary | tests/system/api.spec.mjs:31 | Passed |
| UC07-U01 | F-UC07-6 | Choose working slots and an hourly salary range in the filter sheet | tests/system/ui.spec.mjs:555 | Passed |
| UC08-S01 | F-UC08-1 | Show published job requirements and company details | tests/system/api.spec.mjs:31 | Passed |
| UC08-S02 | F-UC08-2 | Disable applications to closed jobs | tests/system/api.spec.mjs:31 | Passed |
| UC08-S03 | F-UC08-3 | Return not found for a draft | tests/system/api.spec.mjs:31 | Passed |
| UC08-S04 | F-UC08-3 | Return not found for an unknown job | tests/system/api.spec.mjs:31 | Passed |
| UC08-S05 | F-UC08-4 | Link to an existing application in job details | tests/system/api.spec.mjs:31 | Passed |
| UC08-U01 | F-UC08-4 | Replace Apply with a link to the existing application | tests/system/ui.spec.mjs:193 | Passed |
| UC09-S01 | F-UC09-1 | Submit an owned CV and cover note | tests/system/api.spec.mjs:31 | Passed |
| UC09-S02 | F-UC09-2 | Return the existing application on resubmission | tests/system/api.spec.mjs:31 | Passed |
| UC09-S03 | F-UC09-3 | Refuse an application to a closed job | tests/system/api.spec.mjs:31 | Passed |
| UC09-S04 | F-UC09-4 | Refuse a CV belonging to someone else | tests/system/api.spec.mjs:31 | Passed |
| UC09-S05 | F-UC09-4 | Reject a cover note over 1000 characters | tests/system/api.spec.mjs:31 | Passed |
| UC09-S06 | F-UC09-4 | Reject an archived CV when applying | tests/system/api.spec.mjs:31 | Passed |
| UC09-S07 | F-UC09-4 | Refuse an application without a chosen CV | tests/system/api.spec.mjs:31 | Passed |
| UC09-S08 | F-UC09-3 | Refuse an application to a hidden job | tests/system/api.spec.mjs:31 | Passed |
| UC09-S09 | F-UC09-3 | Refuse an application after the deadline has passed | tests/system/api.spec.mjs:31 | Passed |
| UC09-U01 | F-UC09-1 | Apply with a selected CV and cover note, then open the application | tests/system/ui.spec.mjs:201 | Passed |
| UC10-S01 | F-UC10-1 | Display an empty application list for a new student | tests/system/api.spec.mjs:31 | Passed |
| UC10-S02 | F-UC10-1 | Filter my applications by decision status | tests/system/api.spec.mjs:31 | Passed |
| UC10-S03 | F-UC10-2 | Show status history, availability and decision message | tests/system/api.spec.mjs:31 | Passed |
| UC10-S04 | F-UC10-3 | Download a submitted CV even after archiving the library copy | tests/system/api.spec.mjs:31 | Passed |
| UC10-S05 | F-UC10-4 | Hide another student application | tests/system/api.spec.mjs:31 | Passed |
| UC10-U01 | F-UC10-1 | Navigate from Jobs to the empty Applications screen | tests/system/ui.spec.mjs:67 | Passed |
| UC11-S01 | F-UC11-1 | Read an unconfigured company | tests/system/api.spec.mjs:31 | Passed |
| UC11-S02 | F-UC11-2 | Create and reload a complete company profile | tests/system/api.spec.mjs:31 | Passed |
| UC11-S03 | F-UC11-2 | Update the company industry | tests/system/api.spec.mjs:31 | Passed |
| UC11-S04 | F-UC11-3 | Reject a malformed contact email | tests/system/api.spec.mjs:31 | Passed |
| UC11-S05 | F-UC11-3 | Reject a malformed phone number | tests/system/api.spec.mjs:31 | Passed |
| UC11-U01 | F-UC11-2 | Edit and save the company profile | tests/system/ui.spec.mjs:223 | Passed |
| UC12-S01 | F-UC12-1 | Create and update a draft | tests/system/api.spec.mjs:31 | Passed |
| UC12-S02 | F-UC12-2 | Reject invalid salary bounds even on a draft | tests/system/api.spec.mjs:31 | Passed |
| UC12-S03 | F-UC12-2 | Reject publication of an incomplete draft | tests/system/api.spec.mjs:31 | Passed |
| UC12-S04 | F-UC12-3 | Publish a complete draft and list it | tests/system/api.spec.mjs:31 | Passed |
| UC12-S05 | F-UC12-4 | Close then reopen without changing the first publication time | tests/system/api.spec.mjs:31 | Passed |
| UC12-S06 | F-UC12-5 | Delete a draft and reject deletion of a published job | tests/system/api.spec.mjs:31 | Passed |
| UC12-S07 | F-UC12-6 | Block editing another recruiter posting | tests/system/api.spec.mjs:31 | Passed |
| UC12-S08 | F-UC12-2 | Keep a published posting unchanged when an edit breaks the publish rules | tests/system/api.spec.mjs:31 | Passed |
| UC12-U01 | F-UC12-3 | Save a draft, publish it and save a change | tests/system/ui.spec.mjs:233 | Passed |
| UC12-U02 | F-UC12-4 | Reopen a closed posting with a new deadline | tests/system/ui.spec.mjs:259 | Passed |
| UC13-S01 | F-UC13-1 | List an applicant by submission snapshot name | tests/system/api.spec.mjs:31 | Passed |
| UC13-S02 | F-UC13-1 | List zero applicants for a closed posting with no submissions | tests/system/api.spec.mjs:31 | Passed |
| UC13-S03 | F-UC13-2 | Filter applicants by rejected status | tests/system/api.spec.mjs:31 | Passed |
| UC13-S04 | F-UC13-2 | Reject an invalid application status filter | tests/system/api.spec.mjs:31 | Passed |
| UC13-S05 | F-UC13-3 | Restrict list access to the posting owner | tests/system/api.spec.mjs:31 | Passed |
| UC13-S06 | F-UC13-4 | Load more applications with the Pending filter kept | tests/system/api.spec.mjs:31 | Passed |
| UC13-U01 | F-UC13-4 | Load more applicants while Pending stays selected | tests/system/ui.spec.mjs:578 | Passed |
| UC14-S01 | F-UC14-1 | Review the submitted profile without changing status | tests/system/api.spec.mjs:31 | Passed |
| UC14-S02 | F-UC14-1 | Preserve the submitted name after a profile update | tests/system/api.spec.mjs:31 | Passed |
| UC14-S03 | F-UC14-2 | Download the applicant PDF | tests/system/api.spec.mjs:31 | Passed |
| UC14-S04 | F-UC14-3 | Return not found for an unknown application | tests/system/api.spec.mjs:31 | Passed |
| UC14-S05 | F-UC14-3 | Hide the application details and PDF from another recruiter | tests/system/api.spec.mjs:31 | Passed |
| UC14-U01 | F-UC14-1 | Open a submitted candidate profile as the recruiter | tests/system/ui.spec.mjs:73 | Passed |
| UC15-S01 | F-UC15-1 | Accept a pending candidate and persist the history entry | tests/system/api.spec.mjs:31 | Passed |
| UC15-S02 | F-UC15-1 | Reject a pending candidate without a message | tests/system/api.spec.mjs:31 | Passed |
| UC15-S03 | F-UC15-2 | Reject an unsupported decision | tests/system/api.spec.mjs:31 | Passed |
| UC15-S04 | F-UC15-2 | Reject a decision message over 500 characters | tests/system/api.spec.mjs:31 | Passed |
| UC15-S05 | F-UC15-3 | Refuse a second decision on an already decided application | tests/system/api.spec.mjs:31 | Passed |
| UC15-U01 | F-UC15-1 | Accept a candidate with a message | tests/system/ui.spec.mjs:270 | Passed |
| UC15-U02 | F-UC15-1 | Reject a candidate with a message | tests/system/ui.spec.mjs:274 | Passed |
| UC16-U01 | F-UC16-1 | Show email and call actions for a candidate with both contacts | tests/system/ui.spec.mjs:79 | Passed |
| UC16-U02 | F-UC16-1 | Open email with the submitted address and job title | tests/system/ui.spec.mjs:85 | Passed |
| UC16-U03 | F-UC16-2 | Open the phone handler for the submitted phone number | tests/system/ui.spec.mjs:94 | Passed |
| UC16-U04 | F-UC16-2 | Hide the call action for a real submission with only email | tests/system/ui.spec.mjs:104 | Passed |
| UC16-U05 | F-UC16-3 | Show the empty-contact fallback for a legacy snapshot | tests/system/ui.spec.mjs:119 | Passed |
| UC17-S01 | F-UC17-1 | Combine admin search, role and state filters | tests/system/api.spec.mjs:31 | Passed |
| UC17-S02 | F-UC17-2 | Read state history on the user detail | tests/system/api.spec.mjs:31 | Passed |
| UC17-S03 | F-UC17-3 | Suspend a user and invalidate their previous token | tests/system/api.spec.mjs:31 | Passed |
| UC17-S04 | F-UC17-4 | Reactivate a suspended user and allow login | tests/system/api.spec.mjs:31 | Passed |
| UC17-S05 | F-UC17-5 | Refuse self-suspension and access by a student | tests/system/api.spec.mjs:31 | Passed |
| UC17-S06 | F-UC17-3 | Hide open jobs from a suspended recruiter and keep prior applications | tests/system/api.spec.mjs:31 | Passed |
| UC17-S07 | F-UC17-3 | Refuse to suspend an account that is already suspended | tests/system/api.spec.mjs:31 | Passed |
| UC17-S08 | F-UC17-4 | Refuse to reactivate an account that is already active | tests/system/api.spec.mjs:31 | Passed |
| UC17-S09 | F-UC17-3 | Reject a suspension reason over 500 characters | tests/system/api.spec.mjs:31 | Passed |
| UC17-U01 | F-UC17-1 | Find a suspended seed account in the admin UI | tests/system/ui.spec.mjs:134 | Passed |
| UC18-S01 | F-UC18-1 | Find a published posting and open it with an empty history | tests/system/api.spec.mjs:31 | Passed |
| UC18-S02 | F-UC18-2 | Hide a posting with a reason, remove it from students and tell the owner | tests/system/api.spec.mjs:31 | Passed |
| UC18-S03 | F-UC18-3 | Keep the existing application and its status when a posting is hidden | tests/system/api.spec.mjs:31 | Passed |
| UC18-S04 | F-UC18-4 | Restore a hidden posting with a reason and keep both history entries | tests/system/api.spec.mjs:31 | Passed |
| UC18-S05 | F-UC18-4 | Restore visibility without reopening a closed posting | tests/system/api.spec.mjs:31 | Passed |
| UC18-S06 | F-UC18-5 | Require a reason to hide and to restore | tests/system/api.spec.mjs:31 | Passed |
| UC18-S07 | F-UC18-6 | Refuse a decision on a posting the recruiter changed during review | tests/system/api.spec.mjs:31 | Passed |
| UC18-S08 | F-UC18-7 | Refuse moderation by a student, a recruiter or a signed-out caller | tests/system/api.spec.mjs:31 | Passed |
| UC18-S09 | F-UC18-4 | Restore published, closed and expired postings without reopening or extending them | tests/system/api.spec.mjs:31 | Passed |
| UC18-S10 | F-UC18-3 | Let the recruiter edit a hidden posting that stays hidden with unchanged applications | tests/system/api.spec.mjs:31 | Passed |
| UC18-U01 | F-UC18-2 | Hide a posting from the administrator screens | tests/system/ui.spec.mjs:397 | Passed |
| UC18-U02 | F-UC18-4 | Restore a hidden posting from the administrator screens | tests/system/ui.spec.mjs:409 | Passed |
| UC18-U03 | F-UC18-5 | Ask for a reason and allow cancelling without a change | tests/system/ui.spec.mjs:420 | Passed |
| UC18-U04 | F-UC18-6 | Reload a posting that changed during review | tests/system/ui.spec.mjs:431 | Passed |
| UC18-U05 | F-UC18-2 | Show the moderation reason to the owner | tests/system/ui.spec.mjs:443 | Passed |
| UC18-U06 | F-UC18-8 | Report a hide that fails offline and change nothing | tests/system/ui.spec.mjs:601 | Passed |
| UC18-U07 | F-UC18-3 | Edit a hidden posting as its recruiter | tests/system/ui.spec.mjs:617 | Passed |
| UC19-S01 | F-UC19-1 | Create a pending request with the business identity | tests/system/api.spec.mjs:31 | Passed |
| UC19-S02 | F-UC19-2 | Reject a request with an incomplete profile and blank identity | tests/system/api.spec.mjs:31 | Passed |
| UC19-S03 | F-UC19-2 | Refuse a second request while one is pending | tests/system/api.spec.mjs:31 | Passed |
| UC19-S04 | F-UC19-3 | Verify a company and show the badge on its jobs | tests/system/api.spec.mjs:31 | Passed |
| UC19-S05 | F-UC19-4 | Reject with a reason, then accept a resubmission and keep the history | tests/system/api.spec.mjs:31 | Passed |
| UC19-S06 | F-UC19-5 | Require a review note and refuse a second decision | tests/system/api.spec.mjs:31 | Passed |
| UC19-S07 | F-UC19-6 | Refuse a decision on a request changed by a company rename | tests/system/api.spec.mjs:31 | Passed |
| UC19-S08 | F-UC19-7 | Remove the badge and open a new review when a verified company is renamed | tests/system/api.spec.mjs:31 | Passed |
| UC19-S09 | F-UC19-8 | Refuse review by anyone but an administrator | tests/system/api.spec.mjs:31 | Passed |
| UC19-S10 | F-UC19-4 | Let a rejected company publish a complete posting without a badge | tests/system/api.spec.mjs:31 | Passed |
| UC19-U01 | F-UC19-1 | Request verification from the company profile | tests/system/ui.spec.mjs:457 | Passed |
| UC19-U02 | F-UC19-3 | Verify a company and show the badge to a student | tests/system/ui.spec.mjs:470 | Passed |
| UC19-U03 | F-UC19-4 | Reject a request and show the note to the recruiter | tests/system/ui.spec.mjs:490 | Passed |
| UC19-U04 | F-UC19-5 | Keep the request pending when the review note is blank | tests/system/ui.spec.mjs:509 | Passed |
| UC19-U05 | F-UC19-4 | After a rejection show no badge and publish from the editor | tests/system/ui.spec.mjs:642 | Passed |
| UC19-U06 | F-UC19-5 | Leave a request undecided for more review | tests/system/ui.spec.mjs:679 | Passed |
| UC19-U07 | F-UC19-9 | Report a verification that fails offline and keep it pending | tests/system/ui.spec.mjs:689 | Passed |

## Backend component agents

The JUnit agents generate cases from parameterized inputs and exercise controllers, services and domain logic. Mockito isolates repositories and transaction infrastructure; no PostgreSQL connection is used by these suites.

| Agent | Test case | Script | Result |
| --- | --- | --- | --- |
| admin | alreadyActiveAccountCannotBeReactivated | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | reasonOneCharacterOverLimitLeavesStateUnchanged | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | generateAcceptedReasonBoundaryCases(int)[1] | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | generateAcceptedReasonBoundaryCases(int)[2] | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | generateAcceptedReasonBoundaryCases(int)[3] | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | getHidesDraftsAndUnknownJobs | backend/src/test/java/com/partuni/admin/AdminJobServiceTest.java | Passed |
| admin | hideChecksTheBodyThenTheVersionThenTheCurrentState | backend/src/test/java/com/partuni/admin/AdminJobServiceTest.java | Passed |
| admin | hideWithoutANoteUsesTheCategoryLabelAlone | backend/src/test/java/com/partuni/admin/AdminJobServiceTest.java | Passed |
| admin | listAddsAKeywordAndVisibilityFilterAndEscapesWildcards | backend/src/test/java/com/partuni/admin/AdminJobServiceTest.java | Passed |
| admin | restoreMakesAHiddenJobVisibleAgain | backend/src/test/java/com/partuni/admin/AdminJobServiceTest.java | Passed |
| admin | listWithoutFiltersHasNoExtraConditions | backend/src/test/java/com/partuni/admin/AdminJobServiceTest.java | Passed |
| admin | hideSavesTheNewVisibilityAndAnAuditRowWithTheReason | backend/src/test/java/com/partuni/admin/AdminJobServiceTest.java | Passed |
| admin | restoreNeedsAReasonAndAVersionAndAHiddenJob | backend/src/test/java/com/partuni/admin/AdminJobServiceTest.java | Passed |
| admin | reactivateChecksTheUserAndTheReasonLength | backend/src/test/java/com/partuni/admin/AdminUserServiceTest.java | Passed |
| admin | reactivateOpensASuspendedAccountButNotAnActiveOne | backend/src/test/java/com/partuni/admin/AdminUserServiceTest.java | Passed |
| admin | listBuildsOneConditionPerFilterAndEscapesWildcards | backend/src/test/java/com/partuni/admin/AdminUserServiceTest.java | Passed |
| admin | suspendChangesTheStateAndWritesAnAuditRowWithTheDefaultReason | backend/src/test/java/com/partuni/admin/AdminUserServiceTest.java | Passed |
| admin | suspendRefusesYourOwnAccountAnUnknownUserALongReasonAndASuspendedUser | backend/src/test/java/com/partuni/admin/AdminUserServiceTest.java | Passed |
| admin | listWithoutFiltersHasNoConditions | backend/src/test/java/com/partuni/admin/AdminUserServiceTest.java | Passed |
| admin | getFailsForAnUnknownUser | backend/src/test/java/com/partuni/admin/AdminUserServiceTest.java | Passed |
| admin | noJobsMeansNoQuery | backend/src/test/java/com/partuni/admin/JobModerationReasonsTest.java | Passed |
| admin | onlyJobsWhoseNewestRowIsAHideHaveAReason | backend/src/test/java/com/partuni/admin/JobModerationReasonsTest.java | Passed |
| application | generateApplicantFilterCases(ApplicationStatus)[1] | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| application | generateApplicantFilterCases(ApplicationStatus)[2] | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| application | decisionOneCharacterOverLimitDoesNotWrite | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| application | unknownApplicationFailsBeforeDecisionValidation | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| application | maximumLengthMessagePassesValidationAndDetectsPreviousDecision | backend/src/test/java/com/partuni/application/ApplicationAgentTest.java | Passed |
| application | applicantNamesSkipSnapshotsWithoutAName | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | historyIsMappedInTheOrderTheRepositoryReturnsIt | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | aMissingSnapshotOrABrokenOneIsAnInternalError | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | theSubmittedPdfIsReturnedEvenIfItWasRemovedFromTheLibrary | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | infoParsesTheProfileAndLinkSnapshots | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | theCvNameIsTheOneSubmittedOrTheLibraryNameForOldSnapshots | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | aMissingCvRowOrMissingBytesIsAnInternalError | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | acceptingRecordsTheStatusAndATrimmedMessage | backend/src/test/java/com/partuni/application/recruiter/RecruiterApplicationServiceTest.java | Passed |
| application | getShowsTheSubmittedSnapshotWithoutChangingTheStatus | backend/src/test/java/com/partuni/application/recruiter/RecruiterApplicationServiceTest.java | Passed |
| application | submittedCvReturnsTheStoredPdf | backend/src/test/java/com/partuni/application/recruiter/RecruiterApplicationServiceTest.java | Passed |
| application | anotherRecruitersApplicationLooksLikeItDoesNotExist | backend/src/test/java/com/partuni/application/recruiter/RecruiterApplicationServiceTest.java | Passed |
| application | aSecondDecisionIsAConflictEvenWhenTheLockFailsAtTheDatabase | backend/src/test/java/com/partuni/application/recruiter/RecruiterApplicationServiceTest.java | Passed |
| application | anUnknownDecisionOrAMissingBodyIsABadRequest | backend/src/test/java/com/partuni/application/recruiter/RecruiterApplicationServiceTest.java | Passed |
| application | aBlankMessageIsStoredAsNoMessage | backend/src/test/java/com/partuni/application/recruiter/RecruiterApplicationServiceTest.java | Passed |
| application | aDuplicateErrorWithoutAnExistingApplicationIsRethrown | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| application | applyIsRefusedWhenTheJobIsNotOpen | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| application | getOwnCombinesTheApplicationItsJobAndTheSubmittedInformation | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| application | listOwnFiltersByStatusAndAddsJobNameAndAvailability | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| application | aConcurrentDuplicateReturnsTheWinnerInsteadOfFailing | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| application | applyNeedsACvAndACoverNoteWithinTheLimit | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| application | applyStoresTheApplicationItsSnapshotAndTheFirstHistoryEntry | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| application | applyNeedsANamedProfileWithAValidContactEmail | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| application | applyReturnsTheExistingApplicationEvenWhenTheJobClosed | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| application | getOwnAndSubmittedCvAreHiddenFromOtherStudents | backend/src/test/java/com/partuni/application/student/ApplicationServiceTest.java | Passed |
| common | jobDoesNotReadTheApplicationFeature | backend/src/test/java/com/partuni/architecture/ArchitectureTest.java | Passed |
| common | studentAndRecruiterSidesDoNotImportEachOther | backend/src/test/java/com/partuni/architecture/ArchitectureTest.java | Passed |
| common | onlyTheProfileFeatureReadsPortfolioLinks | backend/src/test/java/com/partuni/architecture/ArchitectureTest.java | Passed |
| common | jobPostingRoutesPassTheRecruiter | backend/src/test/java/com/partuni/common/ControllerDelegationTest.java | Passed |
| common | cvRoutesPassTheOwner | backend/src/test/java/com/partuni/common/ControllerDelegationTest.java | Passed |
| common | studentJobRoutes | backend/src/test/java/com/partuni/common/ControllerDelegationTest.java | Passed |
| common | applicationRoutes | backend/src/test/java/com/partuni/common/ControllerDelegationTest.java | Passed |
| common | cvBytesAreStoredAndReadBack | backend/src/test/java/com/partuni/common/ControllerDelegationTest.java | Passed |
| common | adminRoutesPassTheAdministrator | backend/src/test/java/com/partuni/common/ControllerDelegationTest.java | Passed |
| common | companyProfileAndSignInRoutes | backend/src/test/java/com/partuni/common/ControllerDelegationTest.java | Passed |
| common | aBadPathIdIsNotFoundButABadQueryValueIsABadRequest | backend/src/test/java/com/partuni/common/error/GlobalExceptionHandlerTest.java | Passed |
| common | missingParametersAndPartsNameTheField | backend/src/test/java/com/partuni/common/error/GlobalExceptionHandlerTest.java | Passed |
| common | anUnreadableBodyAndAnUnsupportedContentTypeAreBadRequests | backend/src/test/java/com/partuni/common/error/GlobalExceptionHandlerTest.java | Passed |
| common | aStaleWriteIsAConflict | backend/src/test/java/com/partuni/common/error/GlobalExceptionHandlerTest.java | Passed |
| common | otherSpringClientErrorsKeepTheirStatusAndEverythingElseIsA500 | backend/src/test/java/com/partuni/common/error/GlobalExceptionHandlerTest.java | Passed |
| common | unknownRoutesAndWrongMethodsKeepTheirStatus | backend/src/test/java/com/partuni/common/error/GlobalExceptionHandlerTest.java | Passed |
| common | uploadsAreMappedToFileFieldErrors | backend/src/test/java/com/partuni/common/error/GlobalExceptionHandlerTest.java | Passed |
| common | validationErrorsListTheFirstMessagePerField | backend/src/test/java/com/partuni/common/error/GlobalExceptionHandlerTest.java | Passed |
| common | apiExceptionsKeepTheirStatusAndOnlyBadRequestShowsFields | backend/src/test/java/com/partuni/common/error/GlobalExceptionHandlerTest.java | Passed |
| common | normalizeRemovesSeparatorsAndBlankIsNull | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | validNumbers(String)[1] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | validNumbers(String)[2] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | validNumbers(String)[3] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | validNumbers(String)[4] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | validNumbers(String)[5] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | invalidNumbers(String)[1] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | invalidNumbers(String)[2] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | invalidNumbers(String)[3] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | invalidNumbers(String)[4] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | invalidNumbers(String)[5] | backend/src/test/java/com/partuni/common/PhonesTest.java | Passed |
| common | aDeletedAccountABadTokenAndAMissingHeaderStayAnonymous | backend/src/test/java/com/partuni/common/security/JwtAuthFilterTest.java | Passed |
| common | aSuspendedAccountLosesAccessEvenWithAValidToken | backend/src/test/java/com/partuni/common/security/JwtAuthFilterTest.java | Passed |
| common | aValidTokenOfAnActiveAccountAuthenticatesWithItsRole | backend/src/test/java/com/partuni/common/security/JwtAuthFilterTest.java | Passed |
| common | sizeBoundariesAre1AndFifty | backend/src/test/java/com/partuni/common/web/PageParamsTest.java | Passed |
| common | withoutPageAndSizeTheCallerGetsTheFullList | backend/src/test/java/com/partuni/common/web/PageParamsTest.java | Passed |
| common | aNegativePageIsRejected | backend/src/test/java/com/partuni/common/web/PageParamsTest.java | Passed |
| common | aMissingSizeDefaultsTo20AndAMissingPageDefaultsToZero | backend/src/test/java/com/partuni/common/web/PageParamsTest.java | Passed |
| auth | aStudentGetsAnAccountAndAProfileFromTheirNameAndEmail | backend/src/test/java/com/partuni/auth/AuthRegistrationLoginTest.java | Passed |
| auth | aWrongOrOverlongPasswordLooksLikeAnUnknownAccount | backend/src/test/java/com/partuni/auth/AuthRegistrationLoginTest.java | Passed |
| auth | loginReturnsATokenWithTheRoleAndTheAccountId | backend/src/test/java/com/partuni/auth/AuthRegistrationLoginTest.java | Passed |
| auth | administratorsCannotBeRegisteredAndPasswordsOver72BytesAreRefused | backend/src/test/java/com/partuni/auth/AuthRegistrationLoginTest.java | Passed |
| auth | aDuplicateEmailIsAConflictWhetherSeenBeforeOrDuringTheSave | backend/src/test/java/com/partuni/auth/AuthRegistrationLoginTest.java | Passed |
| auth | aSuspendedAccountIsForbiddenOnlyAfterTheRightPassword | backend/src/test/java/com/partuni/auth/AuthRegistrationLoginTest.java | Passed |
| auth | aRecruiterGetsNoStudentProfile | backend/src/test/java/com/partuni/auth/AuthRegistrationLoginTest.java | Passed |
| auth | unknownEmailStillRunsAPasswordCheck | backend/src/test/java/com/partuni/auth/AuthServiceTest.java | Passed |
| auth | garbageIsRejected | backend/src/test/java/com/partuni/auth/JwtServiceTest.java | Passed |
| auth | issuedTokenParsesToAccountIdAndRole | backend/src/test/java/com/partuni/auth/JwtServiceTest.java | Passed |
| auth | tokenExpiresAfter24Hours | backend/src/test/java/com/partuni/auth/JwtServiceTest.java | Passed |
| auth | tokenSignedWithAnotherSecretIsRejected | backend/src/test/java/com/partuni/auth/JwtServiceTest.java | Passed |
| profile/company | aDecisionNeedsAChoiceANoteAndAVersion | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | requestIsRefusedWhilePendingOrAlreadyVerified | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | requestNeedsACompleteCompanyProfile | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | aStaleVersionOrAnAlreadyDecidedRequestIsAConflict | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | renamingWhilePendingChangesTheNameAndNothingWhenThereIsNoRequest | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | decidingAnUnknownRequestIsNotFound | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | requestOpensAPendingRequestWithTrimmedFields | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | verifyingMarksTheCompanyVerified | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | rejectingKeepsTheCompanyUnverified | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | getShowsTheReviewerEmailAndTheCompanyHistory | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | getFailsForAnUnknownRequest | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | listFiltersByStatusOnlyWhenOneIsGiven | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | renamingAVerifiedCompanyRemovesTheBadgeAndOpensANewRequest | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | requestReportsEveryInvalidFieldAtOnce | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | aRejectedCompanyMayRequestAgain | backend/src/test/java/com/partuni/company/VerificationServiceTest.java | Passed |
| profile/company | generateValidNameBoundaryCases(int)[1] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | generateValidNameBoundaryCases(int)[2] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | generateValidNameBoundaryCases(int)[3] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | generateInvalidNameBoundaryCases(int)[1] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | generateInvalidNameBoundaryCases(int)[2] | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | firstCompanySaveNormalizesPhoneAndReturnsCompleteProfile | backend/src/test/java/com/partuni/profile/ProfileCompanyAgentTest.java | Passed |
| profile/company | savesTheProfileAndEveryLink | backend/src/test/java/com/partuni/profile/ProfileValidationTest.java | Passed |
| profile/company | createsAnEmptyProfileOnFirstReadAndListsLinks | backend/src/test/java/com/partuni/profile/ProfileValidationTest.java | Passed |
| profile/company | rejectsBadPortfolioLinks | backend/src/test/java/com/partuni/profile/ProfileValidationTest.java | Passed |
| profile/company | rejectsMissingAndMalformedValues | backend/src/test/java/com/partuni/profile/ProfileValidationTest.java | Passed |
| cv | uploadValidatesThenStoresTheMetadataAndTheBytes | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | renameChangesOnlyTheLibraryName | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | uploadUsesTheGivenNameTrimmedAndFallsBackToCvForABlankFilename | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | uploadRejectsADisplayNameOver255CharactersBeforeStoring | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | downloadReturnsTheStoredFileAndFailsWhenTheBytesAreMissing | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | renameNeedsANonBlankShortNameForAnOwnedCv | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | applyingNeedsAnOwnedCvThatIsStillInTheLibrary | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | aVeryLongFilenameKeepsItsTailWithTheExtension | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | listReturnsTheLibraryOfTheStudent | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | archiveRemovesTheCvFromTheLibraryButOnlyOnce | backend/src/test/java/com/partuni/cv/CVLibraryServiceTest.java | Passed |
| cv | pathIsStrippedFromFilename | backend/src/test/java/com/partuni/cv/CVServiceTest.java | Passed |
| cv | longNameIsCutOnACodePointBoundary | backend/src/test/java/com/partuni/cv/CVServiceTest.java | Passed |
| cv | emptyFileIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | validPdfPasses | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | nonPdfIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | corruptPdfIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | passwordProtectedPdfIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | exactlyTenMegabytesPasses | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| cv | overTenMegabytesIsRejected | backend/src/test/java/com/partuni/cv/PdfValidatorTest.java | Passed |
| job | afterTheDeadlineAClosedJobAndAHiddenJobEachExplainThemselves | backend/src/test/java/com/partuni/job/domain/JobAccessTest.java | Passed |
| job | studentsSeeEveryStateExceptDraftsButAnyStateLookupShowsDrafts | backend/src/test/java/com/partuni/job/domain/JobAccessTest.java | Passed |
| job | aSuspendedOwnerMakesTheJobUnavailable | backend/src/test/java/com/partuni/job/domain/JobAccessTest.java | Passed |
| job | availabilitiesReadAllOwnersWithOneQuery | backend/src/test/java/com/partuni/job/domain/JobAccessTest.java | Passed |
| job | aPublishedJobOfAnActiveOwnerBeforeItsDeadlineIsOpen | backend/src/test/java/com/partuni/job/domain/JobAccessTest.java | Passed |
| job | manyJobsAreLoadedByIdInAnyState | backend/src/test/java/com/partuni/job/domain/JobAccessTest.java | Passed |
| job | publishFromDraftSetsPublishedAt | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | reopenWithPastDeadlineIs400AndKeepsOldDeadline | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | deadlineIsTruncatedToTheMinute | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | reopenOnlyFromClosedAndKeepsPublishedAt | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | salaryRules | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | eachRequiredFieldIsReported | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | incompleteCompanyIsReported | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | skillsAreTrimmedAndDeduplicatedIgnoringCase | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | deadlineEqualToNowIsRejected | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | publishFromPublishedOrClosedIsConflict | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | closeOnlyFromPublished | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | publishKeepsVisibility | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | acceptsApplicationsOnlyWhenOpen | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | newDraftIsDraftAndVisible | backend/src/test/java/com/partuni/job/domain/JobPostingTest.java | Passed |
| job | slotsAreParsedFromACommaSeparatedList | backend/src/test/java/com/partuni/job/domain/JobSearchCriteriaTest.java | Passed |
| job | zeroIsAllowed | backend/src/test/java/com/partuni/job/domain/JobSearchCriteriaTest.java | Passed |
| job | payPeriodIsParsedAndBlankMeansNoPeriod | backend/src/test/java/com/partuni/job/domain/JobSearchCriteriaTest.java | Passed |
| job | unknownPayPeriodIsRejectedWithFieldError | backend/src/test/java/com/partuni/job/domain/JobSearchCriteriaTest.java | Passed |
| job | negativeSalaryFiltersAreRejected | backend/src/test/java/com/partuni/job/domain/JobSearchCriteriaTest.java | Passed |
| job | unknownSlotInTheFilterIsRejectedWithFieldError | backend/src/test/java/com/partuni/job/domain/JobSearchCriteriaTest.java | Passed |
| job | formatsEveryCombination | backend/src/test/java/com/partuni/job/domain/SalaryTextTest.java | Passed |
| job | hourlyPayUsesPerHourUnit | backend/src/test/java/com/partuni/job/domain/SalaryTextTest.java | Passed |
| job | unknownSlotsAreRejectedWithAFieldError | backend/src/test/java/com/partuni/job/domain/WorkSlotTest.java | Passed |
| job | everyDayAndPeriodIsAValidSlot | backend/src/test/java/com/partuni/job/domain/WorkSlotTest.java | Passed |
| job | parseAllDropsBlanksAndDuplicatesAndOrdersByDayThenPeriod | backend/src/test/java/com/partuni/job/domain/WorkSlotTest.java | Passed |
| job | parsesDayAndPeriod | backend/src/test/java/com/partuni/job/domain/WorkSlotTest.java | Passed |
| job | parseAllOfNullIsEmpty | backend/src/test/java/com/partuni/job/domain/WorkSlotTest.java | Passed |
| job | draftCanBePublishedClosedUpdatedAndReopenedWithoutChangingFirstPublicationTime | backend/src/test/java/com/partuni/job/recruiter/RecruiterJobServiceTest.java | Passed |
| job | ownerCanReadAndDeleteADraftButAnotherRecruiterCannot | backend/src/test/java/com/partuni/job/recruiter/RecruiterJobServiceTest.java | Passed |
| job | createRequiresAnExistingCompanyAndLeavesTheRepositoryUnchangedOnFailure | backend/src/test/java/com/partuni/job/recruiter/RecruiterJobServiceTest.java | Passed |
| job | ownerListUsesTheApplicationCountPerJob | backend/src/test/java/com/partuni/job/recruiter/RecruiterJobServiceTest.java | Passed |
| job | studentsCannotViewDrafts | backend/src/test/java/com/partuni/job/student/StudentJobServiceTest.java | Passed |
| job | searchUsesDeterministicNewestFirstOrdering | backend/src/test/java/com/partuni/job/student/StudentJobServiceTest.java | Passed |
| job | returnsAnExistingApplicationAndEvaluatesJobAvailability(boolean)[1] | backend/src/test/java/com/partuni/job/student/StudentJobServiceTest.java | Passed |
| job | returnsAnExistingApplicationAndEvaluatesJobAvailability(boolean)[2] | backend/src/test/java/com/partuni/job/student/StudentJobServiceTest.java | Passed |

## Mobile unit results

| Test case | Script | Result |
| --- | --- | --- |
| student route group shows a spinner while the session loads | mobile/src/__tests__/app/routes.test.tsx | Passed |
| student route group sends signed-out users to Sign In | mobile/src/__tests__/app/routes.test.tsx | Passed |
| student route group sends another role away | mobile/src/__tests__/app/routes.test.tsx | Passed |
| student route group opens its own screens | mobile/src/__tests__/app/routes.test.tsx | Passed |
| recruiter route group shows a spinner while the session loads | mobile/src/__tests__/app/routes.test.tsx | Passed |
| recruiter route group sends signed-out users to Sign In | mobile/src/__tests__/app/routes.test.tsx | Passed |
| recruiter route group sends another role away | mobile/src/__tests__/app/routes.test.tsx | Passed |
| recruiter route group opens its own screens | mobile/src/__tests__/app/routes.test.tsx | Passed |
| admin route group shows a spinner while the session loads | mobile/src/__tests__/app/routes.test.tsx | Passed |
| admin route group sends signed-out users to Sign In | mobile/src/__tests__/app/routes.test.tsx | Passed |
| admin route group sends another role away | mobile/src/__tests__/app/routes.test.tsx | Passed |
| admin route group opens its own screens | mobile/src/__tests__/app/routes.test.tsx | Passed |
| auth group: loading, signed in, signed out | mobile/src/__tests__/app/routes.test.tsx | Passed |
| entry point waits, then redirects | mobile/src/__tests__/app/routes.test.tsx | Passed |
| tab bars list their tabs | mobile/src/__tests__/app/routes.test.tsx | Passed |
| root layout and every route file load | mobile/src/__tests__/app/routes.test.tsx | Passed |
| an open job can be applied to | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| an applied job links to the application | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| explains why Apply is off: {"state":"CLOSED"} | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| explains why Apply is off: {"visibility":"HIDDEN"} | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| explains why Apply is off: {"deadline":"2000-01-01T00:00:00Z"} | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| explains why Apply is off: {} | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| job loading and failure | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| searches, filters, loads more and opens a job | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| empty and loading lists | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| user list opens a user and the other admin areas | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| user list shows empty and error states | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| user list shows empty and error states | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| user details suspends an active account from the sheet | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| user details hides Suspend on the administrator's own account | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| user details offers reactivation with the state history | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| user details loading and failed loads | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| job moderation lists postings and opens one | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| job moderation hides a visible job with a category | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| job moderation restores a hidden job and shows its history | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| job moderation loading and failed loads | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| company verification lists requests and opens one | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| company verification opens both decisions and sends one | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| company verification a decided request has no buttons and shows the reviewer | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| company verification loading and failed loads | mobile/src/features/admin/__tests__/adminScreens.test.tsx | Passed |
| chooses a file, scans, opens, renames and removes | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
| uploads a picked file and saves a new name | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
| empty library | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
| scan screen captures, reorders, removes and uploads | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
| scan screen with no pages or the maximum | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
| saves and requests verification | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| shows the PENDING state | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| shows the REJECTED state | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| shows the VERIFIED state | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| shows the null state | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| loading and failed loads | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| a new posting publishes or saves, and the pickers update the form | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| a draft can be deleted | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| a published posting can be saved, closed and reviewed | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| a closed posting can be reopened | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| editor loading and failure | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| my postings creates, opens and reviews | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| contacts the candidate, opens the CV and starts a decision | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| says when there is no contact, and shows a stale-load error | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| chooses a status | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| confirms ACCEPTED | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| confirms REJECTED | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| loading and failed loads | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| list opens an applicant, loads more and shows both empty texts | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| apply picks a CV and goes to review | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| apply an empty library links to My CVs | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| apply review confirms or goes back to edit | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| apply review blocks an incomplete profile and a closed job | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| apply the receipt links on | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| apply an existing application and a closed job | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| apply loading and failed loads | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| list and details opens an application or browses jobs when empty | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| list and details shows the snapshot and opens the CV and the job | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| list and details loading and failed loads | mobile/src/features/applications/__tests__/applicationScreens.test.tsx | Passed |
| register submits, picks a role and offers Sign in for a taken email | mobile/src/features/auth/__tests__/authScreens.test.tsx | Passed |
| sign in shows the notices and submits | mobile/src/features/auth/__tests__/authScreens.test.tsx | Passed |
| sign out asks first | mobile/src/features/auth/__tests__/authScreens.test.tsx | Passed |
| loadSession_administrator_loadsUnchanged | mobile/src/features/auth/__tests__/session.test.ts | Passed |
| loadSession_unknownRole_null | mobile/src/features/auth/__tests__/session.test.ts | Passed |
| homeFor_administrator_usersScreen | mobile/src/features/auth/__tests__/session.test.ts | Passed |
| loadSession_storedBeforeTheMove_stillSignedIn | mobile/src/features/auth/__tests__/session.test.ts | Passed |
| HTTP transport serializes public sign-in without forwarding a bearer token | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport serializes registration and accepts a bodyless response | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport encodes search parameters and keeps a zero salary boundary | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 400 when the server sends an unreadable error body | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 401 when the server sends an unreadable error body | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 403 when the server sends an unreadable error body | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 404 when the server sends an unreadable error body | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 409 when the server sends an unreadable error body | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 502 when the server sends an unreadable error body | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 500 when the server sends an unreadable error body | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport maps HTTP status 429 when the server sends an unreadable error body | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport propagates field errors without clearing a public sign-in session | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport turns a failed fetch into a transport error | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport interprets an apply response with status 200 | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport interprets an apply response with status 201 | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport loads and archives a CV by its encoded identifier | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| HTTP transport form upload uses XHR and lets the platform set the multipart boundary | mobile/src/shared/api/__tests__/transport.test.ts | Passed |
| adds, removes and saves | mobile/src/features/profile/__tests__/profileScreen.test.tsx | Passed |
| loading and failed loads | mobile/src/features/profile/__tests__/profileScreen.test.tsx | Passed |
| login_admin_returnsAdministratorRole | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| login_studentAndRecruiter_returnSeedIds | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| login_wrongPasswordOrUnknownEmail_401 | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| login_suspendedAccounts_403 | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| listApplications_asStudent_includesAcceptedOpenItem | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| listApplications_statusFilter_filters | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| getApplication_ownAndOthers | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| profile_getThenInvalidPutThenValidPut | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| recruiterJobs_listOwnJobs | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| listApplicants_filtersByStatusAndHandlesUnknownJob | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| decision_alreadyAccepted_409 | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| decision_pending_acceptsOnceAndKeepsHistory | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| decision_checkOrder_404Then400Then409 | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| suspendOwnAdminAccount_400 | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| suspendAndReactivate_defaultReasonsAndConflicts | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| listUsers_filtersByQueryRoleAndState | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| getUser_returnsStateHistoryNewestFirst | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| wrongRole_403 | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| resetMocks_restoresSeedState | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| unmockedPath_noToken_fallsThroughToRealRequest | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| unmockedPath_mockToken_failsWithoutCallingFetch | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| unmockedPath_realToken_fallsThroughToRealRequest | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| mocksOff_loginUsesRealPath | mobile/src/shared/api/__tests__/mocks.test.ts | Passed |
| signedInRequest_401_signsOut | mobile/src/shared/api/__tests__/unauthorized.test.ts | Passed |
| signInRequest_401_doesNotSignOut | mobile/src/shared/api/__tests__/unauthorized.test.ts | Passed |
| reads a valid session and rejects anything else | mobile/src/features/auth/__tests__/sessionStorage.test.ts | Passed |
| saving and clearing never throw | mobile/src/features/auth/__tests__/sessionStorage.test.ts | Passed |
| user list searches only on request and drops the ALL filters | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| admin job list applies the keyword and visibility | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| verification list starts on Pending and can show all | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| applications list filters by status | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| applicants list filters, and hides retry on 403 | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| application details opens the CV once and reports a failure | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| job details and my postings load by their ids | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| Button calls onPress, and ignores presses while loading | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| TextField shows the error instead of the hint and toggles a password | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| banners render nothing without a message; Retry calls back | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| Choice and SlotPicker report the picked value | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| BottomSheet follows the Android keyboard and closes from the backdrop | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| ServerWakingBanner appears only while a request is slow | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| layout pieces and history | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| stateTone(PUBLISHED) is green | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| stateTone(DRAFT) is gray | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| stateTone(CLOSED) is red | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| stateTone(PENDING) is amber | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| stateTone(ACCEPTED) is green | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| stateTone(REJECTED) is red | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| stateTone(OTHER) is blue | mobile/src/shared/components/__tests__/components.test.tsx | Passed |
| useJobModeration hide_needsACategoryThenHides | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useJobModeration restore_staleVersionReloads | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useJobModeration restore_otherErrorIsShown | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useVerificationDetails decision_needsANoteThenVerifies | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useVerificationDetails decision_error409 | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useVerificationDetails decision_error500 | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useUserDetails suspendThenReactivate | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useUserDetails badReasonStaysInTheSheet | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useUserDetails changedElsewhereReloads | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| pick_refusesAWrongFile 0 | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| pick_refusesAWrongFile 1 | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| upload_addsThePickedPdfAndReloads | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| upload_failureKeepsThePickedFile | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| pick_pickerFailureIsReported | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| openCv_showsTheError | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| rename_blankNameIsRefusedThenSaved | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| rename_alreadyRemovedElsewhereRefreshesTheList | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| remove_alreadyRemovedElsewhereRefreshesTheList | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| remove_successIsConfirmed | mobile/src/features/cvs/__tests__/useCvList.test.ts | Passed |
| leaving_withUnsavedChangesAsksFirst | mobile/src/features/profile/__tests__/useProfile.test.ts | Passed |
| save_failureKeepsTheTypedText | mobile/src/features/profile/__tests__/useProfile.test.ts | Passed |
| save_dropsEmptyLinkRows | mobile/src/features/profile/__tests__/useProfile.test.ts | Passed |
| save_invalidFormIsNotSent | mobile/src/features/profile/__tests__/useProfile.test.ts | Passed |
| restores the stored session and token | mobile/src/features/auth/__tests__/AuthContext.test.tsx | Passed |
| stays signed out when reading the session fails, then signs in and out | mobile/src/features/auth/__tests__/AuthContext.test.tsx | Passed |
| a 401 signs out and leaves a notice that can be cleared | mobile/src/features/auth/__tests__/AuthContext.test.tsx | Passed |
| useAuth outside the provider throws | mobile/src/features/auth/__tests__/AuthContext.test.tsx | Passed |
| loadMore_appendsTheNextPage | mobile/src/features/jobs/__tests__/useJobsList.test.ts | Passed |
| loadMore_failureKeepsTheRows | mobile/src/features/jobs/__tests__/useJobsList.test.ts | Passed |
| filters_badSalaryIsNotSearched | mobile/src/features/jobs/__tests__/useJobsList.test.ts | Passed |
| search_usesTheKeywordAndClearFiltersSearchesAgain | mobile/src/features/jobs/__tests__/useJobsList.test.ts | Passed |
| publish_incompleteFormSendsNothing | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| publish_failureKeepsTheSavedDraftSoTheNextSaveUpdatesIt | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| publish_successPublishesTheNewJob | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| save_noResponseWarnsAboutADuplicate | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| save_badNumberIsNotSent | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| load_failureIsShown | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| reopen_rejectsABadDateThenReportsTheServerFieldError | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| close_asksFirstThenCloses | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| delete_goesBackOnSuccessAndStaysOnFailure | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| send_showsTheNewStatus | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| send_doubleTapSendsOnce | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| send_alreadyDecidedReloads | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| send_badMessageGoesBackToTheChooseStep | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| openCv_showsTheError | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| openLink_refusesNonWebLinksAndReportsAFailure | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| load_fillsTheForm | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| save_missingFieldsAreNotSent | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| save_sendsTrimmedValues | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| save_failureKeepsTheTypedText | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| verification_needsBothFieldsThenBecomesPending | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| verification_failureKeepsTheSheetOpen | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| register reports local problems and calls nothing | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
| register trims the input and opens Sign In | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
| register flags a taken email | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
| sign in validates, then signs in with the prefilled email | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
| sign in shows the server message | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
| review_needsACv | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| confirm_newApplicationShowsReceived | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| confirm_alreadyAppliedOpensTheExistingOne | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| confirm_removedCvDropsTheSelectionAndReloads | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| confirm_closedJob | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| missing and invalid dates and sizes | mobile/src/shared/lib/__tests__/formEdges.test.ts | Passed |
| auth validation messages | mobile/src/shared/lib/__tests__/formEdges.test.ts | Passed |
| filter errors and hourly chips | mobile/src/shared/lib/__tests__/formEdges.test.ts | Passed |
| job form errors, empty job and unchanged deadline | mobile/src/shared/lib/__tests__/formEdges.test.ts | Passed |
| capture_addsRetakesMovesAndRemovesPages | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| capture_withoutPermissionExplainsAndLeaves | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| capture_cameraFailureIsReported | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| upload_goesBackOnSuccess | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| upload_failureKeepsThePages | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| jsonRequest_noAnswer_abortsAfter60s | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| jsonRequest_noAnswerAfter5s_tellsListenerServerIsWaking | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| jsonRequest_slowThenAnswered_tellsListenerItIsOver | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| jsonRequest_slowThenTimedOut_tellsListenerItIsOver | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| jsonRequest_answeredQuickly_listenerNeverTold | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| upload_slow_listenerNeverTold | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| upload_stillRunningAt60s_notAborted | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| upload_noAnswer_abortsAfter90s | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| upload_stillSendingAfter90s_notAborted_thenAbortsAfter90sSilence | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| status503_noBody_message | mobile/src/shared/api/__tests__/timeout.test.ts | Passed |
| routes_areOneLineReExports | mobile/src/__tests__/structure.test.ts | Passed |
| testIds_unchanged | mobile/src/__tests__/structure.test.ts | Passed |
| AVAILABILITY_LABELS_unavailable_label | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_open_green | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_expired_gray | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_unavailable_gray | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_closed_stillRed | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_active_green | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_suspended_red | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| salaryUnit_month_perMonth | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| salaryUnit_hour_perHour | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| get user | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| suspend | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| reactivate | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| admin job | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| hide | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| hide without note | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| restore | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| verification | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| decide | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| my job | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| create | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| update | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| publish | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| close | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| reopen | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| delete | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| company | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| save company | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| request verification | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| job | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| application | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| list calls pass their filters as the query | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| apply reports whether an application was created | mobile/src/__tests__/features/apiModules.test.ts | Passed |
| listApplicants_encodesJobIdAndSendsStatus | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| decide_postsDecisionAndMessage | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| getApplicant_getsById | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| suspendUser_blankReason_sendsEmptyBody | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| suspendUser_reason_isTrimmed | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| reactivateUser_noReason_sendsEmptyBody | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| listUsers_sendsQueryObject | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| getUser_getsById | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| saveProfile_putsProfile | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| getProfile_getsProfile | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| listApplications_sendsStatusQuery | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| cvPaths_areBuiltFromIds | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| cvDownloadPath_encodesTheId | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| renameCv_patchesTheName | mobile/src/shared/api/__tests__/api.test.ts | Passed |
| openPdf openPdf_ok_sharesFile | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_404_throwsAndDeletes | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_401_triggersSignOut | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_403_and_other_statuses | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_502_saysServerUnavailable | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_503_saysServerUnavailable | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_504_saysServerUnavailable | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_networkError_status0 | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf openPdf_sharingUnavailable_status0 | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the partial file after a network throw | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the file on status 401 | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the file on status 403 | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the file on status 500 | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup still throws the original ApiError when deleteAsync rejects | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup turns a shareAsync rejection into ApiError and deletes the file | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf cleanup deletes the file when sharing is unavailable | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| openPdf mock mode openPdf_mockMode_status0 | mobile/src/shared/lib/__tests__/pdf.test.ts | Passed |
| jobForm emptyForm_allRequiredReported | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm deadlineToday_beforeCutoff_ok | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm deadlinePast_error | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm buildInput_minGreaterThanMax_error | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm complete_noProblems | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm emptyForm_defaultsToMonthlyPay | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm buildInput_sendsThePayPeriod | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm toForm_readsThePayPeriod_andDefaultsOldJobsToMonthly | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm buildInput_sendsTheSlots | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm toForm_readsTheSlots_andOldJobsHaveNone | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| jobForm slotsAreOptional_publishNeedsNone | mobile/src/features/postings/__tests__/jobForm.test.ts | Passed |
| emptyForm_givesNoCriteria | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| minimumAboveMaximum_isAnError | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| skillsAreTrimmedAndBlanksDropped | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| monthlyIsTheDefaultAndIsNotSent | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| hourlyPayIsSentWithASalaryBound | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| payPeriodWithoutASalaryBoundIsNotSent | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| slotsAreSentSortedAndJoinedWithCommas | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| noSlotsSelected_sendsNoSlotsParam | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| buildProfileInput blankName_error | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput name201chars_error | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput badEmail_error | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput email255_error | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput phone_normalized | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput optionalBlank_null | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput emptyLinkRows_dropped | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput linkIndexKeys | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput linkLengths | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput elevenLinks_error | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| buildProfileInput valid_buildsInput | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| toProfileForm maps nulls to empty strings | mobile/src/features/profile/__tests__/profileForm.test.ts | Passed |
| toSlot_joinsDayAndPeriod | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| parseSlot_roundTripsEveryDayAndPeriod | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| parseSlot_unknownValue_isNull | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| sortSlots_mondayFirstThenMorningToEvening_andDropsUnknownAndDuplicates | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| toggleSlot_addsAMissingSlot_removesAPresentOne_andKeepsOrder | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| formatSlots_readsAsDayAndPeriod | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| isValidPhone_vnFormats_true | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| isValidPhone_eightDigits_false | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| normalizePhone_strips | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| parseMoney_decimal_NaN | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| parseMoney_groups | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| parseSkills_dedupIgnoreCase | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| MAX_REASON_is500 | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| appendPage_skipsIdsAlreadyShown | mobile/src/shared/lib/__tests__/pages.test.ts | Passed |
| contact builds a mailto link with the encoded job title as subject | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
| contact falls back to a default subject without a job title | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
| contact encodes + and ? in the address | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
| contact builds a tel link | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
| contact limits the decision message to 500 characters | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
| movePage_movesOnePageToANewPlace | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| movePage_ignoresOutOfRangeMoves | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| removePage_dropsOnlyThatIndex | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| pagesHtml_hasOnePageBreakPerPageAfterTheFirst | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| scanName_usesTheTypedNameOrADefault | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| uploadScan_sendsThePdfWithTheName | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| uploadScan_overTenMegabytesKeepsThePagesAndShowsTheServersFileError | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| uploadScan_aPdfOverTheLimitIsNotSentAndExplainsWhy | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| uploadScan_aFailureOutsideTheFileFieldStillReturnsTheMessage | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| signInProblems_empty_bothRequired | mobile/src/features/auth/__tests__/validation.test.ts | Passed |
| signInProblems_badEmail_invalid | mobile/src/features/auth/__tests__/validation.test.ts | Passed |
| registerProblems_blankNameAndNoRole | mobile/src/features/auth/__tests__/validation.test.ts | Passed |
| hideError_needsACategory | mobile/src/features/admin/__tests__/moderation.test.ts | Passed |
| restoreError_blankReasonIsRefused | mobile/src/features/admin/__tests__/moderation.test.ts | Passed |
| hideCategories_matchTheServer | mobile/src/features/admin/__tests__/moderation.test.ts | Passed |
| noteError_aDecisionNeedsANote | mobile/src/features/admin/__tests__/moderation.test.ts | Passed |
| verificationErrors_blankFieldsAreReported | mobile/src/features/company/__tests__/verification.test.ts | Passed |
| canRequestVerification_onlyForACompleteProfileWithoutAWaitingOrApprovedRequest | mobile/src/features/company/__tests__/verification.test.ts | Passed |
