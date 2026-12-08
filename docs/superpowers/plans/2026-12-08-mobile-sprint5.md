# Mobile Sprint 5 (PA5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Sprint 5 mobile features (UC03, UC10, UC13–UC17, bugs B002–B004) on top of the v0.1.0 app, following API contract v1.2. Add the fake-data switch, testIDs and Jest unit tests that PA5 needs.

**Architecture:** The pattern stays the same as v0.1.0. Route files go in `mobile/app/` and logic in `mobile/src/`. Each backend resource group has one file in `src/api/`, and payload types mirror `docs/api.md` in `src/types/api.ts`. The new form rules and URL builders are pure functions in `src/lib/`, so Jest can test them. Screens are checked with `tsc` and a manual run against the seed data. A fake-data switch inside `src/api/client.ts` answers the v1.2 endpoints from the sample responses in `docs/api.md`, so screens can be built before the backend is deployed.

**Tech Stack:** TypeScript, React Native 0.88, Expo SDK 58, Expo Router, NativeWind 4. New: `jest` + `jest-expo` (unit tests) and `expo-file-system` + `expo-sharing` (opening PDFs).

**Spec:**
- `docs/api.md`: contract v1.2. It is the source for every path, field, status code and check order below.
- `docs/requirements-and-use-cases.md`: UC03, UC10, UC13–UC17 flows and BR05, BR06, BR10, BR11.
- `docs/test/test-data.md`: seed IDs used by the fake data and the manual checks.
- `sprint/Sprint 5/PA5-Task-Distribution.md` v1.3 (team Drive): tasks Th-2 to Th-14, rules R3–R5 and agreements P-o to P-r.

## Global Constraints

- Android APK, minimum Android 10 (API 29). Online only. Add packages only with `npx expo install <pkg>`.
- Every failed request shows its `message` with Retry. A failed load is never shown as an empty list (D18). An empty list from a 200 response is valid and shows an empty-state text (UC10 A1, UC13).
- Error body: `{message, fields?}`. Show `fields[name]` under the matching input. `ApiError.status === 0` means no response.
- Times come from the server in UTC. Show them with `formatDateTime` (Vietnam time, UTC+07:00).
- testID format (R5): `<screen>.<element>` in lowerCamel, for example `applicants.acceptButton` or `signIn.email`. A list item is `<screen>.item.<id>`. Every new ID goes in `docs/test/test-ids.md` before the screen is built (P-q).
- Do not rename or change the signature of exported functions in `src/api` or `src/lib` without posting on Discord first (P-r). Adding new exports is allowed.
- Field and enum names follow `docs/api.md` exactly. When the contract changes, update `src/types/api.ts` and `src/api/mocks/fixtures.ts` in the same commit (R2).
- Commit message: `type(mobile): summary (SCRUM-nn)`, using the Jira key of the matching Th-task. Branch: `thai/SCRUM-nn-<topic>`, or the branch the team names (R3). Pull requests go to Hải or Trung.
- UI copy is in English. Use the existing components: `Screen`, `Card`, `InfoRow`, `Button`, `TextField`, `Choice`, `ErrorBanner`, `SuccessBanner`, `StateBadge`, `HeaderButton`.
- No secrets in the repo. The API URL goes in `.env` (dev) or `eas.json` (APK).

## Review Focus

1. **Admin session after an app restart.** `loadSession` accepts only `STUDENT` and `RECRUITER` today, so an admin would be silently signed out after a restart. Pinned by `session.test.ts` in Task 3.
2. **A decision that was already made (UC15 A2/A5).** `POST …/decision` returns 409. The app must show the message and reload the detail; it must not keep showing Pending. Pinned in Task 7 (`decide` passes the 409 through; the screen reloads on `status === 409`).
3. **Failed PDF download.** A 401, 404 or network error must throw `ApiError` and leave no half-written file. Without this check, the error body would be shared as a "PDF". Pinned by `pdf.test.ts` in Task 4.
4. **Portfolio link errors by index.** The server returns `fields["portfolioLinks[1].url"]`. The same key must show under the second link, for both client and server errors. Pinned by `profileForm.test.ts` in Task 5.
5. **Double tap on Accept/Reject or Suspend.** A second request must not be sent while one is in flight. All action buttons get `disabled={busy !== null}`, the pattern `editor.tsx` already uses. Check this in the manual step of Tasks 7 and 8.

---

### Task 1: Jest setup and testID props (Th-2 groundwork, P-r)

**Files:**
- Modify: `mobile/package.json` (devDependencies, `test` and `test:coverage` scripts, `jest` block)
- Modify: `mobile/src/components/Button.tsx`, `Choice.tsx`, `ErrorBanner.tsx`, `HeaderButton.tsx` (add `testID?: string`)
- Create: `mobile/src/lib/__tests__/validation.test.ts`

