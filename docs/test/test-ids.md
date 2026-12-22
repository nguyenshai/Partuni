# Mobile testIDs

Single list of every `testID` in the PartUni mobile app. Maestro/Detox flows and Jest tests find elements by these IDs, so they must match the code exactly.

## Format (R5)

- `<screen>.<element>` in lowerCamel, for example `signIn.email` or `applicants.acceptButton`.
- A list item is `<screen>.item.<id>`, for example `jobs.item.<jobId>`. A button inside one item adds the id at the end, for example `cvs.removeButton.<cvId>`.
- A `Choice` (single-select) has one ID for the group. Each option is `<group ID>.<value>`, for example `register.role.STUDENT`.
- The Retry button of a failed load is `<screen>.retryButton`.
- `<id>` means a runtime value (job id, CV id, application id, account id). See `docs/test/test-data.md` for seed IDs.

## Rules

- Changing, renaming or removing an ID means updating this file in the same commit and posting on Discord, because other people's tests depend on it (P-q).
- A new ID goes in this file before the screen that uses it is built.
- Sections marked "Planned" are not in the code yet. They move up into the "Existing" table when the screen is built.
- Server error banners and empty-state texts have no ID yet. Tests match them by text.

---

## Sign in (`app/(auth)/sign-in.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| signIn | `signIn.email` | Email input |
| signIn | `signIn.password` | Password input |
| signIn | `signIn.submitButton` | "Sign in" button |
| signIn | `signIn.registerLink` | "Create an account" link to Register |

## Register (`app/(auth)/register.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| register | `register.fullName` | Full name input |
| register | `register.email` | Email input |
| register | `register.password` | Password input |
| register | `register.role` | Role choice group (options `register.role.STUDENT`, `register.role.RECRUITER`) |
| register | `register.submitButton` | "Create account" button |
| register | `register.signInInsteadLink` | "Sign in instead" link (shown after a 409 email-taken error) |
| register | `register.signInLink` | "Sign in" link at the bottom |

## Student jobs list (`app/(student)/jobs/index.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| tabs | `tabs.explore`, `tabs.applications`, `tabs.profile` | Student bottom tab bar (replaces the "Applications" and "Profile" header buttons) |
| jobs | `jobs.cvsButton` | "My CVs" header button |
| jobs | `jobs.signOutButton` | "Sign out" header button |
| jobs | `jobs.keyword` | Keyword input |
| jobs | `jobs.filtersToggle` | "Filters" button, opens the filter sheet |
| jobs | `jobs.applyFiltersButton` | "Apply filters" button in the sheet |
| jobs | `jobs.city` | City filter input |
| jobs | `jobs.filterPayPeriod` | Pay period choice group "Per month / Per hour" in the sheet (options `jobs.filterPayPeriod.<value>`) |
| jobs | `jobs.filterSlots` | Working days and times grid in the sheet (cells `jobs.filterSlots.<DAY>_<PERIOD>`, e.g. `SAT_MORNING`) |
| jobs | `jobs.salaryMin` | Salary min input |
| jobs | `jobs.salaryMax` | Salary max input |
| jobs | `jobs.skills` | Skills filter input |
| jobs | `jobs.clearFiltersButton` | "Clear all filters" button in the sheet |
| jobs | `jobs.searchButton` | "Search" button |
| jobs | `jobs.retryButton` | Retry button of the error banner |
| jobs | `jobs.loadMoreButton` | "Load more" button under the job list |
| jobs | `jobs.item.<jobId>` | One job card |

## Job detail (`app/(student)/jobs/[id]/index.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| jobDetail | `jobDetail.retryButton` | Retry button of the error banner |
| jobDetail | `jobDetail.applyButton` | "Apply" button (disabled when the job is not accepting applications) |
| jobDetail | `jobDetail.viewApplicationButton` | "View my application" button (shown when already applied) |

## Apply (`app/(student)/jobs/[id]/apply.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| apply | `apply.retryButton` | Retry button of the error banner |
| apply | `apply.viewApplicationButton` | "View my application" button (already applied) |
| apply | `apply.backButton` | "Back to job" button (job closed, or review step when not open) |
| apply | `apply.cv.<cvId>` | One CV radio row in the CV picker |
| apply | `apply.goToCvsButton` | "Go to My CVs" button (empty CV library) |
| apply | `apply.manageCvsButton` | "Manage CV library" link |
| apply | `apply.coverNote` | Cover note input |
| apply | `apply.reviewButton` | "Review application" button |
| apply | `apply.confirmButton` | "Confirm submission" button (review step) |
| apply | `apply.viewApplicationsButton` | "View My Applications" button (application received) |
| apply | `apply.backToExploreButton` | "Back to Explore" button (application received) |
| apply | `apply.editButton` | "Edit" button (review step) |
| apply | `apply.profileSummary` | Profile summary block (review step) |
| apply | `apply.editProfileButton` | "Edit profile" button (review step, shown when the profile is incomplete) |

