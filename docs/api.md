# API Contract v1.1

Sources:
- **Primary:** *PA4 – Technical decisions and API contract v1.1* by Hải, 25 Nov 2026 (shared by Hải, not stored in the repo), translated from Vietnamese. It wins on any conflict.
- The team's amendments A1–A19 (24 Nov 2026) still apply where Hải's contract is silent or where they only add to it. Hải's v1.1 supersedes A1, part of A2, A3, A19 and the old D5 (Cloudinary). See [decisions.md](decisions.md#api-v11-amendments-approved) for which amendments are still in force.

Backend, mobile and test work in parallel against this document. Report any further change to Hải first. Decisions D1–D15 are in [decisions.md](decisions.md).

**Additive extensions.** Some fields and codes are returned by the backend but are not in Hải's contract. They are marked *(extension)* below. The mobile app may ignore them safely; nothing in Hải's contract depends on them.

## 1. Conventions
- **Base URL:** `https://<service-name>.onrender.com`. All traffic uses HTTPS.
- **Format:** request and response bodies are JSON, except the CV upload (`multipart/form-data`) and the CV download (`application/pdf`).
- **IDs:** UUID strings.
- **Time:** ISO 8601 UTC strings, for example `2026-11-30T16:59:59Z`. The app displays them in Vietnam time (UTC+07:00). Deadlines are stored with minute precision. A job stops accepting applications at its deadline instant.
- **Authentication:** every endpoint except `/health`, `/auth/register` and `/auth/login` requires `Authorization: Bearer <token>`. The token is a JWT (HS256) valid for 24 h, with no refresh token. Logout deletes the token on the device (D4).
- **CORS:** only for browsers (Expo web during development). Allowed origins are set by `CORS_ALLOWED_ORIGINS` (default: `localhost`, `127.0.0.1` and `192.168.*.*` on any port). Requests from other origins get `403` on the browser's OPTIONS pre-request check. No cookies are used, so credentials are not allowed.

### Enumerations
| Field | Values |
|---|---|
| `employmentType` | `PART_TIME`, `INTERNSHIP`, `FULL_TIME` |
| `workArrangement` | `ON_SITE`, `REMOTE`, `HYBRID` |
| `state` (job) | `DRAFT`, `PUBLISHED`, `CLOSED` |
| `visibility` | `VISIBLE`, `HIDDEN` |
| `status` (application) | `PENDING`, `ACCEPTED`, `REJECTED` |
| `role` | `STUDENT`, `RECRUITER` |
| account state (server only) | `ACTIVE`, `SUSPENDED`. "Locked" in the docs means `SUSPENDED`. |

