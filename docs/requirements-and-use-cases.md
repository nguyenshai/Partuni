# Requirements and Use Cases

Source: *PartUni Use Case Specification v1.3 (9 Nov 2026)*. This version includes the later decisions recorded in [decisions.md](decisions.md):
- UC05 creates a PDF rather than image attachments.
- The PA4 implementation scope is noted under each affected use case.

> The SAD cites Use Case Specification **v1.4** (15 Nov 2026). Only v1.3 is in the repository. The Vision Document v0.2 (FR01–FR19, NFR01–NFR10) is also referenced but not included.

## Contents
1. [Scope and shared business rules](#1-scope-and-shared-business-rules)
2. [Application and vacancy states](#2-application-and-vacancy-states)
3. [Use-case diagrams](#3-use-case-diagrams)
4. [Use-case specifications](#4-use-case-specifications)

---

## 1. Scope and shared business rules

PartUni connects university students with part-time work, internships and graduate opportunities through an Android app. There are 19 use cases. **P1** is the core MVP (UC01–UC04, UC06–UC15). **P2** covers optional features planned after P1 (UC05, UC16–UC19).

| ID | Rule |
|---|---|
| **BR01** Scope and priority | All 19 use cases are specified. P2 is planned after P1 when time permits, and P1 does not depend on it. |
| **BR02** Registration and sign-in | Guests register with full name, email, password and a Student or Recruiter role. Registered users sign in with email and password (see UC01, UC02). |
| **BR03** Access and ownership | Every API request except registration and sign-in carries `Authorization: Bearer <token>`. Protected actions require an active account and the relevant role and ownership. Students manage their own records. Recruiters manage one company profile and their own postings and applications. Administrator actions require that role. Access is rechecked on every protected request, and the user must sign in again when the session expires. |
| **BR04** CV documents | Students may store multiple CVs. Each CV is a readable PDF of at most 10 MB. The system checks the file contents and rejects password-protected PDFs. With P2, UC05 turns camera captures into a PDF on the device and uploads it as a normal CV (no OCR or AI). Portfolio items are labelled HTTP/HTTPS links. |
| **BR05** Application eligibility | The student's profile must include a name and a valid contact email. The student selects exactly one valid PDF CV from their own library. A student may apply once per vacancy, even after a rejection. A retry returns the existing application. |
| **BR06** Submission records | A submission saves the selected PDF CV and snapshots of the profile, portfolio links and optional cover note. The submitted record does not change when the library or profile changes later. Recruiters can access the submitted information for vacancies they own. |
| **BR07** Vacancy availability | A new application needs a Published, moderation-visible posting, an active recruiter owner and an unexpired deadline. These conditions are rechecked on submission. Closing, hiding or expiry stops new applications and keeps existing ones. |
| **BR08** Deadlines and publication | Publishing and reopening require a future deadline. The deadline is an explicit date and time shown in Vietnam time (UTC+07:00). From that instant on, the vacancy accepts no applications. A published posting with history is closed, never deleted. |
| **BR09** Search and filters | Search matches job title, company name and description, case-insensitively, newest first. Location, salary, schedule and skill filters are combined with the keyword using AND. Salary ranges must overlap in VND for the same pay period, and an undisclosed salary does not match an active salary filter. Schedule matches the selected days and time slots, and every selected skill tag must be present. An empty result is valid. |
| **BR10** Decisions and communication | P1 has three application states. UC15 changes Pending to Accepted or Rejected, and both are final. Viewing a CV does not change the status. Students see the status history and any optional candidate-facing message in UC10. P1 needs no email, push notification or in-app messaging. |
| **BR11** Optional controls | P2 company verification is manual and separate from profile completeness. A material change to business identity needs a new review. Moderation and suspension keep existing recruitment records. Administrative changes record who acted, when and why. |
| **BR12** Consistent saves | A business record and its required history or audit entry are saved together. A failed operation leaves no partial record. If a status, moderation or verification change conflicts with another, the user refreshes and reviews the current data before retrying. |

## 2. Application and vacancy states

### Application status
UC09 creates every application as **Pending**. Only the recruiter who owns the vacancy can record a decision (UC15).

| Current status | Meaning | Permitted next status |
|---|---|---|
| Pending | Waiting for a recruitment decision | Accepted, Rejected |
| Accepted | The recruiter accepted the application | None (terminal) |
| Rejected | The recruiter rejected the application | None (terminal) |

Opening a candidate profile, contacting a candidate or closing a vacancy does not change application status by itself. Each transition can carry an optional candidate-facing message, and its author and time are recorded in the status history.

```mermaid
stateDiagram-v2
  [*] --> Pending : UC09 submit
  Pending --> Accepted : UC15 accept
  Pending --> Rejected : UC15 reject
  Accepted --> [*]
  Rejected --> [*]
```

### Vacancy publication and visibility

| Publication state | Behaviour |
|---|---|
| Draft | Not visible to students. The owner can edit or delete it. |
| Published | Accepts applications only while visible, before its deadline and while the recruiter owner is active |
| Closed | Accepts no new applications, and existing applications stay available. Reopening needs a future deadline. |

Moderation visibility is a separate **Visible / Hidden** flag. Expiry is computed from the deadline and does not erase the posting. Restoring visibility or reactivating an account does not reopen a Closed posting or extend an expired deadline.

### Company verification (P2)
The states are Pending, Verified and Rejected. The manual review shows a badge only for Verified profiles. A complete profile is required to publish, but verification is optional in the P1 workflow. Changing the registered business name or the business identity reference triggers a new review.

## 3. Use-case diagrams

![Use-case diagram 1 – Account and Administration](images/uc-diagram-1-account-access.png)

![Use-case diagram 2 – Student](images/uc-diagram-2-student.png)

![Use-case diagram 3 – Recruiter](images/uc-diagram-3-recruiter.png)

![Use-case diagram 4 – Administrator](images/uc-diagram-4-administrator.png)

## 4. Use-case specifications

### UC01 Register account (P1)
| | |
|---|---|
| **Description** | A guest creates a Student or Recruiter account |
| **Actor** | Guest |
| **Pre-conditions** | The guest can open the registration screen and is not signed in |

**Basic flow**
1. The guest opens the registration screen.
2. The system shows fields for full name, email, password and role.
3. The guest fills in the fields, chooses Student or Recruiter, and submits.
4. The app sends `POST /auth/register` with `fullName`, `email`, `password` and `role` (`STUDENT` or `RECRUITER`). The server validates the input and checks that the email is unique.
5. The server creates the account with the selected role and returns **201**.
6. The app confirms the registration and opens UC02.

**Alternative flows**
- **A1 (step 4):** Missing or invalid input, including an unsupported role → **400**. The app shows what to correct and returns to step 3.
- **A2 (step 4):** The email is already registered → **409**. The app says the email is in use and offers sign-in or correction.
- **A3 (step 5):** A service failure or lost response prevents confirmation. The app reports it and lets the guest retry. Email uniqueness prevents duplicate accounts.
- **A4 (before step 3 is submitted):** The guest cancels and no account is created.

**Post-conditions:** On success, one account exists with the selected role. On failure or cancellation, no incomplete or duplicate account exists.

> **Implementation (D8, A10):** when a **student** registers, the backend also creates a student profile with the full name and a contact email equal to the registration email. A recruiter gets no company until the first `PUT /recruiter/company`.

### UC02 Log in (P1)
| | |
|---|---|
| **Description** | A registered user signs in and gets access that matches their role |
| **Actor** | Registered user (Student, Recruiter or Administrator) |
| **Pre-conditions** | The user has an account and can open the sign-in screen |

**Basic flow**
1. The user opens the sign-in screen.
2. The system shows email and password fields.
3. The user enters the credentials and selects Log in.
4. The app sends `POST /auth/login` with `email` and `password`. The server checks the input, the credentials and the account state.
5. The server returns **200** with `token`, `role` and `userId`, and the app sets up the session.
6. The app opens the home screen for that role and sends the bearer token on later requests (BR03).

**Alternative flows**
- **A1 (step 4):** Malformed input → **400**. Wrong email or password → **401**. The app shows the error and returns to step 3.
- **A2 (step 4):** A locked or suspended account → **403**. The app says the account is unavailable.
- **A3 (step 5):** A connection or service failure. The app offers a retry and keeps protected content inaccessible.
- **A4 (before step 5):** The user cancels and no session is created.

**Post-conditions:** On success, the app has a session for the returned `userId` and role. On failure, the user gets no new access.

> **Implementation (D4):** the token is a JWT that expires after 24 h, with no refresh token. Logout deletes the token on the device. Any 401 sends the user back to Sign In.

### UC03 Manage student profile (P1)
| | |
|---|---|
| **Description** | A student views and maintains the personal and skill information used in recruitment |
| **Actor** | Student |
| **Pre-conditions** | Signed in with an active account, with access only to their own profile |

**Basic flow**
1. The student opens My profile.
2. The system shows the current profile, or an empty form.
3. The student edits name, contact email, optional phone, education, skills, experience and availability.
4. The student selects Save.
5. The system checks required fields and contact formats.
6. The system saves the profile and shows the updated information.

**Alternative flows**
- **A1 (step 5):** The name or contact email is missing, or a contact field is invalid. The system shows the issue, keeps the input and returns to step 3.
- **A2 (step 3):** The student opens CV & portfolio (UC04). Returning to the profile does not silently save unsaved edits.
- **A3 (before step 6):** The student leaves with unsaved changes. The system asks whether to discard them.
- **A4 (step 6):** Saving fails. The input is kept, the failure is reported and the student can retry.

**Post-conditions:** The current profile is saved. Earlier applications keep their snapshots. On failure, the saved data is unchanged.

> **Implementation:** the UC03 screen was not part of v0.1.0 and was added later. The profile is still created automatically at registration (D8).

### UC04 Manage CV & portfolio (P1)
| | |
|---|---|
| **Description** | A student maintains a library of PDF CVs and optional portfolio links |
| **Actor** | Student |
| **Pre-conditions** | Signed in with an active account |

**Basic flow**
1. The student opens CV & portfolio.
2. The system lists saved CVs and portfolio links. The student selects Upload CV.
3. The student selects a PDF and enters a recognizable document name.
4. The system checks that the file is a readable, unlocked PDF of at most 10 MB.
5. The system saves the PDF and its metadata as a new record owned by the student.
6. The system refreshes the library, and every valid PDF can be selected in UC09.

**Alternative flows**
- **A1 (step 2):** The student adds or edits a portfolio link. Only a well-formed, labelled HTTP/HTTPS URL is accepted.
- **A2 (step 2):** The student renames, downloads or removes a CV, or removes a link. The system checks ownership and asks for confirmation before a removal.
- **A3 (step 2):** The student chooses Scan CV (P2, UC05). The resulting PDF is added to the library.
- **A4 (step 4):** The file is not a PDF, is password-protected, is over 10 MB or cannot be read. The system rejects it, explains why and returns to step 3.
- **A5 (step 5):** Transfer or storage fails. Partial data is removed, the student can retry, and no incomplete CV is shown.

**Post-conditions:** The change is saved for the owner. Removing a CV does not affect earlier applications that used it. On failure, the library is unchanged.

> **Implementation (D6):** v0.1.0 supports listing, uploading and removing CVs (removal archives the CV). Renaming is not implemented, and its test cases are marked *Not run*.

### UC05 Scan CV — photo capture (P2)
> **Implementation (22 Dec 2026):** built as specified, with `expo-image-picker` (system camera, JPEG quality 0.6) and `expo-print` (PDF built from the pages, A4, one picture per sheet). "Scan a paper CV with the camera" on My CVs opens the capture screen. Each page can be moved up or down, retaken or removed, at most 20 pages. The PDF is sent through the normal upload; a failed upload (for example over 10 MB, BR04) keeps every captured page and shows the server's message. A PDF over 10 MB is not sent: the student is told to remove a page. The new CV opens the library again on success.

| | |
|---|---|
| **Description** | A student photographs a paper CV, and the app builds a PDF that is uploaded to the CV library. There is no OCR, text extraction or AI. |
| **Actor** | Student |
| **Pre-conditions** | Signed in, Scan CV selected in UC04, and the device has a camera |

**Basic flow**
1. The system asks for camera permission if needed and opens the capture screen.
2. The student captures one or more pages.
3. The system previews the pages and lets the student retake, remove and reorder them.
4. The student confirms and enters a document name.
5. The app builds a single PDF from the ordered pages on the device.
6. The PDF is uploaded through the normal UC04 upload, with the same PDF and 10 MB checks, and the library is refreshed.

**Alternative flows**
- **A1 (step 1):** Permission is denied or there is no camera. The system explains this and returns to UC04.
- **A2 (step 3):** Retake or remove a page. At least one page is required.
- **A3 (step 6):** The PDF exceeds 10 MB or is rejected. The system explains why and returns to step 3.
- **A4 (step 6):** The upload fails. Partial data is removed and the student can retry or cancel without creating a duplicate.
- **A5 (before step 6):** The student cancels. Temporary captures are discarded.

**Post-conditions:** On success, a new PDF CV is in the library. On failure, no CV record or partial upload remains.

### UC06 Search jobs (P1)
| | |
|---|---|
| **Description** | A student finds open vacancies with a keyword search |
| **Actor** | Student |
| **Pre-conditions** | Signed in with an active account |

**Basic flow**
1. The student opens the job list or search.
2. The system shows Published, visible vacancies from active recruiters whose deadlines have not passed.
3. The student enters a keyword (or leaves it blank to browse) and submits.
4. The system matches the keyword against title, company name and description, case-insensitively, and keeps any active UC07 filters.
5. The system shows the matches newest first, with title, company, location, job type and deadline.
6. The student opens a result (UC08) or searches again.

**Alternative flows:** A1 opens the filters (UC07). A2 shows an empty-result message when nothing matches, which is not an error. A3 loads the next page with the same criteria. A4 reports a retrieval failure and offers a retry, without presenting old results as fresh. A5 handles a vacancy that becomes unavailable before it is opened: UC08 shows its availability.

**Post-conditions:** The student sees the current matches. Searching never changes data.

### UC07 Filter jobs (P1)
| | |
|---|---|
| **Description** | Narrow a search by location, salary, schedule and skills |
| **Actor** | Student |
| **Pre-conditions** | A search or job list from UC06 is open |

**Basic flow**
1. Open the filter panel.
2. The system shows the current criteria and the available options.
3. The student selects a city or province, a VND salary range and pay period, working days and time slots, and/or required skill tags.
4. Select Apply.
5. The system validates the criteria and combines them with the keyword using AND (BR09).
6. UC06 resumes at step 4 and shows the applied filters.

**Alternative flows:** A1 clears all filters but keeps the keyword. A2 cancels and leaves the previous filters unchanged. A3 handles an unavailable option or a minimum salary above the maximum: the system shows the problem and returns to step 3. A4 shows an empty result. A5 handles a refresh failure with a retry.

> **Implementation (D7, updated 22 Dec 2026):** the filters are city, salary range in VND per month or per hour (min/max and pay period), working days and time slots, and skill tags, together with the keyword. A job matches the slot filter only when it lists slots and all of them are inside the student's selection. Originally, in v0.1.0, the day and time-slot filters and pay periods other than monthly were not implemented, and their test cases were marked *Not run*.

### UC08 View job details (P1)
| | |
|---|---|
| **Description** | View a vacancy and whether it is open for applications |
| **Actor** | Student |
| **Pre-conditions** | Signed in. The vacancy was selected from UC06 or from the student's own application in UC10. |

**Basic flow**
1. Open the vacancy.
2. The system loads the latest posting and public company information.
3. The system shows title, employer, description, required skills, location, employment type, work arrangement, schedule, salary (if given) and deadline.
4. The system determines whether the posting is Published, visible, owned by an active recruiter and before its deadline.
5. If it is open and the student has not applied, the system shows **Apply**.
6. The student starts UC09 or goes back.

**Alternative flows:**
- A1: the posting does not exist or is not permitted. The system shows it as unavailable.
- A2: the posting is closed or expired. It is labelled as such and Apply is disabled.
- A3: the posting is hidden. It is shown as unavailable, and an existing applicant can still use UC10.
- A4: the student has already applied. Apply is replaced by a link to UC10.
- A5: loading fails. A retry is offered and Apply stays disabled.

### UC09 Apply for job (P1, a main PA4 use case)
| | |
|---|---|
| **Description** | Apply to an open vacancy with one PDF CV from the library |
| **Actor** | Student |
| **Pre-conditions** | Signed in, viewing a vacancy that UC08 shows as open |

**Basic flow**
1. The student selects Apply.
2. The system shows the vacancy, the profile, the saved PDF CVs and a cover-note field.
3. The student selects exactly one PDF CV, optionally adds a cover note, and reviews the application.
4. The student confirms the submission.
5. The system rechecks access, profile data, file validity and ownership, vacancy availability (including the deadline) and whether the student already applied.
6. In **one transaction**, the system saves one **Pending** application with the timestamp, the selected CV version and snapshots of the profile, links and cover note, together with the initial Pending entry in the status history.
7. The system confirms the submission and links to UC10.

**Alternative flows**
- **A1 (step 2 or 5):** A required profile field is missing, or no valid PDF is selected. The student is prompted to fix it in UC03, UC04 or the CV selector.
- **A2 (step 5):** An application already exists, including one created by an earlier retry. The system opens it and does not create a duplicate.
- **A3 (step 5):** The vacancy has closed, expired or been hidden. The submission is refused and availability is refreshed.
- **A4 (before step 6):** The student cancels and no application is created.
- **A5 (step 6 or 7):** A failure or lost response leaves the outcome uncertain. On retry, the system looks for the existing application. Either the complete application exists or nothing was created.

**Post-conditions:** Exactly one Pending application exists for this student and vacancy. The owning recruiter can see the snapshots, and later profile or CV changes do not alter them.

### UC10 View application status (P1)
| | |
|---|---|
| **Description** | A student tracks their applications and decisions |
| **Actor** | Student |

**Basic flow**
1. Open My applications.
2. The system lists only this student's applications, newest first, with job, company, submission time and status.
3. The student selects one.
4. The system shows the submitted profile, PDF CV and cover note, the current status and the dated history.
5. The system shows whether the vacancy is closed, expired or unavailable, without changing the status.
6. The student opens or downloads the submitted CV, or opens the job (UC08).

**Alternative flows:**
- A1: there are no applications. An empty state with a link to UC06 is shown.
- A2: the application is another student's. Access is denied with **404**, so the application's existence is not revealed.
- A3: the status changed since loading. The latest status is shown.
- A4: the CV download fails. The details stay available.
- A5: loading fails. A retry is offered.

**Post-conditions:** Read-only. The student cannot withdraw or change an application here.

### UC11 Manage company profile (P1)
| | |
|---|---|
| **Description** | A recruiter maintains the company information shown with their vacancies |
| **Actor** | Recruiter |
| **Pre-conditions** | Signed in. Each recruiter account manages one company profile. |

**Basic flow:** Open Company profile → view the existing profile or a blank form → edit name, description, city or province, public contact email, and optional website and phone → Save → validate → saved and displayed.

**Alternative flows:**
- A1: invalid or missing values. The input is kept and the problem is shown.
- A2 (P2): request verification with business identity details. A Pending request is created for UC19.
- A3: the business name or identity changes after verification. The badge is removed and the state returns to Pending.
- A4: cancel. Nothing changes.
- A5: saving fails or access is no longer valid. The saved profile is not overwritten.

**Post-conditions:** The profile is updated. Verification status is shown separately from completeness, and P1 posting does not require verification.

> **Implementation (D9):** in v0.1.0 the recruiter's company is seeded with complete data. The backend provides a minimal `GET`/`PUT /recruiter/company` so the publish check can run.

### UC12 Manage job postings (P1, a main PA4 use case)
| | |
|---|---|
| **Description** | A recruiter creates, edits, publishes, closes and reopens their own vacancies |
| **Actor** | Recruiter |
| **Pre-conditions** | Signed in. Publishing requires a complete company profile (UC11). |

**Basic flow**
1. Open My job postings and select Create posting.
2. The system opens the job form.
3. Enter title, description, required skills, location, employment type, work arrangement, schedule and deadline. Salary range (VND) and pay period are optional.
4. Review and select **Publish**.
5. The system checks required fields, a future deadline, company-profile completeness and ownership.
6. The system saves the posting as **Published** and visible, so it appears in UC06.
7. The system shows the saved posting and its state.

**Alternative flows**
- **A1 (step 4):** Save draft. A non-public Draft is stored, and incomplete fields are allowed.
- **A2 (step 1):** Edit an owned posting. Edits to a published posting must pass the publish validation. A moderation-hidden posting stays hidden until UC18 restores it.
- **A3 (step 1):** Close a posting, or reopen a Closed one with a future deadline. Closed postings accept no new applications, and existing ones remain.
- **A4 (step 1):** Delete a Draft after confirmation. A posting that was ever published is closed instead of deleted.
- **A5 (step 5):** Validation fails or the posting belongs to someone else. The change is rejected.
- **A6 (step 6):** Saving fails. The input is kept for a retry and nothing partial is exposed.

**Post-conditions:** Search availability follows the publication state, deadline and moderation. Editing or closing never deletes applications or changes their status.

> **Implementation (D7, replaced):** salary is stored as `salaryMin`/`salaryMax` with a `payPeriod` of `MONTH` (default) or `HOUR`. A job may also list working slots (`SAT_MORNING`, …), stored in `job_posting_slot`.

### UC13 View applications of a job (P1)
**Actor:** Recruiter. **Pre-conditions:** the vacancy is the recruiter's own. Closed and expired vacancies stay accessible to the owner.

**Basic flow:** Open an owned posting → View applications → the system verifies ownership and loads the applications → shows applicant name, submission time and status, newest first → optional filter by Pending, Accepted or Rejected → select one to continue with UC14.

**Alternative flows:**
- A1: none, or none matching the filter. An empty state is shown.
- A2: the posting is not the recruiter's or does not exist. Access is denied with **404**, and no applicant data is shown.
- A3: paging.
- A4: the application changed after loading. UC14 loads the latest state.
- A5: retrieval fails. A retry is offered, and the screen never shows a misleading zero count.

**Post-conditions:** Listing does not change any status.

### UC14 Review candidate profile & CV (P1)
**Actor:** Recruiter. **Pre-conditions:** an application selected from an owned vacancy in UC13.

**Basic flow:** Open the application → verify ownership → show the submitted profile, skills, education, experience, availability, portfolio links, cover note and status → open or download the submitted PDF → the system grants access to the stored file → return to the list or start UC15.

**Alternative flows:**
- A1: unauthorized or missing. Access is denied.
- A2: the device cannot preview the file. Download it for an external viewer.
- A3: the file is temporarily unavailable. A retry is offered and the other details stay visible.
- A4: open a portfolio link externally.
- A5 (P2): Contact candidate (UC16).
- A6: leave without a decision. The status is unchanged.

**Post-conditions:** The recruiter has seen the submitted snapshot and cannot edit the candidate's data.

### UC15 Update application status (P1)
**Actor:** Recruiter. **Pre-conditions:** owns the vacancy, the application is open in UC14 and its status is Pending.

**Basic flow**
1. Select Update status.
2. For a Pending application, only **Accept** and **Reject** are offered.
3. Choose one and optionally add a short candidate-facing message.
4. The system shows the proposed status and message for confirmation.
5. Confirm.
6. The system rechecks ownership, the current status and the transition, then saves the status and a history entry (time, actor, message) together.
7. The new status is shown, and the student can see it in UC10.

**Alternative flows:**
- A1: the application is already Accepted or Rejected. It is read-only.
- A2: a concurrent update already decided it. The latest decision is shown read-only.
- A3: the transition is invalid or the ownership check fails. It is refused and no history entry is created.
- A4: cancel. Nothing changes.
- A5: saving fails or the response is lost. The status is reloaded before any retry.

**Post-conditions:** Pending becomes Accepted or Rejected with a history entry. No email or push notification is required.

### UC16 Contact candidate (P2)
**Actor:** Recruiter, reviewing an authorized application in UC14.

**Basic flow:** Contact candidate → the system verifies ownership and shows the contact email and optional phone from the submitted profile → choose Email → the system prepares an email to the candidate with the job title as the subject → the device's email app opens → the recruiter sends or cancels it there.

**Alternative flows:**
- A1: Phone opens the dialer.
- A2: there are no contact details. The system explains this.
- A3: access is no longer valid. The action is denied.
- A4: no email or dialer app is installed. The details stay available to copy.
- A5: cancel or return. UC14 is shown unchanged.

**Post-conditions:** PartUni does not claim that the email was sent or the call made. There is no in-app chat.

### UC17 Manage users (P2)
**Actor:** Administrator.

**Basic flow:** Open User management → list accounts with their role and state → search and select an account → view a summary (no passwords and no unnecessary CV content) → Suspend with a reason and confirm → the system checks authorization and records the administrator, reason and time → refresh. Protected requests from the suspended account are refused.

**Alternative flows:**
- A1: Reactivate a suspended account.
- A2: an administrator cannot suspend their own account.
- A3: changed by another administrator. The system reloads and asks for a new review.
- A4: suspending a recruiter removes their postings from search and new applications, and existing applications are kept.
- A5: cancel.
- A6: saving fails. No partial change is made.

**Post-conditions:** The state and the audit entry are saved together. Reactivation does not reopen jobs. No account is deleted.

### UC18 Moderate job postings (P2)
> **Implementation (22 Dec 2026):** built as specified. Administration has a "Moderate job postings" list (keyword and visibility filters) and a detail screen with Hide and Restore sheets. The reason is a category (misleading, prohibited, fraud) plus an optional note when hiding, and free text when restoring. A stale job (A3) answers 409; the app reloads the job and asks again. The recruiter sees the reason on the posting card. A hidden job is 404 for students who have not applied (A9).

**Actor:** Administrator.

**Basic flow:** Open a posting and its moderation history → review → Hide posting with a reason (misleading, prohibited or fraud) and confirm → save Hidden with the reason, administrator and time → the posting leaves search and accepts no new applications. The owner sees the reason.

**Alternative flows:**
- A1: Restore with a reason. Visibility is restored only, then publication, deadline and owner eligibility are re-evaluated.
- A2: a reason is required.
- A3: the posting changed during review. The system reloads and asks for confirmation again.
- A4: cancel.
- A5: saving fails. No partial change is made.

**Post-conditions:** Existing applications stay accessible, and moderation never changes recruitment status.

### UC19 Verify company account (P2)
> **Implementation (22 Dec 2026):** built as specified. The recruiter requests verification from Company Profile (registered business name and registration number; the profile must be complete). Administration has a "Verify companies" list (Pending first) and a detail screen with the company profile, the company's earlier requests, and Verify and Reject sheets that need a note. A decision made on a changed request (A3) answers 409 and the app reloads it. Renaming a Verified company removes the badge at once and opens a new Pending request (UC11 A3). The badge shows on job lists and job details as "Verified company".

**Actor:** Administrator. **Pre-conditions:** a Pending verification request from UC11.

**Basic flow:** Open the Pending list → view the company's identity and contact details → compare them with references → Verify with a review note → the system rechecks that the request has not changed and saves Verified with the reviewer, time and note → a Verified badge appears on the company and its jobs.

**Alternative flows:**
- A1: Reject with a reason. No badge is shown.
- A2: more review is needed. The request stays Pending.
- A3: the request changed. The system reloads.
- A4: the recruiter resubmits after a rejection. A new Pending review is created and the history is kept.
- A5: saving fails. No badge is shown.

**Post-conditions:** Verification does not grant admin rights, publish jobs or guarantee acceptance. An unverified but complete company can still use P1.
