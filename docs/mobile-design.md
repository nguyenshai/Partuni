# Mobile App Design

Sources: *Mobile App Class Diagrams (Sprint 3)* and *SAD v0.4 §4.1*. REST paths follow [api.md](api.md).

## 1. Stack
- TypeScript, React Native, **Expo SDK 58**, **Expo Router** (navigation defined by the folder structure), **NativeWind 4** with Tailwind CSS 3.4 (D18). `expo-secure-store` for the session, `expo-document-picker` for CV PDFs.
- Android APK, package `com.partuni.app`, minimum Android 10 (API 29, set with `expo-build-properties`). This minimum is set separately from `targetSdkVersion`. The app is online-only.
- UI style: **Option 1 Classic (blue)** from the [UI design](ui-design.md).
- **Fake-data switch (P-o):** `EXPO_PUBLIC_USE_MOCKS=true` answers the v1.2 endpoints and login from the sample data, for development. Every other path, and every build with the switch off (the default, and `eas.json`), calls the real backend. This replaces the earlier "No mock mode" rule (D16); a decision record is still pending.
- Build (D14): Expo EAS Build produces the APK. Profile `vps-preview` targets `https://partuni.werfish.site`; profile `preview` targets a backend on the LAN. The API URL (`EXPO_PUBLIC_API_URL`) is set in `eas.json`, not in `.env`. If it is missing, every request fails with "The app is not configured".

## 1a. What the app implements (v0.1.0 plus Sprint 5)

| Route (`mobile/app/`) | UC | Behaviour |
|---|---|---|
| `_layout.tsx`, `index.tsx` | – | `AuthProvider`; restores the session and redirects by role |
| `(auth)/sign-in.tsx`, `(auth)/register.tsx` | UC02, UC01 | Shows the server message for 400/401/403/409 and field errors |
| `(student)/(tabs)/jobs/index.tsx` | UC06–UC07 | Keyword; city, salary min/max and skills in a filter sheet |
| `(student)/jobs/[id]/index.tsx` | UC08 | Apply only when `acceptingApplications && !myApplicationId`; otherwise a link to the existing application |
| `(student)/jobs/[id]/apply.tsx` | UC09 | Pick a CV, cover note ≤ 1000, review, confirm. 201 shows "Application received"; 200 (already applied) opens the existing application; 409 and 400 are shown. |
| `(student)/(tabs)/applications/index.tsx` | UC10 | My applications with a status filter and empty state |
| `(student)/applications/[id].tsx` | UC09, UC10 | Snapshot, status history and open CV |
| `(student)/(tabs)/profile.tsx` | UC03 | Edit profile and portfolio links |
| `(student)/cvs.tsx` | UC04 | List, upload a PDF ≤ 10 MB, remove (no rename, D6) |
| `(recruiter)/(tabs)/company.tsx` | UC11 | View and save the company; phone rule T1 |
| `(recruiter)/(tabs)/jobs/index.tsx` | UC12 | Own postings with state, expired flag and application count |
| `(recruiter)/jobs/editor.tsx` | UC12 | Save draft, publish, edit, close, reopen with a new deadline, delete draft; field errors from 400 |
| `(recruiter)/applicants/index.tsx` | UC13 | Applicants of one posting with a status filter |
| `(recruiter)/applicants/[id].tsx` | UC14–UC16 | Review, "Update status" (choose Accepted or Rejected with an optional message, then confirm), open CV, email or call |
| `(admin)/_layout.tsx` | – | Admin role guard and header |
| `(admin)/users/index.tsx` | UC17 | User list with search, role and state filters |
| `(admin)/users/[id].tsx` | UC17 | Suspend with a reason or reactivate (bottom sheet), state history |
| `(admin)/jobs/index.tsx` | UC18 | Job list with search and visibility filter |
| `(admin)/jobs/[id].tsx` | UC18 | Hide with a category and note, or restore with a reason (bottom sheet), history |
| `(admin)/verifications/index.tsx` | UC19 | Verification requests filtered by status |
| `(admin)/verifications/[id].tsx` | UC19 | Company profile and request, verify or reject with a note |
| `(student)/scan-cv.tsx` | UC05 | Capture pages, reorder, retake, remove, build one PDF and upload |

