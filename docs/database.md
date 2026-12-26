# Database and File Storage

Sources: *PartUni ER Model (Sprint 3)* and *SAD v0.4 §4.3–4.4*. The `JobPosting` columns are updated to match the [API contract](api.md) (see the note below).

## 1. Responsibilities
- PostgreSQL (on the VPS, see [deployment-vps.md](deployment-vps.md)) stores accounts, profiles, jobs, applications, status history, CV metadata and the CV PDF bytes.
- The schema comes from `backend/src/main/resources/db/schema.sql` (`CREATE TABLE IF NOT EXISTS`), which runs on every backend start; Hibernate `ddl-auto=update` then adds anything missing (D12). There is no migration tool.
- Records stay consistent through primary keys, foreign keys and unique constraints.
- Only the backend accesses the database, through JDBC/JPA over TLS.
- IDs are UUIDs. Timestamps are stored in UTC.

## 2. ER model

There are nine entities in the ER model, plus the storage table `cv_file_content` (§6), the skill-tag table `job_posting_skill` that holds `JobPosting.skills`, the slot table `job_posting_slot` that holds `JobPosting.slots` (`job_id`, `slot` such as `SAT_MORNING`, primary key on both), and the audit tables `account_state_change` (UC17) and `job_moderation` (UC18: `moderation_id`, `job_id`, `admin_account_id`, `action` HIDE/RESTORE, `reason`, `changed_at`). `job_posting.version_no` is the optimistic lock that makes a stale admin decision a 409. UC19 adds `company_verification` (`verification_id`, `company_id`, `company_name` at submission, `business_name`, `business_reference`, `status` PENDING/VERIFIED/REJECTED, `review_note`, `reviewer_account_id`, `submitted_at`, `reviewed_at`, `version_no`) and `company.verified`, which is true only while the company's newest request is VERIFIED. The `StudentProfile` entity is the `CurrentProfile` class in the backend design.

### Accounts, profiles and job postings
An Account has a role and an account state.
- A student account has at most one `StudentProfile`.
- A recruiter account has at most one `Company`, and a company can publish many `JobPosting` records.
- A `StudentProfile` has many `PortfolioLink` and `CVVersion` records.
- Each `CVVersion` is one PDF. PostgreSQL stores its metadata and private object key, and the bytes are in the `cv_file_content` table.

![ER model – accounts, profiles and jobs](images/er-1-accounts-profiles-jobs.png)

> **Note:** this figure predates the API contract. It shows `JobPosting.location` and a single `salary` field and has no skills. The current columns are in the entity table below: `city`, `salary_min`, `salary_max`, `skills`.

### Applications, submitted data and status history
- An `Application` belongs to one student and one job, and references exactly one `CVVersion` owned by that student.
- A student can use the same PDF for several jobs, or a different one for each job.
- `SubmittedInformation` stores the profile, portfolio links and cover note as they were at submission.
- `ApplicationStatusHistory` records each status event, with its time and the account responsible.

![ER model – applications and history](images/er-2-applications-history.png)

## 3. Entities