## Application detail (`app/(student)/applications/[id].tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| application | `application.retryButton` | Retry button of the error banner |
| application | `application.viewJobButton` | "View job" button |
| application | `application.backToJobsButton` | "Back to jobs" button |
| application | `application.openCvButton` | Open the submitted CV |
| application | `application.history` | Status history block |

## My applications (`app/(student)/applications/index.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| applications | `applications.statusFilter` | Status choice group (values `ALL`, `PENDING`, `ACCEPTED`, `REJECTED`, so options are `applications.statusFilter.<value>`) |
| applications | `applications.item.<applicationId>` | One application row |
| applications | `applications.empty` | Empty-state text |
| applications | `applications.retryButton` | Retry button of the error banner |
| applications | `applications.browseJobsButton` | "Browse jobs" button in the empty state (UC10 A1, opens the jobs list) |

## My CVs (`app/(student)/cvs.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| cvs | `cvs.chooseButton` | "Choose PDF" button (no file picked yet) |
| cvs | `cvs.displayName` | Document name input (after a file is picked) |
| cvs | `cvs.uploadButton` | "Upload" button |
| cvs | `cvs.scanButton` | "Scan a paper CV with the camera" button (opens the Scan CV screen) |
| cvs | `cvs.chooseAnotherButton` | "Choose another file" button |
| cvs | `cvs.retryButton` | Retry button of the CV list error banner |
| cvs | `cvs.item.<cvId>` | One CV card |
| cvs | `cvs.openButton.<cvId>` | "Open" button inside that CV card |
| cvs | `cvs.removeButton.<cvId>` | "Remove" button inside that CV card |
| cvs | `cvs.renameButton.<cvId>` | "Rename" button inside that CV card |
| cvs | `cvs.renameInput` | Name input of the rename sheet |
| cvs | `cvs.renameSaveButton` | "Save name" button of the rename sheet |
| cvs | `cvs.renameCancelButton` | "Cancel" button of the rename sheet |

## Recruiter postings list (`app/(recruiter)/jobs/index.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| tabs | `tabs.jobs`, `tabs.company` | Recruiter bottom tab bar (replaces the "Company" header button) |
| recruiterJobs | `recruiterJobs.signOutButton` | "Sign out" header button |
| recruiterJobs | `recruiterJobs.createButton` | "Create posting" button |
| recruiterJobs | `recruiterJobs.retryButton` | Retry button of the error banner |
| recruiterJobs | `recruiterJobs.item.<jobId>` | One posting card |
| recruiterJobs | `recruiterJobs.applicants.<jobId>` | "Applicants (n)" button on a non-draft posting |
| recruiterJobs | `recruiterJobs.reason.<jobId>` | Text "Hidden by an administrator: reason" on a hidden posting |

## Job editor (`app/(recruiter)/jobs/editor.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| jobEditor | `jobEditor.retryButton` | Retry button of the error banner |
| jobEditor | `jobEditor.companyButton` | "Open company profile" button (shown on the company error) |
| jobEditor | `jobEditor.title` | Title input |
| jobEditor | `jobEditor.description` | Description input |
| jobEditor | `jobEditor.requirements` | Requirements input |
| jobEditor | `jobEditor.skills` | Required skills input |
| jobEditor | `jobEditor.city` | City input |
| jobEditor | `jobEditor.employmentType` | Employment type choice group (options `jobEditor.employmentType.<value>`) |
| jobEditor | `jobEditor.workArrangement` | Work arrangement choice group (options `jobEditor.workArrangement.<value>`) |
| jobEditor | `jobEditor.schedule` | Schedule input |
| jobEditor | `jobEditor.deadline` | Deadline input (YYYY-MM-DD) |
| jobEditor | `jobEditor.payPeriod` | Pay period choice group "Per month / Per hour" (options `jobEditor.payPeriod.<value>`) |
| jobEditor | `jobEditor.slots` | Working days and times grid (cells `jobEditor.slots.<DAY>_<PERIOD>`, e.g. `SAT_MORNING`) |
| jobEditor | `jobEditor.salaryMin` | Salary min input |
| jobEditor | `jobEditor.salaryMax` | Salary max input |
| jobEditor | `jobEditor.saveDraftButton` | "Save draft" button (new or DRAFT posting) |
| jobEditor | `jobEditor.publishButton` | "Publish" button (new or DRAFT posting) |
| jobEditor | `jobEditor.deleteButton` | "Delete draft" button (DRAFT posting) |
| jobEditor | `jobEditor.saveButton` | "Save changes" button (PUBLISHED or CLOSED posting) |
| jobEditor | `jobEditor.closeButton` | "Close posting" button (PUBLISHED posting) |
| jobEditor | `jobEditor.reopenDeadline` | New deadline input (CLOSED posting) |
| jobEditor | `jobEditor.reopenButton` | "Reopen" button (CLOSED posting) |
| jobEditor | `jobEditor.applicantsButton` | "View applicants" button (PUBLISHED or CLOSED posting) |