Not built: AI matching.

Code in `mobile/src/` is grouped by feature ([folder map](giai-thich/02-ban-do-thu-muc.md)): `features/<name>/` holds `api.ts` (server calls), `types.ts`, `screens/` (what is drawn), `hooks/` (loading and actions) and `components/`; `shared/` holds `api/client.ts` and the fake-data mode, `components/`, `lib/` and `types/`. A file in `app/` only re-exports a screen. The class names in §3 map to these files: `ApiClient` → `shared/api/client.ts`, `SessionStore` → `features/auth/session.ts`, `AuthContext` → `features/auth/context/AuthContext.tsx`, `RootNavigator` → `app/_layout.tsx` + `app/index.tsx`, each feature service → that feature's `api.ts`, and `ExternalContactModule` → `features/applicants/contact.ts`.

Error handling: every failure becomes an `ApiError {status, message, fields}`. Status 0 means no response: a request times out after 60 s (long enough for a sleeping server to start), and a CV upload after 90 s without sending anything. A request still waiting after 5 s shows the blue "Connecting to the server" strip (`ServerWakingBanner`). A 401 on a signed-in request clears the session and returns to Sign In.

Times: the server sends UTC, and the app shows Vietnam time (UTC+7). A deadline entered as a date means 23:59 Vietnam time that day (`YYYY-MM-DDT16:59:00Z`). Editing a job keeps its saved deadline unless the date is changed.

## 2. Responsibilities
- Show the student and recruiter screens from the UI design and let users complete their tasks.
- Check input before calling the backend: required fields, valid email, PDF type and size (≤ 10 MB).
- Call the backend over HTTPS with the user's token. Show clear messages with a retry option when a request fails.
- Keep the login session in secure storage and open the navigation for the user's role.
- Open the email app or dialer to contact a candidate (UC16, `src/features/applicants/contact.ts`), and let an administrator list, suspend and reactivate accounts (UC17).
- Capture CV pages with the camera and build a PDF on the phone (UC05, `src/features/cvs/scan.ts`), and let an administrator hide or restore job postings (UC18) and verify companies (UC19).

![Mobile app internal structure](images/mobile-internal-structure.png)

## 3. Key modules

| Class / module | Responsibility |
|---|---|
| `RootNavigator` | Picks the Student, Recruiter or Admin route group from the role, and blocks protected screens for signed-out users |
| `SessionStore` / `AuthContext` | Stores and clears the token, role and user ID in secure storage, and exposes the current user. A 401 response clears the session and goes to Sign In. |
| `ApiClient` | Sends HTTPS requests, adds the bearer token, turns errors (`{message, fields?}`) into user messages and supports retry |
| Feature services: `AuthService`, `ProfileService`, `DocumentService`, `JobService`, `ApplicationService`, `CompanyService` | One per backend resource group. They hold the API calls and map responses to app models. |
| Screens and hooks | For example `ExploreJobsScreen`, `JobDetailsScreen`, `ApplyForJobScreen`, `CVPortfolioScreen`, `JobPostingsScreen`, `JobEditorScreen`, `JobApplicantsScreen`, `ApplicantDetailScreen` |
| `CameraCaptureModule` (P2) | Captures pages, lets the user reorder or remove them, and builds the PDF that goes through the normal CV upload |
| `ExternalContactModule` (`features/applicants/contact.ts`, UC16) | Opens the email app or dialer with the candidate's submitted contact details |

## 4. Class diagrams

The four figures cover the key P1 screens, data types and client services for UC01–UC04 and UC06–UC15. A dashed arrow points from the user of a component to the component it depends on.

