-- PartUni PostgreSQL schema (docs/database.md §3, PA4 API contract v1.1).
-- Idempotent: runs on every start (spring.sql.init.mode=always), creating only missing tables.
-- Seed data lives in seed.sql (Minh, SCRUM-46).

CREATE TABLE IF NOT EXISTS account (
    account_id     UUID PRIMARY KEY,
    email          VARCHAR(254) NOT NULL UNIQUE,
    password_hash  VARCHAR(100) NOT NULL,
    role           VARCHAR(20)  NOT NULL CHECK (role IN ('STUDENT', 'RECRUITER', 'ADMINISTRATOR')),
    account_state  VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE' CHECK (account_state IN ('ACTIVE', 'SUSPENDED')),
    created_at     TIMESTAMPTZ  NOT NULL
);

CREATE TABLE IF NOT EXISTS student_profile (
    student_account_id UUID PRIMARY KEY REFERENCES account (account_id),
    full_name          VARCHAR(200),
    contact_email      VARCHAR(254),
    phone              VARCHAR(30),
    education          TEXT,
    skills             TEXT,
    experience         TEXT,
    availability       TEXT
);

CREATE TABLE IF NOT EXISTS portfolio_link (
    portfolio_link_id  UUID PRIMARY KEY,
    student_account_id UUID          NOT NULL REFERENCES student_profile (student_account_id),
    label              VARCHAR(100)  NOT NULL,
    url                VARCHAR(2048) NOT NULL,
    created_at         TIMESTAMPTZ   NOT NULL
);

CREATE TABLE IF NOT EXISTS cv_version (
    cv_version_id      UUID PRIMARY KEY,
    student_account_id UUID         NOT NULL REFERENCES student_profile (student_account_id),
    display_name       VARCHAR(255) NOT NULL,
    original_filename  VARCHAR(255) NOT NULL,
    private_object_key VARCHAR(512) NOT NULL UNIQUE,
    size_bytes         BIGINT       NOT NULL,
    mime_type          VARCHAR(50)  NOT NULL DEFAULT 'application/pdf',
    uploaded_at        TIMESTAMPTZ  NOT NULL,
    archived_at        TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_cv_version_student ON cv_version (student_account_id);

-- D5: the PDF bytes of each CV version (at most 10 MB). Never changed or deleted once written.
CREATE TABLE IF NOT EXISTS cv_file_content (
    cv_version_id UUID PRIMARY KEY REFERENCES cv_version (cv_version_id),
    content       BYTEA NOT NULL
);

CREATE TABLE IF NOT EXISTS company (
    company_id           UUID PRIMARY KEY,
    recruiter_account_id UUID          NOT NULL UNIQUE REFERENCES account (account_id),
    name                 VARCHAR(200)  NOT NULL,
    description          TEXT          NOT NULL,
    city                 VARCHAR(100)  NOT NULL,
    contact_email        VARCHAR(254)  NOT NULL,
    website              VARCHAR(2048),
    phone                VARCHAR(30),
    industry             VARCHAR(100)
);
-- Added after the first release: existing databases get the column too.
ALTER TABLE company ADD COLUMN IF NOT EXISTS industry VARCHAR(100);

-- Drafts may be incomplete (UC12 A1): every content column is nullable.
CREATE TABLE IF NOT EXISTS job_posting (
    job_id            UUID PRIMARY KEY,
    company_id        UUID        NOT NULL REFERENCES company (company_id),
    title             VARCHAR(200),
    description       TEXT,
    requirements      TEXT,
    city              VARCHAR(100),
    employment_type   VARCHAR(20) CHECK (employment_type IN ('PART_TIME', 'INTERNSHIP', 'FULL_TIME')),
    work_arrangement  VARCHAR(20) CHECK (work_arrangement IN ('ON_SITE', 'REMOTE', 'HYBRID')),
    schedule          VARCHAR(500),
    salary_min        BIGINT CHECK (salary_min >= 0),
    salary_max        BIGINT CHECK (salary_max >= 0),
    pay_period        VARCHAR(10) NOT NULL DEFAULT 'MONTH' CHECK (pay_period IN ('HOUR', 'MONTH')),
    deadline_at       TIMESTAMPTZ,
    publication_state VARCHAR(20) NOT NULL CHECK (publication_state IN ('DRAFT', 'PUBLISHED', 'CLOSED')),
    visibility        VARCHAR(20) NOT NULL CHECK (visibility IN ('VISIBLE', 'HIDDEN')),
    created_at        TIMESTAMPTZ NOT NULL,
    published_at      TIMESTAMPTZ
);
-- Added after the first release: existing jobs are paid per month.
ALTER TABLE job_posting ADD COLUMN IF NOT EXISTS pay_period VARCHAR(10) NOT NULL DEFAULT 'MONTH';
CREATE INDEX IF NOT EXISTS idx_job_posting_company ON job_posting (company_id);
CREATE INDEX IF NOT EXISTS idx_job_posting_published ON job_posting (published_at DESC);

-- Skill tags of a job, in display order (JobPosting.skills).
CREATE TABLE IF NOT EXISTS job_posting_skill (
    job_id   UUID         NOT NULL REFERENCES job_posting (job_id) ON DELETE CASCADE,
    position INTEGER      NOT NULL,
    skill    VARCHAR(100) NOT NULL,
    PRIMARY KEY (job_id, position)
);

-- Working slots of a job, written DAY_PERIOD (JobPosting.slots, e.g. SAT_MORNING). A job may have none.
CREATE TABLE IF NOT EXISTS job_posting_slot (
    job_id UUID        NOT NULL REFERENCES job_posting (job_id) ON DELETE CASCADE,
    slot   VARCHAR(16) NOT NULL,
    PRIMARY KEY (job_id, slot)
);

CREATE TABLE IF NOT EXISTS application (
    application_id          UUID PRIMARY KEY,
    student_account_id      UUID        NOT NULL REFERENCES student_profile (student_account_id),
    job_id                  UUID        NOT NULL REFERENCES job_posting (job_id),
    submitted_cv_version_id UUID        NOT NULL REFERENCES cv_version (cv_version_id),
    status                  VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),
    submitted_at            TIMESTAMPTZ NOT NULL,
    version_no              BIGINT      NOT NULL DEFAULT 0,
    CONSTRAINT uq_application_student_job UNIQUE (student_account_id, job_id)
);
CREATE INDEX IF NOT EXISTS idx_application_job ON application (job_id);

