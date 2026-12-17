# Backend Design

Sources: *PartUni Backend Design Draft v0.1 (5 Nov 2026, updated 11 Nov)* and *SAD v0.4 §4.2*. Items that were open in the draft are marked **Resolved** where a later decision settled them ([decisions.md](decisions.md)).

Design owner: Châu Vũ Trung. Reviewers: Hải (architecture), Thái (Mobile/Backend contracts), Minh (ER and CV storage).

## 1. Responsibilities
- Expose the REST endpoints the mobile app uses and return JSON (see [api.md](api.md)).
- Authenticate users and authorize every request by role **and** by data ownership.
- Apply the business rules and validate all input again on the server.
- Read and write PostgreSQL inside transactions. Store and fetch CV files through `CVStorage`.
- Return consistent error responses so the app can show clear messages.

## 2. Layered structure

The request path is: Android client → HTTPS REST → **Controller** → **Service** → **Repository** / **Storage access** → PostgreSQL (relational data and CV PDF bytes). Authentication and authorization happen before any protected data is returned or changed. Everything is one deployable application, and the modules are not microservices. Stack (D11): Java 21, Spring Boot 3.5, Maven; Spring Web, Security, Data JPA, Validation, the PostgreSQL driver, jjwt and BCrypt, plus PDFBox for PDF checks.

![Backend layers](images/backend-layers.png)

| Layer | Responsibility |
|---|---|
| Controller | Accept requests, validate the request shape, get the authenticated identity, call one service and map the result to a response. No business rules. |
| Service | Enforce use-case rules and ownership, coordinate submission snapshots, validate state changes and own transaction boundaries |
| Repository | Read and write relational records. Support ownership queries, uniqueness constraints and concurrency checks. Spring Data JPA interfaces. |
| Storage access (`CVStorage`) | Store, check and read private PDF objects, resolve exact file versions and report storage failures. Authorization stays in the services. |

## 3. Modules

Packages are grouped by feature. `job` and `application` are split into `domain` (shared rules and data), `student` and `recruiter`; the last two use `domain` and never each other. A feature asks another feature through its classes and does not read its tables: `job` declares `JobApplications` and `application` implements it. The one exception is the administrator user list, which joins the profile and company tables to search by name. `ArchitectureTest` guards these rules.

| Module | Use cases | Main responsibility |
|---|---|---|
| Authentication & Access | UC01–UC02 | Register Student or Recruiter accounts, authenticate, and provide identity, role and account-state checks |
| Student Profile | UC03–UC04 | The current profile and labelled portfolio links |
| CV Management | UC04, UC05 | Validate PDFs, manage the student's CV library and keep versions used by applications |
| Company | UC11 | The single company profile per recruiter. Completeness is separate from P2 verification. |
| Job | UC06–UC08, UC12 | Search and filter, job details, and create, edit, publish, close and reopen owned postings |
| Application | UC09–UC10, UC13–UC15 | One submission per student and job, preserved snapshots, authorized views, recruiter decisions |
| Admin (P2) | UC17–UC19 | Suspension, moderation, verification |

### Key classes

| Kind | Classes |
|---|---|
| Controllers | `AuthController`, `ProfileController`, `CVController`, `CompanyController`, `JobController` (`/jobs`), `RecruiterJobController` (`/recruiter/jobs`), `ApplicationController`, `RecruiterApplicationController`, `AdminUserController`, `HealthController` |
| Services | `AuthService`, `JwtService`, `ProfileService`, `CVService`, `CompanyService`, `StudentJobService`, `RecruiterJobService`, `ApplicationService`, `RecruiterApplicationService`, `AdminUserService` |
| Domain | `Account`, `StudentProfile`, `Company`, `CVVersion`, `JobPosting`, `Application`, `SubmittedInformation`, `ApplicationStatusHistory`, `AccountStateChange` |
| Enumerations | `Role` (STUDENT, RECRUITER, ADMINISTRATOR*), `ApplicationStatus` (PENDING, ACCEPTED, REJECTED), `JobStatus` (DRAFT, PUBLISHED, CLOSED), `Visibility` (VISIBLE, HIDDEN) |
| Repositories | `AccountRepository`, `StudentProfileRepository`, `CompanyRepository`, `CVVersionRepository`, `JobRepository`, `ApplicationRepository`, `SubmittedInformationRepository`, `ApplicationStatusHistoryRepository`, `AccountStateChangeRepository` |
| Storage | `CVStorage` (interface), implemented by `DatabaseCVStorage` (stores the bytes in table `cv_file_content`) |

\* The domain class diagram shows only Student and Recruiter. ADMINISTRATOR is added for P2 and is never granted by public registration.

## 4. Domain model

`CurrentProfile` in the diagrams is the `StudentProfile` class and table in the [ER model](database.md).