**Interfaces:**
- Produces: `npm test` (runs Jest once) and `npm run test:coverage`. Component props `Button({testID})`, `HeaderButton({testID})`, `ErrorBanner({retryTestID})`, and `Choice({testID})`, where each option gets `${testID}.${value}`. `TextField` already passes `...input` to its `TextInput`, so `testID` works there without a change. Check this once.

- [ ] **Step 1: Check whether Hải has already added Jest on `main` (H-6).** If `mobile/package.json` on `main` already has a `test` script, rebase on it and skip to Step 4. Otherwise post on Discord: "adding the minimal jest-expo setup for the Sprint 5 tasks; it's yours to extend (P-r)".
- [ ] **Step 2: Install:** `cd mobile && npx expo install jest-expo jest @types/jest -- --save-dev`
- [ ] **Step 3: Add the scripts `"test": "jest"` and `"test:coverage": "jest --coverage"`, plus this config to `package.json`:**

```json
"jest": {
  "preset": "jest-expo",
  "moduleNameMapper": { "^@/(.*)$": "<rootDir>/src/$1" },
  "testMatch": ["<rootDir>/src/**/__tests__/**/*.test.ts?(x)"],
  "collectCoverageFrom": ["src/api/**/*.ts", "src/lib/**/*.ts", "!src/**/__tests__/**"]
}
```

If `nativewind/babel` breaks Jest, make the NativeWind presets in `babel.config.js` conditional on `api.env() !== "test"` (call `api.cache.using(() => process.env.NODE_ENV)` instead of `api.cache(true)`).

- [ ] **Step 4: Write a pinning test for existing behaviour,** `validation.test.ts`:

```ts
import { isValidPhone, normalizePhone, parseMoney, parseSkills } from "@/lib/validation";
test("isValidPhone_vnFormats_true", () => {
  expect(isValidPhone("090 123 4567")).toBe(true);
  expect(isValidPhone("+84901234567")).toBe(true);
});
test("isValidPhone_eightDigits_false", () => expect(isValidPhone("09012345")).toBe(false));
test("normalizePhone_strips", () => expect(normalizePhone("(090) 123-45.67")).toBe("0901234567"));
test("parseMoney_decimal_NaN", () => expect(parseMoney("1.5")).toBeNaN());
test("parseMoney_groups", () => expect(parseMoney("1.500.000")).toBe(1500000));
test("parseSkills_dedupIgnoreCase", () => expect(parseSkills("React, sql , react")).toEqual(["React", "sql"]));
```

- [ ] **Step 5: Run `npm test`.** Expected: 6 passed.
- [ ] **Step 6: Add the `testID` props to the four components.** For `ErrorBanner`, `retryTestID` goes on the Retry button.
- [ ] **Step 7: Run `npm run typecheck`.** Expected: 0 errors.
- [ ] **Step 8: Commit:** `chore(mobile): jest-expo setup and testID props (SCRUM-nn)`

---

### Task 2: testIDs on the existing screens and the ID list (Th-2, Th-13)

**Files:**
- Modify: every screen under `mobile/app/(auth)`, `(student)` and `(recruiter)`
- Create: `docs/test/test-ids.md`

**Interfaces:**
- Consumes: the Task 1 props.
- Produces: `docs/test/test-ids.md`, a table `| Screen | testID | Element |` with one section per route. It lists existing IDs and the planned IDs from Tasks 5–8 (copy their "testIDs" lines). Hải reviews it (P-q).

- [ ] **Step 1: Write `docs/test/test-ids.md`.** Screen prefixes: `signIn`, `register`, `jobs`, `jobDetail`, `apply`, `application`, `cvs`, `recruiterJobs`, `jobEditor`, `company`, plus the planned `profile`, `applications`, `applicants`, `applicant`, `adminUsers`, `adminUser`. Every input, button, choice, list item and Retry gets an ID.
- [ ] **Step 2: Add the IDs to the existing screens,** exactly as listed in the doc.
- [ ] **Step 3: Run `npm run typecheck` and `npm test`.** Expected: 0 errors, all passing.
- [ ] **Step 4: Commit:** `feat(mobile): testIDs on existing screens and test-ids list (SCRUM-nn)`. Post the doc link on Discord for Hải.

---

### Task 3: v1.2 types, API functions, admin role and fake-data switch (Th-12)

**Files:**
- Modify: `mobile/src/types/api.ts` (header comment → "contract v1.2")
- Modify: `mobile/src/api/applications.ts`, `mobile/src/api/client.ts`, `mobile/src/lib/session.ts`, `mobile/src/lib/routes.ts`
- Create: `mobile/src/api/profile.ts`, `mobile/src/api/recruiterApplications.ts`, `mobile/src/api/admin.ts`
- Create: `mobile/src/api/mocks/fixtures.ts`, `mobile/src/api/mocks/index.ts`
- Modify: `mobile/eas.json`, `mobile/.env.example` (`EXPO_PUBLIC_USE_MOCKS=false`, replacing the unused `EXPO_PUBLIC_USE_MOCK`)
- Test: `mobile/src/api/__tests__/api.test.ts`, `mobile/src/api/__tests__/mocks.test.ts`, `mobile/src/lib/__tests__/session.test.ts`