## Company profile (`app/(recruiter)/company.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| company | `company.retryButton` | Retry button of the error banner |
| company | `company.name` | Company name input |
| company | `company.description` | Description input |
| company | `company.city` | City or province input |
| company | `company.contactEmail` | Contact email input |
| company | `company.website` | Website input |
| company | `company.phone` | Phone input |
| company | `company.industry` | Industry input |
| company | `company.saveButton` | "Save" button |
| company | `company.requestVerificationButton` | "Request verification" button (complete profile, no pending or verified request), opens the sheet |
| company | `company.verificationNote` | Reviewer note text (REJECTED) |
| company | `company.verificationPending` | "An administrator is reviewing your request" text |
| company | `company.businessName` | Registered business name input (in the sheet) |
| company | `company.businessReference` | Business registration number input (in the sheet) |
| company | `company.submitVerificationButton` | "Send request" button in the sheet |
| company | `company.cancelVerificationButton` | "Cancel" button in the sheet |

## Applicants list (`app/(recruiter)/applicants/index.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| applicants | `applicants.statusFilter` | Status choice group (options `applicants.statusFilter.<value>`) |
| applicants | `applicants.item.<applicationId>` | One applicant row |
| applicants | `applicants.empty` | Empty-state text |
| applicants | `applicants.retryButton` | Retry button of the error banner (not shown on a 403) |
| applicants | `applicants.loadMoreButton` | "Load more" button under the applicant list |

## Applicant review (`app/(recruiter)/applicants/[id].tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| applicant | `applicant.retryButton` | Retry button of the error banner |
| applicant | `applicant.openCvButton` | Open the applicant's CV |
| applicant | `applicant.message` | Decision message input (PENDING only) |
| applicant | `applicant.updateStatusButton` | "Update status" button (PENDING only) |
| applicant | `applicant.acceptButton` | "Accepted" option (choose next status) |
| applicant | `applicant.rejectButton` | "Rejected" option (choose next status) |
| applicant | `applicant.continueButton` | "Continue to review" button |
| applicant | `applicant.cancelButton` | "Cancel" button (back to the details) |
| applicant | `applicant.confirmButton` | "Confirm acceptance" / "Confirm rejection" button |
| applicant | `applicant.backButton` | "Back" button (confirm step) |
| applicant | `applicant.emailButton` | Email the applicant |
| applicant | `applicant.callButton` | Call the applicant |
| applicant | `applicant.noContact` | "No contact details" text |
| applicant | `applicant.history` | Status history block |

## Student profile (`app/(student)/profile.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| profile | `profile.retryButton` | Retry button of the error banner |
| profile | `profile.fullName` | Full name input |
| profile | `profile.contactEmail` | Contact email input |
| profile | `profile.phone` | Phone input |
| profile | `profile.education` | Education input |
| profile | `profile.skills` | Skills input |
| profile | `profile.experience` | Experience input |
| profile | `profile.availability` | Availability input |
| profile | `profile.linkLabel.<i>` | Label input of link number i |
| profile | `profile.linkUrl.<i>` | URL input of link number i |
| profile | `profile.removeLink.<i>` | Remove button of link number i |
| profile | `profile.addLink` | "Add link" button |
| profile | `profile.saveButton` | "Save" button |

## Scan CV (`app/(student)/scan-cv.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| scanCv | `scanCv.captureButton` | "Take first photo" / "Add another page" button (opens the camera) |
| scanCv | `scanCv.page.<i>` | Card of page number i (counted from 0) |
| scanCv | `scanCv.moveUp.<i>`, `scanCv.moveDown.<i>` | Move page i earlier or later |
| scanCv | `scanCv.retake.<i>` | "Retake" button of page i |
| scanCv | `scanCv.remove.<i>` | "Remove" button of page i |
| scanCv | `scanCv.displayName` | CV name input |
| scanCv | `scanCv.uploadButton` | "Create PDF and upload" button |
| scanCv | `scanCv.fileError` | The server's file error, when different from the banner |

