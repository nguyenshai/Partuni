# PartUni Backend

Spring Boot REST API (Java, Maven). It is built as a Docker image and deployed to Render, uses Neon for PostgreSQL, and stores CV PDFs in Cloudinary. See [doc/backend-design.md](../doc/backend-design.md) and [doc/api.md](../doc/api.md).

> Status: folder skeleton only. The backend team adds `pom.xml` (Spring Initializr: Web, Security, Data JPA, Validation, PostgreSQL Driver), the Maven wrapper and the `Dockerfile`.

## Planned commands
```bash
./mvnw spring-boot:run          # run locally (profile: local)
./mvnw test                     # JUnit 5 + Mockito
docker build -t partuni-backend .
```

## Environment variables
Set these on Render and in a local `.env` (never committed):

| Variable | Purpose |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `local` or `prod` |
| `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` | Neon PostgreSQL (JDBC, TLS) |
| `CLOUDINARY_URL` | Cloudinary credentials (authenticated PDF assets) |
| `JWT_SECRET` | Signing key for 24 h JWTs (D4) |
| `PORT` | Port assigned by Render |

## Package map (`com.partuni`)
Packages are grouped by feature. Each one holds its own Controller → Service → Repository, plus its entities and DTOs.

| Package | Use cases | Main classes |
|---|---|---|
| `auth` | UC01–UC02 | `AuthController`, `AuthService`, `JwtService`, `Account`, `Role` |
| `profile` | UC03, UC04 (links) | `ProfileController`, `ProfileService`, `CurrentProfile`, `PortfolioLink` |
| `cv` | UC04–UC05 | `CVController`, `CVService`, `CVVersion`, `CVVersionRepository` |
| `company` | UC11 | `CompanyController`, `CompanyService`, `Company` |
| `job` | UC06–UC08, UC12 | `JobController` (`/jobs`), `RecruiterJobController` (`/recruiter/jobs`), `JobService`, `JobPosting` |
| `application` | UC09–UC10, UC13–UC15 | `ApplicationController`, `ApplicationService`, `Application`, `SubmittedInformation`, `ApplicationStatusHistory` |
| `admin` | UC17–UC19 (P2) | `AdminController`, `AdminService` |
| `health` | — | `HealthController` (`GET /health`) |
| `common.config` | — | CORS, Jackson (ISO 8601 UTC) |
| `common.security` | — | `SecurityConfig`, JWT filter, current-user resolver |
| `common.error` | — | Global handler mapping to `{"message"}` + 400/401/403/404/409 |
| `common.storage` | — | `CVStorage` interface, `CloudinaryCVStorage` |

`src/main/resources/db/` holds `schema.sql` (built from the [ER model](../doc/database.md)) and `seed.sql` (PA4 test data). Tests in `src/test/java/com/partuni/` mirror the main packages.