**Interfaces:**
- Produces the types (copy field names from `docs/api.md` §2):
  - `Role` gains `"ADMINISTRATOR"`.
  - `JobAvailability = "OPEN" | "CLOSED" | "EXPIRED" | "UNAVAILABLE"`, `Decision = "ACCEPTED" | "REJECTED"`, `AccountState = "ACTIVE" | "SUSPENDED"`.
  - `PortfolioLink {label, url}`
  - `StudentProfileInput {fullName, contactEmail, phone, education, skills, experience, availability: string | null; portfolioLinks: PortfolioLink[]}`. `fullName` and `contactEmail` are `string`.
  - `StudentProfile = StudentProfileInput & {complete: boolean}`
  - `SubmittedProfile = Omit<StudentProfileInput, "portfolioLinks">`
  - `StatusHistoryEntry {status: ApplicationStatus; changedAt: string; message: string | null}`
  - `ApplicationListItem {applicationId, jobId, jobTitle, companyName, status, submittedAt, jobAvailability}`
  - `StudentApplicationDetail = ApplicationSummary & {jobAvailability, cvDisplayName, submittedProfile, portfolioLinks, history}`
  - `ApplicantSummary {applicationId, applicantName, submittedAt, status}`
  - `RecruiterApplicationDetail {applicationId, jobId, jobTitle, status, submittedAt, coverNote, submittedProfile, portfolioLinks, cv: {displayName, originalFilename, sizeBytes}, history}`
  - `DecisionRequest {decision: Decision; message?: string}`
  - `UserSummary {accountId, email, role, state: AccountState, displayName: string | null, createdAt}`
  - `StateChange {fromState, toState, reason, adminEmail, changedAt}`
  - `UserDetail = UserSummary & {stateHistory: StateChange[]}`
  - `UserQuery {query?: string; role?: Role; state?: AccountState}`
- Produces the API functions:
  - `profile.ts`: `getProfile(): Promise<StudentProfile>`, `saveProfile(body: StudentProfileInput): Promise<StudentProfile>`
  - `applications.ts` (added): `listApplications(status?: ApplicationStatus): Promise<ApplicationListItem[]>`. `getApplication(id)` now returns `Promise<StudentApplicationDetail>`, a superset, so existing callers still compile. `submittedCvPath(applicationId: string): string` returns `/applications/{id}/cv`.
  - `recruiterApplications.ts`: `listApplicants(jobId: string, status?: ApplicationStatus): Promise<ApplicantSummary[]>`, `getApplicant(id: string): Promise<RecruiterApplicationDetail>`, `decide(id: string, body: DecisionRequest): Promise<RecruiterApplicationDetail>`, `applicantCvPath(id: string): string` (`/recruiter/applications/{id}/cv`)
  - `admin.ts`: `listUsers(q: UserQuery): Promise<UserSummary[]>`, `getUser(id): Promise<UserDetail>`, `suspendUser(id, reason?: string): Promise<UserDetail>`, `reactivateUser(id, reason?: string): Promise<UserDetail>`. A blank reason sends `{}`, so the server applies its default (T2).
  - `client.ts` (added): `USE_MOCKS: boolean` (`process.env.EXPO_PUBLIC_USE_MOCKS === "true"`) and `getToken(): string | null`
  - `routes.ts`: `homeFor("ADMINISTRATOR")` returns `"/(admin)/users"`

- [ ] **Step 1: Write the failing tests.**
  - `api.test.ts`: use `jest.mock("@/api/client")` to capture the `request` calls. Assertions:
    - `listApplicants("j 1", "PENDING")` calls `request("/recruiter/jobs/j%201/applications", {query: {status: "PENDING"}})`.
    - `decide("a1", {decision: "REJECTED", message: "x"})` sends `{method: "POST", body: {decision: "REJECTED", message: "x"}}` to `/recruiter/applications/a1/decision`.
    - `suspendUser("u1", "  ")` sends `body: {}`.
    - `suspendUser("u1", " spam ")` sends `body: {reason: "spam"}`.
    - `listUsers({query: "lan", role: "STUDENT"})` sends `query: {query: "lan", role: "STUDENT", state: undefined}`.
    - `saveProfile(x)` sends PUT `/profile`.
    - `submittedCvPath("a1") === "/applications/a1/cv"`.
  - `session.test.ts`: `jest.mock("expo-secure-store")`. A stored `{token: "t", role: "ADMINISTRATOR", userId: "u"}` loads back unchanged. A stored `role: "GUEST"` loads as `null`. Also assert `homeFor("ADMINISTRATOR") === "/(admin)/users"`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL (modules or functions not defined).
