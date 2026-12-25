# Missing Use-Case Functions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Native, already chosen) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement every function in the use-case specification that the app does not have yet.

**Architecture:** Each task is one vertical slice (backend route, then mobile screen) that can ship alone. Backend code stays grouped by feature (Controller → Service → Repository); mobile code stays in `features/<name>/{api,hooks,screens}`. Phases 1 and 2 finish the P1 use cases; phase 3 adds the P2 ones.

**Tech Stack:** Java 21, Spring Boot 3.5, PostgreSQL 16, JUnit + Testcontainers; Expo SDK 58, Expo Router, NativeWind, Jest.

**Spec:** [docs/requirements-and-use-cases.md](../../../requirements-and-use-cases.md), [docs/api.md](../../../api.md), [docs/decisions.md](../../../decisions.md)

## Phases and tasks

| Phase | Task | Use case | Backend change | Size |
|---|---|---|---|---|
| 1. Small P1 gaps | 1. Download own CV | UC04 | none | S |
| | 2. Rename CV | UC04 | new route | S |
| | 3. Cancel keeps old filters | UC07 A2 | none | S |
| | 4. "Load more" paging | UC06, UC13 | query params | M |
| 2. Missing filters | 5. Pay period | UC07, UC12 | 1 column | M |
| | 6. Days and time slots | UC07, UC12 | 1 table | L |
| 3. P2 | 7. Moderate job postings | UC18 | 1 table, 1 column, admin routes | L |
| | 8. Company verification | UC19, UC11 A2/A3 | 1 table, routes | L |
| | 9. Scan CV | UC05 | none | M |

## Decisions to confirm before the phase that uses them

The tasks assume the option marked **(recommended)**.

**Task 6, how a job's working time is stored**
- **Structured slots (recommended):** recruiter ticks day × period; exact filtering; needs a table and a form change.
- Text search in the existing `schedule` field: no schema change; results are unreliable.
- Keep D7 (no schedule filter): no work; UC07 stays partial.

**Task 6, when a job matches the schedule filter**
- **All of the job's slots are inside the student's selection (recommended):** shows only jobs the student can fully attend; fewer results.
- At least one slot is inside the selection: more results; some jobs will not fit.

**Task 9, new mobile libraries (needs your approval)**
- **`expo-image-picker` + `expo-print` (recommended):** system camera, PDF built from HTML, runs in Expo Go.
- `expo-camera` + a PDF library: custom camera screen; more code, may need a development build.

## Global Constraints