> **Note:** the three class diagrams predate API contract v1.0. For example, they use `location`, `salaryInfo`, `visible: boolean`, `active: boolean`, `availableInLibrary`, `academicBackground` and `projects`. The current names are in the [diagram name mapping](decisions.md#diagram-name-mapping), and the entity columns are in [database.md](database.md). The diagrams also predate the 17 Dec 2026 package split.

![Backend class diagram – domain model](images/backend-class-1-domain-model.png)

| Object | Responsibility |
|---|---|
| Account | Identifies a user, their role and access state (`isActive()`, `hasRole()`) |
| CurrentProfile | Current personal and professional information and portfolio links (`updateProfile`, `updatePortfolio`) |
| CVVersion | One owned PDF with immutable content, a private object key, file name and size. It is kept while any application references it. |
| Company | The recruiter's company. `isComplete()` gates publication. Verification is a separate P2 concern. |
| JobPosting | Owner company, details, deadline, publication state and visibility (`publish(now)`, `close()`, `reopen(deadline)`, `acceptsApplications(now)`) |
| Application | A unique student–job pair, submission time and status (`accept()` and `reject()` only while Pending) |
| SubmittedInformation | Immutable snapshot of the profile, portfolio links and optional message |

**Relationships**
- A student has one current profile, zero or more PDF CVs and zero or more applications.
- An application belongs to one student and one job, keeps one snapshot and references exactly one CV version.
- The same CV version can be used by several applications.
- A recruiter represents one company, and a company has many postings.
- Recruiter access to an application comes from owning its job.

![Backend class diagram – services and repositories](images/backend-class-2-services-repositories.png)

![Backend class diagram – application structure](images/backend-class-3-application-structure.png)

## 5. Business rules and workflows

The Backend Design Draft refers to five rule diagrams (D1–D5): Application Status, Application Submission, Profile/CV Library/Submitted Application, Application and CV Access, and Job Lifecycle. They are not stored in this repository. This section summarizes them.

### D1 Application status
- A successful submission creates **Pending**.
- Only the recruiter who owns the job can Accept or Reject a Pending application.
- Reading an application, opening a CV or closing the job does not change the status.
- When processing a decision, the backend rechecks the saved state so that two concurrent decisions cannot both win.
- Accepted and Rejected are **final** (resolved: no correction operation).

### D2 Application submission
1. The submission requires explicit student confirmation and an active Student account.
2. Check for an existing application for this student and job. If one exists, return it, even if the vacancy has since closed.
3. For a new application, validate:
   - profile completeness (name and valid contact email);
   - PDF ownership and validity (readable, matches its type, not password-protected, ≤ 10 MB);
   - that the job is Published and Visible, has an active owner and is before its deadline. Recheck all of this at save time.
4. Save the Pending status, the profile and portfolio snapshot, the optional message and the exact CV-version reference together. Uniqueness is enforced in the database as well as in the service.
5. On a concurrent collision, return the existing application after the access checks. After a lost response, a retry looks up the saved record before creating a new one.

### D3 Profile, CV library and submitted application
- Editing the profile or portfolio affects only future applications.
- Removing a PDF from the library stops it being selected in the future but keeps it for earlier applications.
- Recruiters see the preserved submitted data, never the student's current private library.

### D4 Application and CV access
- Every protected request checks authentication, account state and that the application exists.
- A student must own the application, and a recruiter must own its job.
- The same checks apply when fetching the submitted PDF, not only on the details screen.
- P2 administrator access needs its own duty-specific authorization.

### D5 Job lifecycle and eligibility
- The states are Draft, Published and Closed. Eligibility for applications is a separate check.
- Publishing needs valid job data, a complete company profile, ownership and a future deadline. Reopening checks only that the new deadline is in the future; to keep reopened jobs valid, editing a Closed job rechecks the publish rules except the deadline. Verification is not required.
- Visibility, an active recruiter and the deadline also control search and new submissions (BR07–BR08).
- Expiry does **not** change the publication state automatically.
- Closing, hiding or expiry keep existing applications. Hiding and suspension are P2 controls.

## 6. Authentication and authorization

- Public registration creates Student or Recruiter accounts only.
- Identity and role come from the verified token, never from an owner or role field in the request.
- Auth contract (PA3 vote):
  - `POST /auth/register` with `{fullName, email, password, role}` returns **201**.
  - `POST /auth/login` with `{email, password}` returns **200** with `{token, role, userId}`.
  - Error codes: 400 invalid input, 401 bad credentials, 403 locked account, 409 duplicate email.
- **Resolved (D4):** JWT with a 24 h expiry and no refresh token. Logout is client-side (the token is deleted).

| Protected resource | Access rule |
|---|---|
| Current profile, portfolio, saved CVs | The student owns the data. Recruiters have no general access. |
| Company and job writes | The recruiter represents the company and owns the job |
| Student application view | The authenticated student owns the application |
| Recruiter application view or decision | The recruiter owns the application's job. A decision also requires the current status to be Pending. |
| Submitted PDF | The application-level permission is rechecked on every download. A client-supplied file key never grants access. |

**Resolved (D5):** the app uploads the PDF to the backend as multipart. The backend stores the bytes in PostgreSQL (table `cv_file_content`, behind `CVStorage`). For downloads, the backend checks permission and then returns the PDF file itself. There is no public or signed link. Moving to another store later only needs a new `CVStorage` implementation.

## 7. Persistence and CV storage

- PostgreSQL holds both the relational data and the PDF bytes: metadata and exact version references in `cv_version`, the bytes in `cv_file_content`.
- Snapshots are stored as JSONB (`profile_snapshot`, `portfolio_snapshot`) in `SubmittedInformation` (see [database.md](database.md)).
- Required relational changes happen in one database transaction.
- Schema (D12): `schema.sql` (`CREATE TABLE IF NOT EXISTS`) runs on every start and creates the tables, constraints and indexes; Hibernate `ddl-auto=update` then adds anything missing. There is no migration tool.

**Consistency**
1. Validate the PDF, then write the `cv_version` row and its `cv_file_content` bytes in one transaction. A failed upload leaves no CV row, so there is never a CV that looks usable without a file.
2. In one relational transaction, recheck eligibility, enforce the student–job uniqueness constraint, and save the application, the snapshot and the version reference.
3. After commit, report the saved application. A lost response is resolved by looking up the existing student–job record.
4. File content rows are never deleted. Removing a CV from the library only sets `archived_at`, so submitted applications keep their file. **Never** delete a referenced submitted version.

## 8. Validation and error handling

Input is validated at the request boundary, and business rules are checked again in the service. Database constraints are the final check. Client-side validation helps users but never replaces backend checks.

| Category | Behaviour |
|---|---|
| Invalid input (400) | Identify the fields to fix without changing saved data. Validate contacts, labelled HTTP/HTTPS URLs, and PDF content and size. |
| Unauthenticated / forbidden (401/403) | Refuse without returning any application, profile or file content. Require sign-in again when the token is no longer valid. |
| Not found (404) | Also used for CVs and applications the caller does not own, so their existence is not leaked |
| Business conflict (409) | The job no longer accepts applications, or the decision changed. A submission retry returns the existing application (200). |
| Infrastructure failure | Report it as failed, keep confirmed data and offer a safe retry. Never show a failed refresh as an empty result. |

- Error body: `{"message": "human-readable text", "fields": {...}}`. `fields` is optional and sent with 400 only. It maps each invalid request field to a reason (A15, see [api.md](api.md)).
- 404 is used for CVs and applications the caller does not own. A recruiter job endpoint returns 403 for a job owned by another recruiter and 404 for a job that does not exist (PA4 contract v1.1). 403 is also used for the wrong role and for a suspended account at login.
- Logs record the operation and a correlation ID, and exclude credentials, CV contents and unnecessary personal data.
- Deadline comparisons use one server-side instant. Deadlines are displayed in Vietnam time (UTC+07:00).
- **Resolved (BR09/D7):** keyword search matches title, company name and description.

## 9. Test scenarios (planned)

Unit tests use JUnit 5 and Mockito. Integration tests must use real database constraints and the real storage path, because mocked success alone does not prove that a submission works.

| Scenario | Expected result |
|---|---|
| Valid new submission | One Pending application with a complete snapshot and a usable exact PDF version |
| Retry or concurrent submission | One student–job record, and the retry returns it |
| Edit profile or remove a saved CV | The earlier application keeps its original profile, portfolio, message and readable PDF |
| Wrong student or unrelated recruiter | No application details or PDF are disclosed |
| Invalid PDF or unavailable job | No new application, with useful feedback |
| Concurrent Accept and Reject | Only the decision that is valid against the saved Pending state commits |
| Upload failure, DB failure or lost response | No partial submission or CV row. The retry resolves the existing data, and referenced files are kept. |
| Unverified company with valid data | Can still publish (P1) |

When tests run, record the environment, sample data, actual results and unresolved defects. NFR02 sets no response-time guarantee, so measure a trial first.

## 10. Design decisions

| Topic | Status |
|---|---|
| Token lifecycle | **Resolved:** JWT, 24 h, no refresh, client-side logout (D4) |
| Upload/download transport | **Resolved:** multipart upload through the backend; download returns the PDF file after a permission check (D5) |
| Upload during Apply | **Resolved:** Apply selects an existing library CV (`cvVersionId`), with no inline upload (api.md: the `POST /jobs/{jobId}/applications` body is `{cvVersionId, coverNote?}`) |
| Decision correction | **Resolved:** Accepted and Rejected are final (BR10) |
| Snapshot and CV library representation | **Resolved:** JSONB snapshot table plus `CVVersion.archived_at` for library removal (ER model) |
| Search semantics | **Resolved:** title, company and description, with city, salary and skills filters (D7). Schedule filters and paging are still to come. |
| Providers and deployment | **Resolved:** a VPS with Caddy, systemd and PostgreSQL, which also holds the CV files (D5, D21, [deployment-vps.md](deployment-vps.md)) |
| File and record consistency | **Resolved:** the CV row and its bytes are in the same database and written in one transaction, so there are no unreferenced files to clean up (D5) |
| Concurrency | **Resolved:** `UNIQUE (student_account_id, job_id)` for applying, and a retry returns the existing application; optimistic locking (`Application.version_no`) for decisions, so a second one gets 409 |
| Audit/decision history display | **Resolved:** status, time and message are shown (api.md v1.2) |
| UC13–UC15 endpoints | **Resolved:** in API contract v1.2 |
