# PartUni Backend

Spring Boot 3.5 REST API (Java 21, Maven), per decision D11. It runs on the project VPS next to its PostgreSQL database (D21). CV PDFs are stored in the same database (table `cv_file_content`, D5). The contract this code implements is *PA4 – Quyết định kỹ thuật và hợp đồng API v1.1*, summarized in [docs/api.md](../docs/api.md) and [docs/decisions.md](../docs/decisions.md). See also [docs/backend-design.md](../docs/backend-design.md).

**API address:** `https://partuni.werfish.site` (live once the [VPS guide](../docs/deployment-vps.md) has been followed).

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
scripts/smoke.sh http://localhost:8080          # or https://partuni.werfish.site
```
It registers a recruiter and a student, publishes a job, uploads a CV, applies, and checks every status code.

## Environment variables
Set these in `/etc/partuni/partuni.env` on the VPS, or in a local `.env` (never committed):

| Variable | Purpose | Required in prod |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `local` (default) or `prod` (set by `deploy/partuni.env.example`) | – |
| `DATABASE_URL` | JDBC URL, e.g. `jdbc:postgresql://localhost:5432/partuni` (JDBC form, not `postgres://`) | yes |
| `DATABASE_USERNAME`, `DATABASE_PASSWORD` | Database credentials | yes |
| `JWT_SECRET` | HS256 signing key for the 24 h tokens (D4), **at least 32 characters** | yes |
| `PORT` | HTTP port (default 8080) | no |
| `SERVER_ADDRESS` | Address to listen on; `127.0.0.1` on the VPS so only Caddy can reach it | no |
| `CORS_ALLOWED_ORIGINS` | Browser origins allowed to call the API (Expo web), comma-separated, patterns allowed. Default `http://localhost:*,http://127.0.0.1:*,http://192.168.*.*:*`. The Android app does not need it. | no |

## Database
`src/main/resources/db/schema.sql` is the schema ([ER model](../docs/database.md)). It uses `CREATE TABLE IF NOT EXISTS` and runs on every start, so a new database gets its tables, constraints and indexes on the first start. After it, Hibernate adds anything still missing (`ddl-auto=update`, D12). No migration tool is used.

CV files live in `cv_file_content (cv_version_id, content bytea)`, one row per uploaded version (at most 10 MB each). Rows are never deleted: removing a CV from the library only sets `cv_version.archived_at`.
Seed data (`seed.sql`, SCRUM-46) is loaded separately once the tables exist (see below).

## Seed data
`src/main/resources/db/seed.sql` fills a database with demo accounts, jobs, CVs and one application. The data comes from Minh's initialization script (real job listings collected on 26 Nov 2026), converted to this schema (decision D20). Spring never runs it: load it by hand **once, after the first boot** has created the tables. It is idempotent (fixed UUIDs, `ON CONFLICT DO NOTHING`), so running it again changes nothing.

| Email | Password | Role | State | Notes |
|---|---|---|---|---|
| `student@partuni.test` | `PartUniStudent!2026` | STUDENT | ACTIVE | Profile "Trần Thị Lan", 2 CVs (PDF), 1 application |
| `recruiter@partuni.test` | `PartUniRecruiter!2026` | RECRUITER | ACTIVE | Owns the complete company "DIGI-TEXX VIETNAM LTD." and its job "Software Engineer Intern" |
| `suspended@partuni.test` | `PartUniStudent!2026` | STUDENT | SUSPENDED | Login returns `403` |

The other 25 companies come from public job listings. Each is owned by a `source-…@partuni.invalid` RECRUITER account that cannot log in (its password hash is `!`, so every password is rejected; the backend logs "Encoded password does not look like BCrypt" when someone tries).

Jobs: 45 in total, in Hồ Chí Minh, Hà Nội, Đà Nẵng, Hải Phòng, Huế, Cần Thơ and Nha Trang, with fixed deadlines; open jobs close between 17 and 31 Jan 2027.
- 37 open (`PUBLISHED` + `VISIBLE`, future deadline, active owner), listed by `GET /jobs`. 12 of them are extra demo jobs, 6 paid by the hour.
- 2 `CLOSED`, 2 expired (deadlines 12 and 30 Nov 2026) and 2 `HIDDEN`; 1 more is a `DRAFT`. `GET /jobs/{id}` still returns them, with `acceptingApplications: false`.
- Most listings have no schedule and no salary (shown as negotiable).
- The recruiter's own job has its deadline on **30 Nov 2026**; after that date, reopen it with a new deadline (UC12) before testing UC09 on it.

The student's application to "Software Engineer Intern" is `PENDING`, with its submitted information and first status event.

Load it:
```bash
# Local (from backend/, after ./mvnw spring-boot:run has started once)
docker exec -i partuni-db psql -U partuni -d partuni -v ON_ERROR_STOP=1 < src/main/resources/db/seed.sql
```
On the VPS: see steps 4 and 5 of [docs/deployment-vps.md](../docs/deployment-vps.md), which also replaces the passwords above.

## Package map (`com.partuni`)
Packages are grouped by feature. Each one holds its own Controller → Service → Repository, plus its entities and DTOs. `job` and `application` are split further: `domain` (entities, repositories, shared rules), `student` and `recruiter` (controller, service, DTOs). `student` and `recruiter` use `domain` and never each other.

| Package | Use cases | Main classes |
|---|---|---|
| `auth` | UC01–UC02 | `AuthController`, `AuthService`, `JwtService`, `Account`, `Role` |
| `profile` | UC03 (entity only so far) | `StudentProfile` |
| `cv` | UC04 | `CVController`, `CVService`, `CVVersion`, `PdfValidator` |
| `company` | UC11 | `CompanyController`, `CompanyService`, `Company` |
| `job` | UC06–UC08, UC12 | `domain` (`JobPosting`, `JobAccess`, `JobRepository`), `student` (`JobController` `/jobs`, `StudentJobService`), `recruiter` (`RecruiterJobController` `/recruiter/jobs`, `RecruiterJobService`) |
| `application` | UC09–UC10, UC13–UC15 | `domain` (`Application`, `SubmittedInformation`, `ApplicationStatusHistory`, `ApplicationViews`), `student` (`ApplicationController`, `ApplicationService`), `recruiter` (`RecruiterApplicationController`, `RecruiterApplicationService`) |
| `admin` | UC17–UC19 (P2) | – |
| `health` | – | `HealthController` (`GET /health`) |
| `common.security` | – | `SecurityConfig` (role by path prefix), `JwtAuthFilter`, `CurrentUser` |
| `common.error` | – | `GlobalExceptionHandler`: `{"message","fields"?}` with 400/401/403/404/409 |
| `common.storage` | – | `CVStorage`, `DatabaseCVStorage` (bytes in `cv_file_content`) |
| `common.config` | – | `TimeConfig` (one server `Clock`) |