- [ ] **Step 3: Implement the types, the four API files, `getToken`, the admin role in `loadSession` and `homeFor`.** Follow the doc-comment style of `applications.ts`: each function names its endpoint, its UC and its error codes.
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Write the failing `mocks.test.ts`.** Load the client with `jest.isolateModules` after setting `process.env.EXPO_PUBLIC_USE_MOCKS = "true"`. Assertions:
  - `GET /applications` returns 200 with a list containing an item where `status === "ACCEPTED"` and `jobAvailability === "OPEN"`.
  - `POST /recruiter/applications/<…501 id>/decision` throws `ApiError` with status 409 (it is already ACCEPTED).
  - Deciding `92caee99-…` returns `status: "ACCEPTED"` and a second history entry, and a second decision on it throws 409.
  - `POST /admin/users/<admin id …101>/suspend` throws 400.
  - `POST /auth/login` with `admin@partuni.test` returns `role: "ADMINISTRATOR"`.
  - A path with no mock (`GET /jobs`) falls through to the real request path. With an empty `EXPO_PUBLIC_API_URL`, it throws the "not configured" ApiError.
- [ ] **Step 6: Implement `mocks/fixtures.ts` and `mocks/index.ts`.**
  - Fixtures: copy the sample JSON from `docs/api.md` (ApplicantSummary, UserSummary, UserDetail, StudentApplicationDetail shape) and use the IDs, names and states from `docs/test/test-data.md` §1, §2 and §4.
  - `mockRequest(method, path, body): ApiResult<unknown> | undefined` matches each route with a regex and keeps decisions and suspensions in a module-level copy of the fixtures, so the effects last for the session. It returns `undefined` for an unmocked path. Mocked routes: `/auth/login`, every v1.2 endpoint, and `GET /recruiter/jobs` so recruiters can reach applicants.
  - In `requestWithStatus`, before the URL check: `if (USE_MOCKS) { const r = mockRequest(...); if (r) return r as ApiResult<T>; }`. Return errors as `throw new ApiError(status, message)`, with the same messages the backend uses.
- [ ] **Step 7: Run `npm test` and `npm run typecheck`.** Expected: PASS and 0 errors.
- [ ] **Step 8: Commit:** `feat(mobile): v1.2 types, API functions, admin role and fake-data switch (SCRUM-nn)`. Ask Trung to record the decision "P-o fake-data switch replaces D16 'no mock mode' for development builds only" as D21+.

---

### Task 4: Opening a PDF with the token (supports UC10 and UC14)

**Files:**
- Create: `mobile/src/lib/pdf.ts`
- Test: `mobile/src/lib/__tests__/pdf.test.ts`

**Interfaces:**
- Consumes: `API_URL`, `getToken`, `USE_MOCKS` and `ApiError` from `@/api/client`.
- Produces: `openPdf(path: string, fileName: string): Promise<void>`. It downloads `API_URL + path` with `Authorization: Bearer <token>` into the cache directory as a sanitised `fileName` (characters outside `[\w.\- ]` become `_`, and `.pdf` is added if missing). It then calls `Sharing.shareAsync(uri, {mimeType: "application/pdf"})`. It throws `ApiError` on any failure. In mock mode, it throws `ApiError(0, "Opening PDFs is not available in fake-data mode.")`.

- [ ] **Step 1: Install:** `npx expo install expo-file-system expo-sharing`. Use the Expo docs MCP (`search_documentation`) to check the SDK 58 download API that accepts request headers and returns the HTTP status. Use the `expo-file-system` `File`/`Directory` API if it gives a status; otherwise use `expo-file-system/legacy` `downloadAsync`.
- [ ] **Step 2: Write the failing tests,** with mocks for `expo-file-system`, `expo-sharing` and `@/api/client`:
  - `openPdf_ok_sharesFile`: download resolves with status 200. `shareAsync` is called once with a uri ending in `CV_Lan.pdf` for the name `"CV/Lan"`, and the download got the header `Authorization: "Bearer t"`.
  - `openPdf_404_throwsAndDeletes`: status 404. The call rejects with `ApiError` whose status is 404 and message is `"The CV could not be found."`. The downloaded file is deleted, and `shareAsync` is not called.
  - `openPdf_401_triggersSignOut`: status 401. It rejects with status 401, and the client's unauthorized handler is called. Expose and reuse a small `notifyUnauthorized()` from `client.ts` (a new export).
  - `openPdf_networkError_status0`: download rejects. It rejects with `ApiError` status 0.
  - `openPdf_mockMode_status0`.
- [ ] **Step 3: Run `npm test -- pdf`.** Expected: FAIL.
- [ ] **Step 4: Implement `openPdf`.**
- [ ] **Step 5: Run `npm test`.** Expected: PASS.
- [ ] **Step 6: Commit:** `feat(mobile): open submitted CV PDFs with the session token (SCRUM-nn)`

---

### Task 5: UC03 profile screen and B002 (Th-3)

