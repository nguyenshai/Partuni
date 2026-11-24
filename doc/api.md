# API Contract v1.1

Sources:
- *PA4 – Technical decisions and API contract v1.0*, translated from Vietnamese. Hải finalized it on 24 Nov 2026.
- The v1.1 amendments A1–A19, approved on 24 Nov 2026 and listed in [decisions.md](decisions.md#api-v11-amendments-approved).

Backend, mobile and test work in parallel against this document. Report any further change to Hải first. Decisions D1–D10 are in [decisions.md](decisions.md).

## 1. Conventions
- **Base URL:** `https://<service-name>.onrender.com`. All traffic uses HTTPS.
- **Format:** request and response bodies are JSON, except the CV upload (`multipart/form-data`).
- **IDs:** UUID strings.
- **Time:** ISO 8601 UTC strings, for example `2026-11-30T16:59:59Z`. The app displays them in Vietnam time (UTC+07:00). Deadlines have minute precision. A job stops accepting applications at its deadline instant.
- **Authentication:** every endpoint except `/health`, `/auth/register` and `/auth/login` requires `Authorization: Bearer <token>`. The token is a JWT that is valid for 24 h, with no refresh token. Logout deletes the token on the device.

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
`fields` is optional and is sent only with **400**. It maps each invalid request field to a reason.

| Code | Meaning |
|---|---|
| 400 | Invalid data |
| 401 | Not signed in, or the token is invalid or expired. The app returns to Sign In. |
| 403 | Wrong role (for example, a student calling `/recruiter/*`), or a suspended account at login |
| 404 | Not found, **or a resource the caller does not own** (its existence is not revealed) |
| 409 | Conflict, including an action that is not allowed in the job's current state |

### Limits
| Item | Rule |
|---|---|
| Password | 8–72 characters |
| `coverNote` | ≤ 1000 characters |
| CV file | PDF, readable, not password-protected, ≤ 10 MB |
| CV `displayName` | Optional. Defaults to the original file name without `.pdf`. |

## 2. Endpoints

### Health and authentication
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /health` | Public | — | `200 {"status":"ok"}` |
| `POST /auth/register` (UC01) | Public | `{fullName, email, password, role}`, where `role` is `STUDENT` or `RECRUITER` | `201`, no body. **400** for invalid data: bad email, password outside 8–72 characters, or missing name. **409** if the email already exists. For a `STUDENT`, the backend also creates the student profile from `fullName` and `email` (D8). A `RECRUITER` gets no company until it saves one. |
| `POST /auth/login` (UC02) | Public | `{email, password}` | `200 {token, role, userId}`. **400** if the email or password is missing or malformed. **401** for a wrong email or password. **403** for a suspended account. |

### Jobs (student)
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /jobs` (UC06, UC07) | Student | Optional query: `keyword`, `city`, `salaryMin`, `salaryMax` (VND/month), `skills` (comma-separated) | `200`: a list of **JobSummary**, open jobs only, newest `postedAt` first. See the filter rules below. **400** if `salaryMin > salaryMax`. |
| `GET /jobs/{id}` (UC08) | Student | — | `200` **JobDetail**. Closed, expired and hidden jobs are returned too, so the app can disable Apply. **404** if not found. |

An **open** job is `PUBLISHED`, `VISIBLE`, owned by an `ACTIVE` recruiter, and its deadline is in the future.

**Filter rules for `GET /jobs`.** All criteria are combined with AND.
- **`keyword`:** matches title, company name or description, ignoring case.
- **`city`:** exact match, ignoring case.
- **`skills`:** the job must have **all** the given tags, ignoring case.
- **Salary:**
  - With both bounds, the job's range must overlap `[salaryMin, salaryMax]`.
  - With only `salaryMin`, the job's max (or its min, if it has no max) must be ≥ `salaryMin`.
  - With only `salaryMax`, the job's min (or its max, if it has no min) must be ≤ `salaryMax`.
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
  "salaryMin": 5000000,
  "salaryMax": 8000000,
  "deadline": "2026-11-30T16:59:59Z",
  "postedAt": "2026-11-20T03:00:00Z",
  "skills": ["string"]
}
```
- `salaryMin` and `salaryMax` are numbers or `null`.
- The app formats the salary for display with the vi-VN locale.
- There is no `salary` display string.

**JobDetail** = JobSummary + the fields below:
```json
{
  "description": "string",
  "requirements": "string or null",
  "schedule": "string",
  "state": "PUBLISHED",
  "visibility": "VISIBLE",
  "acceptingApplications": true,
  "myApplicationId": "uuid or null"
}
```
- `acceptingApplications` is computed by the server from state, visibility, owner state and deadline. The app uses it to enable or disable Apply.
- `myApplicationId` is set when the calling student has already applied. The app then shows a link to that application instead of Apply (UC08 A4).

### CV library (student)
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /cvs` (UC04) | Student | — | `200`: a list of `{id, displayName, originalFilename, sizeBytes, uploadedAt}`. Removed (archived) CVs are excluded. |
| `POST /cvs` (UC04) | Student | `multipart/form-data`: `file` (PDF), `displayName` (optional) | `201 {id, displayName, originalFilename, sizeBytes, uploadedAt}`. **400** if the file is not a PDF, is unreadable, is password-protected or is over 10 MB. The message states the reason. |
| `DELETE /cvs/{id}` (UC04) | Student | — | `204`. Removes the CV from the library only (sets `archivedAt`); the file is kept for submitted applications. **404** if it is not the caller's CV or is already removed. |
| `GET /cvs/{id}/download` | Student (owner) | — | `200 {url, expiresAt}`: a signed URL valid for about 5 minutes. **404** if it is not the caller's CV. |

