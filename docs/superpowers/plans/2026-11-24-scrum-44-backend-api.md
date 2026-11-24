# SCRUM-44 Backend API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the PartUni Spring Boot REST API for v0.1.0: health, auth, recruiter company, recruiter jobs (UC12), job search and detail, CV library, and apply (UC09). The API must match API contract v1.1 exactly.

**Architecture:** One Spring Boot app, packaged by feature (`com.partuni.<feature>`), each feature split into Controller, Service and Repository. A stateless JWT filter handles auth. A global handler maps exceptions to `{message, fields?}`. PostgreSQL schema comes from a hand-written `db/schema.sql` (JPA `ddl-auto=validate`). CV bytes go through the `CVStorage` interface (Cloudinary in prod, an in-memory fake in tests).

**Tech Stack:** Java 21 (`maven.compiler.release=21`, so it builds on the installed JDK 27), Spring Boot 3.5.x (web, security, data-jpa, validation), PostgreSQL driver, jjwt 0.12.x, cloudinary-http5, Apache PDFBox 3.x, JUnit 5, Mockito, Testcontainers (postgres). Maven wrapper, because Maven isn't installed. Docker image `eclipse-temurin:21-jre` for Render.

**Spec:** `doc/api.md` (v1.1, the authority), `doc/decisions.md` (D1–D10, A1–A19), `doc/backend-design.md`, `doc/database.md`, `doc/repository-structure.md`.

**Owner decisions (Trung, 24/11):** Trung owns the whole backend; SCRUM-43 (Thái) is mobile and integration only. Work is committed locally on branch `backend/scrum-44`, and Trung pushes it later. Trung writes `schema.sql`, Minh writes `seed.sql` against it. Build order puts the UC12 path first.

## Global Constraints