**Files:**
- Create: `mobile/src/lib/profileForm.ts`
- Create: `mobile/app/(student)/profile.tsx`
- Modify: `mobile/app/(student)/_layout.tsx` (add `<Stack.Screen name="profile" options={{title: "My profile"}} />`)
- Modify: `mobile/app/(student)/jobs/index.tsx` (header button "Profile", testID `jobs.profileButton`)
- Modify: `mobile/app/(student)/jobs/[id]/apply.tsx` (B002)
- Test: `mobile/src/lib/__tests__/profileForm.test.ts`

**Interfaces:**
- Consumes: `getProfile` and `saveProfile` (Task 3); `isValidEmail`, `isValidPhone`, `normalizePhone`, `blankToNull` and `PHONE_MESSAGE` (validation.ts).
- Produces:
  - `type ProfileForm = {fullName, contactEmail, phone, education, skills, experience, availability: string; links: {label: string; url: string}[]}`
  - `toProfileForm(p: StudentProfile): ProfileForm`
  - `buildProfileInput(f: ProfileForm): {input: StudentProfileInput | null; errors: Record<string, string>}`
  - `MAX_LINKS = 10`
- testIDs: `profile.fullName`, `profile.contactEmail`, `profile.phone`, `profile.education`, `profile.skills`, `profile.experience`, `profile.availability`, `profile.linkLabel.<i>`, `profile.linkUrl.<i>`, `profile.removeLink.<i>`, `profile.addLink`, `profile.saveButton`, `profile.retryButton`. On Apply: `apply.profileSummary`, `apply.editProfileButton`.

- [ ] **Step 1: Write the failing `profileForm.test.ts`.**
  - `blankName_error`: `fullName: "  "` gives `errors.fullName`.
  - `name201chars_error`: name of 201 characters gives `errors.fullName`. With 200 characters there is no error.
  - `badEmail_error`: `errors.contactEmail`.
  - `email255_error`: a 255-character email gives an error.
  - `phone_normalized`: `"090 123 4567"` becomes `input.phone === "0901234567"`. A bad phone gives `errors.phone === PHONE_MESSAGE`.
  - `optionalBlank_null`: blank education becomes `null`. Text of 2001 characters gives `errors.education`.
  - `emptyLinkRows_dropped`: rows with a blank label and a blank url are not sent.
  - `linkIndexKeys`: links `[{label: "GitHub", url: "https://g.com"}, {label: "", url: "ftp://x"}]` give both `errors["portfolioLinks[1].label"]` and `errors["portfolioLinks[1].url"]`.
  - `elevenLinks_error`: `errors.portfolioLinks === "At most 10 links"`.
  - `valid_buildsInput`: the input has trimmed fields and `portfolioLinks` of length 1.
- [ ] **Step 2: Run `npm test -- profileForm`.** Expected: FAIL.
- [ ] **Step 3: Implement `profileForm.ts`.** Limits come from `docs/api.md` "Student profile":
  - name: 1–200 characters
  - email: ≤ 254 characters
  - text fields: ≤ 2000 characters
  - links: ≤ 10; label 1–100 characters; url matching `^https?://` and ≤ 2048 characters
  - Error keys are the server's keys.
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Build `profile.tsx`.**
  - Load with `useLoad(getProfile)`.
  - Save with `buildProfileInput`, then `saveProfile`. On 400, merge `fieldErrors(e)` into the same `errors` map, so a server error key `portfolioLinks[1].url` appears under link 1.
  - After a save, show `SuccessBanner` "Profile saved." and the `complete` state.
  - UC03 A3: if the form differs from the last loaded or saved profile, `navigation.addListener("beforeRemove")` shows an `Alert` with "Discard changes?" (Discard / Keep editing).
  - A failed save keeps the input (A4).
- [ ] **Step 6: B002, in `apply.tsx`.**
  - Load `getProfile()` together with the job and CVs in the existing `useLoad`.
  - On the review step, show a `Card` (testID `apply.profileSummary`) with the name, contact email, phone (or "(none)") and the portfolio link count, with the note "This information is saved with your application."
  - If `!profile.complete`, show an `ErrorBanner` "Complete your name and contact email before applying." and a "Edit profile" button that goes to `/(student)/profile`. Disable Confirm.
- [ ] **Step 7: Manual check.** Use `EXPO_PUBLIC_USE_MOCKS=false` against the local backend with the seed loaded, signed in as `student@partuni.test`:
  - Edit the phone, save, reopen: the value is kept.
  - Enter a bad link URL: the error shows under that link.
  - Apply review shows the profile summary.
- [ ] **Step 8: Run `npm run typecheck` and `npm test`.** Expected: 0 errors, all passing.
- [ ] **Step 9: Commit:** `feat(mobile): UC03 profile screen, B002 profile on apply review (SCRUM-nn)`

---

### Task 6: UC10 My applications (Th-4)

