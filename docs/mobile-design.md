# Mobile App Design

Sources: *Mobile App Class Diagrams (Sprint 3)* and *SAD v0.4 §4.1*. REST paths follow [api.md](api.md).

## 1. Stack
- TypeScript, React Native, **Expo**, **Expo Router** (navigation defined by the folder structure), NativeWind (Tailwind-style styling).
- Android APK, minimum Android 10 (API 29). This minimum is set separately from `targetSdkVersion`. The app is online-only.
- UI style: **Option 1 Classic (blue)** from the [UI design](ui-design.md).
- A **mock mode** lets the app run before the backend is available (D10).
- Build (D14): Expo EAS Build, profile `preview`, produces the APK. The API URL and the mock switch are set in `eas.json`, not in `.env`.

## 2. Responsibilities
- Show the student and recruiter screens from the UI design and let users complete their tasks.
- Check input before calling the backend: required fields, valid email, PDF type and size (≤ 10 MB).
- Call the backend over HTTPS with the user's token. Show clear messages with a retry option when a request fails.
- Keep the login session in secure storage and open the navigation for the user's role.
- P2: capture CV pages with the camera and build a PDF, and open the email app or dialer to contact a candidate.

![Mobile app internal structure](images/mobile-internal-structure.png)

## 3. Key modules

| Class / module | Responsibility |
|---|---|
| `RootNavigator` | Picks the Student, Recruiter or Admin (P2) route group from the role, and blocks protected screens for signed-out users |
| `SessionStore` / `AuthContext` | Stores and clears the token, role and user ID in secure storage, and exposes the current user. A 401 response clears the session and goes to Sign In. |
| `ApiClient` | Sends HTTPS requests, adds the bearer token, turns errors (`{message, fields?}`) into user messages and supports retry |
| Feature services: `AuthService`, `ProfileService`, `DocumentService`, `JobService`, `ApplicationService`, `CompanyService` | One per backend resource group. They hold the API calls and map responses to app models. |
| Screens and hooks | For example `ExploreJobsScreen`, `JobDetailsScreen`, `ApplyForJobScreen`, `CVPortfolioScreen`, `JobPostingsScreen`, `JobEditorScreen`, `JobApplicantsScreen`, `ApplicantDetailScreen` |
| `CameraCaptureModule` (P2) | Captures pages, lets the user reorder or remove them, and builds the PDF that goes through the normal CV upload |
| `ExternalContactModule` (P2) | Opens the email app or dialer with the candidate's submitted contact details |

## 4. Class diagrams

The four figures cover the key P1 screens, data types and client services for UC01–UC04 and UC06–UC15. A dashed arrow points from the user of a component to the component it depends on.

> **Note:** the figures predate API contract v1.0 and use some older field names (`location`, `requiredSkills`, `skillTags`, `SalaryRangeVnd`, `renameCv`). The current names are in the [diagram name mapping](decisions.md#diagram-name-mapping). In code, the types in `src/types` follow PA4 contract v1.1 (25 Nov) and [api.md](api.md).

### 4.1 Navigation, authentication and shared API client
`RootNavigator` picks the route group from the role in `AuthContext`. `AuthContext` handles sign-in and restoring the session. `SessionStore` keeps the token, role and user ID in secure storage. `ApiClient` adds the bearer token to protected calls. `AuthService` calls `POST /auth/register` (201) and `POST /auth/login` (200 with `{token, role, userId}`). Admin is shown only as a future route.

![Mobile class diagram 1](images/mobile-class-1-navigation-auth.png)

### 4.2 Student profile, CV library and job search
- `StudentProfileScreen` edits the current profile through `ProfileService`.
- `CVPortfolioScreen` uses `DocumentService` for PDFs (`/cvs`) and `ProfileService` for portfolio links. The library holds several readable, unlocked PDFs of up to 10 MB each. `CVVersionSummary` = `{id, displayName, originalFilename, sizeBytes, uploadedAt}`. `GET /cvs/{id}/download` returns the PDF file itself (`application/pdf`), not a URL, so the app must save the file on the device and then open it.
- `ExploreJobsScreen` and `JobDetailsScreen` use `JobService`. Search combines the keyword with the city, salary and skill filters. The schedule filter is planned but not in v0.1.0. `JobDetail.acceptingApplications` enables or disables Apply, and `myApplicationId` replaces Apply with a link to the existing application. `JobDetail` also has `companyIndustry`. The backend sends a ready-made `salary` display string (or null) next to `salaryMin`/`salaryMax`, and the app shows that string.
- UC05 camera capture is P2 and produces a PDF.

![Mobile class diagram 2](images/mobile-class-2-profile-cv-jobs.png)

### 4.3 Student applications and recruiter decisions
- `ApplicationService` handles:
  - student submission and history;
  - the recruiter's applicant list;
  - authorized access to submitted CVs.
- `ApplyRequest` = `{cvVersionId, coverNote?}`.
- `ApplicationDetail` (in the diagram) holds the submitted profile and portfolio snapshot, the CV reference and the dated history.
- **For v0.1.0, the types follow PA4 contract v1.1:**
  - `submit()` returns `ApplicationCreated` = `{applicationId, jobId, status, submittedAt}`.
  - `GET /applications/{id}` returns the flat `ApplicationSummary` = `{applicationId, jobId, jobTitle, companyName, status, submittedAt, cvVersionId, coverNote}`.
  - The snapshot and history in `ApplicationDetail` arrive with the UC10 and UC14 endpoints (not yet defined).
- The server creates the initial Pending status and history entry in the same transaction as the application.
- `ApplicantDetailScreen` sends an Accepted or Rejected decision, then refreshes the saved status and history. The request shape for the optional decision message is still proposed (UC13–UC15 endpoints are not in API v1.0).

![Mobile class diagram 3](images/mobile-class-3-applications.png)

### 4.4 Recruiter company profile and job postings
`CompanyProfileScreen` uses `CompanyService` (`GET`/`PUT /recruiter/company`); the company has an optional `industry`. `JobPostingsScreen` and `JobEditorScreen` use `JobService` for owned postings (`/recruiter/jobs`). In the diagram, `JobPatch` contains the changed fields of `JobInput`. In API v1.0, `PUT /recruiter/jobs/{id}` takes the full `JobInput` (a full replacement), so the app sends `JobInput` rather than `JobPatch`. The recruiter list uses its own `RecruiterJobSummary` = `{id, title, state, visibility, deadline, expired, applicationCount}`, not the student `JobSummary`. A draft may be incomplete. The server checks ownership, company completeness and a future deadline before publishing.

![Mobile class diagram 4](images/mobile-class-4-company-jobs.png)

External contact and administration are P2.
