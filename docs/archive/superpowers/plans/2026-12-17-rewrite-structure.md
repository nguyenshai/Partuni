# Rewrite: Move Every Feature Into Its Folder

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put all remaining mobile and backend code into the new layout without changing behaviour.

**Architecture:** Move files and split them; fix nothing on the way. Mobile gets one folder per feature; backend `job/` and `application/` are split into `domain/`, `student/`, `recruiter/`.

**Tech Stack:** Java 21, Spring Boot 3.5, Maven; Expo SDK 58, TypeScript, Jest.

**Spec:** `docs/archive/superpowers/specs/2026-12-17-rewrite-design.md`, sections 5 and 6. This plan changes the order in section 7: all moves first, fixes later.

## Global Constraints

- No behaviour change. Same API paths, status codes, texts, testIDs, database schema. No new dependencies.
- Defects seen on the way go into the "Defects found" table of `docs/archive/superpowers/rewrite-progress.md`; they are not fixed here.
- Test logic is not edited, only package names, import paths and class names of the services that are split. Counts stay at mobile ≥ 96 and backend 203.
- `shared/` never imports from `features/` (existing exception: fake data imports types).
- Work on `rewrite`, one commit per task, no push. Stage files by name; never `mobile/.env.example` or `backend/package-lock.json`.

## Review Focus

1. A testID disappears or is renamed while a screen is split: the list of testIDs must be identical (Tasks 2-4).
2. A screen stops reloading on return, loses the "Discard changes?" alert, or allows a double tap while busy: hooks keep the same effects and `busy` guards (Tasks 2-4).
3. An endpoint changes path or role rule after the Java move: the list of mappings must be identical (Tasks 6-7).
4. A route with `[id]` or query parameters no longer receives them (Tasks 2-4, bundle export; manual check in Task 8).
5. Fake-data passwords reach the release bundle (Task 5).

## Where each mobile file goes

Feature folders are under `mobile/src/features/`. Each has `api.ts`, `types.ts`, `hooks/`, `screens/`, and `components/` only when a screen needs splitting.

| Feature | Routes (`mobile/app/`) | Moved logic |
|---|---|---|
| `jobs` | `(student)/jobs/index`, `jobs/[id]/index` | `api/jobs.ts` |
| `applications` | `(student)/jobs/[id]/apply`, `applications/index`, `applications/[id]` | `api/applications.ts` |
| `cvs` | `(student)/cvs` | `api/cvs.ts` |
| `profile` | `(student)/profile` | `api/profile.ts`, `lib/profileForm.ts` |
| `company` | `(recruiter)/company` | `api/company.ts` |
| `postings` | `(recruiter)/jobs/index`, `jobs/editor` | `api/recruiterJobs.ts`, `lib/jobForm.ts` |
| `applicants` | `(recruiter)/applicants/index`, `applicants/[id]` | `api/recruiterApplications.ts`, `lib/contact.ts` |
| `admin` | `(admin)/users/index`, `users/[id]` | `api/admin.ts` |

For a screen `X`: `screens/XScreen.tsx` renders; `hooks/useX.ts` holds state, effects and actions; the route file is `export { default } from "@/features/<f>/screens/XScreen";`. `_layout.tsx` files and `app/index.tsx` stay as they are. A screen file over about 200 lines gets parts extracted to `components/`.

---

### Task 1: Guard tests

**Files:** Create `mobile/src/__tests__/structure.test.ts`, `mobile/src/__tests__/testids.txt`

- [ ] **Step 1:** Write `routes_areOneLineReExports`: every `.tsx` under `app/` except `_layout.tsx` and `app/index.tsx` consists of one `export { default } from "@/features/...";` line.
- [ ] **Step 2:** Write `testIds_unchanged`: collect every `testID`/`retryTestID` expression from `app/` and `src/`, sorted and unique; compare with `testids.txt`, recorded from the current code.
- [ ] **Step 3:** Run `npx jest structure`. Expected: `testIds_unchanged` passes, `routes_areOneLineReExports` FAILS and lists the unmoved routes. It stays failing until Task 4; commit it with `test.failing` and switch to `test` in Task 4.
- [ ] **Step 4:** Commit `test(mobile): guard routes and testIDs`.

### Task 2: Student features

**Files:** `jobs`, `applications`, `cvs`, `profile` rows of the table; their tests move with them (`lib/__tests__/profileForm.test.ts`).

- [ ] **Step 1:** `git mv` the api and lib files; update imports and `jest.mock` paths.
- [ ] **Step 2:** Split the six screens into hook and screen; keep JSX, texts, effects and guards as they are.
- [ ] **Step 3:** Run `npm run typecheck`, `npm test`, `npm run export:android`. Expected: all pass.
- [ ] **Step 4:** Commit `refactor(mobile): student feature folders`.

### Task 3: Company and admin

**Files:** `company` and `admin` rows.

- [ ] **Step 1:** Move and split the three screens as in Task 2.
- [ ] **Step 2:** Run the same three commands. Expected: all pass.
- [ ] **Step 3:** Commit `refactor(mobile): company and admin folders`.

