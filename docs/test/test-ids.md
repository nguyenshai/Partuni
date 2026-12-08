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
| signIn | `signIn.submitButton` | "Log in" button |
| signIn | `signIn.registerLink` | "Create one" link to Register |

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
| jobs | `jobs.cvsButton` | "My CVs" header button |
| jobs | `jobs.signOutButton` | "Sign out" header button |
| jobs | `jobs.keyword` | Keyword input |
| jobs | `jobs.filtersToggle` | "Show filters / Hide filters" toggle |
| jobs | `jobs.city` | City filter input |
| jobs | `jobs.salaryMin` | Salary min input |
| jobs | `jobs.salaryMax` | Salary max input |
| jobs | `jobs.skills` | Skills filter input |
| jobs | `jobs.clearFiltersButton` | "Clear filters" button |
| jobs | `jobs.searchButton` | "Search" button |
| jobs | `jobs.retryButton` | Retry button of the error banner |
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
| apply | `apply.editButton` | "Edit" button (review step) |

## Application detail (`app/(student)/applications/[id].tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| application | `application.retryButton` | Retry button of the error banner |
| application | `application.viewJobButton` | "View job" button |
| application | `application.backToJobsButton` | "Back to jobs" button |

## My CVs (`app/(student)/cvs.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| cvs | `cvs.chooseButton` | "Choose PDF" button (no file picked yet) |
| cvs | `cvs.displayName` | Document name input (after a file is picked) |
| cvs | `cvs.uploadButton` | "Upload" button |
| cvs | `cvs.chooseAnotherButton` | "Choose another file" button |
| cvs | `cvs.retryButton` | Retry button of the CV list error banner |
| cvs | `cvs.item.<cvId>` | One CV card |
| cvs | `cvs.removeButton.<cvId>` | "Remove" button inside that CV card |

## Recruiter postings list (`app/(recruiter)/jobs/index.tsx`)

| Screen | testID | Element |
| --- | --- | --- |
| recruiterJobs | `recruiterJobs.companyButton` | "Company" header button |
| recruiterJobs | `recruiterJobs.signOutButton` | "Sign out" header button |
| recruiterJobs | `recruiterJobs.createButton` | "Create posting" button |
| recruiterJobs | `recruiterJobs.retryButton` | Retry button of the error banner |
| recruiterJobs | `recruiterJobs.item.<jobId>` | One posting card |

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
| jobEditor | `jobEditor.salaryMin` | Salary min input |
| jobEditor | `jobEditor.salaryMax` | Salary max input |
| jobEditor | `jobEditor.saveDraftButton` | "Save draft" button (new or DRAFT posting) |
| jobEditor | `jobEditor.publishButton` | "Publish" button (new or DRAFT posting) |
| jobEditor | `jobEditor.deleteButton` | "Delete draft" button (DRAFT posting) |
| jobEditor | `jobEditor.saveButton` | "Save changes" button (PUBLISHED or CLOSED posting) |
| jobEditor | `jobEditor.closeButton` | "Close posting" button (PUBLISHED posting) |
| jobEditor | `jobEditor.reopenDeadline` | New deadline input (CLOSED posting) |
| jobEditor | `jobEditor.reopenButton` | "Reopen" button (CLOSED posting) |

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

---

## Planned (not in the code yet)

Added by the Sprint 5 tasks listed. Move each ID into its section above when its screen is built.

### Profile (Task 5, UC03, B002) `app/(student)/profile.tsx`

| Screen | testID | Element |
| --- | --- | --- |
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
| profile | `profile.retryButton` | Retry button of the error banner |

### Additions to existing screens (Task 5)

| Screen | testID | Element |
| --- | --- | --- |
| apply | `apply.profileSummary` | Profile summary block on the Apply screen |
| apply | `apply.editProfileButton` | Button from Apply to the profile screen |
| jobs | `jobs.profileButton` | Profile header button on the student jobs list |

### My applications (Task 6, UC10) `app/(student)/applications/index.tsx` and `[id].tsx`

| Screen | testID | Element |
| --- | --- | --- |
| applications | `applications.statusFilter` | Status choice group (values `ALL`, `PENDING`, `ACCEPTED`, `REJECTED`, so options are `applications.statusFilter.<value>`) |
| applications | `applications.item.<applicationId>` | One application row |
| applications | `applications.empty` | Empty-state text |
| applications | `applications.retryButton` | Retry button of the error banner |
| application | `application.openCvButton` | Open the submitted CV |
| application | `application.history` | Status history block |
| jobs | `jobs.applicationsButton` | "My applications" header button on the student jobs list |

### Applicants (Task 7, UC13-UC16) `app/(recruiter)/applicants/index.tsx` and `[id].tsx`

| Screen | testID | Element |
| --- | --- | --- |
| applicants | `applicants.statusFilter` | Status choice group (options `applicants.statusFilter.<value>`) |
| applicants | `applicants.item.<applicationId>` | One applicant row |
| applicants | `applicants.empty` | Empty-state text |
| applicants | `applicants.retryButton` | Retry button of the error banner |
| applicant | `applicant.openCvButton` | Open the applicant's CV |
| applicant | `applicant.message` | Message input |
| applicant | `applicant.acceptButton` | "Accept" button |
| applicant | `applicant.rejectButton` | "Reject" button |
| applicant | `applicant.emailButton` | Email the applicant |
| applicant | `applicant.callButton` | Call the applicant |
| applicant | `applicant.noContact` | "No contact details" text |
| applicant | `applicant.history` | Status history block |
| recruiterJobs | `recruiterJobs.applicants.<jobId>` | Applicants button on a posting in the recruiter list |
| jobEditor | `jobEditor.applicantsButton` | Applicants button in the job editor |

### Admin users (Task 8, UC17) `app/(admin)/users/index.tsx` and `[id].tsx`

| Screen | testID | Element |
| --- | --- | --- |
| adminUsers | `adminUsers.search` | Search input |
| adminUsers | `adminUsers.searchButton` | Search button |
| adminUsers | `adminUsers.roleFilter` | Role choice group (values `ALL`, `STUDENT`, `RECRUITER`, `ADMINISTRATOR`, so options are `adminUsers.roleFilter.<value>`) |
| adminUsers | `adminUsers.stateFilter` | State choice group (values `ALL`, `ACTIVE`, `SUSPENDED`, so options are `adminUsers.stateFilter.<value>`) |
| adminUsers | `adminUsers.item.<accountId>` | One account row |
| adminUsers | `adminUsers.empty` | Empty-state text |
| adminUsers | `adminUsers.retryButton` | Retry button of the error banner |
| adminUser | `adminUser.reason` | Suspension reason input |
| adminUser | `adminUser.suspendButton` | "Suspend" button |
| adminUser | `adminUser.reactivateButton` | "Reactivate" button |
| adminUser | `adminUser.history` | State history block |
