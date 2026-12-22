# Software Architecture

Source: *PartUni Software Architecture Document (SAD) v0.4, 15 Nov 2026*. Provider, authentication and API details are updated from the PA4 decisions ([decisions.md](decisions.md)).

PA4 baseline: [v0.1.0](https://github.com/nguyenshai/Partuni/releases/tag/v0.1.0), commit `281d75a` on `trung`. The APK tested on 29 November uses the real Spring Boot API and seeded PostgreSQL on the test laptop over Wi-Fi. The hosted deployment is a VPS (D21, 17 December), which replaces the earlier cloud plan (see [decisions.md](decisions.md)).

Related: [backend-design.md](backend-design.md) · [mobile-design.md](mobile-design.md) · [database.md](database.md) · [api.md](api.md)

## 1. Scope

The architecture covers the Android app, REST API, PostgreSQL and private CV storage. The requirements baseline contains 19 use cases (14 P1, 5 P2). The v0.1.0 main flows are UC09 (apply for a job) and UC12 (manage job postings). Supporting code covers UC01, UC02, UC04 (list, upload and remove PDFs), UC06, UC07 (city, monthly salary and skills), UC08 and a minimal UC11 company profile. Dedicated UC11 system tests were not run. AI matching remains a [future extension](#7-future-extension-ai-job-matching).

| Term | Meaning |
|---|---|
| P1 / P2 | P1 is the core MVP, built first. P2 is built after P1 if time allows. |
| JWT | JSON Web Token, the signed token that identifies a logged-in user |
| JPA | Java Persistence API, which maps Java objects to tables |
| PaaS | Platform as a Service (a hosting service that runs applications) |
| NFR | Non-functional requirement (NFR01–NFR10 in the Vision document) |

## 2. Goals and constraints

### Architectural goals
- **Security and privacy (NFR03, NFR08):** authentication and role-based authorization are enforced on the server. A student's profile, CVs and applications are visible only to that student, the recruiter who owns the vacancy and authorized administrators. CV files are kept in private storage.
- **Data integrity (NFR04):** one application per student and job, enforced by both the service and the database. An application keeps a complete snapshot (profile, CV, portfolio links, message) that later edits do not change.
- **Reliability and network resilience (NFR05, NFR09):** failures are reported clearly and never shown as success. Retrying a submission never creates a duplicate.
- **Usability and performance (NFR01, NFR02):** a thin mobile client with simple REST calls. Thresholds are set from an initial trial, and there is no production-scale guarantee.
- **Maintainability and testability (NFR07):** presentation, business logic and data are kept separate. The backend is layered, the code is under version control, and there are unit tests (JUnit 5, Mockito) and API checks against the local backend.

### Constraints
- **Platform:** an Android APK with a minimum of Android 10 (API 29). Online use only, with no iOS.
- **Technology:** React Native with Expo, Expo Router, NativeWind and TypeScript for the app. Java 21 with Spring Boot 3.5 (Maven) for the backend. PostgreSQL for data and for the CV PDF files.
- **Resources:** one VPS with about 4 GB RAM, shared with another service, running the backend and PostgreSQL (which also holds the CV files). No availability or capacity guarantee is assumed.
- **Scope:** P1 first. P2 (CV photo capture, external contact, administration) only if time allows.
- **Team and schedule:** four students using RUP + Scrum. Construction ends 13 Dec 2026, so the design must stay simple.
- **Course requirement:** the architecture follows one well-known style and states how components connect and which language each uses.

## 3. Use-case model

The use-case diagrams are in [requirements-and-use-cases.md §3](requirements-and-use-cases.md#3-use-case-diagrams). The table maps the requirements baseline to implemented and planned modules. v0.1.0 did not include UC03, UC10 as a list, or UC13–UC17; they were added in Sprint 5. UC05, UC18 and UC19 are not built.

| UC | Use case | Pri. | Actor | Mobile module | Backend module |
|---|---|---|---|---|---|
| UC01 | Register account | P1 | Guest | auth | AuthController, AuthService |
| UC02 | Log in | P1 | Registered user | auth | AuthController, AuthService, security filter |
| UC03 | Manage student profile | P1 | Student | student profile | ProfileController, ProfileService |
| UC04 | Manage CV and portfolio | P1 | Student | CV and portfolio | CVController, CVService, CVStorage |
| UC05 | Scan CV (photo capture) | P2 | Student | CV and portfolio, camera capture | CVController (same upload as UC04) |
| UC06 | Search jobs | P1 | Student | explore jobs | JobController, StudentJobService |
| UC07 | Filter jobs | P1 | Student | explore jobs | JobController, StudentJobService |
| UC08 | View job details | P1 | Student | job details | JobController, StudentJobService |
| UC09 | Apply for job | P1 | Student | apply for job | ApplicationController, ApplicationService, CVService |
| UC10 | View application status | P1 | Student | my applications | ApplicationController, ApplicationService |
| UC11 | Manage company profile | P1 | Recruiter | company profile | CompanyController, CompanyService |
| UC12 | Manage job postings | P1 | Recruiter | job postings | RecruiterJobController, RecruiterJobService |
| UC13 | View applications of a job | P1 | Recruiter | applicants | RecruiterApplicationController, RecruiterApplicationService |
| UC14 | Review candidate profile and CV | P1 | Recruiter | applicants | RecruiterApplicationController, RecruiterApplicationService |
| UC15 | Update application status | P1 | Recruiter | applicants | RecruiterApplicationController, RecruiterApplicationService |
| UC16 | Contact candidate | P2 | Recruiter | external contact (email/phone intents) | none (uses the contact data from UC14) |
| UC17 | Manage users | P2 | Administrator | admin | AdminUserController, AdminUserService |
| UC18 | Moderate job postings | P2 | Administrator | admin | AdminJobController, AdminJobService, JobModerationReasons |
| UC19 | Verify company account | P2 | Administrator | admin, company profile | AdminVerificationController, VerificationService |

## 4. Logical view

### Architectural style: three-tier client–server
- **Presentation tier:** the Android app.
- **Application tier:** the Spring Boot REST backend, layered internally as Controller → Service → Repository.
- **Data tier:** PostgreSQL, which holds both the relational data and the CV PDF bytes.

**Why this style**
- It matches the product: one mobile client and one central service that holds all data and business rules.
- Business rules (one application per job, snapshots, ownership and role checks) run only on the server. This supports security and data integrity.
- The app and the backend can be built in parallel around a stable REST contract.
- Each tier can change on its own. For example, CV storage sits behind the `CVStorage` interface, so a different store only needs a new implementation.

**Rejected alternative:** microservices. Their deployment and communication overhead is not worth it for a four-person team with one release on a small server. Instead, there is a single backend with clear internal modules.

![Architecture overview](images/architecture-overview.png)

### Components

| Component | Tier | Responsibilities | Technology |
|---|---|---|---|
| Mobile App | Presentation | Student and recruiter screens (admin in P2), input checks, backend calls, login session, P2 camera capture and external contact | TypeScript; React Native, Expo, Expo Router, NativeWind |
| Backend REST API | Application | REST endpoints, authentication and role authorization, business rules, validation, transactions, coordinating the DB and file storage | Java; Spring Boot, Spring Security, Spring Data JPA |
| PostgreSQL Database | Data | Accounts, profiles, jobs, applications, status history, document metadata | PostgreSQL on the VPS |
| Private File Storage | Data | CV PDFs stored privately with no public links, reachable only through the backend | Table `cv_file_content` (`bytea`) in the same database, behind `CVStorage` (`DatabaseCVStorage`) |

### Connections

| From → To | Protocol | Notes |
|---|---|---|
| Mobile App → Backend | HTTP on the Sprint 4 LAN. HTTPS in the planned cloud environment. REST + JSON, `multipart/form-data` for CV upload, `Authorization: Bearer <JWT>` | The app accesses data through the API. |
| Backend → PostgreSQL | JDBC via JPA. Both run on the same machine; the database listens on localhost only. | Entity persistence and transactions |
| Backend → File storage | JDBC (same PostgreSQL connection) | The PDF bytes are written in the same transaction as the `cv_version` row and read back for downloads. The backend checks permission before every access. |
| Mobile App → device services (P2) | Android camera API, email and dialer intents | A scanned CV becomes a PDF on the device and goes through the normal upload. External contact opens the email app or the dialer. |

### Component details
- Mobile App: see [mobile-design.md](mobile-design.md)
- Backend REST API: see [backend-design.md](backend-design.md)
- PostgreSQL Database and Private File Storage: see [database.md](database.md)

### 4.4 Security design
- Passwords are stored only as salted hashes.
- Login returns a **JWT** that is valid for **24 hours**, with no refresh token. Logout deletes the token on the device. An invalid or expired token returns **401**, and the app goes back to Sign In. A locked account gets **403** at login.
- There are three roles: Student, Recruiter and Administrator. Administrator accounts cannot be created through public registration.
- The security filter validates the token and role. Services check ownership, including recruiters' own job postings, the applications to them and students' own applications.
- Suspended accounts cannot log in. The tagged APK permits HTTP to the test laptop on the LAN. The VPS endpoint uses HTTPS.
- CV downloads: the backend checks permission and then returns the PDF file itself (`application/pdf`). The app never gets a link to the file.

### 4.5 UC09 Apply for job across components

| Step | What happens |
|---|---|
| 1 | The student confirms. The app sends `POST /jobs/{jobId}/applications` with `cvVersionId` and an optional `coverNote`, plus the bearer token. |
| 2 | The security filter validates the token and the Student role. `ApplicationController` validates the fields. |
| 3 | `ApplicationService` checks that the job is Published, visible, owned by an active recruiter and not expired, and that this student has not applied before. |
| 4 | In one transaction, it rechecks eligibility, then saves the Pending application, the profile and portfolio snapshot, the exact CV version and the first status-history entry. |
| 5 | The backend returns **201** with the new application, and the app shows the confirmation. |
| 6 | If the network fails and the student retries, the duplicate check returns the existing application with **200**. |

## 5. Deployment

The 29 November run used a Samsung Galaxy A15 (Android 16), the release APK and PostgreSQL 16 in Docker. The Java process and database container ran on the test laptop.

```mermaid
flowchart LR
    phone["«device» Android phone<br/>«artifact» PartUni v0.1.0 APK"]
    subgraph laptop["«device» Test laptop"]
        api["«artifact» Spring Boot API :8080"]
        db["«executionEnvironment» Docker<br/>«artifact» PostgreSQL 16"]
        api ---|JDBC TCP 5432| db
    end
    phone ---|Wi-Fi HTTP / REST + multipart| api
```

The APK targets `http://192.168.1.10:8080`. Earlier emulator sessions used the host alias `10.0.2.2`. The API exposes `GET /health`.

### VPS topology (D21)

| Element | Choice |
|---|---|
| HTTPS | **Caddy** at `https://partuni.werfish.site`, passing requests to the backend. |
| Backend | The Spring Boot jar as a systemd service, heap limited to 192 MB, listening on `127.0.0.1:8080`. Health check: `GET /health`. |
| Database | PostgreSQL on the same VPS, localhost only. Tables come from `schema.sql` on every start, then Hibernate `ddl-auto=update` (D12). |
| CV storage | Table `cv_file_content` in PostgreSQL (D5), reached through the backend. |
| Mobile | APK built with Expo EAS Build (profile `vps-preview`). |

Setup, checks and rollback: [deployment-vps.md](deployment-vps.md).

## 6. Implementation and folder structure

```text
mobile/app/                     Expo Router routes; each file re-exports a screen
mobile/src/features/            One folder per feature (screens, hooks, API calls, types)
mobile/src/shared/              Components, API client, helpers and shared types
mobile/assets/                  Android images and icons
mobile/app.json, mobile/eas.json Android and preview APK configuration
backend/src/main/java/           Feature packages and shared services
backend/src/main/resources/      Runtime profiles, schema.sql and seed.sql
backend/src/test/                Java unit and integration tests
backend/scripts/                 Local API smoke test
docs/                            Requirements, API contract and developer guides
```

See [repository-structure.md](repository-structure.md) for the full tree and the [folder map](giai-thich/02-ban-do-thu-muc.md) for where each feature lives. The figures in this document show the design before the 17 Dec 2026 restructure.

## 7. Future extension: AI job matching

AI job matching (Vision F08) and CV analysis (F09) are **outside the committed scope** and are not built in PA4 (decision D2). The SAD keeps a sketch so that the extension would not change the architecture:

- A separate AI matching component, called **only by the backend**, over an internal HTTPS/JSON API.
- The backend sends the student's profile and the open jobs, and receives a ranked list of job IDs.
- The mobile app never calls it directly, so the three-tier structure stays the same.
- The Option 1 prototype depicts an AI matching shortcut. Sprint 4 does not implement it.

The design has no autonomous AI agents.
