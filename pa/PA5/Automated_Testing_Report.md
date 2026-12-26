# PartUni PA5 Automated Testing Report

| Revision | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-13 | Nguyễn Sơn Hải | Unit agents, system scenarios and coverage results |
| 1.1 | 2026-12-26 | Châu Vũ Trung | Measured again on the rewrite branch with the added tests and the test generator agent |
| 1.2 | 2026-12-26 | Châu Vũ Trung | Added the browser flow system tests (241/241 passed) and app coverage during system tests |

## Execution summary

- Backend unit agents passed **837/837** cases.
- Mobile unit tests passed **1190/1190** cases.
- System tests passed **241/241** scenarios.
- App (mobile) statement coverage during system tests is **86.68% (1562/1802)**.
- The backend coverage measured during system tests comes from the earlier run of 179 scenarios. It was not measured again with the 241 scenarios.
- Functional coverage across all modeled features is **100.00% (85/85)**.
- Each feature counts once when at least one mapped scenario passed.
- Application checkout before report generation was `716e125`. The system environment uses Spring Boot, a disposable PostgreSQL 16 database, and the Expo Web client. Native Android flows, including the UC05 camera and on-device PDF build, require APK verification. UC16-U05 uses a legacy snapshot response fixture to exercise the missing-contact UI.

## Code coverage

| Execution | Statements or Java instructions | Lines | Methods or functions | Branches |
| --- | --- | --- | --- | --- |
| Backend unit agents | 99.75% (8534/8555) | 99.26% (1481/1492) | 98.65% (512/519) | 99.49% (584/587) |
| Mobile unit tests for src/shared, src/features and app | 99.17% (2038/2055) | 99.66% (1779/1785) | 99.27% (544/548) | 96.78% (1592/1645) |
| Backend during system tests (179-scenario run) | 95.53% (8173/8555) | 95.84% (1430/1492) | 93.26% (484/519) | 86.54% (508/587) |
| Mobile app during system tests (Expo Web, 241 scenarios) | 86.68% (1562/1802) | 88.33% (1394/1578) | 86.57% (419/484) | 82.57% (1208/1463) |

Java instruction and line percentages use all production classes in the measured build. JUnit integration tests are excluded from the unit figures. The Playwright coverage row measures the running Java service.

The 80% threshold is checked independently for each execution.

| Measurement | 80% threshold |
| --- | --- |
| Backend unit lines | Met |
| Mobile unit statements | Met |
| Backend system lines | Met |
| Mobile app system statements | Met |

JaCoCo exports and the mobile coverage counters are in [evidence](evidence/). Reproduction commands and report locations are in [TEST.md](../../docs/TEST.md).

## App coverage during system tests

The system tests also measure how much of the app code they run. With `COVERAGE=1`, `mobile/coverage.config.js`, `mobile/babel.config.js` and `mobile/metro.config.js` instrument `mobile/app` and `mobile/src` with Istanbul for Expo Web. `tests/system/coverage.mjs` collects the counters from every browser page, merges them, and counts files that were never loaded as 0%. Tests, mock data and type declaration files are not measured. Android-only code cannot run on the web and stays in the total.

- `tests/system/ui-flows.spec.mjs` adds 62 browser scenarios for error handling, validation and alternative flows.
- `tests/system/ui-helpers.mjs` holds the sign-in and setup steps they share.
- `tests/system/ui.spec.mjs` was updated so its browser contexts are included in the coverage.