> **Note:** the figures predate API contract v1.0 and use some older field names (`location`, `requiredSkills`, `skillTags`, `SalaryRangeVnd`, `renameCv`). The current names are in the [diagram name mapping](decisions.md#diagram-name-mapping). In code, the types follow [api.md](api.md). The figures also show the layout before the 17 Dec 2026 restructure; the current one is in the [folder map](giai-thich/02-ban-do-thu-muc.md).

### 4.1 Navigation, authentication and shared API client
`RootNavigator` picks the route group from the role in `AuthContext`. `AuthContext` handles sign-in and restoring the session. `SessionStore` keeps the token, role and user ID in secure storage. `ApiClient` adds the bearer token to protected calls. `AuthService` calls `POST /auth/register` (201) and `POST /auth/login` (200 with `{token, role, userId}`). The Admin route group `(admin)/` (UC17) is guarded to the ADMINISTRATOR role.

![Mobile class diagram 1](images/mobile-class-1-navigation-auth.png)

### 4.2 Student profile, CV library and job search
- `StudentProfileScreen` edits the current profile through `ProfileService`.
- `CVPortfolioScreen` uses `DocumentService` for PDFs (`/cvs`) and `ProfileService` for portfolio links. The library holds several readable, unlocked PDFs of up to 10 MB each. `CVVersionSummary` = `{id, displayName, originalFilename, sizeBytes, uploadedAt}`. `GET /cvs/{id}/download` returns the PDF file itself (`application/pdf`), not a URL, so the app must save the file on the device and then open it.
- `ExploreJobsScreen` and `JobDetailsScreen` use `JobService`. Search combines the keyword with the city, salary and skill filters. The schedule filter is planned but not in v0.1.0. `JobDetail.acceptingApplications` enables or disables Apply, and `myApplicationId` replaces Apply with a link to the existing application. `JobDetail` also has `companyIndustry`. The backend sends a ready-made `salary` display string (or null) next to `salaryMin`/`salaryMax`, and the app shows that string.
- UC05 camera capture produces a PDF on the phone (built, 22 Dec 2026).

![Mobile class diagram 2](images/mobile-class-2-profile-cv-jobs.png)

### 4.3 Student applications and recruiter decisions
- `ApplicationService` handles:
  - student submission and history;
  - the recruiter's applicant list;
  - authorized access to submitted CVs.
- `ApplyRequest` = `{cvVersionId, coverNote?}`.
- `ApplicationDetail` (in the diagram) holds the submitted profile and portfolio snapshot, the CV reference and the dated history.
- **Types follow API contract v1.2:**
  - `submit()` returns `ApplicationCreated` = `{applicationId, jobId, status, submittedAt}`.
  - The student list (`GET /applications`) returns `ApplicationListItem`s; the detail (`GET /applications/{id}`) returns the submitted profile and portfolio snapshot, the CV reference and the dated status history.
  - The recruiter list (`GET /recruiter/jobs/{id}/applications`) and detail (`GET /recruiter/applications/{id}`) carry the same snapshot and history. The submitted CV is fetched with `GET /applications/{id}/cv` (student) or `GET /recruiter/applications/{id}/cv` (recruiter) and opened with `openPdf`.
- The server creates the initial Pending status and history entry in the same transaction as the application.
- `ApplicantDetailScreen` sends an Accepted or Rejected decision, then refreshes the saved status and history. The decision (`POST /recruiter/applications/{id}/decision`) takes the decision and an optional message (max 500), and a 409 reloads the screen because the application was already decided.

![Mobile class diagram 3](images/mobile-class-3-applications.png)

### 4.4 Recruiter company profile and job postings
`CompanyProfileScreen` uses `CompanyService` (`GET`/`PUT /recruiter/company`); the company has an optional `industry`. `JobPostingsScreen` and `JobEditorScreen` use `JobService` for owned postings (`/recruiter/jobs`). In the diagram, `JobPatch` contains the changed fields of `JobInput`. In API v1.0, `PUT /recruiter/jobs/{id}` takes the full `JobInput` (a full replacement), so the app sends `JobInput` rather than `JobPatch`. The recruiter list uses its own `RecruiterJobSummary` = `{id, title, state, visibility, deadline, expired, applicationCount}`, not the student `JobSummary`. A draft may be incomplete. The server checks ownership, company completeness and a future deadline before publishing.

![Mobile class diagram 4](images/mobile-class-4-company-jobs.png)

External contact (UC16), the administrator user list (UC17), job moderation (UC18), company verification (UC19) and CV scanning (UC05) are built.