- Error body: `{"message": string, "fields"?: {field: reason}}`. `fields` is sent only with 400 (A15).
- 404 for a resource the caller doesn't own. 403 only for the wrong role, or a suspended account at login (A2).
- IDs are UUID. Times are ISO 8601 UTC (`Instant`). Deadlines have minute precision. A job stops accepting applications **at** its deadline instant.
- JWT: `Authorization: Bearer`, HS256 signed with `JWT_SECRET`, 24 h expiry, no refresh token (D4). Claims: `sub` = accountId, `role`.
- Password 8–72 characters. `coverNote` ≤ 1000. CV: PDF, readable, not encrypted, ≤ 10 MB. `displayName` defaults to the file name without `.pdf` (A17).
- Enums exactly as written in api.md §1. Account state is `ACTIVE`/`SUSPENDED` (A6).
- Env vars: `SPRING_PROFILES_ACTIVE`, `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `CLOUDINARY_URL`, `JWT_SECRET`, `PORT` (backend/README.md). No secrets in the repo.
- Render free tier has 512 MB of RAM: run with `-XX:MaxRAMPercentage=75`.
- Test naming: `XServiceTest` for unit tests, `XControllerIT` for integration tests against real Postgres (Testcontainers).

## Review Focus

1. **Bad input must give a 400 JSON body, never a 500:** malformed JSON, an unknown enum value, a non-UUID path id (→ 404), or a multipart file over 10 MB (`MaxUploadSizeExceededException` → 400). Pinned in Task 1 (`GlobalExceptionHandlerIT`) and Task 6.
2. **Deadline boundary:** a deadline equal to `now` counts as *not* open, and both publish and apply reject it. Pinned in Task 4 (`JobPostingTest`) and Task 7.
3. **Duplicate apply race:** two concurrent POSTs for the same student and job → one row, and the second returns 200 with the existing application (unique-constraint violation → re-read). Pinned in Task 7.
4. **Skills case:** `[" Java", "java", "SQL "]` saves as `["Java","SQL"]`, and a `skills=JAVA` filter matches it. Pinned in Tasks 4 and 5.
5. **Token for an account that is now suspended:** a valid JWT whose account is now `SUSPENDED` → 401 on protected endpoints. Pinned in Task 2.

---

### Task 1: Scaffold, health, error handling, schema

**Files:**
- Create: `backend/pom.xml`, `backend/mvnw*`, `backend/.mvn/`, `backend/Dockerfile`, `backend/.dockerignore`
- Create: `backend/src/main/java/com/partuni/PartUniApplication.java`
- Create: `.../health/HealthController.java`
- Create: `.../common/error/{ApiException, BadRequestException, NotFoundException, ConflictException, ForbiddenException, UnauthorizedException, ErrorBody, GlobalExceptionHandler}.java`
- Create: `.../common/config/{JacksonConfig, CorsConfig}.java`
- Create: `src/main/resources/application.yml`, `application-local.yml`, `application-prod.yml`, `db/schema.sql`
- Test: `src/test/java/com/partuni/support/PostgresIT.java` (an abstract base class with a Testcontainers `postgres:16`, `@ServiceConnection`), `health/HealthControllerIT.java`, `common/error/GlobalExceptionHandlerIT.java`

**Interfaces:**
- Produces: `ApiException(HttpStatus status, String message, Map<String,String> fields)` with subclasses `BadRequestException(String msg)`, `BadRequestException(String msg, Map<String,String> fields)`, `NotFoundException(String)`, `ConflictException(String)`, `ForbiddenException(String)`, `UnauthorizedException(String)`. Every later task throws these. `ErrorBody(String message, Map<String,String> fields)` (`@JsonInclude(NON_NULL)`). `PostgresIT` is the base class for every `*IT`.
- `schema.sql` creates every table in database.md §3, plus `job_posting_skill(job_id FK, skill text)`. Constraints: `UNIQUE(student_account_id, job_id)` on application, `UNIQUE(email)` on account, `UNIQUE(recruiter_account_id)` on company. JSONB for the snapshots. Spring loads it with `spring.sql.init.mode=always` (local, test). On prod, Minh applies it once to Neon. JPA runs with `ddl-auto=validate`.

- [ ] Write `HealthControllerIT.healthReturnsOk`: `GET /health` → 200 with body `{"status":"ok"}`, no token.
- [ ] Write `GlobalExceptionHandlerIT`, using a test-only controller: a `BadRequestException` with fields → 400 `{"message":..,"fields":{"email":"Invalid email"}}`. A `NotFoundException` → 404 with no `fields` key. Malformed JSON → 400 with `message`. An unknown route → 404 JSON.
- [ ] Run `./mvnw test` → FAIL.
- [ ] Generate the project (Spring Initializr deps: web, security, data-jpa, validation, postgresql, testcontainers), then implement the classes above. Security in this task is permit-all; Task 2 locks it down. Map `MethodArgumentNotValidException` to 400 with `fields` built from the field errors, and map `HttpMessageNotReadableException` and `MethodArgumentTypeMismatchException` to 400.
- [ ] Write `schema.sql`. Each column's type and nullability must match database.md exactly (a draft job's content columns are nullable).
- [ ] Run `./mvnw test` → PASS. Run `docker build -t partuni-backend backend/` → image builds.
- [ ] Commit `feat(backend): scaffold, health, error handling, schema`.

### Task 2: Auth: register, login, JWT, security

**Files:**
- Create: `.../auth/{Account, Role, AccountState, AccountRepository, AuthController, AuthService, JwtService, RegisterRequest, LoginRequest, LoginResponse}.java`
- Create: `.../profile/{StudentProfile, StudentProfileRepository}.java` (entity only, used for D8)
- Create: `.../common/security/{SecurityConfig, JwtAuthFilter, CurrentUser, JsonAuthEntryPoint, JsonAccessDeniedHandler}.java`
- Test: `auth/AuthControllerIT.java`, `auth/JwtServiceTest.java`

**Interfaces:**
- Produces: `CurrentUser(UUID accountId, Role role)` is injected into controllers with `@AuthenticationPrincipal CurrentUser`. Spring authorities are `ROLE_STUDENT` and `ROLE_RECRUITER`, and `/recruiter/**` requires RECRUITER. Student endpoints (`/jobs/**`, `/cvs/**`, `/applications/**`) require STUDENT. `JwtService.issue(Account) -> String`, `JwtService.parse(String) -> Optional<CurrentUser>`.
- `Role` enum: `STUDENT, RECRUITER, ADMINISTRATOR`. Registration rejects ADMINISTRATOR with 400.

- [ ] Write `AuthControllerIT`:
  - `registerStudent201AndCreatesProfile`: the profile row has `full_name` and `contact_email` = email (D8).
  - `registerRecruiter201NoCompany`.
  - `duplicateEmail409`: case-insensitive. Store emails trimmed and lowercased.
  - `missingName400WithFields`, `badEmail400`.
  - `password7chars400` and `password73chars400`, and `password8and72chars201`.
  - `loginReturnsTokenRoleUserId`, `wrongPassword401`, `unknownEmail401`, `malformedEmail400`, `suspendedLogin403`.
  - `noToken401Json`, `expiredToken401`, `studentOnRecruiterEndpoint403`.
  - `suspendedAfterTokenIssued401` (Review Focus 5).
- [ ] Run → FAIL.
- [ ] Implement. BCrypt the password (the 72-character limit matches BCrypt's own). `JwtAuthFilter` loads the account on each request and rejects missing or suspended accounts with 401. CSRF off, sessions STATELESS, and 401/403 bodies in `ErrorBody` JSON.
- [ ] Run → PASS. Commit `feat(backend): auth with JWT (UC01, UC02)`.

### Task 3: Recruiter company (UC11 minimal, D9)

**Files:** `.../company/{Company, CompanyRepository, CompanyService, CompanyController, CompanyRequest, CompanyResponse}.java`. Test: `company/CompanyControllerIT.java`

**Interfaces:**
- Produces: `CompanyService.findByRecruiter(UUID recruiterId) -> Optional<Company>` and `Company.isComplete() -> boolean` (A11: name, description and city non-blank, and contactEmail a valid email). Task 4 uses both.

- [ ] Write the tests:
  - `getBeforeSave200NullsCompleteFalse` (A10).
  - `firstPutCreates200`.
  - `secondPutUpdates`.
  - `missingName400Fields`, `invalidEmail400`.
  - `phoneAndWebsiteOptional` (A5).
  - `completeTrueWhenAllRequired`.
  - `studentGets403`.
- [ ] Run → FAIL. Implement. Run → PASS. Commit `feat(backend): recruiter company`.

### Task 4: Recruiter job postings (UC12, main use case)

**Files:** `.../job/{JobPosting, JobStatus, Visibility, EmploymentType, WorkArrangement, JobRepository, JobService, RecruiterJobController, JobInput, JobDetail, RecruiterJobSummary, JobMapper}.java`. Tests: `job/JobPostingTest.java` (unit), `job/RecruiterJobControllerIT.java`

**Interfaces:**
- Consumes: `CompanyService.findByRecruiter`, `Company.isComplete()`.
- Produces: `JobPosting` domain methods, each taking `Instant now` so tests control time:
  - `publish(Instant now)`: DRAFT→PUBLISHED. Sets `publishedAt` only if it is null.
  - `close()`: PUBLISHED→CLOSED.
  - `reopen(Instant deadline, Instant now)`: CLOSED→PUBLISHED.
  - `acceptsApplications(Instant now, boolean ownerActive) -> boolean`.
  - `validateForPublish(Instant now) -> Map<String,String>`: the A12 rules; an empty map means valid.
  - An illegal transition throws `ConflictException` (A13).
- `JobDetail.from(JobPosting, Company, Instant now, ownerActive, UUID myApplicationId)` and `JobMapper` are reused by Task 5. Skills are normalized in `JobPosting.setSkills` (trim, then drop duplicates ignoring case, keeping the first spelling).
- `applicationCount` comes from a native count query on `application`; the table already exists from Task 1.

- [ ] Write `JobPostingTest`:
  - publish succeeds from DRAFT; publish from PUBLISHED or CLOSED → Conflict; close only from PUBLISHED; reopen only from CLOSED.
  - deadline == now → `deadline` error (Review Focus 2).
  - Missing fields: each A12 field is reported in the map.
  - Salary: negative is rejected, and min > max is rejected.
  - Skills normalization (Review Focus 4).
  - Reopen keeps `publishedAt`.
- [ ] Write `RecruiterJobControllerIT`:
  - `createDraftWithMissingFields201` returns DRAFT/VISIBLE (A4).
  - `publishValid200`.
  - `publishMissingField400NamesField`, `publishIncompleteCompany400`, `publishTwice409`.
  - `putPublishedRevalidates400`.
  - `closeThenReopenWithNewDeadline200`, `reopenPastDeadline400`.
  - `deleteDraft204`, `deletePublished409`.
  - `otherRecruitersJob404` for GET, PUT, publish, close and delete (A2).
  - `listOwnJobsWithStateFilterExpiredAndCount` (A18).
- [ ] Run → FAIL. Implement, with `JobService` owning the transactions and ownership checks. Run → PASS.
- [ ] Commit `feat(backend): recruiter job postings (UC12)`.

### Task 5: Student job search and detail (UC06–UC08)

**Files:** `.../job/{JobController, JobSearchCriteria, JobSpecifications, JobSummary}.java`. Test: `job/JobSearchControllerIT.java`

**Interfaces:**
- Produces: `JobService.findOpenJob(UUID jobId, Instant now) -> JobPosting` throws 404 if the job doesn't exist and 409 if it isn't open. Task 7 uses it.
- An open job is PUBLISHED, VISIBLE, owned by an ACTIVE recruiter, and its deadline is after now. The query combines JPA Specifications with AND. Each `skills` entry is an `EXISTS` subquery on `lower(skill)`. `keyword` uses `lower(...) LIKE` on title, company name and description. Salary follows api.md's overlap and one-sided rules verbatim, and jobs with no salary are excluded whenever any salary filter is set. Sort by `publishedAt DESC`.
- `myApplicationId` comes from a native lookup on `application`, filtered by student and job.

- [ ] Write the tests. Each one seeds its own jobs through repositories:
  - `onlyOpenJobsListed`: closed, expired, hidden and suspended-owner jobs are excluded.
  - `newestPostedFirst`, `reopenKeepsOrder`.
  - `keywordMatchesTitleCompanyDescriptionIgnoringCase`.
  - `cityExactIgnoreCase`: "hcm" doesn't match "Ho Chi Minh City".
  - `skillsAllMustMatch`.
  - `salaryOverlapBothBounds`, `salaryMinOnly`, `salaryMaxOnly`, `salaryFilterExcludesNoSalary`, `salaryMinGreaterThanMax400`.
  - `detailOfClosedJobReturnedAcceptingFalse`, `detailUnknown404`.
  - `recruiterCalling403`.
- [ ] Run → FAIL. Implement. Run → PASS. Commit `feat(backend): job search and detail (UC06–UC08)`.
- [ ] **Checkpoint (target 25/11 ~14:00):** run `docker build`, then hand Thái the image steps and env vars for the Render deploy (SCRUM-47) before the 17:00 D10 cutoff. Send Minh the final `schema.sql` for SCRUM-46.

### Task 6: CV library (UC04 narrowed, D5/D6)

**Files:** `.../cv/{CVVersion, CVVersionRepository, CVService, CVController, CVResponse, PdfValidator}.java`, `.../common/storage/{CVStorage, CloudinaryCVStorage, StoredObject}.java`. Test fake: `src/test/.../support/InMemoryCVStorage.java`. Tests: `cv/PdfValidatorTest.java`, `cv/CVControllerIT.java`

**Interfaces:**
- `CVStorage`:
  - `store(byte[] pdf, String filename) -> String objectKey`
  - `signedDownloadUrl(String objectKey, Duration ttl) -> URI`
- Cloudinary uploads use `resource_type=raw, type=authenticated`. The signed URL is valid for 5 minutes.
- `PdfValidator.validate(MultipartFile) -> void` throws `BadRequestException` with a reason when the file:
  - is over 10 MB;
  - doesn't start with `%PDF`;
  - can't be parsed by PDFBox;
  - is encrypted.
- Produces: `CVService.requireUsableOwnedCv(UUID studentId, UUID cvId) -> CVVersion`: 404 if the CV is missing or not owned, 400 if it is archived. Task 7 uses it.
- Multipart limits: `max-file-size=11MB`, so the validator can return the 10 MB reason as a 400 (Review Focus 1).

- [ ] Write `PdfValidatorTest` for a valid PDF, a non-PDF, a corrupt PDF, an encrypted PDF (generated with PDFBox in the test), and a file of 10 MB + 1 byte.
- [ ] Write `CVControllerIT`, using `InMemoryCVStorage` as a `@Primary` bean:
  - `upload201DefaultsDisplayName`.
  - `listExcludesArchived`.
  - `deleteSetsArchived204`, `deleteAgain404` (A17), `deleteOthersCv404`.
  - `downloadReturnsUrlAndExpiresAt`, `downloadOthers404`.
  - `oversize400Json`.
- [ ] Run → FAIL. Implement. Run → PASS. Commit `feat(backend): CV library (UC04)`.

### Task 7: Apply for job (UC09, main use case)

**Files:** `.../application/{Application, ApplicationStatus, ApplicationRepository, SubmittedInformation, ApplicationStatusHistory, ApplicationService, ApplicationController, ApplyRequest, ApplicationResponse, ApplicationSummary}.java`. Test: `application/ApplicationControllerIT.java`

**Interfaces:**
- Consumes: `JobService.findOpenJob`, `CVService.requireUsableOwnedCv`, `StudentProfileRepository`.
- `POST /jobs/{jobId}/applications` follows the A16 order exactly:
  1. role (filter);
  2. job exists → 404;
  3. existing application → **200** with the existing one;
  4. not open → 409;
  5. CV → 404;
  6. CV archived/invalid or coverNote > 1000 → 400;
  7. profile has no name or no valid email → 400.
- On success, one transaction saves the Application (PENDING, `version_no`), the `SubmittedInformation` snapshot (profile as JSONB, portfolio `[]`) and the first `ApplicationStatusHistory` row (null → PENDING, actor = the student), then returns 201.
- A `DataIntegrityViolationException` on the unique key leads to re-reading the existing application and returning 200 (Review Focus 3).

- [ ] Write the tests, one per A16 step:
  - `apply201Pending`, `applyTwiceReturns200Same`, `applyAfterJobClosedButAlreadyApplied200`.
  - `unknownJob404`, `closedJob409`, `expiredJob409` (deadline == now).
  - `othersCv404`, `archivedCv400`, `coverNote1001Chars400`, `profileMissingName400`.
  - `concurrentApplyOneRow`: two threads with a latch.
  - `getOwnApplication200`, `getOthers404`.
  - `jobDetailShowsMyApplicationId`.
- [ ] Run → FAIL. Implement. Run → PASS. Commit `feat(backend): apply for job (UC09)`.

### Task 8: Release readiness

**Files:** Modify `backend/README.md` (status, how to run locally with Docker Postgres, env vars, test command). Create `backend/src/main/resources/application-prod.yml` settings for Render: `server.port=${PORT}`, Hikari `maximumPoolSize=5` (Neon free tier).

- [ ] Run `./mvnw verify` → all tests pass. Run `docker run` locally against a Postgres container, then `curl /health` → `{"status":"ok"}`.
- [ ] Smoke-test with curl: register a recruiter → PUT company → create a job → publish; register a student → upload a CV → apply → 201. Save the commands to `backend/docs/smoke.http`; they also serve as evidence for SCRUM-37.
- [ ] Commit `docs(backend): run instructions and smoke script`. Comment on SCRUM-44 with the commit list and move it to Done.

---

## Schedule (deadline: SCRUM-44 due 25/11, Render cutoff 25/11 17:00)

| When | Tasks |
|---|---|
| 24/11 evening | 1, 2, 3 |
| 25/11 morning | 4, 5, then the checkpoint handoff to Thái and Minh |
| 25/11 afternoon | 6, 7 |
| 26/11 morning | 8, plus fixes found during Render integration |

If you fall behind: Tasks 6 and 7 slip to 26/11, and v0.1.0 ships UC12 plus browsing on the real backend, with apply on mocks (D10).

## Known risks / open items

- **The Docker daemon wasn't responding** during the tool check (`docker info` returned nothing). Testcontainers needs it, so start Docker Desktop. Fallback: point the `*IT` tests at a Neon dev branch with `DATABASE_URL`.
- **Cloudinary credentials** come from Minh (SCRUM-46). Until they arrive, the `local` profile uses `InMemoryCVStorage`, so Task 6 isn't blocked.
- **Suspended account mid-session → 401** is my own interpretation. api.md only defines 403 at login. Tell Hải, who owns the contract.
- UC13–UC15, UC03 and UC10 endpoints are out of scope; api.md §4 hasn't defined them yet.