### Task 4: Postings and applicants

**Files:** `postings` and `applicants` rows, with `jobForm.test.ts` and `contact.test.ts`.

**Interfaces:** `hooks/useJobEditor.ts` owns loading, save, publish, close, reopen, delete; `components/JobForm.tsx` renders the fields; `components/JobActions.tsx` renders the buttons per state.

- [ ] **Step 1:** Move and split the four screens.
- [ ] **Step 2:** Change `test.failing` to `test` in `structure.test.ts`. Run the three commands. Expected: all pass, including both guard tests.
- [ ] **Step 3:** Commit `refactor(mobile): recruiter feature folders`.

### Task 5: Split the shared types

**Files:** `mobile/src/types/{api.ts,css.d.ts}` → `mobile/src/shared/types/`; feature `types.ts` files; `api.test.ts` to `src/shared/api/__tests__/`; `package.json` (`collectCoverageFrom`); `mobile/README.md`.

- [ ] **Step 1:** A type used by one feature moves to its `types.ts`; a type used by several, or by `shared/`, stays in `shared/types/api.ts`.
- [ ] **Step 2:** Remove the empty `src/api`, `src/lib`, `src/types`; drop them from `collectCoverageFrom`; update the README Source table.
- [ ] **Step 3:** Run the three commands, then `grep -ra "PartUniStudent!2026" dist`. Expected: pass; no grep output.
- [ ] **Step 4:** Commit `refactor(mobile): types next to their features`.

### Task 6: Backend `job/`

**Files:** `backend/src/main/java/com/partuni/job/` and its tests.

| Package | Classes |
|---|---|
| `job/domain` | `JobPosting`, `JobRepository`, `JobSpecifications`, `JobSearchCriteria`, `JobDetail`, `JobAvailability`, `JobStatus`, `EmploymentType`, `WorkArrangement`, `Visibility`, `SalaryText`, new `JobAccess` |
| `job/student` | `JobController`, new `StudentJobService`, `JobSummary` |
| `job/recruiter` | `RecruiterJobController`, new `RecruiterJobService`, `JobInput`, `ReopenRequest`, `RecruiterJobSummary` |

**Interfaces:** `JobAccess` has `getJob`, `getJobAnyState`, `requireOwned`, `isOpen`, `availability`, `isOwnerActive`, with today's signatures from `JobService`. `StudentJobService` has `search`, `getForStudent`. `RecruiterJobService` has `listOwn`, `getOwn`, `create`, `update`, `publish`, `close`, `reopen`, `delete`. `JobService` is removed. `application/` calls `JobAccess`.

- [ ] **Step 1:** Record the mappings: `git grep -hE "@(Get|Post|Put|Delete|Patch|Request)Mapping" -- backend/src/main | sort`.
- [ ] **Step 2:** `git mv` classes and tests, split `JobService`, fix packages, imports and visibility (only as wide as the compiler requires).
- [ ] **Step 3:** Run `./mvnw -B clean verify` and Step 1 again. Expected: 203 tests pass; identical mapping list; `student/` and `recruiter/` do not import each other.
- [ ] **Step 4:** Commit `refactor(backend): split job into domain, student, recruiter`.

### Task 7: Backend `application/`

| Package | Classes |
|---|---|
| `application/domain` | `Application`, `ApplicationRepository`, `ApplicationStatus`, `ApplicationStatusHistory`, `ApplicationStatusHistoryRepository`, `SubmittedInformation`, `SubmittedInformationRepository`, `ApplicationViews`, `HistoryEntry`, `Pdf` |
| `application/student` | `ApplicationController`, `ApplicationService`, `ApplyRequest`, `ApplyResult`, `ApplicationResponse`, `ApplicationListItem`, `StudentApplicationDetail` |
| `application/recruiter` | `RecruiterApplicationController`, `RecruiterApplicationService`, `ApplicantSummary`, `DecisionRequest`, `RecruiterApplicationDetail` |

- [ ] **Step 1:** `git mv` classes and tests; fix packages, imports, visibility. A class both sides turn out to use goes to `domain/`.
- [ ] **Step 2:** Run `./mvnw -B clean verify` and the mapping check. Expected: as in Task 6.
- [ ] **Step 3:** Update the package map in `backend/README.md`.
- [ ] **Step 4:** Commit `refactor(backend): split application into domain, student, recruiter`.

### Task 8: Folder map and manual check

**Files:** Create `docs/giai-thich/02-ban-do-thu-muc.md`; modify `docs/repository-structure.md`, `docs/archive/superpowers/rewrite-progress.md`, the spec (section 7).

- [ ] **Step 1:** Write the folder map in Vietnamese: for each feature, its mobile folder, backend package and endpoints.
- [ ] **Step 2:** Update the tree in `repository-structure.md` and the order in the spec.
- [ ] **Step 3:** If a device is connected, run `docs/test/mobile-sprint5-manual-checks.md`; otherwise record it as not run.
- [ ] **Step 4:** Commit `docs: folder map after restructure`.