### Applications (student)
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `POST /jobs/{jobId}/applications` (UC09) | Student | `{cvVersionId, coverNote?}` | `201 {applicationId, jobId, status: "PENDING", submittedAt}`. See the check order below. |
| `GET /applications/{id}` | Student (owner) | — | `200 {applicationId, jobId, jobTitle, companyName, status, submittedAt, cvVersionId, coverNote}`. **404** if it is not the caller's application. |

**Check order for `POST /jobs/{jobId}/applications`.** The server returns the first failure in this order:
1. **401** if the token is invalid. **403** if the caller is not a student.
2. **404** if the job does not exist.
3. **200** with the existing application if this student already applied. This includes a retry after a network failure, and also applies if the job has since closed. No duplicate is created.
4. **409** if the job is not open (closed, expired, hidden, or its recruiter is suspended).
5. **404** if the CV does not exist or is not the caller's.
6. **400** if the CV is removed (archived) or invalid, or `coverNote` is over 1000 characters.
7. **400** if the profile has no name or no valid contact email.

### Recruiter: company
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /recruiter/company` (UC11, minimal) | Recruiter | — | `200 {name, description, city, contactEmail, website, phone, complete}`. If no company has been saved yet, the text fields are `null` and `complete` is `false`. |
| `PUT /recruiter/company` | Recruiter | `{name, description, city, contactEmail, website?, phone?}` | `200` with the saved profile. Creates the company on the first save. **400** if a required field is missing or the email is invalid. |

`complete` is `true` when `name`, `description` and `city` are non-empty and `contactEmail` is a valid email.

### Recruiter: job postings
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /recruiter/jobs` (UC12) | Recruiter | Optional query: `state` | `200`: the caller's own jobs in every state, as **RecruiterJobSummary** `{id, title, state, visibility, deadline, expired, applicationCount}`. `applicationCount` counts all applications, whatever their status. |
| `POST /recruiter/jobs` | Recruiter | **JobInput** (below). A draft may have missing fields. | `201` JobDetail in `DRAFT`, `VISIBLE` |
| `PUT /recruiter/jobs/{id}` | Recruiter (owner) | The full **JobInput** (replaces all fields) | `200` JobDetail. A `PUBLISHED` job is revalidated with the publish rules. **404** if it is not the caller's. |
| `POST /recruiter/jobs/{id}/publish` | Recruiter (owner) | — | `200` JobDetail in `PUBLISHED`. `visibility` is unchanged. **400** with a message naming the problem: a missing required field, a deadline not in the future, an invalid salary range, or an incomplete company profile. **409** if the job is not `DRAFT`. **404** if it is not the caller's. |
| `POST /recruiter/jobs/{id}/close` | Recruiter (owner) | — | `200` JobDetail in `CLOSED`. Submitted applications are kept. **409** if the job is not `PUBLISHED`. **404** if it is not the caller's. |
| `POST /recruiter/jobs/{id}/reopen` | Recruiter (owner) | `{deadline}` | `200` JobDetail in `PUBLISHED`. Uses the same **400** checks as publish. **409** if the job is not `CLOSED`. **404** if it is not the caller's. |
| `DELETE /recruiter/jobs/{id}` | Recruiter (owner) | — | `204`, only for a `DRAFT`. **409** if the job is not a draft (use close instead). **404** if it is not the caller's. |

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

**Publish rules (also used by reopen and by PUT on a published job)**
- **Required:** `title`, `description`, `skills` (at least one), `city`, `employmentType`, `workArrangement`, `schedule`, and a `deadline` in the future.
- **Optional:** `requirements`, `salaryMin`, `salaryMax`. If a salary is given, it must be ≥ 0. If both are given, `salaryMin ≤ salaryMax`.
- **Skills normalization:** skills are trimmed, and duplicates are removed ignoring case.
- **Company:** the company profile must be `complete`.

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

## 4. Not yet defined (planned)
- Student profile read and update, and portfolio links (UC03, plus the UC04 links). CV rename (UC04, D6).
- Student application list (UC10), and submitted-CV download for an application.
- Recruiter applicant list, application detail, submitted-CV download and status decision (UC13–UC15).
- P2: administration (`/admin/...`), company verification. Once moderation exists, a hidden job returns **404** to students, except a student who has already applied to it (A9).
- Paging for list endpoints. Schedule and time-slot filters (D7).