The run of 26 December 2026 passed 241/241 tests and measured 116 source files. The exported results are [the text summary](evidence/istanbul-system-app.txt), [the per-file summary](evidence/istanbul-system-app-summary.json) and [the HTML report](evidence/istanbul-system-app-html.zip). Commands are in [TEST.md](../../docs/TEST.md#app-mobile-coverage-from-the-system-tests).

## Scenario counts per use case

| Use case | Executed | Passed |
| --- | --- | --- |
| UC01 | 11 | 11 |
| UC02 | 12 | 12 |
| UC03 | 12 | 12 |
| UC04 | 16 | 16 |
| UC05 | 11 | 11 |
| UC06 | 10 | 10 |
| UC07 | 10 | 10 |
| UC08 | 10 | 10 |
| UC09 | 16 | 16 |
| UC10 | 9 | 9 |
| UC11 | 9 | 9 |
| UC12 | 19 | 19 |
| UC13 | 10 | 10 |
| UC14 | 7 | 7 |
| UC15 | 11 | 11 |
| UC16 | 5 | 5 |
| UC17 | 18 | 18 |
| UC18 | 22 | 22 |
| UC19 | 23 | 23 |

## Feature inventory

| Feature | Behavior | Passing scenarios |
| --- | --- | --- |
| F-UC01-1 | Account registration | UC01-S01, UC01-S02, UC01-U01 |
| F-UC01-2 | Validate registration fields and roles | UC01-S03, UC01-S04, UC01-S06, UC01-S07, UC01-U02, UC01-U04 |
| F-UC01-3 | Detect duplicate emails | UC01-S05, UC01-U03 |
| F-UC02-1 | Sign in and route by role | UC02-S01, UC02-S02, UC02-S06, UC02-U04, UC02-U05 |
| F-UC02-2 | Reject invalid credentials | UC02-S03, UC02-S04, UC02-S07, UC02-U01, UC02-U03 |
| F-UC02-3 | Block suspended accounts | UC02-S05, UC02-U02 |
| F-UC03-1 | Read student profile | UC03-S01 |
| F-UC03-2 | Edit profile and portfolio links | UC03-S02, UC03-S08, UC03-U01, UC03-U03 |
| F-UC03-3 | Validate profile changes | UC03-S03, UC03-S04, UC03-S05, UC03-S06, UC03-S07, UC03-U02, UC03-U04 |
| F-UC04-1 | Upload and list CVs | UC04-S01, UC04-S09, UC04-U05, UC04-U06, UC04-U07 |
| F-UC04-2 | Reject invalid CVs | UC04-S02, UC04-S07, UC04-U04 |
| F-UC04-3 | Download an owned CV | UC04-S03, UC04-S05 |
| F-UC04-4 | Archive a CV | UC04-S04 |
| F-UC04-5 | Rename a CV | UC04-S06, UC04-S08, UC04-U01, UC04-U02, UC04-U03 |
| F-UC05-1 | Capture and preview CV pages | UC05-U01, UC05-U05 |
| F-UC05-2 | Retake, remove and reorder pages | UC05-U02, UC05-U03, UC05-U04 |
| F-UC05-3 | Upload the scanned PDF as a CV | UC05-S01, UC05-S04 |
| F-UC05-4 | Handle a failed or rejected scan | UC05-S02, UC05-S03, UC05-U06 |
| F-UC05-5 | Restrict CV scanning to students | UC05-S05 |
| F-UC06-1 | Search title, company or description | UC06-S01, UC06-S02, UC06-S03, UC06-U02, UC06-U03, UC06-U04 |
| F-UC06-2 | Show no-result state | UC06-S04 |
| F-UC06-3 | Show open postings only | UC06-S05 |
| F-UC06-4 | Load more results | UC06-S06, UC06-U01 |
| F-UC07-1 | Filter by city | UC07-S01 |
| F-UC07-2 | Filter by skills | UC07-S02 |
| F-UC07-3 | Filter by overlapping salary | UC07-S03 |
| F-UC07-4 | Validate filter bounds | UC07-S04, UC07-S07, UC07-U02 |
| F-UC07-5 | Combine search filters | UC07-S05, UC07-U03 |
| F-UC07-6 | Filter by working slots and pay period | UC07-S06, UC07-U01 |
| F-UC08-1 | Read job and company details | UC08-S01, UC08-U02, UC08-U05 |
| F-UC08-2 | Display unavailable job | UC08-S02, UC08-U03, UC08-U04 |
| F-UC08-3 | Handle a missing or draft job | UC08-S03, UC08-S04 |
| F-UC08-4 | Link to an existing application | UC08-S05, UC08-U01 |
| F-UC09-1 | Submit application with CV and snapshot | UC09-S01, UC09-U01, UC09-U06 |
| F-UC09-2 | Prevent duplicate applications | UC09-S02, UC09-U04 |
| F-UC09-3 | Block applications to unavailable postings | UC09-S03, UC09-S08, UC09-S09, UC09-U03 |
| F-UC09-4 | Validate CV and cover note | UC09-S04, UC09-S05, UC09-S06, UC09-S07, UC09-S10, UC09-U02, UC09-U05 |
| F-UC10-1 | List and filter own applications | UC10-S01, UC10-S02, UC10-U01, UC10-U02 |
| F-UC10-2 | View status, message and availability | UC10-S03, UC10-U03, UC10-U04 |
| F-UC10-3 | Download the submitted PDF | UC10-S04 |
| F-UC10-4 | Restrict access to own applications | UC10-S05 |
| F-UC11-1 | Read company profile | UC11-S01 |
| F-UC11-2 | Create or update company profile | UC11-S02, UC11-S03, UC11-U01, UC11-U03 |
| F-UC11-3 | Validate company contact fields | UC11-S04, UC11-S05, UC11-U02, UC11-U04 |
| F-UC12-1 | Create or edit a draft | UC12-S01, UC12-U04, UC12-U08, UC12-U09 |
| F-UC12-2 | Validate salary and publication fields | UC12-S02, UC12-S03, UC12-S08, UC12-S09, UC12-U03 |
| F-UC12-3 | Publish and list postings | UC12-S04, UC12-U01, UC12-U06, UC12-U07 |
| F-UC12-4 | Close and reopen a posting | UC12-S05, UC12-S10, UC12-U02, UC12-U05 |
| F-UC12-5 | Delete drafts | UC12-S06 |
| F-UC12-6 | Restrict editing to the owner | UC12-S07 |
| F-UC13-1 | List applicants for an owned job | UC13-S01, UC13-S02 |
| F-UC13-2 | Filter applicants by status | UC13-S03, UC13-S04, UC13-U03 |
| F-UC13-3 | Restrict the list to the owner | UC13-S05, UC13-U02 |
| F-UC13-4 | Load more applicants | UC13-S06, UC13-S07, UC13-U01 |
| F-UC14-1 | Review candidate and submitted snapshots | UC14-S01, UC14-S02, UC14-U01, UC14-U02 |
| F-UC14-2 | Download candidate CV | UC14-S03 |
| F-UC14-3 | Restrict access to owned postings | UC14-S04, UC14-S05 |
| F-UC15-1 | Accept or reject a candidate with optional message | UC15-S01, UC15-S02, UC15-U01, UC15-U02 |
| F-UC15-2 | Validate decision and message | UC15-S03, UC15-S04, UC15-S06, UC15-U04, UC15-U05 |
| F-UC15-3 | Reject repeat decisions | UC15-S05, UC15-U03 |
| F-UC16-1 | Compose a candidate email | UC16-U01, UC16-U02 |
| F-UC16-2 | Start a call or hide the action without a phone | UC16-U03, UC16-U04 |
| F-UC16-3 | Show fallback when both contacts are missing | UC16-U05 |
| F-UC17-1 | Search and filter users | UC17-S01, UC17-U01, UC17-U07 |
| F-UC17-2 | Read user status history | UC17-S02 |
| F-UC17-3 | Suspend users and enforce access changes | UC17-S03, UC17-S06, UC17-S07, UC17-S09, UC17-S10, UC17-U02, UC17-U04, UC17-U06, UC17-U08 |
| F-UC17-4 | Reactivate users | UC17-S04, UC17-S08, UC17-U03 |
| F-UC17-5 | Restrict administration and self-suspension | UC17-S05, UC17-U05 |
| F-UC18-1 | Find a posting and read its history | UC18-S01, UC18-S12, UC18-U08, UC18-U09 |
| F-UC18-2 | Hide a posting with a reason | UC18-S02, UC18-U01, UC18-U05 |
| F-UC18-3 | Keep existing applications | UC18-S03, UC18-S10, UC18-U07 |
| F-UC18-4 | Restore a posting | UC18-S04, UC18-S05, UC18-S09, UC18-U02 |
| F-UC18-5 | Require a moderation reason | UC18-S06, UC18-S11, UC18-U03, UC18-U10 |
| F-UC18-6 | Detect a posting changed during review | UC18-S07, UC18-U04 |
| F-UC18-7 | Restrict moderation to administrators | UC18-S08 |
| F-UC18-8 | Report a failed moderation and change nothing | UC18-U06 |
| F-UC19-1 | Request company verification | UC19-S01, UC19-U01 |
| F-UC19-2 | Validate the request and refuse duplicates | UC19-S02, UC19-S03, UC19-S11, UC19-U08 |
| F-UC19-3 | Verify and show the badge | UC19-S04, UC19-U02, UC19-U09, UC19-U10 |
| F-UC19-4 | Reject and resubmit | UC19-S05, UC19-S10, UC19-U03, UC19-U05 |
| F-UC19-5 | Require a review note and a single decision | UC19-S06, UC19-S12, UC19-U04, UC19-U06 |
| F-UC19-6 | Detect a request changed during review | UC19-S07, UC19-U11 |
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
| UC01-S07 | F-UC01-2 | Refuse a password longer than it can store, on register and sign-in | tests/system/api.spec.mjs:31 | Passed |
| UC01-U01 | F-UC01-1 | Register a student in Expo Web and sign in | tests/system/ui.spec.mjs:33 | Passed |
| UC01-U02 | F-UC01-2 | Name every missing field before an account is created | tests/system/ui-flows.spec.mjs:63 | Passed |
| UC01-U03 | F-UC01-3 | Offer sign-in when the email is already registered | tests/system/ui-flows.spec.mjs:72 | Passed |
| UC01-U04 | F-UC01-2 | Check the email and password of a new recruiter | tests/system/ui-flows.spec.mjs:896 | Passed |
| UC02-S01 | F-UC02-1 | Issue a token for a student | tests/system/api.spec.mjs:31 | Passed |
| UC02-S02 | F-UC02-1 | Issue a token for a recruiter | tests/system/api.spec.mjs:31 | Passed |
| UC02-S03 | F-UC02-2 | Reject incorrect password | tests/system/api.spec.mjs:31 | Passed |
| UC02-S04 | F-UC02-2 | Reject malformed credentials | tests/system/api.spec.mjs:31 | Passed |
| UC02-S05 | F-UC02-3 | Block suspended account with correct password | tests/system/api.spec.mjs:31 | Passed |
| UC02-S06 | F-UC02-1 | Issue an admin token | tests/system/api.spec.mjs:31 | Passed |
| UC02-S07 | F-UC02-2 | Refuse a request sent with the wrong method or format | tests/system/api.spec.mjs:31 | Passed |
| UC02-U01 | F-UC02-2 | Show the server message for a wrong password and stay on sign-in | tests/system/ui.spec.mjs:175 | Passed |
| UC02-U02 | F-UC02-3 | Keep a suspended account out of the app | tests/system/ui.spec.mjs:180 | Passed |
| UC02-U03 | F-UC02-2 | Check the sign-in form before sending it | tests/system/ui-flows.spec.mjs:85 | Passed |
| UC02-U04 | F-UC02-1 | Show and hide the password before signing in | tests/system/ui-flows.spec.mjs:909 | Passed |
| UC02-U05 | F-UC02-1 | Send a visitor without a session back to sign-in | tests/system/ui-flows.spec.mjs:918 | Passed |
| UC03-S01 | F-UC03-1 | Read initialized profile | tests/system/api.spec.mjs:31 | Passed |
| UC03-S02 | F-UC03-2 | Persist profile, normalize phone, and save portfolio | tests/system/api.spec.mjs:31 | Passed |
| UC03-S03 | F-UC03-3 | Reject blank required fields | tests/system/api.spec.mjs:31 | Passed |
| UC03-S04 | F-UC03-3 | Reject invalid portfolio URLs | tests/system/api.spec.mjs:31 | Passed |
| UC03-S05 | F-UC03-3 | Reject an eleventh portfolio link | tests/system/api.spec.mjs:31 | Passed |
| UC03-S06 | F-UC03-3 | Report every profile field that breaks a rule | tests/system/api.spec.mjs:31 | Passed |
| UC03-S07 | F-UC03-3 | Report each broken portfolio link | tests/system/api.spec.mjs:31 | Passed |
| UC03-S08 | F-UC03-2 | Save a profile with blank optional fields and both link schemes | tests/system/api.spec.mjs:31 | Passed |
| UC03-U01 | F-UC03-2 | Update profile in Expo Web and verify it through the API | tests/system/ui.spec.mjs:49 | Passed |
| UC03-U02 | F-UC03-3 | Point out bad profile values and unfinished links | tests/system/ui-flows.spec.mjs:348 | Passed |
| UC03-U03 | F-UC03-2 | Keep the typed profile when saving fails, then save it | tests/system/ui-flows.spec.mjs:366 | Passed |
| UC03-U04 | F-UC03-3 | Enforce the length limits of the profile | tests/system/ui-flows.spec.mjs:857 | Passed |
| UC04-S01 | F-UC04-1 | Upload a PDF and list it | tests/system/api.spec.mjs:31 | Passed |
| UC04-S02 | F-UC04-2 | Reject invalid PDF content | tests/system/api.spec.mjs:31 | Passed |
| UC04-S03 | F-UC04-3 | Download the original PDF bytes | tests/system/api.spec.mjs:31 | Passed |
| UC04-S04 | F-UC04-4 | Archive a CV and remove it from the library | tests/system/api.spec.mjs:31 | Passed |
| UC04-S05 | F-UC04-3 | Keep CV downloads private to their owner | tests/system/api.spec.mjs:31 | Passed |
| UC04-S06 | F-UC04-5 | Rename a CV while an earlier application keeps the submitted name | tests/system/api.spec.mjs:31 | Passed |
| UC04-S07 | F-UC04-2 | Reject a password-protected PDF | tests/system/api.spec.mjs:31 | Passed |
| UC04-S08 | F-UC04-5 | Refuse a blank, missing or over-long CV name | tests/system/api.spec.mjs:31 | Passed |
| UC04-S09 | F-UC04-1 | Name an upload after its file when no name is given | tests/system/api.spec.mjs:31 | Passed |
| UC04-U01 | F-UC04-5 | Rename a CV in My CVs; the earlier application keeps its name | tests/system/ui.spec.mjs:509 | Passed |
| UC04-U02 | F-UC04-5 | Refuse a blank name and keep the CV name | tests/system/ui-flows.spec.mjs:97 | Passed |
| UC04-U03 | F-UC04-5 | Drop a CV from the list when it was removed elsewhere | tests/system/ui-flows.spec.mjs:109 | Passed |
| UC04-U04 | F-UC04-2 | Accept only a PDF of at most 10 MB from the file picker | tests/system/ui-flows.spec.mjs:120 | Passed |
| UC04-U05 | F-UC04-1 | Retry the CV list after a server error | tests/system/ui-flows.spec.mjs:132 | Passed |
| UC04-U06 | F-UC04-1 | Keep the chosen file when the upload fails | tests/system/ui-flows.spec.mjs:536 | Passed |
| UC04-U07 | F-UC04-1 | Show the size of the chosen file before uploading | tests/system/ui-flows.spec.mjs:925 | Passed |
| UC05-S01 | F-UC05-3 | Accept a multi-page picture PDF and return the same bytes | tests/system/api.spec.mjs:31 | Passed |
| UC05-S02 | F-UC05-4 | Reject a scan over 10 MB and keep no CV | tests/system/api.spec.mjs:31 | Passed |
| UC05-S03 | F-UC05-4 | Reject a captured picture that was not turned into a PDF | tests/system/api.spec.mjs:31 | Passed |
| UC05-S04 | F-UC05-3 | Retry after a rejected upload and create exactly one CV | tests/system/api.spec.mjs:31 | Passed |
| UC05-S05 | F-UC05-5 | Refuse a scan upload from a recruiter or a signed-out caller | tests/system/api.spec.mjs:31 | Passed |
| UC05-U01 | F-UC05-1 | Capture a page and preview it before uploading | tests/system/ui.spec.mjs:302 | Passed |
| UC05-U02 | F-UC05-2 | Reorder two captured pages | tests/system/ui.spec.mjs:312 | Passed |
| UC05-U03 | F-UC05-2 | Retake one page without changing the others | tests/system/ui.spec.mjs:324 | Passed |
| UC05-U04 | F-UC05-2 | Require at least one page after removing | tests/system/ui.spec.mjs:334 | Passed |
| UC05-U05 | F-UC05-1 | Discard the captured pages when the student leaves | tests/system/ui.spec.mjs:343 | Passed |
| UC05-U06 | F-UC05-4 | Keep the pages and upload nothing when the PDF cannot be built | tests/system/ui.spec.mjs:353 | Passed |
| UC06-S01 | F-UC06-1 | Find an open job by case-insensitive title | tests/system/api.spec.mjs:31 | Passed |
| UC06-S02 | F-UC06-1 | Find an open job by company name | tests/system/api.spec.mjs:31 | Passed |
| UC06-S03 | F-UC06-1 | Find an open job by description | tests/system/api.spec.mjs:31 | Passed |
| UC06-S04 | F-UC06-2 | Return an empty search result | tests/system/api.spec.mjs:31 | Passed |
| UC06-S05 | F-UC06-3 | Exclude closed and draft postings from the feed | tests/system/api.spec.mjs:31 | Passed |
| UC06-S06 | F-UC06-4 | Load the next page with the same keyword and filter, newest first | tests/system/api.spec.mjs:31 | Passed |
| UC06-U01 | F-UC06-4 | Load the next page of search results | tests/system/ui.spec.mjs:527 | Passed |
| UC06-U02 | F-UC06-1 | Report a lost connection and a server error, then search again | tests/system/ui-flows.spec.mjs:466 | Passed |
| UC06-U03 | F-UC06-1 | Say the server is waking up while an answer is slow | tests/system/ui-flows.spec.mjs:482 | Passed |
| UC06-U04 | F-UC06-1 | Explain each kind of error answer that carries no message | tests/system/ui-flows.spec.mjs:795 | Passed |
| UC07-S01 | F-UC07-1 | Filter by exact city ignoring case | tests/system/api.spec.mjs:31 | Passed |
| UC07-S02 | F-UC07-2 | Require all skill tags | tests/system/api.spec.mjs:31 | Passed |
| UC07-S03 | F-UC07-3 | Include salary range that overlaps exactly at a boundary | tests/system/api.spec.mjs:31 | Passed |
| UC07-S04 | F-UC07-4 | Reject inverted salary bounds | tests/system/api.spec.mjs:31 | Passed |
| UC07-S05 | F-UC07-5 | Combine criteria using AND | tests/system/api.spec.mjs:31 | Passed |
| UC07-S06 | F-UC07-6 | Filter by working day and time slots, then by hourly salary | tests/system/api.spec.mjs:31 | Passed |
| UC07-S07 | F-UC07-4 | Refuse negative salaries, an unknown pay period and an unknown slot | tests/system/api.spec.mjs:31 | Passed |
| UC07-U01 | F-UC07-6 | Choose working slots and an hourly salary range in the filter sheet | tests/system/ui.spec.mjs:546 | Passed |
| UC07-U02 | F-UC07-4 | Refuse salary bounds that make no sense | tests/system/ui-flows.spec.mjs:492 | Passed |
| UC07-U03 | F-UC07-5 | Combine city, skills and hourly salary, then clear them all | tests/system/ui-flows.spec.mjs:506 | Passed |
| UC08-S01 | F-UC08-1 | Show published job requirements and company details | tests/system/api.spec.mjs:31 | Passed |
| UC08-S02 | F-UC08-2 | Disable applications to closed jobs | tests/system/api.spec.mjs:31 | Passed |
| UC08-S03 | F-UC08-3 | Return not found for a draft | tests/system/api.spec.mjs:31 | Passed |
| UC08-S04 | F-UC08-3 | Return not found for an unknown job | tests/system/api.spec.mjs:31 | Passed |
| UC08-S05 | F-UC08-4 | Link to an existing application in job details | tests/system/api.spec.mjs:31 | Passed |
| UC08-U01 | F-UC08-4 | Replace Apply with a link to the existing application | tests/system/ui.spec.mjs:184 | Passed |
| UC08-U02 | F-UC08-1 | Retry job details after a server error | tests/system/ui-flows.spec.mjs:526 | Passed |
| UC08-U03 | F-UC08-2 | Disable Apply when the posting closes before it is opened | tests/system/ui-flows.spec.mjs:623 | Passed |
| UC08-U04 | F-UC08-2 | Mark an expired posting for the student and the recruiter | tests/system/ui-flows.spec.mjs:636 | Passed |
| UC08-U05 | F-UC08-1 | Read a posting without optional details | tests/system/ui-flows.spec.mjs:686 | Passed |
| UC09-S01 | F-UC09-1 | Submit an owned CV and cover note | tests/system/api.spec.mjs:31 | Passed |
| UC09-S02 | F-UC09-2 | Return the existing application on resubmission | tests/system/api.spec.mjs:31 | Passed |
| UC09-S03 | F-UC09-3 | Refuse an application to a closed job | tests/system/api.spec.mjs:31 | Passed |
| UC09-S04 | F-UC09-4 | Refuse a CV belonging to someone else | tests/system/api.spec.mjs:31 | Passed |
| UC09-S05 | F-UC09-4 | Reject a cover note over 1000 characters | tests/system/api.spec.mjs:31 | Passed |
| UC09-S06 | F-UC09-4 | Reject an archived CV when applying | tests/system/api.spec.mjs:31 | Passed |
| UC09-S07 | F-UC09-4 | Refuse an application without a chosen CV | tests/system/api.spec.mjs:31 | Passed |
| UC09-S08 | F-UC09-3 | Refuse an application to a hidden job | tests/system/api.spec.mjs:31 | Passed |
| UC09-S09 | F-UC09-3 | Refuse an application after the deadline has passed | tests/system/api.spec.mjs:31 | Passed |
| UC09-S10 | F-UC09-4 | Refuse an application with no body | tests/system/api.spec.mjs:31 | Passed |
| UC09-U01 | F-UC09-1 | Apply with a selected CV and cover note, then open the application | tests/system/ui.spec.mjs:192 | Passed |
| UC09-U02 | F-UC09-4 | Ask for a CV, and again when the chosen one was removed | tests/system/ui-flows.spec.mjs:388 | Passed |
| UC09-U03 | F-UC09-3 | Stop an application when the posting closes during review | tests/system/ui-flows.spec.mjs:406 | Passed |
| UC09-U04 | F-UC09-2 | Open the existing application when one was sent elsewhere | tests/system/ui-flows.spec.mjs:421 | Passed |
| UC09-U05 | F-UC09-4 | Go to the CV library from an application without a CV | tests/system/ui-flows.spec.mjs:547 | Passed |
| UC09-U06 | F-UC09-1 | Return to the job search after applying | tests/system/ui-flows.spec.mjs:557 | Passed |
| UC10-S01 | F-UC10-1 | Display an empty application list for a new student | tests/system/api.spec.mjs:31 | Passed |
| UC10-S02 | F-UC10-1 | Filter my applications by decision status | tests/system/api.spec.mjs:31 | Passed |
| UC10-S03 | F-UC10-2 | Show status history, availability and decision message | tests/system/api.spec.mjs:31 | Passed |
| UC10-S04 | F-UC10-3 | Download a submitted CV even after archiving the library copy | tests/system/api.spec.mjs:31 | Passed |
| UC10-S05 | F-UC10-4 | Hide another student application | tests/system/api.spec.mjs:31 | Passed |
| UC10-U01 | F-UC10-1 | Navigate from Jobs to the empty Applications screen | tests/system/ui.spec.mjs:60 | Passed |
| UC10-U02 | F-UC10-1 | Filter applications and recover from a server error | tests/system/ui-flows.spec.mjs:435 | Passed |
| UC10-U03 | F-UC10-2 | Keep an application readable after its posting closes | tests/system/ui-flows.spec.mjs:449 | Passed |
| UC10-U04 | F-UC10-2 | Show a hidden posting as unavailable to its applicant | tests/system/ui-flows.spec.mjs:661 | Passed |
| UC11-S01 | F-UC11-1 | Read an unconfigured company | tests/system/api.spec.mjs:31 | Passed |
| UC11-S02 | F-UC11-2 | Create and reload a complete company profile | tests/system/api.spec.mjs:31 | Passed |
| UC11-S03 | F-UC11-2 | Update the company industry | tests/system/api.spec.mjs:31 | Passed |
| UC11-S04 | F-UC11-3 | Reject a malformed contact email | tests/system/api.spec.mjs:31 | Passed |
| UC11-S05 | F-UC11-3 | Reject a malformed phone number | tests/system/api.spec.mjs:31 | Passed |
| UC11-U01 | F-UC11-2 | Edit and save the company profile | tests/system/ui.spec.mjs:214 | Passed |
| UC11-U02 | F-UC11-3 | Refuse a company profile with unusable contact details | tests/system/ui-flows.spec.mjs:293 | Passed |
| UC11-U03 | F-UC11-2 | Report a company profile that could not be saved | tests/system/ui-flows.spec.mjs:591 | Passed |
| UC11-U04 | F-UC11-3 | Require every mandatory company field | tests/system/ui-flows.spec.mjs:877 | Passed |
| UC12-S01 | F-UC12-1 | Create and update a draft | tests/system/api.spec.mjs:31 | Passed |
| UC12-S02 | F-UC12-2 | Reject invalid salary bounds even on a draft | tests/system/api.spec.mjs:31 | Passed |
| UC12-S03 | F-UC12-2 | Reject publication of an incomplete draft | tests/system/api.spec.mjs:31 | Passed |
| UC12-S04 | F-UC12-3 | Publish a complete draft and list it | tests/system/api.spec.mjs:31 | Passed |
| UC12-S05 | F-UC12-4 | Close then reopen without changing the first publication time | tests/system/api.spec.mjs:31 | Passed |
| UC12-S06 | F-UC12-5 | Delete a draft and reject deletion of a published job | tests/system/api.spec.mjs:31 | Passed |
| UC12-S07 | F-UC12-6 | Block editing another recruiter posting | tests/system/api.spec.mjs:31 | Passed |
| UC12-S08 | F-UC12-2 | Keep a published posting unchanged when an edit breaks the publish rules | tests/system/api.spec.mjs:31 | Passed |
| UC12-S09 | F-UC12-2 | Name every missing field when an empty or expired draft is published | tests/system/api.spec.mjs:31 | Passed |
| UC12-S10 | F-UC12-4 | Require a future deadline to reopen and a complete posting to edit | tests/system/api.spec.mjs:31 | Passed |
| UC12-U01 | F-UC12-3 | Save a draft, publish it and save a change | tests/system/ui.spec.mjs:224 | Passed |
| UC12-U02 | F-UC12-4 | Reopen a closed posting with a new deadline | tests/system/ui.spec.mjs:250 | Passed |
| UC12-U03 | F-UC12-2 | Point out bad formats and missing publication fields | tests/system/ui-flows.spec.mjs:227 | Passed |
| UC12-U04 | F-UC12-1 | Edit a draft after its first load failed | tests/system/ui-flows.spec.mjs:245 | Passed |
| UC12-U05 | F-UC12-4 | Keep a posting closed when the new deadline is not usable | tests/system/ui-flows.spec.mjs:260 | Passed |
| UC12-U06 | F-UC12-3 | Keep the draft and point to the company profile when it is missing | tests/system/ui-flows.spec.mjs:275 | Passed |
| UC12-U07 | F-UC12-3 | Keep one draft when publishing fails, then publish it | tests/system/ui-flows.spec.mjs:605 | Passed |
| UC12-U08 | F-UC12-1 | Open a draft that has nothing filled in | tests/system/ui-flows.spec.mjs:772 | Passed |
| UC12-U09 | F-UC12-1 | Warn that a draft may exist when the connection drops while saving | tests/system/ui-flows.spec.mjs:781 | Passed |
| UC13-S01 | F-UC13-1 | List an applicant by submission snapshot name | tests/system/api.spec.mjs:31 | Passed |
| UC13-S02 | F-UC13-1 | List zero applicants for a closed posting with no submissions | tests/system/api.spec.mjs:31 | Passed |
| UC13-S03 | F-UC13-2 | Filter applicants by rejected status | tests/system/api.spec.mjs:31 | Passed |
| UC13-S04 | F-UC13-2 | Reject an invalid application status filter | tests/system/api.spec.mjs:31 | Passed |
| UC13-S05 | F-UC13-3 | Restrict list access to the posting owner | tests/system/api.spec.mjs:31 | Passed |
| UC13-S06 | F-UC13-4 | Load more applications with the Pending filter kept | tests/system/api.spec.mjs:31 | Passed |
| UC13-S07 | F-UC13-4 | Refuse a page or size outside the limits | tests/system/api.spec.mjs:31 | Passed |
| UC13-U01 | F-UC13-4 | Load more applicants while Pending stays selected | tests/system/ui.spec.mjs:569 | Passed |
| UC13-U02 | F-UC13-3 | Offer no retry when the applicant list is forbidden | tests/system/ui-flows.spec.mjs:812 | Passed |
| UC13-U03 | F-UC13-2 | Say why a filtered or new applicant list is empty | tests/system/ui-flows.spec.mjs:822 | Passed |
| UC14-S01 | F-UC14-1 | Review the submitted profile without changing status | tests/system/api.spec.mjs:31 | Passed |
| UC14-S02 | F-UC14-1 | Preserve the submitted name after a profile update | tests/system/api.spec.mjs:31 | Passed |
| UC14-S03 | F-UC14-2 | Download the applicant PDF | tests/system/api.spec.mjs:31 | Passed |
| UC14-S04 | F-UC14-3 | Return not found for an unknown application | tests/system/api.spec.mjs:31 | Passed |
| UC14-S05 | F-UC14-3 | Hide the application details and PDF from another recruiter | tests/system/api.spec.mjs:31 | Passed |
| UC14-U01 | F-UC14-1 | Open a submitted candidate profile as the recruiter | tests/system/ui.spec.mjs:66 | Passed |
| UC14-U02 | F-UC14-1 | Retry the applicant list and details after server errors | tests/system/ui-flows.spec.mjs:332 | Passed |
| UC15-S01 | F-UC15-1 | Accept a pending candidate and persist the history entry | tests/system/api.spec.mjs:31 | Passed |
| UC15-S02 | F-UC15-1 | Reject a pending candidate without a message | tests/system/api.spec.mjs:31 | Passed |
| UC15-S03 | F-UC15-2 | Reject an unsupported decision | tests/system/api.spec.mjs:31 | Passed |
| UC15-S04 | F-UC15-2 | Reject a decision message over 500 characters | tests/system/api.spec.mjs:31 | Passed |
| UC15-S05 | F-UC15-3 | Refuse a second decision on an already decided application | tests/system/api.spec.mjs:31 | Passed |
| UC15-S06 | F-UC15-2 | Refuse a decision with no body | tests/system/api.spec.mjs:31 | Passed |
| UC15-U01 | F-UC15-1 | Accept a candidate with a message | tests/system/ui.spec.mjs:261 | Passed |
| UC15-U02 | F-UC15-1 | Reject a candidate with a message | tests/system/ui.spec.mjs:265 | Passed |
| UC15-U03 | F-UC15-3 | Show the earlier decision when the application was already decided | tests/system/ui-flows.spec.mjs:307 | Passed |
| UC15-U04 | F-UC15-2 | Go back through the decision steps without deciding | tests/system/ui-flows.spec.mjs:319 | Passed |
| UC15-U05 | F-UC15-2 | Return to the choice when the decision is refused as invalid | tests/system/ui-flows.spec.mjs:832 | Passed |
| UC16-U01 | F-UC16-1 | Show email and call actions for a candidate with both contacts | tests/system/ui.spec.mjs:72 | Passed |
| UC16-U02 | F-UC16-1 | Open email with the submitted address and job title | tests/system/ui.spec.mjs:78 | Passed |
| UC16-U03 | F-UC16-2 | Open the phone handler for the submitted phone number | tests/system/ui.spec.mjs:87 | Passed |
| UC16-U04 | F-UC16-2 | Hide the call action for a real submission with only email | tests/system/ui.spec.mjs:97 | Passed |
| UC16-U05 | F-UC16-3 | Show the empty-contact fallback for a legacy snapshot | tests/system/ui.spec.mjs:112 | Passed |
| UC17-S01 | F-UC17-1 | Combine admin search, role and state filters | tests/system/api.spec.mjs:31 | Passed |
| UC17-S02 | F-UC17-2 | Read state history on the user detail | tests/system/api.spec.mjs:31 | Passed |
| UC17-S03 | F-UC17-3 | Suspend a user and invalidate their previous token | tests/system/api.spec.mjs:31 | Passed |
| UC17-S04 | F-UC17-4 | Reactivate a suspended user and allow login | tests/system/api.spec.mjs:31 | Passed |
| UC17-S05 | F-UC17-5 | Refuse self-suspension and access by a student | tests/system/api.spec.mjs:31 | Passed |
| UC17-S06 | F-UC17-3 | Hide open jobs from a suspended recruiter and keep prior applications | tests/system/api.spec.mjs:31 | Passed |
| UC17-S07 | F-UC17-3 | Refuse to suspend an account that is already suspended | tests/system/api.spec.mjs:31 | Passed |
| UC17-S08 | F-UC17-4 | Refuse to reactivate an account that is already active | tests/system/api.spec.mjs:31 | Passed |
| UC17-S09 | F-UC17-3 | Reject a suspension reason over 500 characters | tests/system/api.spec.mjs:31 | Passed |
| UC17-S10 | F-UC17-3 | Suspend and reactivate without sending a reason | tests/system/api.spec.mjs:31 | Passed |
| UC17-U01 | F-UC17-1 | Find a suspended seed account in the admin UI | tests/system/ui.spec.mjs:127 | Passed |
| UC17-U02 | F-UC17-3 | Suspend an account with a reason and show it in the history | tests/system/ui-flows.spec.mjs:146 | Passed |
| UC17-U03 | F-UC17-4 | Reactivate a suspended account so it can sign in again | tests/system/ui-flows.spec.mjs:160 | Passed |
| UC17-U04 | F-UC17-3 | Show the real state when another administrator acted first | tests/system/ui-flows.spec.mjs:171 | Passed |
| UC17-U05 | F-UC17-5 | Offer no way to suspend your own account | tests/system/ui-flows.spec.mjs:181 | Passed |
| UC17-U06 | F-UC17-3 | Sign a suspended user out at their next request | tests/system/ui-flows.spec.mjs:188 | Passed |
| UC17-U07 | F-UC17-1 | Filter accounts by role and state and recover from a server error | tests/system/ui-flows.spec.mjs:197 | Passed |
| UC17-U08 | F-UC17-3 | Keep the suspension sheet open when the reason is refused | tests/system/ui-flows.spec.mjs:844 | Passed |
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
| UC18-S11 | F-UC18-5 | Refuse an incomplete or over-long moderation decision | tests/system/api.spec.mjs:31 | Passed |
| UC18-S12 | F-UC18-1 | List every posting by visibility and hide drafts from moderation | tests/system/api.spec.mjs:31 | Passed |
| UC18-U01 | F-UC18-2 | Hide a posting from the administrator screens | tests/system/ui.spec.mjs:388 | Passed |
| UC18-U02 | F-UC18-4 | Restore a hidden posting from the administrator screens | tests/system/ui.spec.mjs:400 | Passed |
| UC18-U03 | F-UC18-5 | Ask for a reason and allow cancelling without a change | tests/system/ui.spec.mjs:411 | Passed |
| UC18-U04 | F-UC18-6 | Reload a posting that changed during review | tests/system/ui.spec.mjs:422 | Passed |
| UC18-U05 | F-UC18-2 | Show the moderation reason to the owner | tests/system/ui.spec.mjs:434 | Passed |
| UC18-U06 | F-UC18-8 | Report a hide that fails offline and change nothing | tests/system/ui.spec.mjs:592 | Passed |
| UC18-U07 | F-UC18-3 | Edit a hidden posting as its recruiter | tests/system/ui.spec.mjs:608 | Passed |
| UC18-U08 | F-UC18-1 | Retry the moderation and verification lists after a server error | tests/system/ui-flows.spec.mjs:210 | Passed |
| UC18-U09 | F-UC18-1 | Review a posting without optional details | tests/system/ui-flows.spec.mjs:695 | Passed |
| UC18-U10 | F-UC18-5 | Require a reason before restoring a hidden posting | tests/system/ui-flows.spec.mjs:705 | Passed |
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
| UC19-S11 | F-UC19-2 | Refuse an over-long business name or reference | tests/system/api.spec.mjs:31 | Passed |
| UC19-S12 | F-UC19-5 | Require a decision, a version and a short note, and refuse a verified company | tests/system/api.spec.mjs:31 | Passed |
| UC19-U01 | F-UC19-1 | Request verification from the company profile | tests/system/ui.spec.mjs:448 | Passed |
| UC19-U02 | F-UC19-3 | Verify a company and show the badge to a student | tests/system/ui.spec.mjs:461 | Passed |
| UC19-U03 | F-UC19-4 | Reject a request and show the note to the recruiter | tests/system/ui.spec.mjs:481 | Passed |
| UC19-U04 | F-UC19-5 | Keep the request pending when the review note is blank | tests/system/ui.spec.mjs:500 | Passed |
| UC19-U05 | F-UC19-4 | After a rejection show no badge and publish from the editor | tests/system/ui.spec.mjs:633 | Passed |
| UC19-U06 | F-UC19-5 | Leave a request undecided for more review | tests/system/ui.spec.mjs:670 | Passed |
| UC19-U07 | F-UC19-9 | Report a verification that fails offline and keep it pending | tests/system/ui.spec.mjs:680 | Passed |
| UC19-U08 | F-UC19-2 | Keep the verification form open when it cannot be sent | tests/system/ui-flows.spec.mjs:573 | Passed |
| UC19-U09 | F-UC19-3 | Verify a company that gave only the required fields | tests/system/ui-flows.spec.mjs:720 | Passed |
| UC19-U10 | F-UC19-3 | Show the verified state to the recruiter | tests/system/ui-flows.spec.mjs:740 | Passed |
| UC19-U11 | F-UC19-6 | Show the earlier decision when a request was already decided | tests/system/ui-flows.spec.mjs:753 | Passed |

## Backend component agents

The JUnit agents generate cases from parameterized inputs and exercise controllers, services and domain logic. Mockito isolates repositories and transaction infrastructure; no PostgreSQL connection is used by these suites.

| Agent | Test case | Script | Result |
| --- | --- | --- | --- |
| admin | alreadyActiveAccountCannotBeReactivated | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | reasonOneCharacterOverLimitLeavesStateUnchanged | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | generateAcceptedReasonBoundaryCases(int)[1] | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | generateAcceptedReasonBoundaryCases(int)[2] | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | generateAcceptedReasonBoundaryCases(int)[3] | backend/src/test/java/com/partuni/admin/AdminAgentTest.java | Passed |
| admin | JobModerationReasons_aNullCollectionIsNotAccepted | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$JobModerationReasonsTests.java | Passed |
| admin | JobModerationReasons_aSingleJobWithoutARecordIsAbsent | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$JobModerationReasonsTests.java | Passed |
| admin | JobModerationReasons_onlyJobsWhoseNewestRowIsAHideAreReturned | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$JobModerationReasonsTests.java | Passed |
| admin | JobModerationReasons_emptyInputDoesNotQueryTheDatabase | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$JobModerationReasonsTests.java | Passed |
| admin | AdminVerificationController_decideUsesTheCallersAccountId | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminVerificationControllerTests.java | Passed |
| admin | AdminVerificationController_listPassesTheStatusThrough | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminVerificationControllerTests.java | Passed |
| admin | AdminVerificationController_getReturnsTheServiceDetail | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminVerificationControllerTests.java | Passed |
| admin | AdminVerificationController_decidePropagatesConflicts | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminVerificationControllerTests.java | Passed |
| admin | AdminUserService_summaryRowMapperReadsEveryColumn | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_suspendSavesTheStateAndTheTrimmedReason | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_reactivateChecksTheReasonLengthBeforeTheState | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_suspendAcceptsAReasonOf500Characters | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_getThrowsNotFoundWhenNoRowMatches | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_suspendRejectsAReasonOf501Characters | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_suspendUsesTheDefaultReasonForABlankOne | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_listIgnoresABlankQuery | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_reactivateThrowsNotFoundForAnUnknownAccount | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_getReturnsTheSummaryWithItsHistory | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_reactivateRejectsAnActiveAccount | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_suspendRejectsAnAlreadySuspendedAccount | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_historyRowMapperReadsEveryColumn | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_reactivateSavesTheStateWithTheDefaultReason | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_listWithoutFiltersPassesNoArguments | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_suspendThrowsNotFoundForAnUnknownAccount | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_listAppliesEveryFilterInOrderAndEscapesTheQuery | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserService_suspendRejectsTheAdminsOwnAccount | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserServiceTests.java | Passed |
| admin | AdminUserController_listPassesTheFiltersThrough | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserControllerTests.java | Passed |
| admin | AdminUserController_getReturnsTheServiceDetail | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserControllerTests.java | Passed |
| admin | AdminUserController_reactivatePassesTheReason | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserControllerTests.java | Passed |
| admin | AdminUserController_suspendWithoutABodyPassesANullReason | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserControllerTests.java | Passed |
| admin | AdminUserController_reactivateWithoutABodyPassesANullReason | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserControllerTests.java | Passed |
| admin | AdminUserController_suspendPassesTheReason | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminUserControllerTests.java | Passed |
| admin | AdminJobService_hideTreatsAMissingJobVersionAsStale | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_hideChecksNotFoundBeforeTheBody | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_listTrimsLowercasesAndEscapesTheKeyword | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_hideNamesEveryMissingField | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_restoreRejectsAnAlreadyVisibleJob | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_listIgnoresABlankKeyword | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_getFailsOnAJobWithoutAVersion | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_listRowMapperAcceptsMissingDates | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_getBuildsTheDetailWithFormattedSalary | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_listRowMapperReadsEveryColumn | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_restoreRejectsAStaleVersion | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_listWithoutFiltersExcludesDraftsAndOrdersNewestFirst | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_restoreThrowsNotFoundForAnUnknownJob | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_getHistoryRowMapperReadsEveryColumn | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_getThrowsNotFoundForAnUnknownJob | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_restoreMakesTheJobVisibleAndSavesTheTrimmedReason | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_hideRejectsAnAlreadyHiddenJob | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_getHidesDraftsAsNotFound | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_hideAcceptsANoteOf500CharactersAfterTrimming | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_hideSavesTheJobThenTheAuditRow | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_restoreAcceptsAReasonOf500Characters | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_hideWithoutANoteSavesOnlyTheCategoryLabel | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_hideRejectsAStaleVersion | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_restoreRejectsAReasonOf501Characters | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_hideDoesNotWriteTheAuditRowWhenSavingTheJobFails | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_restoreRequiresAReasonAndAVersion | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobService_hideRejectsANoteOf501Characters | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobServiceTests.java | Passed |
| admin | AdminJobController_getReturnsTheServiceDetail | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobControllerTests.java | Passed |
| admin | AdminJobController_listPassesTheFiltersThrough | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobControllerTests.java | Passed |
| admin | AdminJobController_getPropagatesNotFound | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobControllerTests.java | Passed |
| admin | AdminJobController_hideUsesTheCallersAccountId | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobControllerTests.java | Passed |
| admin | AdminJobController_restoreUsesTheCallersAccountId | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AdminJobControllerTests.java | Passed |
| admin | UserDetail_keepsItsStateHistory | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RecordTests.java | Passed |
| admin | StateChangeRequest_reasonIsOptional | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RecordTests.java | Passed |
| admin | UserSummary_displayNameMayBeNull | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RecordTests.java | Passed |
| admin | HideJobRequest_keepsItsValuesIncludingNulls | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RecordTests.java | Passed |
| admin | HideJobRequest_everyCategoryHasItsLabel | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RecordTests.java | Passed |
| admin | RestoreJobRequest_keepsItsValues | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RecordTests.java | Passed |
| admin | AdminJobDetail_keepsVersionAndHistory | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RecordTests.java | Passed |
| admin | AdminJobSummary_equalValuesMakeEqualRows | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RecordTests.java | Passed |
| admin | AccountStateChangeRepository_isAJpaRepositoryOfAccountStateChangeByUuid | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RepositoryTests.java | Passed |
| admin | JobModerationRepository_isAJpaRepositoryOfJobModerationByUuid | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$RepositoryTests.java | Passed |
| admin | JobModeration_jpaConstructorLeavesFieldsEmpty | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$JobModerationTests.java | Passed |
| admin | JobModeration_constructorKeepsEveryValueAndGeneratesAnId | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$JobModerationTests.java | Passed |
| admin | JobModeration_actionsAreHideAndRestoreOnly | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$JobModerationTests.java | Passed |
| admin | AccountStateChange_constructorKeepsEveryValueAndGeneratesAnId | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AccountStateChangeTests.java | Passed |
| admin | AccountStateChange_eachRowGetsItsOwnId | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AccountStateChangeTests.java | Passed |
| admin | AccountStateChange_jpaConstructorLeavesFieldsEmpty | backend/src/test/java/com/partuni/admin/AdminGeneratedTest$AccountStateChangeTests.java | Passed |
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
| application | ApplicationStatusHistoryRepository_declaresTheOrderedFinder | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$RepositoryTest.java | Passed |
| application | ApplicationRepository_countByJobIdsGroupsByJob | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$RepositoryTest.java | Passed |
| application | SubmittedInformationRepository_isAJpaRepositoryKeyedByUuid | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$RepositoryTest.java | Passed |
| application | ApplicationRepository_declaresItsFinders | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$RepositoryTest.java | Passed |
| application | Pdf_attachmentAllowsAnEmptyFile | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$PdfTest.java | Passed |
| application | Pdf_attachmentOfNoFileIsAnError | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$PdfTest.java | Passed |
| application | Pdf_attachmentReturnsTheBytesAsAPdfDownload | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$PdfTest.java | Passed |
| application | Pdf_attachmentEncodesANonAsciiFilename | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$PdfTest.java | Passed |
| application | HistoryEntry_exposesItsValuesAndComparesByValue | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$HistoryEntryTest.java | Passed |
| application | ApplicationViews_cvDisplayNamePrefersTheNameAsSubmitted | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_applicantNamesOfNoApplicationsIsEmpty | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_cvFailsWhenTheVersionIsMissing | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_infoReturnsTheSnapshot | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_cvDisplayNameKeepsAnEmptySubmittedName | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_cvFileReturnsTheStoredBytesEvenWhenArchived | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_applicantNamesFailsOnOneUnreadableSnapshot | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_cvDisplayNameFailsWithoutASnapshot | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_applicantNamesFailsOnAJsonNullProfile | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_profileWithANullStringIsAnIllegalArgument | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_historyMapsEventsInRepositoryOrder | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_profileRejectsUnreadableJson | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_linksReadsTheList | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_profileOfJsonNullIsNull | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_applicantNamesMapsIdsToNamesAndSkipsMissingNames | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_profileReadsTheJsonInItsOriginalOrder | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_historyCanBeEmpty | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_cvFileFailsWhenNothingIsStored | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_linksCanBeEmpty | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_infoFailsWithoutASnapshot | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_linksRejectsAnObjectInsteadOfAList | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_cvDisplayNameFallsBackToTheLibraryNameForOldRows | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_cvFileDoesNotReadStorageWhenTheVersionIsMissing | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationViews_cvReturnsTheSubmittedVersion | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationViewsTest.java | Passed |
| application | ApplicationsOfJobs_duplicateRowsForOneJobFail | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationsOfJobsTest.java | Passed |
| application | ApplicationsOfJobs_findsTheIdOfTheStudentsApplication | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationsOfJobsTest.java | Passed |
| application | ApplicationsOfJobs_nullJobIdsAreAnError | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationsOfJobsTest.java | Passed |
| application | ApplicationsOfJobs_returnsEmptyWhenTheStudentHasNotApplied | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationsOfJobsTest.java | Passed |
| application | ApplicationsOfJobs_countsApplicationsPerJobAndOmitsJobsWithoutAny | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationsOfJobsTest.java | Passed |
| application | ApplicationsOfJobs_countingNoJobsDoesNotQuery | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationsOfJobsTest.java | Passed |
| application | SubmittedInformation_allowsNoCoverNoteAndNoCvName | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$SubmittedInformationTest.java | Passed |
| application | SubmittedInformation_doesNotLimitTheCoverNoteLength | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$SubmittedInformationTest.java | Passed |
| application | SubmittedInformation_keepsAllValues | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$SubmittedInformationTest.java | Passed |
| application | ApplicationStatusHistory_keepsAllValues | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationStatusHistoryTest.java | Passed |
| application | ApplicationStatusHistory_theSubmissionEventHasNoPreviousStatusOrMessage | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationStatusHistoryTest.java | Passed |
| application | ApplicationStatus_hasExactlyThreeValuesInOrder | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationStatusTest.java | Passed |
| application | ApplicationStatus_rejectsAnUnknownName | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationStatusTest.java | Passed |
| application | Application_submitDoesNotValidateNullArguments | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationTest.java | Passed |
| application | Application_everySubmissionGetsItsOwnId | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationTest.java | Passed |
| application | Application_decideAcceptsNull | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationTest.java | Passed |
| application | Application_decideAlsoOverwritesAFinalDecision | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationTest.java | Passed |
| application | Application_decideAcceptsOrRejects | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationTest.java | Passed |
| application | Application_submitCreatesAPendingApplicationWithTheGivenValues | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest$ApplicationTest.java | Passed |
| application | applicantNamesSkipSnapshotsWithoutAName | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | historyIsMappedInTheOrderTheRepositoryReturnsIt | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | aMissingSnapshotOrABrokenOneIsAnInternalError | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | theSubmittedPdfIsReturnedEvenIfItWasRemovedFromTheLibrary | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | infoParsesTheProfileAndLinkSnapshots | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | theCvNameIsTheOneSubmittedOrTheLibraryNameForOldSnapshots | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | aMissingCvRowOrMissingBytesIsAnInternalError | backend/src/test/java/com/partuni/application/domain/ApplicationViewsTest.java | Passed |
| application | DecisionRequest_keepsRawValuesWithoutValidation | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecordTests.java | Passed |
| application | RecruiterApplicationDetail_cvInfoKeepsItsComponents | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecordTests.java | Passed |
| application | ApplicantSummary_keepsItsComponents | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecordTests.java | Passed |
| application | RecruiterApplicationController_listRejectsAPageSizeOutOfRange(int)[1] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationController_listRejectsAPageSizeOutOfRange(int)[2] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationController_getPropagatesNotFound | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationController_listWithoutPagingAsksForTheFullList | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationController_cvIsAPdfAttachment | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationController_getReturnsTheServiceDetail | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationController_listRejectsANegativePage | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationController_decidePassesAMissingBodyToTheService | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationController_listPassesTheStatusAndPage | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationController_decideDelegatesTheRequest | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationControllerTests.java | Passed |
| application | RecruiterApplicationService_decideSavesTheStatusAndItsHistoryRow(String)[1] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideSavesTheStatusAndItsHistoryRow(String)[2] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideSavesTheStatusAndItsHistoryRow(String)[3] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideAccepts500CharactersMeasuredAfterTrimming | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideChecksExistenceBeforeTheBody | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideHidesAnotherRecruitersApplication | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_listForJobReturnsNothingForAPageStartingAtTheEnd | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_listForJobRejectsAnotherRecruitersJob | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideRefusesASecondDecision(String)[1] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideRefusesASecondDecision(String)[2] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[1] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[2] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[3] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[4] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideRejectsAnInvalidDecision(String)[5] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideTurnsAConcurrentSaveIntoAConflict | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideChecksTheBodyBeforeTheConflict | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_listForJobReturnsEveryApplicationInRepositoryOrder | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideReportsBothInvalidFields | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_getReportsAMissingApplication | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideTurnsALockingFailureAtCommitIntoAConflict | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_listForJobFiltersByStatusBeforeCuttingThePage | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_submittedCvReturnsTheStoredFile | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideStoresNoMessageWhenItIsMissingOrBlank(String)[1] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideStoresNoMessageWhenItIsMissingOrBlank(String)[2] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideStoresNoMessageWhenItIsMissingOrBlank(String)[3] | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideRejects501Characters | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_getBuildsTheDetailWithoutChangingTheStatus | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_getPropagatesAMissingSnapshot | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_getHidesAnotherRecruitersApplication | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_decideRejectsAMissingBody | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_submittedCvHidesAnotherRecruitersFile | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
| application | RecruiterApplicationService_listForJobReportsAnUnknownJob | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest$RecruiterApplicationServiceTests.java | Passed |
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
| application | applicationControllerApplyPassesOnServiceErrors | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationControllerApplyAnswers201ForANewApplication | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationControllerApplyTurnsAMissingBodyIntoAnEmptyRequest | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationControllerGetReturnsTheDetail | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationControllerCvReturnsAPdfAttachment | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationControllerApplyAnswers200ForAnExistingApplication | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationControllerListPassesTheStatusFilter | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationControllerGetPassesOnNotFound | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationControllerCvPassesOnNotFound | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationControllerListWithoutAStatusAsksForEverything | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationControllerTests.java | Passed |
| application | applicationServiceApplyRequiresAName(String)[1] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRequiresAName(String)[2] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRequiresAName(String)[3] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceSubmittedCvHidesApplicationsOfOthers | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRejectsACoverNoteOf1001Characters | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRethrowsAnIntegrityErrorThatIsNotADuplicate | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyAcceptsACoverNoteOf1000CharactersAfterTrimming | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceListOwnFiltersByStatus | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyReturnsTheExistingApplicationWithoutFurtherChecks | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyReportsAMissingJobFirst | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyStoresTheSnapshotAndTheFirstHistoryEvent | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceListOwnKeepsTheRepositoryOrderAndMapsEveryField | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceGetOwnAssemblesTheDetail | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyPassesOnAnUnusableCv | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRequiresAValidContactEmail(String)[1] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRequiresAValidContactEmail(String)[2] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRequiresAValidContactEmail(String)[3] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRequiresAValidContactEmail(String)[4] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRequiresAValidContactEmail(String)[5] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRequiresAProfile | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceListOwnFailsWhenAJobIsMissing | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceGetOwnHidesApplicationsOfOthers | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRejectsAClosedJobBeforeCheckingTheCv | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyFailsWhenTheSnapshotCannotBeSerialized | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyCreatesAPendingApplication | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceSubmittedCvReturnsTheStoredFile | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyStoresAMissingOrBlankCoverNoteAsNull(String)[1] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyStoresAMissingOrBlankCoverNoteAsNull(String)[2] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyStoresAMissingOrBlankCoverNoteAsNull(String)[3] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyStoresAMissingOrBlankCoverNoteAsNull(String)[4] | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyRequiresACv | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceApplyReturnsTheWinnerOfAConcurrentDuplicate | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationServiceListOwnIsEmptyWithoutApplications | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationServiceTests.java | Passed |
| application | applicationResponseOfNullIsRejected | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationResponseTests.java | Passed |
| application | applicationResponseCopiesTheFieldsOfTheApplication | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest$ApplicationResponseTests.java | Passed |
| common | jobDoesNotReadTheApplicationFeature | backend/src/test/java/com/partuni/architecture/ArchitectureTest.java | Passed |
| common | studentAndRecruiterSidesDoNotImportEachOther | backend/src/test/java/com/partuni/architecture/ArchitectureTest.java | Passed |
| common | onlyTheProfileFeatureReadsPortfolioLinks | backend/src/test/java/com/partuni/architecture/ArchitectureTest.java | Passed |
| common | PageParams_withoutPageAndSizeIsEmpty | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PageParamsTests.java | Passed |
| common | PageParams_fillsInDefaults | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PageParamsTests.java | Passed |
| common | PageParams_rejectsSizeOutOfRange(int)[1] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PageParamsTests.java | Passed |
| common | PageParams_rejectsSizeOutOfRange(int)[2] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PageParamsTests.java | Passed |
| common | PageParams_rejectsSizeOutOfRange(int)[3] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PageParamsTests.java | Passed |
| common | PageParams_rejectsANegativePage | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PageParamsTests.java | Passed |
| common | PageParams_acceptsSizeBoundaries(int)[1] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PageParamsTests.java | Passed |
| common | PageParams_acceptsSizeBoundaries(int)[2] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PageParamsTests.java | Passed |
| common | DatabaseCVStorage_loadReturnsTheStoredBytes | backend/src/test/java/com/partuni/common/CommonGeneratedTest$DatabaseCVStorageTests.java | Passed |
| common | DatabaseCVStorage_storePropagatesADatabaseError | backend/src/test/java/com/partuni/common/CommonGeneratedTest$DatabaseCVStorageTests.java | Passed |
| common | DatabaseCVStorage_loadIsEmptyWithoutARow | backend/src/test/java/com/partuni/common/CommonGeneratedTest$DatabaseCVStorageTests.java | Passed |
| common | DatabaseCVStorage_rowMapperReadsTheFirstColumn | backend/src/test/java/com/partuni/common/CommonGeneratedTest$DatabaseCVStorageTests.java | Passed |
| common | DatabaseCVStorage_storeInsertsTheBytes | backend/src/test/java/com/partuni/common/CommonGeneratedTest$DatabaseCVStorageTests.java | Passed |
| common | SecurityConfig_passwordEncoderUsesBcrypt | backend/src/test/java/com/partuni/common/CommonGeneratedTest$SecurityConfigTests.java | Passed |
| common | SecurityConfig_writesJsonFor401And403 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$SecurityConfigTests.java | Passed |
| common | SecurityConfig_appliesRoleRulesByPathAndProtectsUnlistedPaths | backend/src/test/java/com/partuni/common/CommonGeneratedTest$SecurityConfigTests.java | Passed |
| common | SecurityConfig_addsTheJwtFilterAndDisablesStatefulLogin | backend/src/test/java/com/partuni/common/CommonGeneratedTest$SecurityConfigTests.java | Passed |
| common | SecurityConfig_configuresCorsForEveryPath | backend/src/test/java/com/partuni/common/CommonGeneratedTest$SecurityConfigTests.java | Passed |
| common | SecurityConfig_propagatesABuildFailure | backend/src/test/java/com/partuni/common/CommonGeneratedTest$SecurityConfigTests.java | Passed |
| common | JwtAuthFilter_ignoresASuspendedAccount | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | JwtAuthFilter_authenticatesAnActiveAccountUsingItsStoredRole | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | JwtAuthFilter_propagatesARepositoryFailure | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | JwtAuthFilter_ignoresAnInvalidToken | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | JwtAuthFilter_passesThroughWithoutABearerHeader(String)[1] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | JwtAuthFilter_passesThroughWithoutABearerHeader(String)[2] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | JwtAuthFilter_passesThroughWithoutABearerHeader(String)[3] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | JwtAuthFilter_passesThroughWithoutABearerHeader(String)[4] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | JwtAuthFilter_passesThroughWithoutABearerHeader(String)[5] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | JwtAuthFilter_ignoresADeletedAccount | backend/src/test/java/com/partuni/common/CommonGeneratedTest$JwtAuthFilterTests.java | Passed |
| common | GlobalExceptionHandler_treatsAnUnparsablePathIdAsNotFound | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_omitsFieldsWhenThereAreNoFieldErrors | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_mapsAnUnsupportedContentTypeTo400 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_dropsFieldsOnOtherStatuses | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_reportsAMalformedBody | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_mapsAStaleWriteTo409 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_reportsAMissingParameter | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_mapsAnUnknownRouteTo404 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_usesADefaultMessageWithoutDetail | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_keepsAFrameworkClientStatusAndDetail | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_mapsAWrongMethodTo405 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_reportsAMissingPart | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_reportsAMalformedUpload | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_hidesServerErrors | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_reportsAnOversizedUpload | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_keepsFieldsOnA400 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_reportsAnUnparsableQueryValue | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | GlobalExceptionHandler_keepsTheFirstMessagePerInvalidField | backend/src/test/java/com/partuni/common/CommonGeneratedTest$GlobalExceptionHandlerTests.java | Passed |
| common | ErrorBody_ofHasNoFields | backend/src/test/java/com/partuni/common/CommonGeneratedTest$ErrorBodyTests.java | Passed |
| common | ConflictException_is409 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$ApiExceptionTests.java | Passed |
| common | ApiException_rejectsANullFieldValue | backend/src/test/java/com/partuni/common/CommonGeneratedTest$ApiExceptionTests.java | Passed |
| common | ApiException_turnsNullAndEmptyFieldsIntoNull | backend/src/test/java/com/partuni/common/CommonGeneratedTest$ApiExceptionTests.java | Passed |
| common | BadRequestException_is400WithOptionalFields | backend/src/test/java/com/partuni/common/CommonGeneratedTest$ApiExceptionTests.java | Passed |
| common | ForbiddenException_is403 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$ApiExceptionTests.java | Passed |
| common | NotFoundException_is404 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$ApiExceptionTests.java | Passed |
| common | ApiException_keepsStatusMessageAndACopyOfFields | backend/src/test/java/com/partuni/common/CommonGeneratedTest$ApiExceptionTests.java | Passed |
| common | UnauthorizedException_is401 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$ApiExceptionTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[1] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[2] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[3] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[4] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[5] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[6] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[7] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[8] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[9] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[10] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_rejectsOtherInput(String)[11] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_acceptsVietnameseNumbers(String)[1] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_acceptsVietnameseNumbers(String)[2] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_acceptsVietnameseNumbers(String)[3] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_acceptsVietnameseNumbers(String)[4] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_acceptsVietnameseNumbers(String)[5] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_normalizeReturnsEmptyForSeparatorsOnly | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_messageDescribesTheRule | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_normalizeTurnsNullAndBlankIntoNull | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Phones_normalizeRemovesSeparators | backend/src/test/java/com/partuni/common/CommonGeneratedTest$PhonesTests.java | Passed |
| common | Emails_lengthLimitIs254 | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_acceptsConsecutiveDotsInTheDomain | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_normalizeIgnoresTheDefaultLocale | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_normalizeTrimsAndLowercases | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[1] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[2] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[3] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[4] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[5] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[6] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[7] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[8] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[9] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[10] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_rejectsMalformedAddresses(String)[11] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_acceptsOrdinaryAddresses(String)[1] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | Emails_acceptsOrdinaryAddresses(String)[2] | backend/src/test/java/com/partuni/common/CommonGeneratedTest$EmailsTests.java | Passed |
| common | TimeConfig_clockIsUtcAndTicksInMicroseconds | backend/src/test/java/com/partuni/common/CommonGeneratedTest$TimeConfigTests.java | Passed |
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
| auth | RegisterRequest_rejectsABlankNameAndAMalformedEmail | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$RegisterRequestTests.java | Passed |
| auth | RegisterRequest_rejectsValuesBeyondTheLimits | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$RegisterRequestTests.java | Passed |
| auth | RegisterRequest_acceptsValuesAtTheLimits | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$RegisterRequestTests.java | Passed |
| auth | RegisterRequest_trimsTheNameAndNormalizesTheEmail | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$RegisterRequestTests.java | Passed |
| auth | RegisterRequest_requiresEveryField | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$RegisterRequestTests.java | Passed |
| auth | LoginResponse_exposesItsComponents | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$LoginResponseTests.java | Passed |
| auth | LoginResponse_acceptsNullComponents | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$LoginResponseTests.java | Passed |
| auth | LoginRequest_requiresEmailAndPassword | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$LoginRequestTests.java | Passed |
| auth | LoginRequest_normalizesTheEmailButNotThePassword | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$LoginRequestTests.java | Passed |
| auth | LoginRequest_rejectsAMalformedEmailAndABlankPassword | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$LoginRequestTests.java | Passed |
| auth | JwtService_issueFailsForAnAccountWithoutARole | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | JwtService_rejectsAnExpiredToken | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | JwtService_parsesTheTokenItIssued | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | JwtService_rejectsASecretShorterThan32Bytes | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | JwtService_rejectsAnUnsignedToken | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | JwtService_rejectsATokenSignedWithAnotherKey | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | JwtService_acceptsATokenJustBeforeExpiry | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | JwtService_rejectsMalformedEmptyAndNullTokens | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | JwtService_rejectsMissingOrInvalidClaims | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | JwtService_usesAStrongerAlgorithmForALongerSecret | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$JwtServiceTests.java | Passed |
| auth | AuthService_registerRefusesAKnownEmail | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_loginPassesA72BytePasswordToTheEncoder | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_registerAcceptsA72BytePassword | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_loginRefusesAnOverlongPasswordEvenIfTheEncoderMatches | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_registerSavesAStudentAccountAndProfile | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_loginComparesAnUnknownEmailWithTheDummyHash | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_loginReturnsATokenRoleAndUserId | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_registerCreatesNoProfileForARecruiter | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_registerLetsAProfileSaveFailurePropagate | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_loginHidesTheSuspensionFromAWrongPassword | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_loginRefusesASuspendedAccountWithTheRightPassword | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_loginRefusesAWrongPassword | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_registerRefusesPasswordsOver72Bytes | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_registerRefusesTheAdministratorRole | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthService_registerReportsAnIntegrityViolationAsAConflict | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthServiceTests.java | Passed |
| auth | AuthController_loginReturnsTheServiceResponse | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthControllerTests.java | Passed |
| auth | AuthController_registerAnswersWithCreated | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthControllerTests.java | Passed |
| auth | AuthController_letsServiceErrorsPropagate | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthControllerTests.java | Passed |
| auth | AuthController_registerDelegatesToTheService | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AuthControllerTests.java | Passed |
| auth | Role_namesAreCaseSensitive | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$RoleTests.java | Passed |
| auth | Role_hasThreeRoles | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$RoleTests.java | Passed |
| auth | AccountState_hasOnlyActiveAndSuspended | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AccountStateTests.java | Passed |
| auth | AccountState_hasNoLockedValue | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AccountStateTests.java | Passed |
| auth | AccountRepository_declaresTheEmailQueries | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AccountRepositoryTests.java | Passed |
| auth | AccountRepository_isAJpaRepository | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AccountRepositoryTests.java | Passed |
| auth | Account_registerGivesEveryAccountItsOwnId | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AccountTests.java | Passed |
| auth | Account_registerCreatesAnActiveAccountWithTheGivenValues | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AccountTests.java | Passed |
| auth | Account_suspendAndReactivateSwitchTheStateAndAreRepeatable | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AccountTests.java | Passed |
| auth | Account_registerDoesNotValidateItsArguments | backend/src/test/java/com/partuni/auth/AuthGeneratedTest$AccountTests.java | Passed |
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
| profile/company | verificationServiceDecideRefusesARequestWithoutAVersion | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceGetShowsTheReviewerEmail | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceRequestRejectsAnIncompleteCompany | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceRequestIsAllowedAfterARejection | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideRejectsAndRemovesTheBadge | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceRequestConflictsWhilePending | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideAcceptsA500CharacterNote | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideRefusesAStaleVersion | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceGetOfAnUnknownIdIsNotFound | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceGetWithoutItsCompanyIsNotFound | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceRequestAcceptsTheMaximumLengths | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideAcceptsAMatchingVersionOf127 | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideRefusesAnAlreadyDecidedRequest | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideRejectsA501CharacterNote | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceOnRenamedUpdatesAPendingRequest | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideReportsAllMissingFields | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceListFiltersByStatus | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideWithoutItsCompanyIsNotFound | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceRequestRejectsTooLongValues | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideVerifiesTheCompany | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceGetReturnsTheDetailWithHistory | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideChecksNotFoundBeforeBadInput | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceOnRenamedLeavesARejectedRequestAlone | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceGetToleratesAMissingReviewerAccount | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceOnRenamedRemovesTheBadgeAndOpensANewRequest | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceListWithoutAStatusReturnsAll | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceRequestConflictsWhenAlreadyVerified | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceRequestSavesATrimmedPendingRequest | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceNewestReturnsTheRepositoryResult | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceDecideAcceptsAMatchingVersionAbove127 | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceOnRenamedWithoutARequestDoesNothing | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationServiceRequestReportsEveryErrorWhenThereIsNoCompany | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationServiceTests.java | Passed |
| profile/company | verificationSummaryCopiesTheRequest | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationSummaryTests.java | Passed |
| profile/company | verificationStatusHasThreeValuesAndRejectsUnknownNames | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationStatusTests.java | Passed |
| profile/company | verificationResponseCopiesTheRequest | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationResponseTests.java | Passed |
| profile/company | verificationRequestDecideRecordsTheReview | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationRequestTests.java | Passed |
| profile/company | verificationRequestRenamedToChangesOnlyTheCompanyName | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationRequestTests.java | Passed |
| profile/company | verificationRequestStartsPendingAndUndecided | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationRequestTests.java | Passed |
| profile/company | verificationRepositoryIsAJpaRepositoryWithOrderedQueries | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationRepositoryTests.java | Passed |
| profile/company | verificationInputKeepsTheRawValues | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationInputTests.java | Passed |
| profile/company | verificationDetailHoldsCompanyInfoAndHistory | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationDetailTests.java | Passed |
| profile/company | verificationDecisionHoldsItsValuesAndOffersTwoOutcomes | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$VerificationDecisionTests.java | Passed |
| profile/company | companyServiceGetIncludesTheNewestVerification | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyServiceTests.java | Passed |
| profile/company | companyServiceSaveWithANewNameOpensARenameReview | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyServiceTests.java | Passed |
| profile/company | companyServiceSaveRetriesAsAnUpdateAfterAConcurrentFirstSave | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyServiceTests.java | Passed |
| profile/company | companyServiceSaveGivesUpWhenTheRetryAlsoFails | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyServiceTests.java | Passed |
| profile/company | companyServiceFindByRecruiterReturnsTheRepositoryResult | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyServiceTests.java | Passed |
| profile/company | companyServiceFirstSaveCreatesTheCompanyWithoutARenameReview | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyServiceTests.java | Passed |
| profile/company | companyServiceGetWithoutACompanyReturnsEmpty | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyServiceTests.java | Passed |
| profile/company | companyServiceSaveWithTheSameNameDoesNotOpenAReview | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyServiceTests.java | Passed |
| profile/company | companyResponseWithoutARequestHasNoStatusOrNote | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyResponseTests.java | Passed |
| profile/company | companyResponseEmptyHasNullFieldsAndIsIncomplete | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyResponseTests.java | Passed |
| profile/company | companyResponseHidesTheNoteOfAVerifiedRequest | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyResponseTests.java | Passed |
| profile/company | companyResponseShowsTheNoteOfARejectedRequest | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyResponseTests.java | Passed |
| profile/company | companyRequestKeepsNullsAsNull | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyRequestTests.java | Passed |
| profile/company | companyRequestRemovesPhoneSeparators | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyRequestTests.java | Passed |
| profile/company | companyRequestTrimsTextFields | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyRequestTests.java | Passed |
| profile/company | companyRequestTurnsBlankOptionalFieldsIntoNullButKeepsBlankRequiredOnesEmpty | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyRequestTests.java | Passed |
| profile/company | companyRepositoryIsAJpaRepositoryWithALookupByRecruiter | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyRepositoryTests.java | Passed |
| profile/company | companyControllerRequestVerificationAnswersCreated | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyControllerTests.java | Passed |
| profile/company | companyControllerGetReturnsTheCallersCompany | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyControllerTests.java | Passed |
| profile/company | companyControllerRequestVerificationDelegatesForTheCaller | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyControllerTests.java | Passed |
| profile/company | companyControllerPutSavesForTheCaller | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyControllerTests.java | Passed |
| profile/company | companyControllerRequestVerificationPropagatesAConflict | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyControllerTests.java | Passed |
| profile/company | companyEmailLengthBoundaryIs254 | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyNewInstanceHasIdAndOwnerButNoProfile | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsIncompleteWhenARequiredTextIsMissing(String)[1] | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsIncompleteWhenARequiredTextIsMissing(String)[2] | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsIncompleteWhenARequiredTextIsMissing(String)[3] | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsIncompleteWithAnInvalidEmail(String)[1] | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsIncompleteWithAnInvalidEmail(String)[2] | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsIncompleteWithAnInvalidEmail(String)[3] | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsIncompleteWithAnInvalidEmail(String)[4] | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsIncompleteWithAnInvalidEmail(String)[5] | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsIncompleteWithAnInvalidEmail(String)[6] | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyUpdateStoresEveryField | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyIsCompleteWithoutOptionalFields | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
| profile/company | companyMarkVerifiedSetsAndClearsTheBadge | backend/src/test/java/com/partuni/company/CompanyGeneratedTest$CompanyTests.java | Passed |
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
| profile/company | StudentProfileRepository_isAJpaRepository | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$DataTypeTests.java | Passed |
| profile/company | PortfolioLinkDto_keepsItsValuesAndAllowsNull | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$DataTypeTests.java | Passed |
| profile/company | StudentProfileResponse_comparesByValue | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$DataTypeTests.java | Passed |
| profile/company | StudentProfileInput_keepsItsValuesAndAllowsNullLinks | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$DataTypeTests.java | Passed |
| profile/company | StudentProfile_replaceOverwritesEveryFieldIncludingWithNull | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$StudentProfileTests.java | Passed |
| profile/company | StudentProfile_constructorSetsOnlyTheIdNameAndEmail | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$StudentProfileTests.java | Passed |
| profile/company | StudentProfile_settersChangeTheNameAndEmailWithoutValidation | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$StudentProfileTests.java | Passed |
| profile/company | StudentProfile_noArgumentConstructorLeavesTheProfileEmpty | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$StudentProfileTests.java | Passed |
| profile/company | ProfileController_getReturnsTheCallersProfile | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileControllerTests.java | Passed |
| profile/company | ProfileController_getFailsWithoutAnAuthenticatedUser | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileControllerTests.java | Passed |
| profile/company | ProfileController_replacePassesTheBodyToTheService | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileControllerTests.java | Passed |
| profile/company | ProfileController_replaceTurnsAMissingBodyIntoAnEmptyInput | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileControllerTests.java | Passed |
| profile/company | ProfileController_replaceLetsValidationErrorsThrough | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileControllerTests.java | Passed |
| profile/company | ProfileService_replaceCreatesTheProfileWhenNoneExists | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceTrimsAndSavesEveryField | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceRejectsAHostWithAnUnderscore | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_getCreatesAnEmptyProfileWhenNoneExists | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceRejectsUrlsThatAreNotHttpLinksWithAHost | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceRequiresLabelAndUrlForNullOrBlankLinks | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_portfolioLinksPropagatesADatabaseFailure | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceAcceptsAnInternationalPhone | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_portfolioLinksMapsEachRowToALink | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceRejectsElevenLinksAndDoesNotValidateTheEleventh | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceRejectsAPhoneMadeOnlyOfSeparators | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceReportsInvalidEmailAndPhone | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceRejectsMissingRequiredFieldsAndSavesNothing | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceSavesLinksInOrderAfterDeletingTheOldOnes | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_getReturnsTheStoredProfileWithItsLinks | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceAcceptsValuesAtTheMaximumLengths | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_replaceRejectsValuesOneOverTheMaximumLengths | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | ProfileService_toResponseIsIncompleteWithoutANameOrAValidEmail | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest$ProfileServiceTests.java | Passed |
| profile/company | savesTheProfileAndEveryLink | backend/src/test/java/com/partuni/profile/ProfileValidationTest.java | Passed |
| profile/company | createsAnEmptyProfileOnFirstReadAndListsLinks | backend/src/test/java/com/partuni/profile/ProfileValidationTest.java | Passed |
| profile/company | rejectsBadPortfolioLinks | backend/src/test/java/com/partuni/profile/ProfileValidationTest.java | Passed |
| profile/company | rejectsMissingAndMalformedValues | backend/src/test/java/com/partuni/profile/ProfileValidationTest.java | Passed |
| cv | CVControllerUploadPropagatesAReadFailure | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVControllerTests.java | Passed |
| cv | CVControllerDownloadReturnsAPdfAttachment | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVControllerTests.java | Passed |
| cv | CVControllerDeleteArchivesTheCv | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVControllerTests.java | Passed |
| cv | CVControllerDeletePropagatesNotFound | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVControllerTests.java | Passed |
| cv | CVControllerUploadPassesTheBytesAndNames | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVControllerTests.java | Passed |
| cv | CVControllerListUsesTheCallersAccount | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVControllerTests.java | Passed |
| cv | CVControllerRenamePassesTheNewName | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVControllerTests.java | Passed |
| cv | PdfValidatorRejectsAFileOneByteOverTheLimit | backend/src/test/java/com/partuni/cv/CvGeneratedTest$PdfValidatorTests.java | Passed |
| cv | PdfValidatorRejectsContentWithoutThePdfHeader | backend/src/test/java/com/partuni/cv/CvGeneratedTest$PdfValidatorTests.java | Passed |
| cv | PdfValidatorAcceptsAReadablePdfAndClosesIt | backend/src/test/java/com/partuni/cv/CvGeneratedTest$PdfValidatorTests.java | Passed |
| cv | PdfValidatorRejectsNullAndEmptyFiles | backend/src/test/java/com/partuni/cv/CvGeneratedTest$PdfValidatorTests.java | Passed |
| cv | PdfValidatorReportsAParseErrorAsNotReadable | backend/src/test/java/com/partuni/cv/CvGeneratedTest$PdfValidatorTests.java | Passed |
| cv | PdfValidatorRejectsADocumentWithoutPages | backend/src/test/java/com/partuni/cv/CvGeneratedTest$PdfValidatorTests.java | Passed |
| cv | PdfValidatorReportsAPasswordErrorAsPasswordProtected | backend/src/test/java/com/partuni/cv/CvGeneratedTest$PdfValidatorTests.java | Passed |
| cv | PdfValidatorAcceptsAFileExactlyAtTheLimit | backend/src/test/java/com/partuni/cv/CvGeneratedTest$PdfValidatorTests.java | Passed |
| cv | PdfValidatorRejectsAnEncryptedDocument | backend/src/test/java/com/partuni/cv/CvGeneratedTest$PdfValidatorTests.java | Passed |
| cv | CVServiceRequireUsableOwnedCvRejectsARemovedCv | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceBaseNameDropsUnixAndWindowsPaths | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceArchiveOfAMissingCvIsNotFound | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceBaseNameKeepsTheTailOfALongName | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceUploadRejectsADisplayNameOf256Characters | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceRenameAllows255CharactersButNot256 | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceListMapsTheRepositoryResultInOrder | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceDownloadFailsWhenTheStoredFileIsMissing | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceUploadFallsBackToCvWhenNothingIsLeftOfTheFilename | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceUploadWithoutDisplayNameUsesTheFilenameWithoutPdf | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceDownloadOfAnArchivedCvIsNotFound | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceUploadValidatesThenSavesThenStores | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceListIsEmptyWhenThereAreNoCvs | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceRequireUsableOwnedCvIsNotFoundForAnUnownedCv | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceRenameTrimsAndAppliesTheName | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceRenameOfAnArchivedCvIsNotFound | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceBaseNameDefaultsWhenThereIsNoName | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceArchiveSetsTheClockTime | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceBaseNameDoesNotSplitASurrogatePair | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceUploadStoresNothingWhenValidationFails | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceRenameRejectsAMissingOrBlankName | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceDownloadReturnsTheOriginalFilenameAndBytes | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceUploadAcceptsADisplayNameOf255Characters | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVServiceRequireUsableOwnedCvReturnsAnActiveCv | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVServiceTests.java | Passed |
| cv | CVResponseFromCopiesTheVisibleFields | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVResponseTests.java | Passed |
| cv | CVVersionRenameChangesOnlyTheDisplayName | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVVersionTests.java | Passed |
| cv | CVVersionNoArgumentConstructorLeavesTheFieldsEmpty | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVVersionTests.java | Passed |
| cv | CVVersionArchiveRecordsTheTime | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVVersionTests.java | Passed |
| cv | CVVersionConstructorSetsTheFieldsAndTheStorageKey | backend/src/test/java/com/partuni/cv/CvGeneratedTest$CVVersionTests.java | Passed |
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
| job | JobModerations_declaresAHideReasonMap | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$InterfaceTests.java | Passed |
| job | JobRepository_ownedJobQueriesFilterByRecruiterNewestFirst | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$InterfaceTests.java | Passed |
| job | JobApplications_declaresAnOptionalLookupAndACountMap | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$InterfaceTests.java | Passed |
| job | Visibility_isVisibleOrHidden | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$ValueTypeTests.java | Passed |
| job | JobAvailability_hasTheFourOutcomes | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$ValueTypeTests.java | Passed |
| job | WorkArrangement_hasTheThreeArrangements | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$ValueTypeTests.java | Passed |
| job | JobInput_declaresItsSizeAndSalaryLimits | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$ValueTypeTests.java | Passed |
| job | PayPeriod_isHourOrMonth | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$ValueTypeTests.java | Passed |
| job | JobStatus_hasTheThreeStates | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$ValueTypeTests.java | Passed |
| job | EmploymentType_hasTheThreeTypes | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$ValueTypeTests.java | Passed |
| job | JobSpecifications_aSingleSalaryBoundAddsOnlyThatComparisonForTheAskedPeriod | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSpecificationsTests.java | Passed |
| job | JobSpecifications_cityAndEachSkillAreComparedIgnoringCase | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSpecificationsTests.java | Passed |
| job | JobSpecifications_bothSalaryBoundsRequireAnOverlapAndDefaultToMonthly | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSpecificationsTests.java | Passed |
| job | JobSpecifications_withoutFiltersOnlyMatchesOpenJobs | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSpecificationsTests.java | Passed |
| job | JobSpecifications_keywordIsMatchedLiterallyInTitleCompanyAndDescription | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSpecificationsTests.java | Passed |
| job | JobSpecifications_slotFilterRequiresSlotsAndNoneOutsideTheSelection | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSpecificationsTests.java | Passed |
| job | JobSearchCriteria_rejectsUnknownPayPeriodAndSlot | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSearchCriteriaTests.java | Passed |
| job | JobSearchCriteria_parsesAndNormalisesEveryParameter | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSearchCriteriaTests.java | Passed |
| job | JobSearchCriteria_blankValuesMeanNoFilter | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSearchCriteriaTests.java | Passed |
| job | JobSearchCriteria_rejectsBadSalaryBounds | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobSearchCriteriaTests.java | Passed |
| job | WorkSlot_parseAllDropsBlanksAndDuplicatesAndSorts | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$WorkSlotTests.java | Passed |
| job | WorkSlot_compareToOrdersByDayThenPeriod | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$WorkSlotTests.java | Passed |
| job | WorkSlot_parseReadsDayAndPeriodIgnoringOuterSpaces | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$WorkSlotTests.java | Passed |
| job | WorkSlot_parseRejectsMalformedValues | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$WorkSlotTests.java | Passed |
| job | SalaryText_isNullWithoutAnySalary | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$SalaryTextTests.java | Passed |
| job | SalaryText_formatsEqualBoundsRangesZeroAndAMissingPeriod | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$SalaryTextTests.java | Passed |
| job | SalaryText_formatsOneSidedRanges | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$SalaryTextTests.java | Passed |
| job | JobDetail_fromCopiesTheJobAndComputesSalaryAndOpenness | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobDetailTests.java | Passed |
| job | JobDetail_fromReportsVerifiedCompanyAndInactiveOwner | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobDetailTests.java | Passed |
| job | JobAccess_availabilitiesRejectsTheSameJobTwice | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_getJobReturnsAnyNonDraft | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_availabilitiesOfNothingIsEmpty | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_getJobHidesDraftsAndUnknownIds | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_isOwnerActiveIsFalseForSuspendedOrMissingAccounts | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_getJobAnyStateReturnsDraftsAndRejectsUnknownIds | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_availabilitiesResolvesEveryOwner | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_requireOwnedChecksExistenceThenOwnership | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_getAllAnyStateMapsJobsById | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_availabilityDistinguishesOpenClosedExpiredAndUnavailable | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobAccess_isOpenCombinesTheJobAndItsOwner | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobAccessTests.java | Passed |
| job | JobPosting_validateForPublishRejectsNegativeSalaries | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_applyClearsBlankFieldsButKeepsPayPeriodAndSlotsWhenMissing | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_isExpiredFromTheDeadlineOnAndNeverWithoutOne | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_applyWithAnEmptySlotListClearsTheSlots | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_hideAndRestoreOnlyChangeVisibility | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_publishMovesADraftToPublishedAndStampsTheTime | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_requirePublishableNamesTheProblems | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_validateForPublishListsEveryMissingFieldInOrder | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_validateForPublishReportsMinAboveMaxOnSalaryMin | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_applyWithAnUnknownSlotChangesNothing | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_reopenNeedsAFutureDeadlineAtMinutePrecision | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_aDraftIsDeletableAndAPublishedJobCanBeClosed | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_salaryOrderAllowsEqualOrMissingBoundsAndRejectsMinAboveMax | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_acceptsApplicationsOnlyWhenPublishedOwnedByAnActiveAccountAndBeforeTheDeadline | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_applyTrimsTextCleansSkillsSortsSlotsAndCutsTheDeadlineToTheMinute | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_publishFailureLeavesTheDraft | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_validateForPublishRequiresADeadlineStrictlyAfterNow | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_createDraftStartsAsAVisibleDraftPaidMonthly | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_skillsCannotBeChangedThroughTheGetter | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_validateForPublishAcceptsACompleteDraft | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
| job | JobPosting_publishCloseAndDeleteRejectTheWrongState | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest$JobPostingTests.java | Passed |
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
| job | ReopenRequestKeepsTheDeadline | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ReopenRequestTests.java | Passed |
| job | ReopenRequestMarksTheDeadlineAsRequired | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ReopenRequestTests.java | Passed |
| job | RecruiterJobSummaryWithoutADeadlineIsNotExpired | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$SummaryTests.java | Passed |
| job | RecruiterJobSummaryIsExpiredAtTheDeadlineButNotBefore | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$SummaryTests.java | Passed |
| job | RecruiterJobSummaryCopiesTheJobFields | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$SummaryTests.java | Passed |
| job | RecruiterJobControllerDeletePropagatesServiceErrors | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobControllerCloseReturnsTheServiceResult | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobControllerUpdateReturnsTheServiceResult | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobControllerDeclaresCreatedAndNoContentStatuses | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobControllerCreateReturnsTheServiceResult | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobControllerDeleteCallsTheService | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobControllerGetReturnsTheServiceResult | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobControllerReopenPassesTheRequestedDeadline | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobControllerListsForTheSignedInAccount | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobControllerPublishReturnsTheServiceResult | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ControllerTests.java | Passed |
| job | RecruiterJobServiceUpdateLetsAClosedJobKeepAPastDeadline | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceReopensWithADeadlineOneMinuteAhead | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceClosesAPublishedJob | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceUpdatesAPublishedJobThatStaysPublishable | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceReopenRejectsAMissingDeadline | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceUpdateRejectsAPublishedJobOfAnIncompleteCompany | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceUpdateRejectsWrongSalaryOrder | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceUpdatePropagatesForbidden | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceCreatesAndSavesADraft | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceReturnsTheOwnedJobDetail | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceListsNothingForARecruiterWithoutJobs | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceDeletePropagatesNotFound | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceCloseRejectsADraft | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceUpdateRejectsADeadlineOfNowOnAPublishedJob | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceListsAllJobsWithCountsAndHideReasons | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceReopenRejectsAPublishedJob | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceCreateRequiresACompanyProfile | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceDeletesADraft | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceUpdateLetsAClosedJobDropItsDeadline | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceListsOnlyTheRequestedState | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServicePublishRejectsAPublishedJob | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceCreateRejectsAMinimumSalaryAboveTheMaximum | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceDeleteRejectsAPublishedJob | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServicePublishesADraft | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceReopenRejectsADeadlineWithinTheCurrentMinute | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceUpdateStillValidatesOtherFieldsOfAClosedJob | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServicePublishRejectsAnIncompleteCompany | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceGetPropagatesNotFound | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | RecruiterJobServiceUpdatesADraftThatIsIncomplete | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest$ServiceTests.java | Passed |
| job | draftCanBePublishedClosedUpdatedAndReopenedWithoutChangingFirstPublicationTime | backend/src/test/java/com/partuni/job/recruiter/RecruiterJobServiceTest.java | Passed |
| job | ownerCanReadAndDeleteADraftButAnotherRecruiterCannot | backend/src/test/java/com/partuni/job/recruiter/RecruiterJobServiceTest.java | Passed |
| job | createRequiresAnExistingCompanyAndLeavesTheRepositoryUnchangedOnFailure | backend/src/test/java/com/partuni/job/recruiter/RecruiterJobServiceTest.java | Passed |
| job | ownerListUsesTheApplicationCountPerJob | backend/src/test/java/com/partuni/job/recruiter/RecruiterJobServiceTest.java | Passed |
| job | jobControllerDetailPropagatesNotFound | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | jobControllerSearchReturnsWhatTheServiceFinds | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | jobControllerDetailFailsWithoutAPrincipal | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | jobControllerDetailReadsTheJobForTheSignedInAccount | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | jobControllerSearchRejectsAnUnknownPayPeriod | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | jobControllerSearchWithoutParametersAsksForTheFullUnfilteredList | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | jobControllerSearchNormalisesTheFiltersAndPassesThePage | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | jobControllerSearchAcceptsTheSmallestAndLargestPageSize | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | jobControllerSearchRejectsInvalidSalaryFilters | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | jobControllerSearchRejectsPageAndSizeOutOfRange | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobControllerTests.java | Passed |
| job | studentJobServiceSearchReturnsAnEmptyListWhenNothingMatches | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | studentJobServicePassesAnInactiveOwnerToTheAvailabilityCheck | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | studentJobServiceShowsAHiddenJobToAStudentWhoApplied | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | studentJobServiceReturnsAnOpenJobTheStudentHasNotAppliedTo | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | studentJobServiceHidesAHiddenJobFromAStudentWhoDidNotApply | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | studentJobServiceDoesNotLookUpApplicationsForAMissingOrDraftJob | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | studentJobServiceSearchWithoutAPageReturnsAllMatchesInRepositoryOrder | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | studentJobServiceReturnsAClosedJobWithApplyDisabled | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | studentJobServiceSearchWithAPageKeepsPageAndSizeButForcesNewestFirst | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | studentJobServiceSearchPropagatesRepositoryFailures | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$StudentJobServiceTests.java | Passed |
| job | jobSummaryHasNoSalaryTextWhenBothBoundsAreMissing | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobSummaryTests.java | Passed |
| job | jobSummaryKeepsAnUnmodifiableCopyOfTheSkills | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobSummaryTests.java | Passed |
| job | jobSummaryFailsForAPostingWithoutACompany | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobSummaryTests.java | Passed |
| job | jobSummaryFormatsAMaximumOnly | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobSummaryTests.java | Passed |
| job | jobSummaryFormatsEqualZeroBoundsAsOneAmount | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobSummaryTests.java | Passed |
| job | jobSummaryMapsEveryFieldOfThePosting | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobSummaryTests.java | Passed |
| job | jobSummaryFormatsAnHourlyMinimumOnly | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest$JobSummaryTests.java | Passed |
| job | studentsCannotViewDrafts | backend/src/test/java/com/partuni/job/student/StudentJobServiceTest.java | Passed |
| job | searchUsesDeterministicNewestFirstOrdering | backend/src/test/java/com/partuni/job/student/StudentJobServiceTest.java | Passed |
| job | returnsAnExistingApplicationAndEvaluatesJobAvailability(boolean)[1] | backend/src/test/java/com/partuni/job/student/StudentJobServiceTest.java | Passed |
| job | returnsAnExistingApplicationAndEvaluatesJobAvailability(boolean)[2] | backend/src/test/java/com/partuni/job/student/StudentJobServiceTest.java | Passed |

## Test generator agents

`tests/agents/unit_agent.py` generates, runs and reports the unit tests of one source folder. Its test cases are included in the backend and mobile results of this report.

| Component folder | Source files | Cases passed | Test script | Result |
| --- | --- | --- | --- | --- |
| admin | 17 | 80/80 | backend/src/test/java/com/partuni/admin/AdminGeneratedTest.java | Passed |
| application/domain | 11 | 52/52 | backend/src/test/java/com/partuni/application/domain/ApplicationDomainGeneratedTest.java | Passed |
| application/recruiter | 5 | 46/46 | backend/src/test/java/com/partuni/application/recruiter/ApplicationRecruiterGeneratedTest.java | Passed |
| application/student | 7 | 45/45 | backend/src/test/java/com/partuni/application/student/ApplicationStudentGeneratedTest.java | Passed |
| auth | 10 | 49/49 | backend/src/test/java/com/partuni/auth/AuthGeneratedTest.java | Passed |
| common | 17 | 94/94 | backend/src/test/java/com/partuni/common/CommonGeneratedTest.java | Passed |
| company | 15 | 78/78 | backend/src/test/java/com/partuni/company/CompanyGeneratedTest.java | Passed |
| cv | 8 | 45/45 | backend/src/test/java/com/partuni/cv/CvGeneratedTest.java | Passed |
| features/admin/logic | 9 | 43/43 | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| features/admin/screens | 6 | 61/61 | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| features/applicants | 7 | 53/53 | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| features/applications | 8 | 58/58 | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| features/auth | 11 | 63/63 | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| features/company | 5 | 57/57 | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| features/cvs | 6 | 82/82 | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| features/jobs | 7 | 53/53 | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| features/postings | 9 | 70/70 | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| features/profile | 4 | 35/35 | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| job/domain | 17 | 61/61 | backend/src/test/java/com/partuni/job/domain/JobDomainGeneratedTest.java | Passed |
| job/recruiter | 4 | 44/44 | backend/src/test/java/com/partuni/job/recruiter/JobRecruiterGeneratedTest.java | Passed |
| job/student | 3 | 27/27 | backend/src/test/java/com/partuni/job/student/JobStudentGeneratedTest.java | Passed |
| profile | 7 | 31/31 | backend/src/test/java/com/partuni/profile/ProfileGeneratedTest.java | Passed |
| shared/api | 1 | 59/59 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| shared/components | 11 | 73/73 | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| shared/lib | 8 | 121/121 | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |

## Mobile unit results

| Test case | Script | Result |
| --- | --- | --- |
| JobListScreen JobListScreen shows each job with badges and the Vietnam posting date | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobListScreen JobListScreen falls back to the raw state when it has no label | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobListScreen JobListScreen opens the job when a row is pressed | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobListScreen JobListScreen wires the search field, button and visibility filter | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobListScreen JobListScreen shows the empty message for no results | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobListScreen JobListScreen shows loading and hides old results | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobListScreen JobListScreen shows an error with retry and no list | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen shows only the spinner on first load | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen keeps the job visible during a reload | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen with no job and error Not found shows a retry | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen with no job and error null shows a retry | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen shows the details and empty history | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen shows placeholders for missing values | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen lists history entries | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen shows success, action error and load error over the job | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen opens the sheet from the hide button | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen hide sheet takes a category and note, sends and closes | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen restore sheet takes a reason | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| JobModerationScreen JobModerationScreen locks the sheet while busy | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen shows the spinner on first load | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen with no user and error Forbidden shows a retry | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen with no user and error null shows a retry | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen shows an active account and can open the suspend sheet | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen does not let an admin suspend their own account | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen shows history, role fallback and missing name | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen suspend sheet edits the reason, sends true and closes | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen shows the reason error in place of the hint | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen reactivates a suspended account | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen shows banners and retries a failed reload | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserDetailsScreen UserDetailsScreen locks the sheet while busy | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserListScreen UserListScreen shows account rows and opens one | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserListScreen UserListScreen falls back to raw role and state values | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserListScreen UserListScreen wires search and both filters | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserListScreen UserListScreen button adminUsers.jobsButton navigates to /(admin)/jobs | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserListScreen UserListScreen button adminUsers.verificationsButton navigates to /(admin)/verifications | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserListScreen UserListScreen puts the sign out button in the header | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserListScreen UserListScreen shows the empty message | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserListScreen UserListScreen shows loading and hides old results | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| UserListScreen UserListScreen shows an error with retry and no list | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen shows the spinner on first load | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen with no request and error Not found shows a retry | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen with no request and error null shows a retry | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen shows a pending request with its profile and actions | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen shows placeholders for an empty profile | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen has no decision buttons for status VERIFIED | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen has no decision buttons for status REJECTED | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen has no decision buttons for status UNKNOWN | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen dates history by review time, else submission time | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen sheet for VERIFIED edits, sends and closes | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen sheet for REJECTED edits, sends and closes | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen shows the note error and banners | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationDetailsScreen VerificationDetailsScreen locks the sheet while busy | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationListScreen VerificationListScreen shows a PENDING row | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationListScreen VerificationListScreen shows a VERIFIED row | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationListScreen VerificationListScreen shows a REJECTED row | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationListScreen VerificationListScreen shows a UNKNOWN row | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationListScreen VerificationListScreen opens a request | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationListScreen VerificationListScreen selects and changes the status filter | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationListScreen VerificationListScreen shows the empty message | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationListScreen VerificationListScreen shows loading and hides old results | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| VerificationListScreen VerificationListScreen shows an error with retry and no list | mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx | Passed |
| api api listApplicants without status or page sends no size and encodes the job id | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| api api listApplicants sends the page size for page 0 and the status | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| api api getApplicant requests the encoded application | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| api api decide posts the decision body | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| api api applicantCvPath builds an encoded path | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| api api getApplicant passes on a request error | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| contact contact MAX_DECISION_MESSAGE is 500 | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| contact contact mailtoUrl encodes the address and subject but keeps @ | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| contact contact mailtoUrl uses a default subject only for a null title | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| contact contact telUrl prefixes the phone without cleaning it | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails loads the application from the route id | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails reports a load failure | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails send trims the message and shows the accepted result | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails send omits a blank message when rejecting | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails send ignores a second call while the first is pending | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails send returns to choose with the field error on 400 | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails send has no message error for a 400 without that field | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails send reloads the application on 409 | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails send shows other errors on the details step | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails openCv opens the PDF path with the file name | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails openCv shows a failure and allows a retry | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails openCv ignores a double tap | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails openLink opens a web link regardless of scheme case | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails openLink blocks a non-web link when web only | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantDetails useApplicantDetails openLink reports a link that cannot be opened | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantsList useApplicantsList loads the first page of all statuses | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantsList useApplicantsList choose reloads with the chosen status | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantsList useApplicantsList loadMore appends the next page without duplicates | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantsList useApplicantsList marks a 403 as forbidden and clears it after a good reload | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantsList useApplicantsList does not mark other errors as forbidden | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| useApplicantsList useApplicantsList requests the text undefined when the job id is missing | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows a spinner during the first load | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows a load error and retries | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows a fallback message for an empty response | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows the submitted information | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen uses fallbacks and hides actions for a decided application without contacts | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen email and call buttons open their links | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen opens web portfolio links and refuses others | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen opens the CV and shows a failure | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen choose step requires a choice and can be cancelled | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen confirm step summarises a rejection and can go back | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen confirms an acceptance with a message | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen disables the confirm step while sending | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows the field error on the choose step | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen keeps old data with Retry when the reload after a 409 fails | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantsListScreen ApplicantsListScreen shows loading text and the job title | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantsListScreen ApplicantsListScreen lists applicants and opens one | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantsListScreen ApplicantsListScreen shows a different empty text after filtering | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantsListScreen ApplicantsListScreen retries after an error | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantsListScreen ApplicantsListScreen hides Retry for a forbidden job | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| ApplicantsListScreen ApplicantsListScreen keeps the rows when Load more fails, then loads the rest | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| types types module exports no runtime values | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
| types types DecisionRequest allows the message to be omitted | mobile/src/__tests__/generated/features-applicants.generated.test.tsx | Passed |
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
| api api listCvs returns the server list | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| api api uploadCv posts the file and the trimmed name | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| api api uploadCv omits a blank name (undefined) and defaults the type | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| api api uploadCv omits a blank name ("") and defaults the type | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| api api uploadCv omits a blank name ("   ") and defaults the type | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| api api renameCv patches an encoded id | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| api api deleteCv resolves with nothing | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| api api deleteCv passes on a failure | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| api api cvDownloadPath encodes the id | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList loads the list | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList pick selects a PDF and suggests a name | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList pick falls back to cv.pdf when the asset has no name | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList pick accepts a .pdf name with another MIME type | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList pick rejects {"mimeType": "image/png", "name": "a.png"} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList pick rejects {"name": "a.pdf", "size": 10485761} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList pick ignores an empty result {"assets": null, "canceled": true} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList pick ignores an empty result {"assets": [Array], "canceled": false} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList pick ignores an empty result {"canceled": false} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList pick reports a picker failure | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList upload does nothing without a file | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList upload clears the selection and reloads | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList upload keeps the selection and shows field errors | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList openCv ignores a double tap while opening | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList openCv shows a failure and allows another try | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList saveName does nothing when no CV is being renamed | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList saveName rejects a blank name | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList saveName sends the trimmed name and reloads | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList saveName ignores a second call once saving is rendered | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList saveName handles [ApiError: Invalid data.] | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList saveName handles [ApiError: Server error.] | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList saveName handles [ApiError: Not found.] | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList confirmDelete asks first and removes on confirm | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList remove failure [ApiError: Not found.] | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useCvList useCvList remove failure [ApiError: In use.] | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv capture adds and retakes pages | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv move and remove rearrange pages | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv capture ignores a result without a picture {"canceled": true} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv capture ignores a result without a picture {"assets": [Array], "canceled": false} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv capture ignores a result without a picture {"assets": [Array], "canceled": false} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv capture explains a denied permission and leaves | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv capture reports a camera failure | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv capture stops at the page limit but still allows a retake | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv upload does nothing without pages | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv upload prints A4, uploads and goes back with file info {"exists": true, "size": 100} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv upload prints A4, uploads and goes back with file info {"exists": false} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv upload prints A4, uploads and goes back with file info {"exists": true} | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv upload failure keeps the pages | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| useScanCv useScanCv upload blocks a double send and the camera while busy | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan movePage moves a page without changing the input | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan movePage returns the same list for -1 to 0 | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan movePage returns the same list for 0 to 3 | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan movePage returns the same list for 1 to 1 | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan movePage returns the same list for 0.5 to 1 | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan removePage removes first and last | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan removePage returns the same list for index -1 | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan removePage returns the same list for index 3 | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan removePage returns the same list for index 1.5 | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan pagesHtml breaks before every page after the first | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan scanName trims the typed name | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan scanName defaults to the UTC date | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan uploadScan accepts exactly 10 MB | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan uploadScan refuses more than 10 MB | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan uploadScan uploads when the size is unknown | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan uploadScan returns a print failure instead of throwing | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| scan scan uploadScan returns the server file error | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen lists CVs with size and date | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen shows the empty state | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen shows a load error and retries | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen opens the scan screen | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen picks and uploads a file | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen shows a file error | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen disables Open while a CV is opening | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen renames a CV in the sheet | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen closes the rename sheet with Cancel | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| CvListScreen CvListScreen removes a CV after confirmation | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| ScanCvScreen ScanCvScreen starts without pages or upload button | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| ScanCvScreen ScanCvScreen shows, moves and removes pages | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| ScanCvScreen ScanCvScreen retakes a page | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| ScanCvScreen ScanCvScreen notes the page limit | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| ScanCvScreen ScanCvScreen disables controls while uploading | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| ScanCvScreen ScanCvScreen shows a separate file error | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| ScanCvScreen ScanCvScreen does not repeat a file error equal to the message | mobile/src/__tests__/generated/features-cvs.generated.test.tsx | Passed |
| @/features/jobs/api api searchJobs sends every criterion with the page and page size | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/api api searchJobs without a page leaves page and size undefined | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/api api searchJobs passes on a server error | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/api api getJob encodes the id | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/api api getJob passes on a 404 | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/api api getJob throws for an id that cannot be encoded | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/filterForm filterForm has empty monthly defaults | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/filterForm filterForm returns nothing for blank input | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/filterForm filterForm builds trimmed params and chips | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/filterForm filterForm accepts zero and equal bounds | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/filterForm filterForm sends the hourly period only with a salary bound | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/filterForm filterForm rejects decimal and negative amounts | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/filterForm filterForm rejects a minimum one above the maximum | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobDetails useJobDetails loads the job named in the route | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobDetails useJobDetails reports the server message | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobDetails useJobDetails requests the text 'undefined' when the route has no id | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobsList useJobsList loads the first page without criteria | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobsList useJobsList searches with the trimmed keyword | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobsList useJobsList applies the draft only on Apply | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobsList useJobsList discards an unapplied draft when the sheet is reopened | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobsList useJobsList keeps the sheet open on invalid input | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobsList useJobsList clears filters but keeps the keyword | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/hooks/useJobsList useJobsList appends the next page without repeating rows | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen shows a spinner during the first load | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen shows the error and retries | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen shows a fallback message for an empty response | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen shows the details and opens the apply screen | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen handles missing optional values | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen links to an existing application even when closed | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen disables Apply for a closed job | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen disables Apply for a hidden job | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen disables Apply for a expired job | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen disables Apply for a other job | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen treats a deadline equal to now as expired | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen is not expired one millisecond before the deadline | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen trusts the server flag over a passed deadline | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows the loading state and disables search and clear | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows the empty message | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows a job card and opens it | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows fallbacks for a job with missing values | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows a load error instead of the empty message and retries | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen searches when the keyword is submitted | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen searches when Search is pressed | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen applies filters and shows chips | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows a filter error and closes the sheet from the backdrop | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen clears all filters | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen loads more jobs | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen keeps the rows when loading more fails | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen opens My CVs from the header | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen signs out after confirmation even if sign-out fails | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/types types module has no runtime exports | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/types types JobSearchParams allows every field to be omitted | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| @/features/jobs/types types JobSearchParams rejects an unknown pay period at type level | mobile/src/__tests__/generated/features-jobs.generated.test.tsx | Passed |
| api api getCompany requests the recruiter company | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| api api saveCompany sends a PUT with the body | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| api api requestVerification sends a POST with the body | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| api api passes request failures to the caller | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile fills the form from the first load | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile turns null and omitted fields into empty values | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile stays unfilled after a failed load and fills after reload | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile keeps edits and the old verification status on reload | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile requires name, description, city and email | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile rejects the email bad | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile rejects the email a@b | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile rejects the email a b@c.vn | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile rejects the phone 090123456 | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile rejects the phone 09012345678 | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile rejects the phone 1901234567 | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile rejects the phone +8490123456 | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile rejects the phone abc | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile saves trimmed values and fills from the response | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile sends null for a blank phone and industry | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile reports saving while the request is open | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile shows the server message and field errors when saving fails | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile uses a general message for a thrown non-error | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile clears the success message when the next save is invalid | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile prefills the business name once | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile validates the verification form and clears errors on reopen | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile submits trimmed verification details | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| useCompanyProfile useCompanyProfile keeps the sheet open when verification fails | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows loading before the first answer | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows a load error and retries | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen hides a reload error once the form is filled | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows a complete, unverified profile | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen explains an incomplete profile and hides the request button | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows the pending state | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows the verified state | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows the rejection note and allows another request | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen omits an empty rejection note | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen saves edited values | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows local field errors | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows server errors from saving | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen disables Save while saving | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen sends a verification request from the sheet | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen closes the sheet with Cancel and with the backdrop | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen locks the sheet while the request is open | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows a general verification error in the sheet | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| CompanyProfileScreen CompanyProfileScreen shows field errors instead of the sheet banner | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| types types has no runtime exports | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| types types allows a response without the verification fields | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification labels every status | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification verificationErrors accepts non-blank values | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification verificationErrors reports each blank field | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification canRequestVerification(true, null) is true | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification canRequestVerification(true, undefined) is true | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification canRequestVerification(true, REJECTED) is true | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification canRequestVerification(true, PENDING) is false | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification canRequestVerification(true, VERIFIED) is false | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification canRequestVerification(false, null) is false | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| verification verification canRequestVerification(false, REJECTED) is false | mobile/src/__tests__/generated/features-company.generated.test.tsx | Passed |
| @/features/applications/api api apply reports a 201 as a new application and encodes the job id | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/api api apply reports a 200 as an existing application | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/api api apply passes a 409 through | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/api api listApplications sends the optional status and accepts an empty list | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/api api listApplications passes a 400 through | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/api api getApplication encodes the id and returns the detail | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/api api getApplication passes a 404 through | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/api api submittedCvPath encodes the id, including an empty one | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails loads the application named in the route | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails requests the text 'undefined' when the route has no id | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails exposes a load error | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails opens the CV only once on a double tap | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails shows a CV error and clears it on the next successful try | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApplicationsList useApplicationsList starts with all applications | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApplicationsList useApplicationsList reloads with the chosen filter and back to all | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApplicationsList useApplicationsList exposes a load error | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply loads the job, CVs and profile | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply exposes a failure of any of the three loads | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply requires a CV before review | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply accepts a cover note of exactly 1000 characters | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply rejects a cover note of 1001 characters | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply does not submit without a selected CV | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply sends a trimmed note and records a new application | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply omits a blank note and opens an existing application | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply submits twice when confirm is called twice before a re-render | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply marks a job as not open on 409 | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply returns to the first step for a cover note field error | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply drops the CV and reloads after a CV field error | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply drops the CV and reloads after a 404 | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/hooks/useApply useApply stays on review after a non-API error | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen shows a spinner during the first load | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen shows the error and retries | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen shows a fallback message for an empty response | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen shows the submitted snapshot | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen uses fallbacks for missing values and a closed job | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen opens the CV and shows its error | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen navigates to the job and back to the job list | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen shows the loading text | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen lists applications and opens one | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen offers browsing when there are no applications | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen filters by PENDING | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen filters by ACCEPTED | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen filters by REJECTED | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen shows an error instead of the empty state and retries | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen shows a spinner during the first load | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen shows a load error and retries | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen links to an existing application | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen blocks a job that is not accepting applications | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen disables review when the CV library is empty | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen lists CVs, validates the choice and marks the selected one | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen counts the cover note and rejects one that is too long | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen reviews the application and allows editing | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen requires a complete profile before confirming | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen disables both actions while submitting | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen shows the success view and its two exits | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen offers only going back after a 409 | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/types types module has no runtime exports | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| @/features/applications/types types ApplyRequest allows the cover note to be left out | mobile/src/__tests__/generated/features-applications.generated.test.tsx | Passed |
| api api listMyJobs requests all states or one state | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| api api getMyJob encodes the id | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| api api write calls use the expected method, path and body | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| api api deleteJob resolves with nothing | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| api api errors are passed to the caller | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| types types lists employment types and work arrangements in display order | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| jobForm jobForm toForm maps a full job | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| jobForm jobForm toForm fills defaults for missing values and keeps a zero salary | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| jobForm jobForm deadlineToSend keeps an unchanged deadline and converts a changed one | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| jobForm jobForm buildInput normalizes text, skills, money and slots | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| jobForm jobForm buildInput accepts an empty draft and equal or zero salaries | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| jobForm jobForm buildInput rejects bad dates, decimals and a reversed range | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| jobForm jobForm publishProblems reports every required field of an empty form | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| jobForm jobForm publishProblems requires the deadline to be strictly after now | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions primary action publishes when state is null | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions primary action publishes when state is DRAFT | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions primary action saves when state is PUBLISHED | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions primary action saves when state is CLOSED | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions primary action is disabled while busy | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions offers only save draft for a new job | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions offers delete for a draft | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions offers close for a published job | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions reopens a closed job and shows the deadline error | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobActions JobActions locks the reopen controls while busy | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobForm JobForm sends each text field under its own key | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobForm JobForm updates choices and slots through setForm | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobForm JobForm shows values, salary unit, length limits and errors | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobForm JobForm blocks input when disabled | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor starts a new job for params {} | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor starts a new job for params {"id":""} | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor starts a new job for params {"id":["a","b"]} | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor loads an existing job | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor reports a load error and retries | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor ignores a stale load after the id changes | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor set changes one field | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor save creates a draft, then updates the same job | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor save of a published job says changes saved | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor is busy while saving | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor save stops on format errors | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor warns of a possible duplicate when creating gets no response | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor gives no duplicate warning when updating | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor shows server field errors | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor publish checks rules before sending anything | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor publish stops on format errors | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor publish saves and then publishes | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor keeps the saved draft when publishing fails | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor close asks first and then closes | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor close failure shows the message | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor close, reopen and delete do nothing for an unsaved job | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor reopen rejects a badly formed date | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor reopen sends the deadline and clears the field | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor reopen maps server fields {"deadline":"Must be future"} | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor reopen maps server fields {"title":"Required"} | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor delete goes back after success | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useJobEditor useJobEditor delete stays on failure | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useMyPostings useMyPostings loads jobs on focus and reloads | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| useMyPostings useMyPostings exposes a load error | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobEditorScreen JobEditorScreen shows a spinner while loading | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobEditorScreen JobEditorScreen shows a load error with retry | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobEditorScreen JobEditorScreen shows the create layout for a new job | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobEditorScreen JobEditorScreen shows publish problems | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobEditorScreen JobEditorScreen links to the company profile on a company error | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobEditorScreen JobEditorScreen shows a draft without applicants | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| JobEditorScreen JobEditorScreen shows badges and opens applicants | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| MyPostingsScreen MyPostingsScreen shows loading text | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| MyPostingsScreen MyPostingsScreen shows the empty state and creates a job | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| MyPostingsScreen MyPostingsScreen shows an error and retries | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| MyPostingsScreen MyPostingsScreen lists postings with their details | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| MyPostingsScreen MyPostingsScreen opens the editor or the applicants | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| MyPostingsScreen MyPostingsScreen header signs out after confirmation | mobile/src/__tests__/generated/features-postings.generated.test.tsx | Passed |
| @/shared/api/client client API_URL drops trailing slashes and is empty when unset | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client USE_MOCKS is on only for the exact string true | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client ApiError keeps status, message and fields | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client setToken and getToken store and clear the token | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client notifyUnauthorized calls the handler only while one is set | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client errorMessage turns any thrown value into text | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client fieldErrors returns fields for an ApiError only | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus sends a GET with default headers and parses the body | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus adds the bearer token and JSON body | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus omits the token when auth is false | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus encodes the query and skips empty values but keeps zero | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus adds no question mark for an all-empty query | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus gives undefined data for body '' | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus gives undefined data for body 'not json' | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus rejects the unconfigured URL null without a request | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus rejects the unconfigured URL https://<your-server> without a request | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 400 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 401 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 403 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 404 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 409 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 418 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 499 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 500 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 502 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 503 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 504 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uses the server message and fields | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus ignores the malformed error body {"message":"","fields":"oops"} | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus ignores the malformed error body {"message":5} | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus ignores the malformed error body "text" | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus ignores the malformed error body null | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus calls the unauthorized handler on an authenticated 401 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus keeps the session on status 401 with auth false | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus keeps the session on status 403 with auth true | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus reports a network failure as status 0 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus times out at exactly 60 seconds | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus clears the timeout after an answer | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client subscribeToSlowRequests reports true at 5 seconds and false when done | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client subscribeToSlowRequests reports once for overlapping slow requests | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client subscribeToSlowRequests stays silent for fast requests and after unsubscribing | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus uploads FormData through XMLHttpRequest | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus rejects an upload answered with status 199 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus rejects an upload answered with status 300 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus rejects an upload answered with status 413 | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus accepts upload status 299 with a null responseText | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus reports an upload network error | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus restarts the 90 second upload timeout on progress | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus does not send an upload that is already aborted | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client request returns only the body | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client request throws the ApiError of a failed call | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus returns the fake answer in mock mode | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus passes no token to the fake data when auth is false | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus falls back to the backend for a real token in mock mode | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus blocks a fake token from reaching the backend | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus handles a fake 401 with auth true | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus handles a fake 401 with auth false | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus handles a fake 403 with auth true | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/shared/api/client client requestWithStatus ignores the fake data when the switch is off | mobile/src/__tests__/generated/shared-api.generated.test.tsx | Passed |
| @/features/profile/api api getProfile requests /profile and returns the profile | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/api api saveProfile sends a PUT with the body | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/api api getProfile and saveProfile pass request errors through | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm toProfileForm turns nulls and missing links into empty values | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm toProfileForm copies values and only label and url of each link | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm isBlankLink is true only when both fields are blank | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm buildProfileInput trims, normalizes the phone and nulls blank text | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm buildProfileInput requires name and email and rejects a bad phone | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm buildProfileInput accepts name, email and text at their limits | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm buildProfileInput rejects values one over their limits | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm buildProfileInput checks link label and url limits | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm buildProfileInput keys link errors by the row index, blank rows included | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm buildProfileInput accepts a link that is only a scheme | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/profileForm profileForm buildProfileInput allows MAX_LINKS links and rejects one more | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile fills the form from the loaded profile without guarding navigation | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile stays unfilled when loading fails | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile keeps the user's edits on reload | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile adds, edits and removes link rows | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile asks before leaving with unsaved edits and dispatches on Discard | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile removes the leave guard when the edit is reverted | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile save drops blank rows, stores the server values and clears the guard | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile save with invalid input sets errors and sends nothing | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile removeLink clears every error, including errors of other fields | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile failed save keeps the input and shows the server errors | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile failed save with an unknown value shows the generic message | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/hooks/useProfile useProfile turns the guard off while saving and overwrites edits made meanwhile | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows a spinner during the first load | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the load error and recovers on Retry | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the loaded values and the complete badge | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the incomplete badge and validation errors | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen adds a link, shows its errors and removes it | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen disables Add link at the limit | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the too many links error | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen disables Save while saving and then shows success | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the server message and field errors after a failed save | mobile/src/__tests__/generated/features-profile.generated.test.tsx | Passed |
| @/features/auth/api api register posts the body without a token and resolves with nothing | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/api api register passes on a 409 error | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/api api login posts the credentials and returns the response | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/api api login passes on a 401 error | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/components/BrandMark BrandMark shows the letter P | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/components/SignOutButton SignOutButton asks for confirmation and keeps the session until confirmed | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/components/SignOutButton SignOutButton deletes the session when confirmed | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/components/SignOutButton SignOutButton throws outside AuthProvider | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/context/AuthContext AuthContext is loading until the stored session has been read | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/context/AuthContext AuthContext is signed out when nothing is stored | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/context/AuthContext AuthContext ignores a session read that finishes after unmount | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/context/AuthContext AuthContext signIn trims the email, stores the session and returns it | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/context/AuthContext AuthContext signIn throws the ApiError and stays signed out | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/context/AuthContext AuthContext signOut clears the token, session and storage | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/context/AuthContext AuthContext signs out with a notice on a 401 and can clear the notice | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/context/AuthContext AuthContext signIn removes the expired notice | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/context/AuthContext AuthContext useAuth throws outside AuthProvider | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm shows local errors and does not call the server | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm sends trimmed values and goes to sign in | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm flags a used email on 409 | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm shows server field errors on 400 | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm shows a generic message for an unknown failure | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm starts empty without params | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm prefills the email after registration | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm ignores a non-string email and treats any registered text as true | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm shows local errors and does not call the server | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm signs in and stays submitting | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm shows the server message and allows a retry | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm clears the expired notice when a valid form is sent | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen shows the title, hint and sign-in link | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen changes the subtitle for recruiters | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen shows validation errors on an empty submit | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen locks the fields while sending | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen offers sign in when the email is taken | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/screens/SignInScreen SignInScreen shows the form and register link without banners | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/screens/SignInScreen SignInScreen shows the success and expired banners | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/screens/SignInScreen SignInScreen shows validation errors | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/screens/SignInScreen SignInScreen submits from the keyboard and shows the server error | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession accepts the role STUDENT | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession accepts the role RECRUITER | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession accepts the role ADMINISTRATOR | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession returns null for stored value null | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession returns null for stored value "" | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession returns null for stored value "not json" | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession returns null for stored value "null" | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession returns null for stored value "{}" | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession returns null for stored value "{\"token\":1,\"userId\":\"u\",\"role\":\"STUDENT\"}" | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession returns null for stored value "{\"token\":\"t\",\"userId\":2,\"role\":\"STUDENT\"}" | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession returns null for stored value "{\"token\":\"t\",\"userId\":\"u\",\"role\":\"GUEST\"}" | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession accepts empty strings | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session loadSession returns null when storage fails | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session saveSession writes JSON and swallows storage errors | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/session session clearSession deletes the key and swallows storage errors | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/types types module has no runtime exports | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/types types describe the login request and response shapes | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/validation validation signInProblems accepts a valid email with spaces around it | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/validation validation signInProblems rejects blank and malformed input | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/validation validation signInProblems accepts a whitespace-only password | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/validation validation registerProblems accepts a password of 8 characters | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/validation validation registerProblems accepts a password of 72 characters | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/validation validation registerProblems rejects a password of 7 characters | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/validation validation registerProblems rejects a password of 73 characters | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
| @/features/auth/validation validation registerProblems reports blank fields and a missing role | mobile/src/__tests__/generated/features-auth.generated.test.tsx | Passed |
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
| BottomSheet BottomSheet shows the title and children when visible | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| BottomSheet BottomSheet shows nothing when not visible | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| BottomSheet BottomSheet closes on a backdrop press and on the Back request | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| BottomSheet BottomSheet adds keyboard space on Android and removes it when the keyboard hides | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| BottomSheet BottomSheet removes its keyboard listeners and forgets the height when closed | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| BottomSheet BottomSheet does not listen for Android keyboard events on iOS | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Button Button calls onPress when enabled | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Button Button ignores presses when disabled | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Button Button loading primary variant is disabled and shows a spinner | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Button Button loading secondary variant is disabled and shows a spinner | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Button Button loading danger variant is disabled and shows a spinner | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Choice Choice marks the selected option and reports the pressed value | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Choice Choice with no value, testID or options error selects nothing | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Choice Choice with an empty option list renders no radios | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Choice Choice shows the error and ignores presses when disabled | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ErrorBanner ErrorBanner renders nothing for message null | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ErrorBanner ErrorBanner renders nothing for message undefined | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ErrorBanner ErrorBanner renders nothing for message "" | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ErrorBanner ErrorBanner shows the message without a Retry button | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ErrorBanner ErrorBanner retries when Retry is pressed | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ErrorBanner ErrorBanner SuccessBanner shows its message | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ErrorBanner ErrorBanner SuccessBanner renders nothing for null | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ErrorBanner ErrorBanner SuccessBanner renders nothing for undefined | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ErrorBanner ErrorBanner SuccessBanner renders nothing for "" | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| HeaderButton HeaderButton shows its title and handles a press | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| History History lists entries in the given order with labels, dates and messages | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| History History with no entries shows only the heading | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| History History falls back to the raw status and a dash for an invalid date | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| History History renders an empty line for an empty message | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen renders children and footer with the top inset | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen on Android without footer or inset adds no top padding | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen PageTitle shows the title and subtitle | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen PageTitle omits an empty subtitle | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen Loading uses the default label and a primary spinner | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen Loading shows a custom label | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen Card renders its children and testID | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen InfoRow shows a selectable value | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen InfoRow shows a dash for value null | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen InfoRow shows a dash for value undefined | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen InfoRow shows a dash for value "" | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| Screen Screen InfoRow shows a dash for value "   " | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ServerWakingBanner ServerWakingBanner is hidden until a request is slow, then hides again | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| ServerWakingBanner ServerWakingBanner unsubscribes on unmount | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| SlotPicker SlotPicker renders a 7 by 3 grid with the selected cells checked | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| SlotPicker SlotPicker adds a slot in week order | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| SlotPicker SlotPicker removes a selected slot | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| SlotPicker SlotPicker drops invalid slots when a cell is toggled | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| SlotPicker SlotPicker ignores presses when disabled | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge shows its label with tone blue | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge shows its label with tone green | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge shows its label with tone gray | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge shows its label with tone red | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge shows its label with tone amber | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge shows its label with the default tone | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "PUBLISHED" to green | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "OPEN" to green | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "ACTIVE" to green | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "ACCEPTED" to green | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "DRAFT" to gray | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "EXPIRED" to gray | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "UNAVAILABLE" to gray | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "CLOSED" to red | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "SUSPENDED" to red | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "REJECTED" to red | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "PENDING" to amber | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "OTHER" to blue | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "" to blue | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| StateBadge StateBadge stateTone maps "open" to blue | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| TextField TextField shows the label and hint and forwards text changes | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| TextField TextField shows the error instead of the hint | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| TextField TextField passes multiline to the input | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| TextField TextField password can be shown and hidden again | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| TextField TextField password toggle has no testID when the input has none | mobile/src/__tests__/generated/shared-components.generated.test.tsx | Passed |
| a new posting publishes or saves, and the pickers update the form | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| a draft can be deleted | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| a published posting can be saved, closed and reviewed | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| a closed posting can be reopened | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| editor loading and failure | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| my postings creates, opens and reviews | mobile/src/features/postings/__tests__/postingScreens.test.tsx | Passed |
| an open job can be applied to | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| an applied job links to the application | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| explains why Apply is off: {"state":"CLOSED"} | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| explains why Apply is off: {"visibility":"HIDDEN"} | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| explains why Apply is off: {"deadline":"2000-01-01T00:00:00Z"} | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| explains why Apply is off: {} | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| job loading and failure | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| searches, filters, loads more and opens a job | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| empty and loading lists | mobile/src/features/jobs/__tests__/jobScreens.test.tsx | Passed |
| chooses a file, scans, opens, renames and removes | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
| uploads a picked file and saves a new name | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
| empty library | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
| scan screen captures, reorders, removes and uploads | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
| scan screen with no pages or the maximum | mobile/src/features/cvs/__tests__/cvScreens.test.tsx | Passed |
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
| saves and requests verification | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| shows the PENDING state | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| shows the REJECTED state | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| shows the VERIFIED state | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| shows the null state | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
| loading and failed loads | mobile/src/features/company/__tests__/companyScreen.test.tsx | Passed |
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
| contacts the candidate, opens the CV and starts a decision | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| says when there is no contact, and shows a stale-load error | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| chooses a status | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| confirms ACCEPTED | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| confirms REJECTED | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| loading and failed loads | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| list opens an applicant, loads more and shows both empty texts | mobile/src/features/applicants/__tests__/applicantScreens.test.tsx | Passed |
| @/shared/lib/format format: shifts UTC to Vietnam time | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: rolls over to the next year at 17:00 UTC | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: uses fallbacks for null | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: uses fallbacks for undefined | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: uses fallbacks for "" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: uses fallbacks for "nonsense" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: builds a deadline from a trimmed date without validating it | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: size of 0 bytes is "0 B" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: size of 1023 bytes is "1023 B" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: size of 1024 bytes is "1 KB" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: size of 1536 bytes is "2 KB" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: size of 1048576 bytes is "1.0 MB" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: size of 1536000 bytes is "1.5 MB" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: size just below 1 MB is shown as 1024 KB | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: salary units and pay periods | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/format format: enum labels | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pages pages: appends new rows, skips shown ones and keeps the input unchanged | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pages pages: handles empty lists | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pages pages: keeps duplicates that are within the new page | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: downloads with the token and shares the file | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: sends no Authorization header when signed out | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: saves "my cv/2026?.PDF" as "my cv_2026_.PDF" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: saves "resume" as "resume.pdf" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: saves "../a.pdf" as ".._a.pdf" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: saves "" as ".pdf" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: saves "Hồ sơ" as "H_ s_.pdf" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: uses a bare file name without a cache directory | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: refuses to open in fake-data mode | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: rejects the unconfigured API URL "" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: rejects the unconfigured API URL "https://<your-server>" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: removes the partial file when the download fails, even if cleanup fails | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: HTTP 401 fails with "Your session has expired. Please sign in again." | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: HTTP 403 fails with "You are not allowed to open this CV." | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: HTTP 404 fails with "The CV could not be found." | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: HTTP 502 fails with "The server is unavailable. Try again." | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: HTTP 503 fails with "The server is unavailable. Try again." | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: HTTP 504 fails with "The server is unavailable. Try again." | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: HTTP 500 fails with "Could not open the CV (500)." | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: HTTP 206 fails with "Could not open the CV (206)." | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: fails when sharing is unavailable | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: fails when sharing is check fails | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/pdf pdf: removes the file when the share sheet fails | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/routes routes: home for "STUDENT" is "/(student)/jobs" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/routes routes: home for "RECRUITER" is "/(recruiter)/jobs" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/routes routes: home for "ADMINISTRATOR" is "/(admin)/users" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/routes routes: home for null is "/(auth)/sign-in" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/routes routes: home for undefined is "/(auth)/sign-in" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/routes routes: home for "GUEST" is "/(auth)/sign-in" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/routes routes: header options | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/routes routes: tab bar options extend the header options | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: days, periods and labels | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: builds and parses a slot | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: rejects "" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: rejects "SAT" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: rejects "SAT_MORNING_X" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: rejects "XYZ_MORNING" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: rejects "SAT_NIGHT" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: rejects "sat_morning" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: sorts, removes duplicates and drops invalid values | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: toggles a slot on and off | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/slots slots: formats a list in week order | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/useLoad useLoad: is loading, then returns the data | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/useLoad useLoad: turns a rejection into an error and recovers on reload | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/useLoad useLoad: catches a synchronous throw of a non-Error | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/useLoad useLoad: keeps the old data when a reload fails | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/useLoad useLoad: a slow old response does not overwrite a newer one | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/useLoad useLoad: ignores a response after blur and loads again on focus | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: a short first page has no more | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: a failed first load has no data | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: loadMore does nothing before the first page arrives | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: loadMore appends the next page without repeated rows | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: ignores a second loadMore while one is running | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: a failed loadMore keeps the rows and can be retried | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: reload fetches all shown pages again | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: reload stops at the first short page | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: reset goes back to the first page | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: drops a late loadMore response after reset | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: drops a late loadMore error after reset | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: a reload during loadMore makes the next loadMore skip a page | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: loadMore still requests when hasMore is false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: limits and phone message | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: email "a@b.co" is valid: true | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: email "  a@b.co  " is valid: true | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: email "a@b" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: email "a b@c.co" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: email "a@@b.co" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: email "" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: password "" gives "Password is required" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: password "        " gives "Password is required" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: password "aaaaaaa" gives "Password must be 8 to 72 characters" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: password "aaaaaaaa" gives null | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: password "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" gives null | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: password "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" gives "Password must be 8 to 72 characters" | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: normalizes phone separators | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: phone "0901234567" is valid: true | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: phone "+84 901 234 567" is valid: true | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: phone "090123456" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: phone "09012345678" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: phone "84901234567" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: phone "09012345ab" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: date "2028-02-29" is valid: true | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: date " 2026-12-31 " is valid: true | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: date "2026-02-29" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: date "2026-13-01" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: date "2026-00-10" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: date "2026-1-01" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: date "" is valid: false | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "" parses to undefined | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "   " parses to undefined | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "0" parses to 0 | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "1500000" parses to 1500000 | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "1.500.000" parses to 1500000 | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "1,500,000" parses to 1500000 | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "1 500 000" parses to 1500000 | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "1.5" parses to NaN | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "2,5" parses to NaN | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "-1" parses to NaN | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "abc" parses to NaN | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: money "1.500,000" parses to 1500000 | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: parses skills without blanks or case duplicates | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
| @/shared/lib/validation validation: blank text becomes null | mobile/src/__tests__/generated/shared-lib.generated.test.tsx | Passed |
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
| register submits, picks a role and offers Sign in for a taken email | mobile/src/features/auth/__tests__/authScreens.test.tsx | Passed |
| sign in shows the notices and submits | mobile/src/features/auth/__tests__/authScreens.test.tsx | Passed |
| sign out asks first | mobile/src/features/auth/__tests__/authScreens.test.tsx | Passed |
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
| @/features/admin/api api lists users with all filters and with none | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/api api encodes ids in every detail path | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/api api suspend and reactivate trim the reason and omit a blank one | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/api api leaves the 500 character limit to the server | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/api api lists jobs and verifications with their filters | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/api api hide sends a trimmed note only when there is one | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/api api restore and decision trim their text, even to empty | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/api api passes request errors through | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useAdminJobList useAdminJobList loads without filters | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useAdminJobList useAdminJobList searches only on demand and combines filters | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useAdminJobList useAdminJobList reports a load error | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration requires a category before hiding | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration hides a job and resets the form | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration restores a hidden job after a non-blank reason | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration replaces the action result with freshly loaded data | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration reloads on a 409 conflict | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration shows other errors without reloading | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration ignores a double tap | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration does not send before the job is loaded | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration requests the text undefined when the route has no id | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails loads the account and exposes the session | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails suspends with a reason | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails reactivates without sending the typed reason | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails keeps the sheet open for a reason error | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails has no reason message for a 400 without fields | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails reloads on a 409 conflict | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails closes the sheet on a network error | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails ignores a double tap | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserList useUserList searches only on demand and combines filters | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useUserList useUserList reports a load error | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails does not send while the sheet is closed | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails requires a note | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails sends the VERIFIED decision | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails sends the REJECTED decision | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails reloads on a 409 conflict | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails shows other errors | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails ignores a double tap | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useVerificationList useVerificationList starts with pending and switches filters | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/hooks/useVerificationList useVerificationList reports a load error | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/moderation moderation offers three hide categories | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/moderation moderation requires a hide category | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/moderation moderation rejects blank restore reasons and review notes | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| @/features/admin/types types module has no runtime exports | mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx | Passed |
| adds, removes and saves | mobile/src/features/profile/__tests__/profileScreen.test.tsx | Passed |
| loading and failed loads | mobile/src/features/profile/__tests__/profileScreen.test.tsx | Passed |
| loadSession_administrator_loadsUnchanged | mobile/src/features/auth/__tests__/session.test.ts | Passed |
| loadSession_unknownRole_null | mobile/src/features/auth/__tests__/session.test.ts | Passed |
| homeFor_administrator_usersScreen | mobile/src/features/auth/__tests__/session.test.ts | Passed |
| loadSession_storedBeforeTheMove_stillSignedIn | mobile/src/features/auth/__tests__/session.test.ts | Passed |
| AVAILABILITY_LABELS_unavailable_label | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_open_green | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_expired_gray | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_unavailable_gray | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_closed_stillRed | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_active_green | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| stateTone_suspended_red | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| salaryUnit_month_perMonth | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| salaryUnit_hour_perHour | mobile/src/shared/lib/__tests__/format.test.ts | Passed |
| restores the stored session and token | mobile/src/features/auth/__tests__/AuthContext.test.tsx | Passed |
| stays signed out when reading the session fails, then signs in and out | mobile/src/features/auth/__tests__/AuthContext.test.tsx | Passed |
| a 401 signs out and leaves a notice that can be cleared | mobile/src/features/auth/__tests__/AuthContext.test.tsx | Passed |
| useAuth outside the provider throws | mobile/src/features/auth/__tests__/AuthContext.test.tsx | Passed |
| publish_incompleteFormSendsNothing | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| publish_failureKeepsTheSavedDraftSoTheNextSaveUpdatesIt | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| publish_successPublishesTheNewJob | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| save_noResponseWarnsAboutADuplicate | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| save_badNumberIsNotSent | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| load_failureIsShown | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| reopen_rejectsABadDateThenReportsTheServerFieldError | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| close_asksFirstThenCloses | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| delete_goesBackOnSuccessAndStaysOnFailure | mobile/src/features/postings/__tests__/useJobEditor.test.ts | Passed |
| capture_addsRetakesMovesAndRemovesPages | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| capture_withoutPermissionExplainsAndLeaves | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| capture_cameraFailureIsReported | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| upload_goesBackOnSuccess | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| upload_failureKeepsThePages | mobile/src/features/cvs/__tests__/useScanCv.test.ts | Passed |
| user list searches only on request and drops the ALL filters | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| admin job list applies the keyword and visibility | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| verification list starts on Pending and can show all | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| applications list filters by status | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| applicants list filters, and hides retry on 403 | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| application details opens the CV once and reports a failure | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| job details and my postings load by their ids | mobile/src/__tests__/features/listHooks.test.ts | Passed |
| review_needsACv | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| confirm_newApplicationShowsReceived | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| confirm_alreadyAppliedOpensTheExistingOne | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| confirm_removedCvDropsTheSelectionAndReloads | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| confirm_closedJob | mobile/src/features/applications/__tests__/useApply.test.ts | Passed |
| leaving_withUnsavedChangesAsksFirst | mobile/src/features/profile/__tests__/useProfile.test.ts | Passed |
| save_failureKeepsTheTypedText | mobile/src/features/profile/__tests__/useProfile.test.ts | Passed |
| save_dropsEmptyLinkRows | mobile/src/features/profile/__tests__/useProfile.test.ts | Passed |
| save_invalidFormIsNotSent | mobile/src/features/profile/__tests__/useProfile.test.ts | Passed |
| send_showsTheNewStatus | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| send_doubleTapSendsOnce | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| send_alreadyDecidedReloads | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| send_badMessageGoesBackToTheChooseStep | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| openCv_showsTheError | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| openLink_refusesNonWebLinksAndReportsAFailure | mobile/src/features/applicants/__tests__/useApplicantDetails.test.ts | Passed |
| contact builds a mailto link with the encoded job title as subject | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
| contact falls back to a default subject without a job title | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
| contact encodes + and ? in the address | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
| contact builds a tel link | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
| contact limits the decision message to 500 characters | mobile/src/features/applicants/__tests__/contact.test.ts | Passed |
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
| load_fillsTheForm | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| save_missingFieldsAreNotSent | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| save_sendsTrimmedValues | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| save_failureKeepsTheTypedText | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| verification_needsBothFieldsThenBecomesPending | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| verification_failureKeepsTheSheetOpen | mobile/src/features/company/__tests__/useCompanyProfile.test.ts | Passed |
| useJobModeration hide_needsACategoryThenHides | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useJobModeration restore_staleVersionReloads | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useJobModeration restore_otherErrorIsShown | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useVerificationDetails decision_needsANoteThenVerifies | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useVerificationDetails decision_error409 | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useVerificationDetails decision_error500 | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useUserDetails suspendThenReactivate | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useUserDetails badReasonStaysInTheSheet | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| useUserDetails changedElsewhereReloads | mobile/src/features/admin/__tests__/useAdminDetails.test.ts | Passed |
| signedInRequest_401_signsOut | mobile/src/shared/api/__tests__/unauthorized.test.ts | Passed |
| signInRequest_401_doesNotSignOut | mobile/src/shared/api/__tests__/unauthorized.test.ts | Passed |
| register reports local problems and calls nothing | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
| register trims the input and opens Sign In | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
| register flags a taken email | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
| sign in validates, then signs in with the prefilled email | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
| sign in shows the server message | mobile/src/features/auth/__tests__/authForms.test.ts | Passed |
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
| loadMore_appendsTheNextPage | mobile/src/features/jobs/__tests__/useJobsList.test.ts | Passed |
| loadMore_failureKeepsTheRows | mobile/src/features/jobs/__tests__/useJobsList.test.ts | Passed |
| filters_badSalaryIsNotSearched | mobile/src/features/jobs/__tests__/useJobsList.test.ts | Passed |
| search_usesTheKeywordAndClearFiltersSearchesAgain | mobile/src/features/jobs/__tests__/useJobsList.test.ts | Passed |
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
| hideError_needsACategory | mobile/src/features/admin/__tests__/moderation.test.ts | Passed |
| restoreError_blankReasonIsRefused | mobile/src/features/admin/__tests__/moderation.test.ts | Passed |
| hideCategories_matchTheServer | mobile/src/features/admin/__tests__/moderation.test.ts | Passed |
| noteError_aDecisionNeedsANote | mobile/src/features/admin/__tests__/moderation.test.ts | Passed |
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
| routes_areOneLineReExports | mobile/src/__tests__/structure.test.ts | Passed |
| testIds_unchanged | mobile/src/__tests__/structure.test.ts | Passed |
| signInProblems_empty_bothRequired | mobile/src/features/auth/__tests__/validation.test.ts | Passed |
| signInProblems_badEmail_invalid | mobile/src/features/auth/__tests__/validation.test.ts | Passed |
| registerProblems_blankNameAndNoRole | mobile/src/features/auth/__tests__/validation.test.ts | Passed |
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
| movePage_movesOnePageToANewPlace | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| movePage_ignoresOutOfRangeMoves | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| removePage_dropsOnlyThatIndex | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| pagesHtml_hasOnePageBreakPerPageAfterTheFirst | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| scanName_usesTheTypedNameOrADefault | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| uploadScan_sendsThePdfWithTheName | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| uploadScan_overTenMegabytesKeepsThePagesAndShowsTheServersFileError | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| uploadScan_aPdfOverTheLimitIsNotSentAndExplainsWhy | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
| uploadScan_aFailureOutsideTheFileFieldStillReturnsTheMessage | mobile/src/features/cvs/__tests__/scan.test.ts | Passed |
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
| missing and invalid dates and sizes | mobile/src/shared/lib/__tests__/formEdges.test.ts | Passed |
| auth validation messages | mobile/src/shared/lib/__tests__/formEdges.test.ts | Passed |
| filter errors and hourly chips | mobile/src/shared/lib/__tests__/formEdges.test.ts | Passed |
| job form errors, empty job and unchanged deadline | mobile/src/shared/lib/__tests__/formEdges.test.ts | Passed |
| toSlot_joinsDayAndPeriod | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| parseSlot_roundTripsEveryDayAndPeriod | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| parseSlot_unknownValue_isNull | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| sortSlots_mondayFirstThenMorningToEvening_andDropsUnknownAndDuplicates | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| toggleSlot_addsAMissingSlot_removesAPresentOne_andKeepsOrder | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| formatSlots_readsAsDayAndPeriod | mobile/src/shared/lib/__tests__/slots.test.ts | Passed |
| verificationErrors_blankFieldsAreReported | mobile/src/features/company/__tests__/verification.test.ts | Passed |
| canRequestVerification_onlyForACompleteProfileWithoutAWaitingOrApprovedRequest | mobile/src/features/company/__tests__/verification.test.ts | Passed |
| isValidPhone_vnFormats_true | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| isValidPhone_eightDigits_false | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| normalizePhone_strips | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| parseMoney_decimal_NaN | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| parseMoney_groups | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| parseSkills_dedupIgnoreCase | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| MAX_REASON_is500 | mobile/src/shared/lib/__tests__/validation.test.ts | Passed |
| appendPage_skipsIdsAlreadyShown | mobile/src/shared/lib/__tests__/pages.test.ts | Passed |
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
| reads a valid session and rejects anything else | mobile/src/features/auth/__tests__/sessionStorage.test.ts | Passed |
| saving and clearing never throw | mobile/src/features/auth/__tests__/sessionStorage.test.ts | Passed |
| emptyForm_givesNoCriteria | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| minimumAboveMaximum_isAnError | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| skillsAreTrimmedAndBlanksDropped | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| monthlyIsTheDefaultAndIsNotSent | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| hourlyPayIsSentWithASalaryBound | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| payPeriodWithoutASalaryBoundIsNotSent | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| slotsAreSentSortedAndJoinedWithCommas | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
| noSlotsSelected_sendsNoSlotsParam | mobile/src/features/jobs/__tests__/filterForm.test.ts | Passed |