**Files:**
- Create: `mobile/app/(student)/applications/index.tsx`
- Modify: `mobile/app/(student)/applications/[id].tsx`
- Modify: `mobile/app/(student)/_layout.tsx` (`applications/index`, title "My applications")
- Modify: `mobile/app/(student)/jobs/index.tsx` (header button "Applications", testID `jobs.applicationsButton`)
- Modify: `mobile/src/lib/format.ts` (`AVAILABILITY_LABELS`)
- Modify: `mobile/src/components/StateBadge.tsx` (`stateTone` cases for the availability values)
- Create: `mobile/src/components/History.tsx`
- Test: `mobile/src/lib/__tests__/format.test.ts`

**Interfaces:**
- Consumes: `listApplications`, `getApplication` and `submittedCvPath` (Task 3); `openPdf` (Task 4).
- Produces:
  - `AVAILABILITY_LABELS: Record<JobAvailability, string>` = `{OPEN: "Open", CLOSED: "Closed", EXPIRED: "Expired", UNAVAILABLE: "Unavailable"}`
  - `stateTone`: `OPEN` is green, `EXPIRED` and `UNAVAILABLE` are gray. `CLOSED` stays red.
  - `History({entries}: {entries: StatusHistoryEntry[]})` renders the entries oldest first: status badge, `formatDateTime(changedAt)` and the message when it is not null. Task 7 reuses it.
- testIDs: `applications.statusFilter` (Choice values `ALL`, `PENDING`, `ACCEPTED`, `REJECTED`), `applications.item.<applicationId>`, `applications.empty`, `applications.retryButton`; `application.openCvButton`, `application.history`.

- [ ] **Step 1: Write the failing `format.test.ts`.** `AVAILABILITY_LABELS.UNAVAILABLE === "Unavailable"`, `stateTone("OPEN") === "green"`, `stateTone("EXPIRED") === "gray"`.
- [ ] **Step 2: Run it.** Expected: FAIL. Then implement the labels and tones and run again. Expected: PASS.
- [ ] **Step 3: Build `applications/index.tsx`.**
  - The status filter is a `Choice`. `ALL` calls `listApplications()` with no status; the other values pass the status. Each change calls `reload()`.
  - Each row shows the job title, company, status badge, availability badge and `formatDateTime(submittedAt)`. Pressing a row pushes `/(student)/applications/[id]`.
  - A 200 response with an empty list shows "You have not applied to any jobs yet." (testID `applications.empty`). An error shows `ErrorBanner` with Retry and no list.
- [ ] **Step 4: Extend `applications/[id].tsx`.**
  - Keep the `justSubmitted` banners.
  - Add the availability badge. When `jobAvailability !== "OPEN"`, add the note "New applications to this job are closed; your application is kept."
  - Add a "Submitted information" card with `submittedProfile` fields and links. Label it as the snapshot: "As sent with your application".
  - Add the CV row (`cvDisplayName`) with an "Open CV" button that calls `openPdf(submittedCvPath(id), cvDisplayName)`. Any error goes to `ErrorBanner`.
  - Add `<History entries={a.history} />`.
- [ ] **Step 5: Manual check** against the local seed as `student@`:
  - The list shows 5 applications.
  - The `ACCEPTED` filter shows only `…501`.
  - `…505` shows Unavailable.
  - `…501` shows the recruiter's message in the history.
  - Open CV opens the system PDF viewer.
- [ ] **Step 6: Run `npm run typecheck` and `npm test`.** Then commit: `feat(mobile): UC10 my applications list and detail with history (SCRUM-nn)`

---

### Task 7: UC13–UC16 recruiter review and contact (Th-6, Th-7)

**Files:**
- Create: `mobile/src/lib/contact.ts`
- Create: `mobile/app/(recruiter)/applicants/index.tsx` (param `jobId`, optional `jobTitle`)
- Create: `mobile/app/(recruiter)/applicants/[id].tsx`
- Modify: `mobile/app/(recruiter)/_layout.tsx` (`applicants/index` "Applicants", `applicants/[id]` "Applicant")
- Modify: `mobile/app/(recruiter)/jobs/index.tsx` (a separate "Applicants (n)" button on each non-draft row, testID `recruiterJobs.applicants.<jobId>`)
- Modify: `mobile/app/(recruiter)/jobs/editor.tsx` (a "View applicants" button when `job && state !== "DRAFT"`, testID `jobEditor.applicantsButton`)
- Test: `mobile/src/lib/__tests__/contact.test.ts`

**Interfaces:**
- Consumes: `listApplicants`, `getApplicant`, `decide` and `applicantCvPath` (Task 3); `openPdf` (Task 4); `History` (Task 6).
- Produces:
  - `mailtoUrl(email: string, jobTitle: string | null): string` gives `mailto:<email>?subject=<encodeURIComponent(jobTitle ?? "PartUni application")>`
  - `telUrl(phone: string): string` gives `tel:<phone>`
  - `MAX_DECISION_MESSAGE = 500`
- testIDs: `applicants.statusFilter`, `applicants.item.<applicationId>`, `applicants.empty`, `applicants.retryButton`; `applicant.openCvButton`, `applicant.message`, `applicant.acceptButton`, `applicant.rejectButton`, `applicant.emailButton`, `applicant.callButton`, `applicant.noContact`, `applicant.history`.