- Existing API responses keep their shape: new request fields and query params are optional, new response fields are added only. Installed APKs must keep working.
- Schema changes go in `backend/src/main/resources/db/schema.sql`, idempotent (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`), and are mirrored in the JPA entity (D12: no migration tool).
- Error body is `{"message", "fields"?}`; another user's record is 404 (CVs, applications) or 403 (recruiter jobs), as today.
- Every mobile `testID` is a literal string, listed in `mobile/src/__tests__/testids.txt` (sorted) and `docs/test/test-ids.md`.
- Mobile copy is in English; colours come from the Tailwind tokens.
- Each task updates `docs/api.md` (routes) and, when it closes a decision, `docs/decisions.md`.
- CV files: PDF, readable, not password-protected, at most 10 MB (BR04).
- Commit after each task on `rewrite`; no push without asking.
- This PC is short on memory: do not run Testcontainers tests while the emulator is open.

## Review Focus

1. A student scrolls to page 2 while a new job is published: the list must not show the same job twice.
2. An existing job has no pay period or no slots: it must still save, publish and appear in unfiltered search.
3. An admin hides a job while a student is on the Apply screen: submission is refused, nothing is created.
4. A recruiter renames a verified company: the badge disappears at once, on job lists too.
5. A scanned CV of many pages passes 10 MB: the student is told why and keeps the captured pages.

Tasks 4, 5, 6, 7, 8 and 9 carry the tests for these.

## Test commands

- Backend, one class: `cd backend && ./mvnw test -Dtest=<ClassName>` (Docker must be running)
- Backend, all: `cd backend && ./mvnw test`
- Mobile: `cd mobile && npm run typecheck && npm test`

Each task follows the same order: write the listed tests, run them and see them fail, implement, run them and see them pass, commit.

---

## Phase 1: small P1 gaps

### Task 1: Download own CV (UC04 A2)

**Files:**
- Modify: `mobile/src/features/cvs/api.ts`, `hooks/useCvList.ts`, `screens/CvListScreen.tsx`
- Test: `mobile/src/shared/api/__tests__/api.test.ts`

**Interfaces:**
- Consumes: `openPdf(path: string, fileName: string)` from `@/shared/lib/pdf`; backend `GET /cvs/{id}/download` (exists).
- Produces: `cvDownloadPath(id: string): string`.

- [ ] **Step 1:** Test `cvDownloadPath encodes the id`: `expect(cvDownloadPath("a/b")).toBe("/cvs/a%2Fb/download")`.
- [ ] **Step 2:** Add `cvDownloadPath`; in `useCvList` add `openCv(cv)` with the same double-tap guard as `useApplicationDetails.openCv`.
- [ ] **Step 3:** Add an "Open" button per CV, `testID={`cvs.openButton.${cv.id}`}`.
- [ ] **Step 4:** Run the mobile commands. Commit `feat(mobile): open own CV from the library`.

### Task 2: Rename CV (UC04 A2, replaces D6)

**Files:**
- Create: `backend/src/main/java/com/partuni/cv/RenameRequest.java`
- Modify: `cv/CVController.java`, `cv/CVService.java`, `cv/CVVersion.java`; `mobile/src/shared/api/client.ts` (add `"PATCH"` to `method`), `features/cvs/{api,hooks,screens}`
- Test: `backend/src/test/java/com/partuni/cv/CVControllerIT.java`

**Interfaces:**
- Produces: `PATCH /cvs/{id}` body `{"displayName": string}` → 200 `CVResponse`; `CVService.rename(UUID studentId, UUID cvId, String displayName): CVResponse`; `renameCv(id: string, displayName: string): Promise<CVResponse>`.

- [ ] **Step 1:** Tests in `CVControllerIT`:
  - `rename200TrimsTheName`: `"  New name "` → 200, `displayName` is `"New name"`, `originalFilename` unchanged.
  - `rename400BlankOrTooLong`: `""` and 256 characters → 400 with `fields.displayName`.
  - `rename404OtherStudentsOrRemovedCv` → 404.
  - `renameDoesNotChangeSubmittedApplication`: after a rename, the earlier application shows the old name to the student (`cvDisplayName`) and to the recruiter (`cv.displayName`) (BR06).
- [ ] **Step 2:** Snapshot the name first: today `ApplicationService` and `RecruiterApplicationService` read it live from `cv_version`. Add `submitted_information.cv_display_name VARCHAR(255)` (in `schema.sql` and `SubmittedInformation`), set it at apply time, read it in both services, and backfill old rows in `schema.sql`: `UPDATE submitted_information s SET cv_display_name = c.display_name FROM application a JOIN cv_version c ON c.cv_version_id = a.submitted_cv_version_id WHERE a.application_id = s.application_id AND s.cv_display_name IS NULL;`
- [ ] **Step 3:** Implement route, service (reuse `MAX_NAME` and the existing ownership helper) and entity method `rename(String)`.
- [ ] **Step 4:** Mobile: "Rename" opens `BottomSheet` with `cvs.renameInput`, `cvs.renameSaveButton`, `cvs.renameCancelButton`.
- [ ] **Step 5:** Run backend and mobile tests; update `docs/api.md`, `docs/decisions.md` (D6). Commit `feat: rename a CV`.

### Task 3: Closing the filter sheet keeps the old filters (UC07 A2)

**Files:**
- Create: `mobile/src/features/jobs/filterForm.ts`, `features/jobs/__tests__/filterForm.test.ts`
- Modify: `features/jobs/hooks/useJobsList.ts`, `screens/JobsListScreen.tsx`

**Interfaces:**
- Produces: `type FilterForm = { city: string; salaryMin: string; salaryMax: string; skills: string }`; `EMPTY_FILTERS: FilterForm`; `toSearchParams(keyword: string, f: FilterForm): { params: JobSearchParams; chips: string[]; errors: Record<string, string> }`. Tasks 5 and 6 add fields to `FilterForm`.

- [ ] **Step 1:** Tests: empty form gives no params and no chips; `salaryMin: "10", salaryMax: "5"` gives `errors.salaryMax`; `skills: "Excel, , English"` gives `skills: "Excel,English"`.
- [ ] **Step 2:** Move the parsing from `useJobsList.search` into `toSearchParams`. Keep two states: `draft` (the sheet) and `appliedForm`. Opening the sheet copies `appliedForm` into `draft`; only "Apply filters" and "Clear all filters" write `appliedForm`; "Search" uses `appliedForm`.
- [ ] **Step 3:** Run mobile commands. Also fix the stale UC03 note in `docs/requirements-and-use-cases.md`. Commit `fix(mobile): closing the filter sheet discards edits`.

### Task 4: "Load more" paging (UC06 A3, UC13 A3)

**Files:**
- Create: `backend/src/main/java/com/partuni/common/web/PageParams.java`, `mobile/src/shared/lib/usePagedLoad.ts`, `mobile/src/shared/lib/pages.ts`, its test
- Modify: `job/student/{JobController,StudentJobService}.java`, `application/recruiter/{RecruiterApplicationController,RecruiterApplicationService}.java`, `application/domain/ApplicationRepository.java`, both mobile list screens and their `api.ts`

**Interfaces:**
- Produces: query params `page` (0-based) and `size` (1–50) on `GET /jobs` and `GET /recruiter/jobs/{jobId}/applications`; both omitted → the full list, as today. `PageParams.of(Integer page, Integer size): Optional<Pageable>`. Mobile `PAGE_SIZE = 20`, `appendPage<T>(old: T[], next: T[], id: (t: T) => string): T[]`, `usePagedLoad<T>(load: (page: number) => Promise<T[]>, id)` returning `{ data, loading, error, reload, loadMore, hasMore }` with `hasMore = lastBatch.length === PAGE_SIZE`.

- [ ] **Step 1:** Backend tests in `JobSearchControllerIT` and `RecruiterApplicationControllerIT`: with 3 rows, `page=0&size=2` returns 2, `page=1&size=2` returns 1, no params returns 3; `size=0`, `size=51`, `page=-1` → 400.
- [ ] **Step 2:** Implement with `findAll(spec, pageable)` / a `Pageable` repository method, keeping the current sort.
- [ ] **Step 3:** Mobile test `appendPage skips ids already shown` (Review Focus 1): `appendPage([a, b], [b, c], id)` → `[a, b, c]`.
- [ ] **Step 4:** "Load more" button: `jobs.loadMoreButton`, `applicants.loadMoreButton`. A new search or filter goes back to page 0. A failed "load more" keeps the rows and offers retry.
- [ ] **Step 5:** Run all tests; update `docs/api.md`. Commit `feat: page through jobs and applicants`.

## Phase 2: missing filters

### Task 5: Pay period (UC07, UC12; replaces part of D7)

**Files:**
- Create: `backend/src/main/java/com/partuni/job/domain/PayPeriod.java`
- Modify: `schema.sql`, `job/domain/{JobPosting,JobInput,JobDetail,JobSearchCriteria,JobSpecifications,SalaryText}.java`, `job/student/JobSummary.java`, mobile posting form, `filterForm.ts`

**Interfaces:**
- Produces: `enum PayPeriod { HOUR, MONTH }`; column `job_posting.pay_period VARCHAR(10) NOT NULL DEFAULT 'MONTH'`; optional `payPeriod` in `JobInput` (null → `MONTH`), in job responses, and as `GET /jobs?payPeriod=`.

- [ ] **Step 1:** Tests: `SalaryTextTest` gives `"… VND/giờ"` for `HOUR` and keeps `"… VND/tháng"` for `MONTH`; `JobSearchControllerIT`: a salary filter without `payPeriod` matches monthly jobs only, with `HOUR` hourly only; an old request body without `payPeriod` saves `MONTH` (Review Focus 2).
- [ ] **Step 2:** Implement. The period predicate applies only when a salary bound is set.
- [ ] **Step 3:** Mobile: `Choice` "Per month / Per hour" in the job form (`jobForm.payPeriod`) and the filter sheet (`jobs.filterPayPeriod`); salary labels follow the choice.
- [ ] **Step 4:** Run all tests; update `docs/api.md`, `docs/database.md`, D7. Commit `feat: hourly or monthly pay`.

### Task 6: Days and time slots (UC07, UC12; rest of D7)

**Files:**
- Create: `backend/src/main/java/com/partuni/job/domain/WorkSlot.java`, `mobile/src/shared/components/SlotPicker.tsx`, `mobile/src/shared/lib/slots.ts` and its test
- Modify: `schema.sql`, `job/domain/{JobPosting,JobInput,JobDetail,JobSearchCriteria,JobSpecifications}.java`, `job/student/JobController.java`, mobile posting form, filter sheet, job details

**Interfaces:**
- Produces: a slot is a string `<DAY>_<PERIOD>`, `DAY` = `MON…SUN`, `PERIOD` = `MORNING|AFTERNOON|EVENING` (example `SAT_MORNING`); `@Embeddable`/value type `WorkSlot`; table `job_posting_slot(job_id UUID REFERENCES job_posting ON DELETE CASCADE, slot VARCHAR(16), PRIMARY KEY (job_id, slot))`; optional `slots: string[]` in `JobInput` and job detail; `GET /jobs?slots=SAT_MORNING,SUN_MORNING`. Mobile `<SlotPicker value={string[]} onChange testID />`.
- The free-text `schedule` stays and is still required to publish; slots are optional.

- [ ] **Step 1:** Backend tests: a job with `{SAT_MORNING}` matches `slots=SAT_MORNING,SUN_MORNING`; a job with `{SAT_MORNING, MON_EVENING}` does not; a job with no slots matches no slot filter and every search without one (Review Focus 2); `slots=XXX` → 400 with `fields.slots`.
- [ ] **Step 2:** Implement: `exists` a slot and `not exists` a slot outside the selection.
- [ ] **Step 3:** Mobile test: `toSlot`/`parseSlot` round-trip; `filterForm` sends `slots` joined with commas.
- [ ] **Step 4:** Grid of 7 days × 3 periods in the job form and filter sheet; show the slots on job details.
- [ ] **Step 5:** Add slots to some jobs in `seed.sql`; run all tests; update docs. Commit `feat: filter jobs by working days and times`.

## Phase 3: optional use cases (P2)

### Task 7: Moderate job postings (UC18)

**Files:**
- Create: `backend/src/main/java/com/partuni/admin/{AdminJobController,AdminJobService,JobModeration,JobModerationRepository}.java`, DTOs; `backend/src/test/java/com/partuni/admin/AdminJobControllerIT.java`; `mobile/app/(admin)/jobs/{index,[id]}.tsx`; `mobile/src/features/admin/screens/{JobList,JobModeration}Screen.tsx` with hooks
- Modify: `schema.sql`, `job/domain/JobPosting.java`, `job/student/StudentJobService.java`, `job/recruiter/RecruiterJobSummary.java`, `common/error/GlobalExceptionHandler.java`, recruiter job list

**Interfaces:**
- Produces: table `job_moderation(moderation_id, job_id, admin_account_id, action 'HIDE'|'RESTORE', reason TEXT NOT NULL, changed_at)`; `job_posting.version_no BIGINT NOT NULL DEFAULT 0` mapped with `@Version`; `GET /admin/jobs?keyword&visibility`, `GET /admin/jobs/{id}` (with `version` and history); `POST /admin/jobs/{id}/hide` `{category: 'MISLEADING'|'PROHIBITED'|'FRAUD', note?, version}`; `POST /admin/jobs/{id}/restore` `{reason, version}`; `moderationReason: string|null` in `RecruiterJobSummary`.

- [ ] **Step 1:** Tests: hide → gone from `GET /jobs`; detail is 404 for a student without an application and 200 for an applicant (A9); apply → refused and no row (Review Focus 3); restore keeps publication state and deadline; missing reason → 400; stale `version` → 409; repeated hide → 409; non-admin → 403; drafts are not listed.
- [ ] **Step 2:** Implement, saving the audit row in the same transaction (BR12). Map optimistic-lock failures to 409.
- [ ] **Step 3:** Mobile: "Jobs" entry in Administration; detail with Hide/Restore confirmed in a `BottomSheet`; on 409 reload and ask again; recruiter list shows the reason.
- [ ] **Step 4:** Run all tests; update docs. Commit `feat: admins can hide and restore job postings`.

### Task 8: Company verification (UC19, UC11 A2–A3)

**Files:**
- Create: `backend/src/main/java/com/partuni/company/{VerificationRequest,VerificationRepository,VerificationService}.java`, `admin/AdminVerificationController.java`, `AdminVerificationControllerIT.java`; `mobile/app/(admin)/verifications/{index,[id]}.tsx` with screens and hooks
- Modify: `schema.sql`, `company/{CompanyController,CompanyService,CompanyResponse}.java`, job responses, company profile screen, job list and details

**Interfaces:**
- Produces: table `company_verification(verification_id, company_id, business_name, business_reference, status 'PENDING'|'VERIFIED'|'REJECTED', review_note, reviewer_account_id, submitted_at, reviewed_at, version_no)`; `POST /recruiter/company/verification` `{businessName, businessReference}` → 201 (409 if one is pending); `verificationStatus` in `CompanyResponse`; `companyVerified: boolean` in job responses; `GET /admin/verifications?status=PENDING`, `GET /admin/verifications/{id}`, `POST /admin/verifications/{id}/decision` `{decision: 'VERIFIED'|'REJECTED', note, version}`.

- [ ] **Step 1:** Tests: request needs a complete profile; verify → badge `true`; reject → `false` and the recruiter can resubmit, history kept; renaming the company clears the badge in list and detail and opens a new pending request (Review Focus 4); decision with stale `version` or already decided → 409; blank note → 400; unverified company can still publish.
- [ ] **Step 2:** Implement; status of a company is that of its newest request.
- [ ] **Step 3:** Mobile: request form and status on Company Profile (`company.requestVerificationButton`); admin pending list and decision; "Verified" badge via `StateBadge`.
- [ ] **Step 4:** Run all tests; update docs. Commit `feat: company verification`.

### Task 9: Scan CV (UC05)

**Files:**
- Create: `mobile/src/features/cvs/screens/ScanCvScreen.tsx`, `hooks/useScanCv.ts`, `scan.ts` and its test, `mobile/app/(student)/scan-cv.tsx`
- Modify: `mobile/package.json`, `app.json` (camera permission text), `CvListScreen.tsx`

**Interfaces:**
- Consumes: `uploadCv(file: PickedFile, displayName?)`.
- Produces: `movePage(pages: string[], from: number, to: number): string[]`, `removePage(pages: string[], index: number): string[]`, `pagesHtml(base64Jpegs: string[]): string` (one A4 page per image).

- [ ] **Step 1:** After approval: `npx expo install expo-image-picker expo-print`.
- [ ] **Step 2:** Tests: `movePage` ignores out-of-range moves; `removePage` drops only that index; `pagesHtml` has one page break per page after the first.
- [ ] **Step 3:** Screen: capture, preview, retake, remove, reorder, name, build with `printToFileAsync`, upload. JPEG quality 0.6. Permission denied → message and back (A1).
- [ ] **Step 4:** Test `over 10 MB keeps the pages` (Review Focus 5): a failed upload leaves the page list unchanged and shows the server's `fields.file`.
- [ ] **Step 5:** Run mobile commands; check the camera flow on the emulator. Commit `feat(mobile): scan a paper CV into a PDF`.

## Final check after the last task

- [ ] Run all backend and mobile tests, then a live run on the emulator against a local backend.
- [ ] Update the coverage notes in `docs/requirements-and-use-cases.md`.
- [ ] Deploying to the VPS is a separate step that needs approval.