### Errors
Every error returns JSON:
```json
{ "message": "human-readable explanation", "fields": { "email": "Invalid email" } }
```
- `message` is always present (Hải's contract).
- `fields` *(extension)* is sent only with **400**. It maps each invalid request field to a reason.

| Code | Meaning |
|---|---|
| 400 | Invalid data |
| 401 | Not signed in, or the token is invalid or expired (including a token of an account suspended after it signed in). The app returns to Sign In. |
| 403 | Wrong role (for example, a student calling `/recruiter/*`), a suspended account at login, or a recruiter acting on another recruiter's job |
| 404 | Not found. For CVs and applications, also a resource the caller does not own (its existence is not revealed). |
| 409 | Conflict, including an action that is not allowed in the job's current state |
| 405, 500 | *(extension)* Wrong HTTP method; unexpected server error. Same body shape. |

### Limits
| Item | Rule |
|---|---|
| Password | 8–72 characters, not blank or only whitespace |
| `coverNote` | ≤ 1000 characters |
| CV file | PDF, readable, not password-protected, ≤ 10 MB |
| CV `displayName` | Optional, ≤ 255 characters. Defaults to the original file name without `.pdf`. |

## 2. Endpoints

### Health and authentication
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /health` | Public | — | `200 {"status":"ok"}` |
| `POST /auth/register` (UC01) | Public | `{fullName, email, password, role}`, where `role` is `STUDENT` or `RECRUITER` | `201`, no body. **400** for invalid data: bad email, password outside 8–72 characters or blank, missing name, or any other role. **409** if the email already exists (compared ignoring case). For a `STUDENT`, the backend also creates the student profile with full name and contact email = the registration email (D8). A `RECRUITER` gets no company until it saves one. |
| `POST /auth/login` (UC02) | Public | `{email, password}` | `200 {token, role, userId}`. **400** if the email or password is missing or malformed. **401** for a wrong email or password. **403** for a suspended account (only after a correct password). |

### Jobs (student)
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /jobs` (UC06, UC07) | Student | Optional query: `keyword`, `city`, `salaryMin`, `salaryMax` (VND/month), `skills` (comma-separated) | `200`: a list of **JobSummary**, open jobs only, newest `postedAt` first. See the filter rules below. **400** if `salaryMin > salaryMax`, or *(extension)* if either is negative. |
| `GET /jobs/{id}` (UC08) | Student | — | `200` **JobDetail**. Closed, expired and hidden jobs are returned too, so the app can disable Apply. **404** for an unknown id or a draft. |

An **open** job is `PUBLISHED`, `VISIBLE`, owned by an `ACTIVE` recruiter, and its deadline is in the future.

**Filter rules for `GET /jobs`.** All criteria are combined with AND.
- **`keyword`:** matches title, company name or description, ignoring case.
- **`city`:** exact match, ignoring case.
- **`skills`:** the job must have **all** the given tags, ignoring case.
- **Salary:**
  - With both bounds, the job's range must overlap `[salaryMin, salaryMax]`.
  - With only one bound, the job's range must overlap the one-sided range.
  - When any salary filter is used, jobs with no salary at all are excluded.
- **Sort:** by `postedAt` (the first time the job was published), newest first. Reopening a job does not change `postedAt`.

**JobSummary**
```json
{
  "id": "uuid",
  "title": "string",
  "companyName": "string",
  "city": "string",
  "employmentType": "PART_TIME",
  "workArrangement": "ON_SITE",
  "salary": "3.000.000 - 5.000.000 VND/tháng",
  "salaryMin": 3000000,
  "salaryMax": 5000000,
  "deadline": "2026-11-30T16:59:59Z",
  "postedAt": "2026-11-20T03:00:00Z",
  "skills": ["string"]
}
```
- `salary` is a display string built by the server, or `null` when the job has no salary. Formats:
  - both bounds: `"3.000.000 - 5.000.000 VND/tháng"`
  - only min: `"Từ 3.000.000 VND/tháng"`
  - only max: `"Đến 5.000.000 VND/tháng"`
  - min equals max: `"4.000.000 VND/tháng"`
- `salaryMin` and `salaryMax` are numbers or `null`. Filters use these, not `salary`.

**JobDetail** = JobSummary + the fields below:
```json
{
  "companyIndustry": "string or null",
  "description": "string",
  "requirements": "string or null",
  "schedule": "string",
  "state": "PUBLISHED",
  "visibility": "VISIBLE",
  "acceptingApplications": true,
  "myApplicationId": "uuid or null"
}
```
- `companyIndustry` is the company's `industry` (may be `null`).
- `acceptingApplications` *(extension)* is computed by the server from state, visibility, owner state and deadline. The app can use it to enable or disable Apply instead of computing this itself.
- `myApplicationId` *(extension)* is set when the calling student has already applied. The app can then show a link to that application instead of Apply (UC08 A4).

### CV library (student)
CV files are stored in the database (table `cv_file_content`, see [database.md](database.md)), not in an external file service (D5).

| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /cvs` (UC04) | Student | — | `200`: a list of `{id, displayName, originalFilename, sizeBytes, uploadedAt}`, newest first. Removed (archived) CVs are excluded. |
| `POST /cvs` (UC04) | Student | `multipart/form-data`: `file` (PDF), `displayName` (optional) | `201 {id, displayName, originalFilename, sizeBytes, uploadedAt}`. **400** if the file is not a PDF, is unreadable, is password-protected or is over 10 MB. The message states the reason (`fields.file`). If the upload fails, no CV is created. |
| `DELETE /cvs/{id}` (UC04) | Student | — | `204`. Removes the CV from the library only (sets `archivedAt`); the file is kept for submitted applications. **404** if it is not the caller's CV or is already removed. |
| `GET /cvs/{id}/download` | Student (owner) | — | `200` with the PDF file itself: `Content-Type: application/pdf`, `Content-Disposition: attachment` with the original file name (UTF-8). No JSON body and no URL. **404** if the CV is unknown, removed, or not the caller's. |

### Applications (student)
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `POST /jobs/{jobId}/applications` (UC09) | Student | `{cvVersionId, coverNote?}` | `201 {applicationId, jobId, status: "PENDING", submittedAt}`. See the check order below. The server stores snapshots of the profile, portfolio links and cover note with the application. |
| `GET /applications/{id}` | Student (owner) | — | `200 {applicationId, jobId, jobTitle, companyName, status, submittedAt, cvVersionId, coverNote}`. **404** if it is not the caller's application. |

**Check order for `POST /jobs/{jobId}/applications`.** The server returns the first failure in this order:
1. **401** if the token is invalid. **403** if the caller is not a student.
2. **404** if the job does not exist.
3. **200** with the existing application if this student already applied. This includes a retry after a network failure, and also applies if the job has since closed. No duplicate is created.
4. **409** if the job is not open (closed, expired, hidden, or its recruiter is suspended).
5. **404** if the CV does not exist or is not the caller's.
6. **400** if `cvVersionId` is missing, or the CV is removed (archived) or invalid.
7. **400** if the profile has no full name or no valid contact email.

A `coverNote` over 1000 characters also returns **400**.

### Recruiter: company
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /recruiter/company` (UC11, minimal) | Recruiter | — | `200 {name, description, city, contactEmail, website, phone, industry, complete}`. If no company has been saved yet, all fields are `null` and `complete` is `false`. |
| `PUT /recruiter/company` | Recruiter | `{name, description, city, contactEmail, website?, phone?, industry?}` | `200` with the saved profile. Creates the company on the first save. **400** with `fields` if a required field is missing or the email is invalid. |

- `phone` and `industry` are *(extension)* fields, both optional. `industry` is what students see as `companyIndustry` in JobDetail.
- `phone` (T1, 26 Nov): spaces, dots, dashes and parentheses are removed, then it must be `0` + 9 digits or `+84` + 9 digits. It is saved in that form. Otherwise **400** with `fields.phone`.
- `complete` is `true` when `name`, `description` and `city` are non-blank and `contactEmail` is a valid email.

### Recruiter: job postings
Every `/recruiter/jobs/{id}` endpoint returns **404** if the job does not exist and **403** if it belongs to another recruiter.

| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /recruiter/jobs` (UC12) | Recruiter | Optional query: `state` | `200`: the caller's own jobs in every state, as **RecruiterJobSummary** `{id, title, state, visibility, deadline, expired, applicationCount}`. `expired` *(extension)* is `true` when the deadline has passed. `applicationCount` counts all applications, whatever their status. |
| `POST /recruiter/jobs` | Recruiter | **JobInput** (below). A draft may have missing fields. | `201` **Job** in `DRAFT`, `VISIBLE`. The deadline is truncated to the minute. **400** (`fields.company`) if the recruiter has not saved a company yet. |
| `GET /recruiter/jobs/{id}` | Recruiter (owner) | — | `200` **Job** |
| `PUT /recruiter/jobs/{id}` | Recruiter (owner) | The full **JobInput** (replaces all fields) | `200` **Job**. A `PUBLISHED` job is rechecked with all publish rules. A `CLOSED` job is rechecked with the publish rules except the deadline, so that it stays valid for reopen. |
| `POST /recruiter/jobs/{id}/publish` | Recruiter (owner) | — | `200` **Job** in `PUBLISHED`. `visibility` is unchanged. `postedAt` is set on the first publish. **400** with a message and `fields` naming every problem (see the publish rules). **409** if the job is not `DRAFT`. |
| `POST /recruiter/jobs/{id}/close` | Recruiter (owner) | — | `200` **Job** in `CLOSED`. Submitted applications are kept. **409** if the job is not `PUBLISHED`. |
| `POST /recruiter/jobs/{id}/reopen` | Recruiter (owner) | `{deadline}` | `200` **Job** in `PUBLISHED`; `postedAt` is kept. **400** if `deadline` is missing or not in the future (this is the only check). **409** if the job is not `CLOSED`. |
| `DELETE /recruiter/jobs/{id}` | Recruiter (owner) | — | `204`, only for a `DRAFT`. **409** if the job is not a draft (use close instead). |

**JobInput**
```json
{
  "title": "string",
  "description": "string",
  "requirements": "string (optional)",
  "skills": ["string"],
  "city": "string",
  "employmentType": "PART_TIME",
  "workArrangement": "ON_SITE",
  "schedule": "string",
  "deadline": "2026-11-30T16:59:00Z",
  "salaryMin": 5000000,
  "salaryMax": 8000000
}
```
`requirements` is kept as an input field from the team amendments; it is not in Hải's field list.

**Job** (the response of every recruiter job endpoint) has the same shape as the student **JobDetail**. Missing draft fields are `null`, `myApplicationId` is always `null`, and `acceptingApplications` shows whether students could apply right now.

**Publish rules (used by publish, by PUT on a published job, and, without the deadline rule, by PUT on a closed job)**
- **Required:** `title`, `description`, `skills` (at least one), `city`, `employmentType`, `workArrangement`, `schedule`, and a `deadline` in the future.
- **Optional:** `requirements`, `salaryMin`, `salaryMax`. If a salary is given, it must be ≥ 0. If both are given, `salaryMin ≤ salaryMax`.
- **Skills normalization:** skills are trimmed, and duplicates are removed ignoring case.
- **Company:** the company profile must be `complete`.

Reopen does not apply these rules; it checks only the new deadline. PUT on a closed job keeps the other fields valid.

**Allowed state transitions.** Any other action returns **409**.

| Action | From | To |
|---|---|---|
| publish | `DRAFT` | `PUBLISHED` |
| close | `PUBLISHED` | `CLOSED` |
| reopen | `CLOSED` | `PUBLISHED` |
| delete | `DRAFT` | (removed) |
| PUT | any | same state |

## 3. Backend build order
1. `/health` and `/auth`
2. `GET /jobs`
3. `/cvs`
4. Create application
5. `/recruiter/jobs`

## 4. Not in v0.1.0 (planned)
- Student profile read and update, and portfolio links (UC03, plus the UC04 links). CV rename (UC04, D6).
- Student application list (UC10), and submitted-CV download for an application.
- Recruiter applicant list, application detail, submitted-CV download and status decision (UC13–UC15).
- P2: administration (`/admin/...`), moderation, company verification. Once moderation exists, a hidden job returns **404** to students, except a student who has already applied to it (A9).
- AI matching (D2).
- Paging for list endpoints. Date and time-slot filters (D7).