- [ ] **Step 1: Write the failing `contact.test.ts`.**
  - `mailtoUrl("a@b.vn", "QA Tester & Intern") === "mailto:a@b.vn?subject=QA%20Tester%20%26%20Intern"`
  - `mailtoUrl("a@b.vn", null)` ends with `subject=PartUni%20application`
  - `telUrl("+84901234567") === "tel:+84901234567"`
- [ ] **Step 2: Run it.** Expected: FAIL. Implement it, run again. Expected: PASS.
- [ ] **Step 3: Build `applicants/index.tsx`.** It uses the same list, filter, empty and error pattern as Task 6. The header title is `jobTitle` when one is passed. A 403 (another recruiter's job) shows its message with no Retry.
- [ ] **Step 4: Build `applicants/[id].tsx`.**
  - Show a status badge, the submitted profile card, portfolio links (each opens with `Linking.openURL`), the cover note, and the CV card (`displayName` and `formatSize(sizeBytes)`) with "Open CV" calling `openPdf(applicantCvPath(id), cv.displayName)`. Then `History`.
  - While the status is `PENDING`: an optional message `TextField` (≤ 500, with a counter) and Accept/Reject buttons.
  - Each button shows an `Alert` confirm: "Accept this application? This decision is final." Then it calls `decide`.
  - On success, replace the screen state with the response and show "Application accepted."
  - On 409, show the server message and call `reload()` (UC15 A2/A5).
  - On 400, show `fields.message` under the message field.
  - Every action button gets `disabled={busy !== null}`.
- [ ] **Step 5: UC16.** Show "Email" when `submittedProfile.contactEmail` exists and "Call" when `submittedProfile.phone` exists. They call `Linking.openURL(mailtoUrl(...))` / `Linking.openURL(telUrl(...))`, wrapped in try/catch; on failure, show "No app on this phone can open this link." If both are missing, show "This candidate has no contact details." (UC16 A2, testID `applicant.noContact`).
- [ ] **Step 6: Manual check** against the local seed as `recruiter@`:
  - "Software Engineer Intern" shows 2 applicants.
  - Opening `…501` shows no Accept/Reject buttons.
  - Accepting `92caee99-…` with a message succeeds, and the history grows to 2 entries.
  - A second device or curl deciding the same application makes this screen reload on 409.
  - Email opens the mail app with the subject set.
  - A fast double tap sends only one request.
- [ ] **Step 7: Run `npm run typecheck` and `npm test`.** Then commit: `feat(mobile): UC13-UC16 applicant list, review, decision and contact (SCRUM-nn)`

---

### Task 8: UC17 admin screens (Th-8)

**Files:**
- Delete: `mobile/app/(admin)/README.md`
- Create: `mobile/app/(admin)/_layout.tsx` (same guard pattern as `(student)/_layout.tsx`, role `ADMINISTRATOR`)
- Create: `mobile/app/(admin)/users/index.tsx`
- Create: `mobile/app/(admin)/users/[id].tsx`
- Test: `mobile/src/lib/__tests__/validation.test.ts` (extended)
- Modify: `mobile/src/lib/validation.ts` (add `MAX_REASON = 500`)

**Interfaces:**
- Consumes: `listUsers`, `getUser`, `suspendUser` and `reactivateUser` (Task 3); `homeFor` (Task 3); `SignOutButton`.
- testIDs: `adminUsers.search`, `adminUsers.searchButton`, `adminUsers.roleFilter` (`ALL`, `STUDENT`, `RECRUITER`, `ADMINISTRATOR`), `adminUsers.stateFilter` (`ALL`, `ACTIVE`, `SUSPENDED`), `adminUsers.item.<accountId>`, `adminUsers.empty`, `adminUsers.retryButton`; `adminUser.reason`, `adminUser.suspendButton`, `adminUser.reactivateButton`, `adminUser.history`.

- [ ] **Step 1: Write the failing test.** `MAX_REASON === 500`. Then implement it and run `npm test`. Expected: PASS.
- [ ] **Step 2: Build `(admin)/_layout.tsx`.** Use the guard pattern; screens `users/index` ("Users", with the `SignOutButton` header) and `users/[id]` ("User").
- [ ] **Step 3: Build `users/index.tsx`.**
  - A search field, applied with the search button or on submit, plus role and state `Choice` filters. Each filter change reloads.
  - Rows show the email, `displayName ?? "—"`, a role label, a state badge (ACTIVE green, SUSPENDED red; add both to `stateTone`) and `formatDate(createdAt)`. Pressing a row opens the detail.
- [ ] **Step 4: Build `users/[id].tsx`.**
  - Show the summary and `stateHistory` (newest first: from → to, reason, admin email, time).
  - Add an optional reason `TextField` (≤ 500) with the hint "Leave empty to use \"Violated app policy\"". Show it only when the account is ACTIVE.
  - Show Suspend for ACTIVE and Reactivate for SUSPENDED, each with an `Alert` confirm.
  - If `accountId === session.userId`, hide Suspend and show "You cannot suspend your own account." (UC17 A2). The server also returns 400.
  - On 409 (state already changed), show the message and `reload()`. On success, show the returned detail.
- [ ] **Step 5: Manual check** against the local seed:
  - `admin@partuni.test` lands on Users after sign-in and also after an app restart (Review Focus 1).
  - Filter `SUSPENDED` shows 2 accounts.
  - Reactivate `suspended@`, then sign in as `suspended@` on another device: it works.
  - Suspend it again with an empty reason: the history row says "Violated app policy".
- [ ] **Step 6: Run `npm run typecheck` and `npm test`.** Then commit: `feat(mobile): UC17 admin user list, suspend and reactivate (SCRUM-nn)`

---

### Task 9: B003 and B004 (Th-5)

**Files:**
- Create: `mobile/src/lib/jobForm.ts` (move `Form`, `toForm`, `deadlineToSend` and `buildInput` out of `editor.tsx` without behaviour changes, then add `publishProblems`)
- Modify: `mobile/app/(recruiter)/jobs/editor.tsx`
- Modify: `mobile/app/(student)/jobs/[id]/apply.tsx`, `mobile/app/(student)/cvs.tsx`
- Test: `mobile/src/lib/__tests__/jobForm.test.ts`

**Interfaces:**
- Produces: `publishProblems(form: Form, now: Date): Record<string, string>`. It returns one error for each required field that is missing: `title`, `description`, `skills` ("Add at least one skill"), `city`, `employmentType`, `workArrangement`, `schedule`, and `deadline` ("Choose a future date"; the date's 23:59 UTC+7 instant must be after `now`). It does not check the company; the server does.

- [ ] **Step 1: Write the failing `jobForm.test.ts`.**
  - `emptyForm_allRequiredReported`: 8 keys.
  - `deadlineToday_beforeCutoff_ok`: with `now = 2026-12-10T10:00:00Z` and deadline `"2026-12-10"`, there is no deadline error (16:59Z is later).
  - `deadlinePast_error`: `"2026-12-09"` gives an error.
  - `buildInput_minGreaterThanMax_error`: pins the existing B004 save rule, `errors.salaryMin`.
  - `complete_noProblems`
- [ ] **Step 2: Run it.** Expected: FAIL. Move the code, implement `publishProblems`, run again. Expected: PASS.
- [ ] **Step 3: B004, in `editor.tsx` `publish()`.** If `publishProblems(form, new Date())` is not empty, call `setErrors` and set the message "Fill in the highlighted fields to publish. You can still save a draft." Then return before any POST or PUT.
- [ ] **Step 4: B003.**
  - In `apply.tsx` `confirm()`: on a 400 with `fields.cvVersionId`, or a 404 whose message mentions the CV, call `loaded.reload()`, clear `cvId`, go back to step `"prepare"` and keep the server message.
  - In `cvs.tsx`: when delete returns 404 (already removed), reload the list and show the message.
- [ ] **Step 5: Manual check.**
  - Publishing a new empty job sends no request; check the backend log.
  - Remove a CV on a second device, then confirm Apply with it: the CV disappears from the picker and the error shows.
- [ ] **Step 6: Run `npm run typecheck` and `npm test`.** Then commit: `fix(mobile): B003 refresh CVs after removed-CV error, B004 check publish fields first (SCRUM-nn)`

---

### Task 10: Real-backend check and docs (Th-14)

**Files:**
- Modify: `mobile/README.md` (routes table, env var `EXPO_PUBLIC_USE_MOCKS`, `npm test`, the "Not included" list)
- Modify: `docs/mobile-design.md` §1a and §4.3, `docs/repository-structure.md` (the `app/` tree)
- Modify: `docs/test/test-ids.md` (final IDs)

- [ ] **Step 1: Joint check with Trung.** With `EXPO_PUBLIC_USE_MOCKS=false`, run every new screen against local `main` with the seed reloaded, then against Render. For each Task 5–9 manual check, record pass or fail. Raise a mismatch between the fake data and the real API as a Jira Bug (R6).
- [ ] **Step 2: Run the release gates:** `npm test`, `npm run typecheck`, `npx expo-doctor`, `npx expo export --platform android`. Expected: all tests pass, 0 errors, all doctor checks pass, the bundle builds.
- [ ] **Step 3: Update the four docs** so they match the code. Remove "UC03, UC10, UC13–UC15 not built" from `mobile/README.md` and `docs/mobile-design.md`.
- [ ] **Step 4: Commit:** `docs(mobile): Sprint 5 routes, fake-data switch and test commands (SCRUM-nn)`

---

**Out of scope (known limitations, per `docs/api.md` §4):** CV rename (D6), day/time-slot filters (D7), paging, UC05, UC18, UC19, AI matching. The CV library download button (UC04 A2) can reuse `openPdf("/cvs/{id}/download", …)` if there is time before the 13/12 freeze.
