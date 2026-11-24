# PartUni Backend

Spring Boot REST API (Java 21, Maven). It is built as a Docker image and deployed to Render, uses Neon for PostgreSQL, and stores CV PDFs in Cloudinary. See [doc/backend-design.md](../doc/backend-design.md) and [doc/api.md](../doc/api.md) (the contract this code implements).

## Status (v0.1.0, SCRUM-44)

| Area | Endpoints | Use cases |
|---|---|---|
| Health | `GET /health` | – |
| Auth | `POST /auth/register`, `POST /auth/login` | UC01, UC02 |
| Company | `GET`/`PUT /recruiter/company` | UC11 (minimal, D9) |
| Recruiter jobs | `GET`/`POST /recruiter/jobs`, `GET`/`PUT`/`DELETE /recruiter/jobs/{id}`, `POST …/{id}/publish`, `…/close`, `…/reopen` | UC12 |
| Student jobs | `GET /jobs`, `GET /jobs/{id}` | UC06–UC08 |
| CV library | `GET`/`POST /cvs`, `DELETE /cvs/{id}`, `GET /cvs/{id}/download` | UC04 (D6: no rename) |
| Applications | `POST /jobs/{jobId}/applications`, `GET /applications/{id}` | UC09 |

Not built yet (not defined in API v1.1): UC03 profile editing, UC10 application list, UC13–UC15 recruiter review, P2 admin.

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
Without `CLOUDINARY_URL`, uploaded CVs are kept in memory and lost on restart (a warning is logged). That is fine for local work. The `prod` profile (Docker image / Render) **refuses to start** without `CLOUDINARY_URL`.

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
  -e DATABASE_USERNAME=... -e DATABASE_PASSWORD=... -e JWT_SECRET=... -e CLOUDINARY_URL=... partuni-backend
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
| `CLOUDINARY_URL` | `cloudinary://<key>:<secret>@<cloud>`; CV PDFs are stored as authenticated raw assets | yes |
| `PORT` | Port assigned by Render (default 8080) | set by Render |

## Database
`src/main/resources/db/schema.sql` is the schema ([ER model](../doc/database.md)). It uses `CREATE TABLE IF NOT EXISTS` and runs on every start, so a new Neon database gets its tables on the first deploy. Hibernate only **validates** the tables (`ddl-auto=validate`). Changing an existing table needs a manual `ALTER` on Neon.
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
| `common.storage` | – | `CVStorage`, `CloudinaryCVStorage`, `InMemoryCVStorage` |
| `common.config` | – | `TimeConfig` (one server `Clock`) |