CREATE TABLE IF NOT EXISTS submitted_information (
    application_id     UUID PRIMARY KEY REFERENCES application (application_id),
    profile_snapshot   JSONB       NOT NULL,
    portfolio_snapshot JSONB       NOT NULL,
    cover_note         VARCHAR(1000),
    captured_at        TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS application_status_history (
    history_id       UUID PRIMARY KEY,
    application_id   UUID        NOT NULL REFERENCES application (application_id),
    actor_account_id UUID        NOT NULL REFERENCES account (account_id),
    status_from      VARCHAR(20),
    status_to        VARCHAR(20) NOT NULL,
    message          TEXT,
    changed_at       TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_status_history_application ON application_status_history (application_id);

-- v1.2 (UC17, point P-i): audit row for every suspend/reactivate, saved with the state change (BR11, BR12).
CREATE TABLE IF NOT EXISTS account_state_change (
    change_id        UUID PRIMARY KEY,
    account_id       UUID        NOT NULL REFERENCES account (account_id),
    admin_account_id UUID        NOT NULL REFERENCES account (account_id),
    state_from       VARCHAR(20) NOT NULL CHECK (state_from IN ('ACTIVE', 'SUSPENDED')),
    state_to         VARCHAR(20) NOT NULL CHECK (state_to IN ('ACTIVE', 'SUSPENDED')),
    reason           TEXT        NOT NULL,
    changed_at       TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_account_state_change_account ON account_state_change (account_id);

-- UC18 (BR12): one row for every hide or restore of a job posting, with the reason.
CREATE TABLE IF NOT EXISTS job_moderation (
    moderation_id    UUID PRIMARY KEY,
    job_id           UUID        NOT NULL REFERENCES job_posting (job_id) ON DELETE CASCADE,
    admin_account_id UUID        NOT NULL REFERENCES account (account_id),
    action           VARCHAR(10) NOT NULL CHECK (action IN ('HIDE', 'RESTORE')),
    reason           TEXT        NOT NULL,
    changed_at       TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_job_moderation_job ON job_moderation (job_id);
-- Optimistic lock: an admin decision made on stale data is refused with 409 (JobPosting.version).
ALTER TABLE job_posting ADD COLUMN IF NOT EXISTS version_no BIGINT NOT NULL DEFAULT 0;

-- UC19: a company's verification requests. The newest request decides the status; older ones are history.
-- company_name is the company name at submission: a rename while PENDING updates it (version_no
-- changes, so the admin's decision on the old data is a 409) and a rename while VERIFIED opens a new request.
CREATE TABLE IF NOT EXISTS company_verification (
    verification_id      UUID PRIMARY KEY,
    company_id           UUID         NOT NULL REFERENCES company (company_id) ON DELETE CASCADE,
    company_name         VARCHAR(200) NOT NULL,
    business_name        VARCHAR(200) NOT NULL,
    business_reference   VARCHAR(100) NOT NULL,
    status               VARCHAR(10)  NOT NULL CHECK (status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    review_note          TEXT,
    reviewer_account_id  UUID REFERENCES account (account_id),
    submitted_at         TIMESTAMPTZ  NOT NULL,
    reviewed_at          TIMESTAMPTZ,
    version_no           BIGINT       NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_company_verification_company ON company_verification (company_id);
CREATE INDEX IF NOT EXISTS idx_company_verification_status ON company_verification (status);
-- True only while the newest request is VERIFIED (Company.verified); job lists read it without a join.
ALTER TABLE company ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT FALSE;

-- UC04 rename (BR06): the CV name as submitted. Older rows are filled from the library once.
ALTER TABLE submitted_information ADD COLUMN IF NOT EXISTS cv_display_name VARCHAR(255);
UPDATE submitted_information s SET cv_display_name = c.display_name
  FROM application a JOIN cv_version c ON c.cv_version_id = a.submitted_cv_version_id
 WHERE a.application_id = s.application_id AND s.cv_display_name IS NULL;
