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

## Requirements
- JDK 21 or newer (the build targets Java 21)
- Docker (for the tests and for a local database)
- Maven is **not** needed: use the wrapper `./mvnw` (`mvnw.cmd` on Windows)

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

## Database
`src/main/resources/db/schema.sql` is the schema ([ER model](../docs/database.md)). It uses `CREATE TABLE IF NOT EXISTS` and runs on every start, so a new Neon database gets its tables, constraints and indexes on the first deploy; Minh can also run it once in the Neon SQL Editor. After it, Hibernate adds anything still missing (`ddl-auto=update`, D12). No migration tool is used.

CV files live in `cv_file_content (cv_version_id, content bytea)`, one row per uploaded version (at most 10 MB each). Rows are never deleted: removing a CV from the library only sets `cv_version.archived_at`.
Seed data (`seed.sql`, SCRUM-46) is loaded separately once the tables exist.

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