## Admin users (`app/(admin)/users/index.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| adminUsers | `adminUsers.signOutButton` | "Sign out" button in the header |
| adminUsers | `adminUsers.jobsButton` | "Moderate job postings" button (opens the job list) |
| adminUsers | `adminUsers.verificationsButton` | "Verify companies" button (opens the request list) |
| adminUsers | `adminUsers.search` | Search input |
| adminUsers | `adminUsers.searchButton` | Search button |
| adminUsers | `adminUsers.roleFilter` | Role choice group (values `ALL`, `STUDENT`, `RECRUITER`, `ADMINISTRATOR`, so options are `adminUsers.roleFilter.<value>`) |
| adminUsers | `adminUsers.stateFilter` | State choice group (values `ALL`, `ACTIVE`, `SUSPENDED`, so options are `adminUsers.stateFilter.<value>`) |
| adminUsers | `adminUsers.item.<accountId>` | One account row |
| adminUsers | `adminUsers.empty` | Empty-state text |
| adminUsers | `adminUsers.retryButton` | Retry button of the error banner |

## Admin user detail (`app/(admin)/users/[id].tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| adminUser | `adminUser.retryButton` | Retry button of the error banner |
| adminUser | `adminUser.history` | State history block |
| adminUser | `adminUser.reason` | Suspension reason input (in the suspend sheet) |
| adminUser | `adminUser.suspendButton` | "Suspend account" button, opens the sheet |
| adminUser | `adminUser.reactivateButton` | "Reactivate account" button (SUSPENDED account), opens the sheet |
| adminUser | `adminUser.confirmButton` | "Suspend" / "Reactivate" button in the sheet |
| adminUser | `adminUser.cancelButton` | "Cancel" button in the sheet |
| adminUser | `adminUser.ownAccount` | "You cannot suspend your own account." text |

## Admin job postings (`app/(admin)/jobs/index.tsx`, `app/(admin)/jobs/[id].tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| adminJobs | `adminJobs.search` | Search input (title or company) |
| adminJobs | `adminJobs.searchButton` | Search button |
| adminJobs | `adminJobs.visibilityFilter` | Visibility choice group (values `ALL`, `VISIBLE`, `HIDDEN`, options are `adminJobs.visibilityFilter.<value>`) |
| adminJobs | `adminJobs.item.<jobId>` | One job row |
| adminJobs | `adminJobs.empty` | Empty-state text |
| adminJobs | `adminJobs.retryButton` | Retry button of the error banner |
| adminJob | `adminJob.retryButton` | Retry button of the error banner |
| adminJob | `adminJob.history` | Moderation history block |
| adminJob | `adminJob.hideButton` | "Hide job" button, opens the sheet |
| adminJob | `adminJob.restoreButton` | "Restore job" button (hidden job), opens the sheet |
| adminJob | `adminJob.category` | Reason category choice (values `MISLEADING`, `PROHIBITED`, `FRAUD`, options are `adminJob.category.<value>`) |
| adminJob | `adminJob.note` | Optional note input in the hide sheet |
| adminJob | `adminJob.reason` | Reason input in the restore sheet |
| adminJob | `adminJob.confirmButton` | "Hide" / "Restore" button in the sheet |
| adminJob | `adminJob.cancelButton` | "Cancel" button in the sheet |

## Admin company verification (`app/(admin)/verifications/index.tsx`, `app/(admin)/verifications/[id].tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| adminVerifications | `adminVerifications.statusFilter` | Status choice group (values `PENDING`, `VERIFIED`, `REJECTED`, `ALL`, options are `adminVerifications.statusFilter.<value>`) |
| adminVerifications | `adminVerifications.item.<id>` | One request row |
| adminVerifications | `adminVerifications.empty` | Empty-state text |
| adminVerifications | `adminVerifications.retryButton` | Retry button of the error banner |
| adminVerification | `adminVerification.retryButton` | Retry button of the error banner |
| adminVerification | `adminVerification.profile` | Company profile block |
| adminVerification | `adminVerification.history` | All requests of the company |
| adminVerification | `adminVerification.verifyButton` | "Verify company" button (PENDING), opens the sheet |
| adminVerification | `adminVerification.rejectButton` | "Reject" button (PENDING), opens the sheet |
| adminVerification | `adminVerification.note` | Review note input in the sheet |
| adminVerification | `adminVerification.confirmButton` | "Verify" / "Reject" button in the sheet |
| adminVerification | `adminVerification.cancelButton` | "Cancel" button in the sheet |

---

## Planned (not in the code yet)

None. Add new IDs here before their screen is built, and move them up when it is.