| Entity | Attributes |
|---|---|
| **Account** | `account_id` (PK), `email` (unique), `password_hash`, `role` (STUDENT/RECRUITER/ADMINISTRATOR), `account_state` (ACTIVE/SUSPENDED; "locked" = SUSPENDED, A6), `created_at` |
| **StudentProfile** | `student_account_id` (PK, FK → Account), `full_name`, `contact_email`, `phone?`, `education`, `skills`, `experience`, `availability` |
| **PortfolioLink** | `portfolio_link_id` (PK), `student_account_id` (FK), `label`, `url` (HTTP/HTTPS), `created_at` |
| **CVVersion** | `cv_version_id` (PK), `student_account_id` (FK), `display_name`, `original_filename`, `private_object_key` (unique), `size_bytes`, `mime_type` (`application/pdf`), `uploaded_at`, `archived_at?` |
| **Company** | `company_id` (PK), `recruiter_account_id` (FK, unique), `name`, `description`, `city`, `contact_email`, `website?`, `phone?`, `industry?` (VARCHAR 100, added for `companyIndustry` in contract v1.1) |
| **JobPosting** | `job_id` (PK), `company_id` (FK), `title`, `description`, `requirements`, `skills` (list of tags), `city`, `employment_type` (PART_TIME/INTERNSHIP/FULL_TIME), `work_arrangement` (ON_SITE/REMOTE/HYBRID), `schedule`, `salary_min?`, `salary_max?` (VND per month), `deadline_at`, `publication_state` (DRAFT/PUBLISHED/CLOSED), `visibility` (VISIBLE/HIDDEN), `created_at`, `published_at?` |
| **Application** | `application_id` (PK), `student_account_id` (FK), `job_id` (FK), `submitted_cv_version_id` (FK), `status` (PENDING/ACCEPTED/REJECTED), `submitted_at`, `version_no` (optimistic locking) |
| **SubmittedInformation** | `application_id` (PK, FK), `profile_snapshot` (JSONB), `portfolio_snapshot` (JSONB), `cover_note?`, `captured_at`, `cv_display_name?` (the CV name as sent, BR06) |
| **ApplicationStatusHistory** | `history_id` (PK), `application_id` (FK), `actor_account_id` (FK), `status_from?`, `status_to`, `message?`, `changed_at` |
| **cv_file_content** (storage table) | `cv_version_id` (PK, FK → CVVersion), `content` (`bytea`, NOT NULL) |

`?` = optional.

**Drafts:** in `JobPosting`, only `job_id`, `company_id`, `publication_state`, `visibility` and `created_at` are NOT NULL. Every content column is nullable, so a Draft can be saved incomplete (UC12 A1). The backend enforces the required fields when the job is published.

**Naming across layers**

| API (JSON) | Database column | Java |
|---|---|---|
| `deadline` | `deadline_at` | `deadline` |
| `state` | `publication_state` | `JobStatus status` |
| `postedAt` | `published_at` | `publishedAt` |
| `salaryMin` / `salaryMax` | `salary_min` / `salary_max` | `salaryMin` / `salaryMax` |
| `payPeriod` | `pay_period` (`HOUR` or `MONTH`, `NOT NULL DEFAULT 'MONTH'`) | `PayPeriod payPeriod` |
| `cvVersionId` | `submitted_cv_version_id` / `cv_version_id` | `cvVersionId` |
| `coverNote` | `SubmittedInformation.cover_note` | `message` (class diagram) |

> `published_at` is needed for the API's `postedAt` field and the newest-first ordering. It is not in the original ER figure.

P2 records are not modelled yet: company verification requests and posting moderation and suspension audit history.

## 4. Relationships

| Relationship | Cardinality | Description |
|---|---|---|
| Account – StudentProfile | 1 : 0..1 | A student account has at most one profile |
| Account – Company | 1 : 0..1 | A recruiter account manages at most one company |
| StudentProfile – PortfolioLink | 1 : 0..* | Several portfolio links |
| StudentProfile – CVVersion | 1 : 0..* | Several PDF CVs |
| Company – JobPosting | 1 : 0..* | Several jobs |
| StudentProfile – Application | 1 : 0..* | Each application belongs to one student |
| JobPosting – Application | 1 : 0..* | Each application targets one job |
| CVVersion – Application | 1 : 0..* | Each application selects exactly one PDF |
| Application – SubmittedInformation | 1 : 1 | One snapshot per application |
| Application – ApplicationStatusHistory | 1 : 1..* | One or more status events |
| Account – ApplicationStatusHistory | 1 : 0..* | Each event records the acting account |

