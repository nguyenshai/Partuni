# PartUni Backend

Spring Boot 3.5 REST API (Java 21, Maven), per decision D11. It is built as a Docker image and deployed to Render, and uses Neon for PostgreSQL. CV PDFs are stored in the same database (table `cv_file_content`, D5). The contract this code implements is *PA4 – Quyết định kỹ thuật và hợp đồng API v1.1*, summarized in [docs/api.md](../docs/api.md) and [docs/decisions.md](../docs/decisions.md). See also [docs/backend-design.md](../docs/backend-design.md).

**Deployed API:** `https://<service-name>.onrender.com` (fill in after the first Render deploy).

## Status (v0.1.0, SCRUM-44)

| Area | Endpoints | Use cases |
|---|---|---|
| Health | `GET /health` | – |
| Auth | `POST /auth/register`, `POST /auth/login` | UC01, UC02 |
| Company | `GET`/`PUT /recruiter/company` | UC11 (minimal, D9) |
| Recruiter jobs | `GET`/`POST /recruiter/jobs`, `GET`/`PUT`/`DELETE /recruiter/jobs/{id}`, `POST …/{id}/publish`, `…/close`, `…/reopen` | UC12 |
| Student jobs | `GET /jobs`, `GET /jobs/{id}` | UC06–UC08 |
| CV library | `GET`/`POST /cvs`, `DELETE /cvs/{id}`, `GET /cvs/{id}/download` (returns the PDF itself) | UC04 (D6: no rename) |
| Applications | `POST /jobs/{jobId}/applications`, `GET /applications/{id}` | UC09 |

Not built yet (not in the PA4 contract v1.1): UC03 profile editing, UC10 application list, UC13–UC15 recruiter review, P2 admin.

Company `phone` (UC11, `PUT /recruiter/company`) is optional. When given, spaces, dots, dashes and parentheses are removed and the rest must be a Vietnamese number: `0` + 9 digits (`0901234567`) or `+84` + 9 digits (`+84901234567`). It is stored in that normalized form; anything else is `400` with `fields.phone` = "Phone must be 0 followed by 9 digits, or +84 followed by 9 digits."

## Requirements
- JDK 21 or newer (the build targets Java 21)
- Docker (for the tests and for a local database)
- Maven is **not** needed: always use the wrapper `./mvnw` (`mvnw.cmd` in cmd/PowerShell), not a system `mvn`. The wrapper pins the Maven version the build is tested with; a different system Maven can fail (for example with surefire errors).

## Run locally
```bash
# 1. Start PostgreSQL
docker run -d --name partuni-db -e POSTGRES_DB=partuni -e POSTGRES_USER=partuni \
  -e POSTGRES_PASSWORD=partuni -p 5432:5432 postgres:16-alpine

# 2. Start the API on http://localhost:8080 (profile "local"; tables are created on start)
./mvnw spring-boot:run
```

## Tests
```bash
./mvnw test        # unit tests + integration tests against a real PostgreSQL (Testcontainers)
```
Docker must be running. Integration tests are named `*IT`, unit tests `*Test`.

## Smoke test (any running instance)
```bash
scripts/smoke.sh http://localhost:8080          # or the Render URL
```
It registers a recruiter and a student, publishes a job, uploads a CV, applies, and checks every status code.

## Docker / Render
```bash
docker build -t partuni-backend .
docker run -p 8080:8080 -e DATABASE_URL=jdbc:postgresql://<host>/<db>?sslmode=require \
  -e DATABASE_USERNAME=... -e DATABASE_PASSWORD=... -e JWT_SECRET=... partuni-backend
```
On Render: create a **Web Service** from the repo, root directory `backend`, runtime **Docker**, health check path `/health`, and set the variables below. The image runs with profile `prod`.

## Environment variables
Set these on Render and in a local `.env` (never committed):

| Variable | Purpose | Required in prod |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `local` (default) or `prod` (set by the Docker image) | – |
| `DATABASE_URL` | Neon JDBC URL, e.g. `jdbc:postgresql://ep-xxx.neon.tech/partuni?sslmode=require` (JDBC form, not `postgres://`) | yes |
| `DATABASE_USERNAME`, `DATABASE_PASSWORD` | Neon credentials | yes |
| `JWT_SECRET` | HS256 signing key for the 24 h tokens (D4), **at least 32 characters** | yes |
| `PORT` | Port assigned by Render (default 8080) | set by Render |
| `CORS_ALLOWED_ORIGINS` | Browser origins allowed to call the API (Expo web), comma-separated, patterns allowed. Default `http://localhost:*,http://127.0.0.1:*,http://192.168.*.*:*`. The Android app does not need it. | no |

### Converting the Neon connection string
Neon shows a URL like `postgresql://user:pass@host/db?sslmode=require`. The JDBC driver needs the user and password as separate variables:

```text
Neon:  postgresql://partuni_owner:AbC123xyz@ep-cool-name-123456.ap-southeast-1.aws.neon.tech/partuni?sslmode=require

DATABASE_URL=jdbc:postgresql://ep-cool-name-123456.ap-southeast-1.aws.neon.tech/partuni?sslmode=require
DATABASE_USERNAME=partuni_owner
DATABASE_PASSWORD=AbC123xyz
```
Use the **direct** host (turn off "Connection pooling" in the Neon dialog), not the `-pooler` host: the app keeps its own small Hikari pool (`application-prod.yml`: at most 5 connections, each retired after 4 minutes so a Neon auto-suspend never leaves a dead connection in the pool).

## Database
`src/main/resources/db/schema.sql` is the schema ([ER model](../docs/database.md)). It uses `CREATE TABLE IF NOT EXISTS` and runs on every start, so a new Neon database gets its tables, constraints and indexes on the first deploy; Minh can also run it once in the Neon SQL Editor. After it, Hibernate adds anything still missing (`ddl-auto=update`, D12). No migration tool is used.

CV files live in `cv_file_content (cv_version_id, content bytea)`, one row per uploaded version (at most 10 MB each). Rows are never deleted: removing a CV from the library only sets `cv_version.archived_at`.
Seed data (`seed.sql`, SCRUM-46) is loaded separately once the tables exist (see below).

## Seed data
`src/main/resources/db/seed.sql` fills a database with demo accounts, jobs, CVs and one application. The data comes from Minh's Neon initialization script (real job listings collected on 26 Nov 2026), converted to this schema (decision D20). Spring never runs it: load it by hand **once, after the first boot** has created the tables. It is idempotent (fixed UUIDs, `ON CONFLICT DO NOTHING`), so running it again changes nothing.

| Email | Password | Role | State | Notes |
|---|---|---|---|---|
| `student@partuni.test` | `PartUniStudent!2026` | STUDENT | ACTIVE | Profile "Trần Thị Lan", 2 CVs (PDF), 1 application |
| `recruiter@partuni.test` | `PartUniRecruiter!2026` | RECRUITER | ACTIVE | Owns the complete company "DIGI-TEXX VIETNAM LTD." and its job "Software Engineer Intern" |
| `suspended@partuni.test` | `PartUniStudent!2026` | STUDENT | SUSPENDED | Login returns `403` |

The other 25 companies come from public job listings. Each is owned by a `source-…@partuni.invalid` RECRUITER account that cannot log in (its password hash is `!`, so every password is rejected; the backend logs "Encoded password does not look like BCrypt" when someone tries).

Jobs: 28 in total, in Hồ Chí Minh, Hà Nội, Đà Nẵng, Hải Phòng, Huế, Cần Thơ and Nha Trang, with fixed deadlines between 30 Nov and 31 Dec 2026.
- 25 open (`PUBLISHED` + `VISIBLE`, future deadline), listed by `GET /jobs`.
- 1 `CLOSED`, 1 expired (deadline 12 Nov 2026) and 1 `HIDDEN`. `GET /jobs/{id}` still returns them, with `acceptingApplications: false`.
- Most listings have no schedule and no salary (shown as negotiable).
- The recruiter's own job has its deadline on **30 Nov 2026**; after that date, reopen it with a new deadline (UC12) before testing UC09 on it.

The student's application to "Software Engineer Intern" is `PENDING`, with its submitted information and first status event.

Load it:
```bash
# Local (from backend/, after ./mvnw spring-boot:run has started once)
docker exec -i partuni-db psql -U partuni -d partuni -v ON_ERROR_STOP=1 < src/main/resources/db/seed.sql
```
On Neon: open the project's **SQL Editor**, paste the whole file and run it (after the first Render deploy has started the app once).

## Package map (`com.partuni`)
Packages are grouped by feature. Each one holds its own Controller → Service → Repository, plus its entities and DTOs.

| Package | Use cases | Main classes |
|---|---|---|
| `auth` | UC01–UC02 | `AuthController`, `AuthService`, `JwtService`, `Account`, `Role` |
| `profile` | UC03 (entity only so far) | `StudentProfile` |
| `cv` | UC04 | `CVController`, `CVService`, `CVVersion`, `PdfValidator` |
| `company` | UC11 | `CompanyController`, `CompanyService`, `Company` |
| `job` | UC06–UC08, UC12 | `JobController` (`/jobs`), `RecruiterJobController` (`/recruiter/jobs`), `JobService`, `JobPosting`, `JobSpecifications` |
| `application` | UC09 | `ApplicationController`, `ApplicationService`, `Application`, `SubmittedInformation`, `ApplicationStatusHistory` |
| `admin` | UC17–UC19 (P2) | – |
| `health` | – | `HealthController` (`GET /health`) |
| `common.security` | – | `SecurityConfig` (role by path prefix), `JwtAuthFilter`, `CurrentUser` |
| `common.error` | – | `GlobalExceptionHandler`: `{"message","fields"?}` with 400/401/403/404/409 |
| `common.storage` | – | `CVStorage`, `DatabaseCVStorage` (bytes in `cv_file_content`) |
| `common.config` | – | `TimeConfig` (one server `Clock`) |