## 5. Constraints
- **Application uniqueness:** `UNIQUE(student_account_id, job_id)`, so there is one application per student and job, including after a rejection or retry.
- **CV ownership and format:** `submitted_cv_version_id` is required and must reference a PDF owned by the applying student. Only readable, unlocked PDFs of ≤ 10 MB are accepted.
- **Submission consistency:** the application, the submitted information and the first status event are saved in one transaction. A PDF used by an application stays available after the student removes it from the visible library (`archived_at`).
- **Vacancy and access rules:**
  - A submission needs a Published, Visible job with an active recruiter and a future deadline.
  - Recruiters read only the applications to their own company's jobs.
- **Restricted values:** role, account state, application status, publication state and visibility are enumerations.

## 6. Private file storage (`cv_file_content`)
- Stores student CV PDFs, including PDFs built by the P2 photo capture, in the table `cv_file_content (cv_version_id, content bytea)` in the same database (D5).
- The `cv_version` row and its content row are written in one transaction, so a failed upload leaves no CV row. `private_object_key` is `cv_file_content/<id>`.
- Content rows are never changed or deleted. Removing a CV from the library only sets `archived_at`, so the file of every submitted application stays available to the authorized recruiter.
- Only the backend reads and writes the storage. Downloads go through a backend permission check, then the backend returns the PDF itself. The app never gets a link to the file.
- The backend checks the file type and the 10 MB size limit before storing a file.
- Why the database: the files are small (tens of PDFs), and one store keeps the file and its row in one transaction and one backup.
- Storage sits behind the backend `CVStorage` interface (`DatabaseCVStorage`), so moving to another store later only needs a new implementation.

## 7. Seed data (PA4 test environment)

The seed file is **`backend/src/main/resources/db/seed.sql`** (written and tested on local Postgres on 26 Nov). Run it by hand once, after the backend's first boot has created the tables (D12): on the VPS follow [deployment-vps.md](deployment-vps.md), step 5, or locally `docker exec -i partuni-db psql -U partuni -d partuni -v ON_ERROR_STOP=1 < backend/src/main/resources/db/seed.sql`. Spring never runs it. It uses fixed UUIDs and `ON CONFLICT DO NOTHING`, so running it again changes nothing.

The data comes from Minh's initialization script (real job listings collected on 26 Nov 2026). It was converted to this schema by reading his `partuni` schema (D20): enum values in upper case, `skills` arrays into `job_posting_skill`, the CV PDFs unchanged (same SHA-256), and the application status `Submitted` as `PENDING`.

Accounts:

| Email | Password | Role | State | Notes |
|---|---|---|---|---|
| `student@partuni.test` | `PartUniStudent!2026` | STUDENT | ACTIVE | Profile "Trần Thị Lan", phone `0900000001`, 2 CVs |
| `recruiter@partuni.test` | `PartUniRecruiter!2026` | RECRUITER | ACTIVE | Complete company "DIGI-TEXX VIETNAM LTD." |
| `suspended@partuni.test` | `PartUniStudent!2026` | STUDENT | SUSPENDED | Login returns 403 (not in Minh's data; added) |
| `source-…@partuni.invalid` (25) | none | RECRUITER | ACTIVE | Own the listed companies; cannot log in (hash `!`) |

Jobs: 45, in seven cities, with fixed deadlines up to 31 Jan 2027.
- 37 listed as open by `GET /jobs`. One more published job belongs to the suspended recruiter and is not listed.
- 2 closed, 1 draft, 2 expired (deadlines 12 and 30 Nov 2026; the second is the recruiter's "Software Engineer Intern") and 2 hidden.
- Listing-only companies have no description in the source; the column is NOT NULL, so it is `''` and the contact email is the owner's `@partuni.invalid` address (neither is shown to students).

Other rows: 2 CV versions with their PDF bytes, and 1 PENDING application from the student to the recruiter's job, with its submitted information and status history.

Tested on 26 Nov 2026 on an empty local Postgres 16: the backend booted, the seed loaded twice without error, and API checks passed (logins and the 403 for the suspended account, 25 listed jobs, Vietnamese city filter, CV downloads byte-identical, apply, and draft → publish → close → reopen → edit).

