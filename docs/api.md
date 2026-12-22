# API Contract v1.2 (draft)

> **Status: DRAFT, 06/12/2026.** v1.2 adds the Sprint 5 endpoints (UC03, UC10, UC13–UC15, UC17) and the B004 rule. Everything from v1.1 is unchanged. The new parts become binding once Hải approves them (PA5 Task Distribution, point P-a). Until then, mobile and test work may start from this draft, but expect small changes.

| Version | Date | Change | By |
|---|---|---|---|
| 1.2 draft (impl.) | 06/12/2026 | Backend implements every v1.2 endpoint (branch `trung`). Added sample JSON for ApplicantSummary, UserSummary and UserDetail (P-o); seed IDs in [test/test-data.md](test/test-data.md) | Trung |
| 1.2 draft | 06/12/2026 | Added §2 "Student profile", "Applications (student)" list, history and CV, "Recruiter: applications", "Administrator: users"; B004 salary rule on drafts; new table `account_state_change`; security rules; updated §3 and §4 | Trung |
| 1.1 | 25/11/2026 | Hải's PA4 contract (see Sources) | Hải |

Sources:
- **Primary:** *PA4 – Technical decisions and API contract v1.1* by Hải, 25 Nov 2026 (shared by Hải, not stored in the repo), translated from Vietnamese. It wins on any conflict.
- The team's amendments A1–A19 (24 Nov 2026) still apply where Hải's contract is silent or where they only add to it. Hải's v1.1 supersedes A1, part of A2, A3, A19 and the old D5 (Cloudinary). See [decisions.md](decisions.md#api-v11-amendments-approved) for which amendments are still in force.

Backend, mobile and test work in parallel against this document. Report any further change to Hải first. Decisions D1–D15 are in [decisions.md](decisions.md).

**Additive extensions.** Some fields and codes are returned by the backend but are not in Hải's contract. They are marked *(extension)* below. The mobile app may ignore them safely; nothing in Hải's contract depends on them.

## 1. Conventions
- **Base URL:** `https://partuni.werfish.site` on the VPS. All traffic there uses HTTPS. For local development see [TEST.md](TEST.md).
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
| `role` | `STUDENT`, `RECRUITER`. *(v1.2)* `ADMINISTRATOR` is returned by login for seeded admin accounts; it can never be registered. |
| `jobAvailability` *(v1.2)* | `OPEN`, `CLOSED`, `EXPIRED`, `UNAVAILABLE` (hidden, or its recruiter is suspended). Computed by the server; it never changes an application's status. |
| `decision` *(v1.2)* | `ACCEPTED`, `REJECTED` |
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

**Paging (UC06 A3, UC13 A3).** `GET /jobs` and `GET /recruiter/jobs/{jobId}/applications` accept optional `page` (0-based) and `size` (1–50, default 20). With neither, the full list is returned. A value out of range is **400** with `fields.page` or `fields.size`.

### Jobs (student)
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /jobs` (UC06, UC07) | Student | Optional query: `keyword`, `city`, `salaryMin`, `salaryMax` (VND per month, or per hour with `payPeriod=HOUR`), `payPeriod` (`MONTH` or `HOUR`), `skills` (comma-separated), `slots` (comma-separated, e.g. `SAT_MORNING,SUN_MORNING`) | `200`: a list of **JobSummary**, open jobs only, newest `postedAt` first. See the filter rules below. **400** if `salaryMin > salaryMax`, or *(extension)* if either is negative, or if `payPeriod` is not `HOUR` or `MONTH` (`fields.payPeriod`), or if a slot is unknown (`fields.slots`). |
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
  - *(UC07, replaces part of D7)* Amounts only compare within one pay period: a salary filter matches **monthly** jobs unless `payPeriod=HOUR`, which matches hourly jobs only. `payPeriod` without `salaryMin` or `salaryMax` filters nothing.
- **Slots** *(UC07, replaces the rest of D7)*: a slot is `<DAY>_<PERIOD>`, `DAY` = `MON`…`SUN`, `PERIOD` = `MORNING`, `AFTERNOON` or `EVENING` (for example `SAT_MORNING`). A job matches only when it lists at least one slot and **every** slot it lists is in the `slots` selection, so the student can attend all of it. Jobs that list no slots never match a slot filter; without `slots` they are unaffected.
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
  "payPeriod": "MONTH",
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
  - for an hourly job the unit is `VND/giờ`, e.g. `"30.000 - 50.000 VND/giờ"`
- `salaryMin` and `salaryMax` are numbers or `null`. Filters use these, not `salary`.
- *(new, additive)* `payPeriod` is `MONTH` or `HOUR` and says what the amounts are per. It is always present; jobs saved before the field existed are `MONTH`.

**JobDetail** = JobSummary + the fields below:
```json
{
  "companyIndustry": "string or null",
  "description": "string",
  "requirements": "string or null",
  "schedule": "string",
  "slots": ["MON_EVENING", "SAT_MORNING"],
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
| `PATCH /cvs/{id}` (UC04 A2) | Student (owner) | `{displayName}` | `200` with the CV. Trimmed, 1–255 characters, else **400** with `fields.displayName`. Submitted applications keep the old name (BR06). **404** if unknown, removed or not the caller's. |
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
| `GET /recruiter/company` (UC11, minimal) | Recruiter | — | `200 {name, description, city, contactEmail, website, phone, industry, complete, verificationStatus, verificationNote}`. If no company has been saved yet, all fields are `null` and `complete` is `false`. `verificationStatus` *(UC19)* is the status of the newest verification request (`PENDING`, `VERIFIED`, `REJECTED`), `null` if none was made; `verificationNote` is the reviewer's note while it is `REJECTED`. |
| `PUT /recruiter/company` | Recruiter | `{name, description, city, contactEmail, website?, phone?, industry?}` | `200` with the saved profile. Creates the company on the first save. **400** with `fields` if a required field is missing or the email is invalid. Saving a **different `name`** removes the Verified badge at once and opens a new PENDING request with the same business details (UC11 A3); while a request is PENDING it only updates the name the admin sees (and the request's version). |
| `POST /recruiter/company/verification` (UC11 A2) | Recruiter | `{businessName, businessReference}` (at most 200 and 100 characters) | `201 {id, status: PENDING, businessName, businessReference, submittedAt}`. **400** with `fields.company` if the profile is incomplete, or `fields.businessName` / `fields.businessReference` if blank. **409** if a request is already PENDING or the company is already VERIFIED. After a REJECTED request the recruiter can send a new one; the old one stays in the history. |

- `phone` and `industry` are *(extension)* fields, both optional. `industry` is what students see as `companyIndustry` in JobDetail.
- `phone` (T1, 26 Nov): spaces, dots, dashes and parentheses are removed, then it must be `0` + 9 digits or `+84` + 9 digits. It is saved in that form. Otherwise **400** with `fields.phone`.
- `complete` is `true` when `name`, `description` and `city` are non-blank and `contactEmail` is a valid email.

### Recruiter: job postings
Every `/recruiter/jobs/{id}` endpoint returns **404** if the job does not exist and **403** if it belongs to another recruiter.

| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /recruiter/jobs` (UC12) | Recruiter | Optional query: `state` | `200`: the caller's own jobs in every state, as **RecruiterJobSummary** `{id, title, state, visibility, deadline, expired, applicationCount, moderationReason}`. `expired` *(extension)* is `true` when the deadline has passed. `applicationCount` counts all applications, whatever their status. `moderationReason` *(UC18)* is why an administrator hid the job, `null` while it is visible. |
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
  "salaryMax": 8000000,
  "payPeriod": "MONTH (optional; HOUR or MONTH. A missing value keeps the saved one, MONTH for a new job)",
  "slots": ["SAT_MORNING"]
}
```
`requirements` is kept as an input field from the team amendments; it is not in Hải's field list.

`slots` is optional on every save: a missing list keeps the saved slots, an empty list clears them. An unknown slot is **400** with `fields.slots`. Slots are not needed to publish; the free-text `schedule` still is. `JobDetail.slots` lists them Monday first.

**Salary on every save *(v1.2, B004)*.** `POST /recruiter/jobs` and `PUT /recruiter/jobs/{id}` check the salary in **every** state, drafts included: each given bound must be ≥ 0, and when both are given `salaryMin ≤ salaryMax`. Otherwise **400** with `fields.salaryMax` (or `fields.salaryMin` for a negative value) and nothing is saved. The other draft fields may still be missing.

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

### Student profile *(v1.2, UC03)*
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /profile` | Student | — | `200` **StudentProfile** |
| `PUT /profile` | Student | **StudentProfileInput** (replaces the whole profile, portfolio links included) | `200` **StudentProfile**. **400** with `fields` naming every problem; nothing is saved. Earlier applications keep their snapshots (BR06). |

**StudentProfileInput** (the response **StudentProfile** has the same fields plus `complete`)
```json
{
  "fullName": "string",
  "contactEmail": "string",
  "phone": "string or null",
  "education": "string or null",
  "skills": "string or null",
  "experience": "string or null",
  "availability": "string or null",
  "portfolioLinks": [ { "label": "GitHub", "url": "https://github.com/..." } ]
}
```
- **Required:** `fullName` (1–200 characters, not blank) and `contactEmail` (a valid email, ≤ 254).
- `phone`: optional, rule T1 (same as the company phone). Stored in normalized form; otherwise `fields.phone`.
- `education`, `skills`, `experience`, `availability`: optional free text, ≤ 2000 characters each. `skills` is free text (for example `"Java, SQL, English B2"`), not a list.
- `portfolioLinks`: optional, at most 10. Each needs a `label` (1–100 characters) and an `http`/`https` `url` (≤ 2048). The saved list replaces the old one. Field errors use the index, for example `fields["portfolioLinks[1].url"]`.
- `complete` is `true` when `fullName` and a valid `contactEmail` are present: the profile condition for applying (BR05).

### Applications (student) *(v1.2 additions, UC10)*
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /applications` | Student | Optional query `status` | `200`: the caller's applications, newest `submittedAt` first, as **ApplicationListItem** `{applicationId, jobId, jobTitle, companyName, status, submittedAt, jobAvailability}`. An empty list is valid (UC10 A1). **400** for an unknown `status`. |
| `GET /applications/{id}` | Student (owner) | — | `200` **StudentApplicationDetail** (below). The v1.1 fields are kept unchanged. **404** if it is not the caller's application. |
| `GET /applications/{id}/cv` | Student (owner) | — | `200` with the **submitted** PDF, as for `GET /cvs/{id}/download`. Works even if the CV was later removed from the library. **404** if it is not the caller's application. |

**StudentApplicationDetail** = the v1.1 fields `{applicationId, jobId, jobTitle, companyName, status, submittedAt, cvVersionId, coverNote}` + the fields below:
```json
{
  "jobAvailability": "OPEN",
  "cvDisplayName": "string",
  "submittedProfile": { "fullName": "...", "contactEmail": "...", "phone": null, "education": null, "skills": null, "experience": null, "availability": null },
  "portfolioLinks": [ { "label": "...", "url": "..." } ],
  "history": [ { "status": "PENDING", "changedAt": "2026-12-01T03:00:00Z", "message": null } ]
}
```
- `submittedProfile` and `portfolioLinks` are the snapshots taken at submission, not the current profile.
- **History (point P-c):** every status change, oldest first. The first entry is the submission (`PENDING`). Each entry has the new `status`, the time and the recruiter's optional message. Names of the people who acted are not shown to the student.

### Recruiter: applications *(v1.2, UC13–UC15)*
| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /recruiter/jobs/{jobId}/applications` (UC13) | Recruiter (owner) | Optional query `status` | `200`: **ApplicantSummary** `{applicationId, applicantName, submittedAt, status}`, newest first. Works in every job state, closed and expired included. An empty list is valid. **404** unknown job, **403** another recruiter's job (point P-b, same as every `/recruiter/jobs/{id}` endpoint), **400** unknown `status`. No paging (point P-d). |
| `GET /recruiter/applications/{id}` (UC14) | Recruiter (owner of the job) | — | `200` **RecruiterApplicationDetail** (below). **404** if the application does not exist or belongs to another recruiter's job (A2: its existence is not revealed). Viewing never changes the status. |
| `GET /recruiter/applications/{id}/cv` (UC14) | Recruiter (owner of the job) | — | `200` with the submitted PDF (`Content-Type: application/pdf`, `Content-Disposition: attachment`). **404** as above. |
| `POST /recruiter/applications/{id}/decision` (UC15) | Recruiter (owner of the job) | `{decision, message?}` | `200` **RecruiterApplicationDetail** with the new status. See the check order below. |

`applicantName` is `fullName` from the submission snapshot.

**ApplicantSummary** (sample, point P-o)
```json
[
  { "applicationId": "00000000-0000-4000-8000-000000000504", "applicantName": "Nguyễn Minh Khoa", "submittedAt": "2026-12-06T02:10:00Z", "status": "PENDING" },
  { "applicationId": "00000000-0000-4000-8000-000000000501", "applicantName": "Trần Thị Lan", "submittedAt": "2026-12-02T03:00:00Z", "status": "ACCEPTED" }
]
```

**RecruiterApplicationDetail**
```json
{
  "applicationId": "uuid",
  "jobId": "uuid",
  "jobTitle": "string",
  "status": "PENDING",
  "submittedAt": "2026-12-01T03:00:00Z",
  "coverNote": "string or null",
  "submittedProfile": { "fullName": "...", "contactEmail": "...", "phone": "...", "education": "...", "skills": "...", "experience": "...", "availability": "..." },
  "portfolioLinks": [ { "label": "...", "url": "..." } ],
  "cv": { "displayName": "string", "originalFilename": "string", "sizeBytes": 123456 },
  "history": [ { "status": "PENDING", "changedAt": "...", "message": null } ]
}
```
- UC16 (contact candidate) needs **no endpoint**. The app uses `submittedProfile.contactEmail` (`mailto:` with the job title as the subject) and `submittedProfile.phone` (`tel:`). If both are missing, the app explains that there are no contact details (UC16 A2).

**Check order for `POST /recruiter/applications/{id}/decision`.** The first failure is returned:
1. **401** invalid token, **403** not a recruiter.
2. **404** the application does not exist or belongs to another recruiter's job.
3. **400** `decision` missing or not `ACCEPTED`/`REJECTED`, or `message` over 500 characters (`fields`).
4. **409** the application is no longer `PENDING` (already decided, including by a concurrent request). The message says so, and the app reloads the detail (UC15 A2, A5).

The status and its history entry (actor, time, message) are saved in one transaction. The update only succeeds if the status is still `PENDING`, so two concurrent decisions cannot both win (point P-h). A decision is allowed whatever the job's state. No email or notification is sent.

### Administrator: users *(v1.2, UC17)*
Every `/admin/**` endpoint requires the `ADMINISTRATOR` role (403 for other roles). Admin accounts exist only in the seed data.

| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /admin/users` | Admin | Optional query: `query` (matches email or name, ignoring case), `role`, `state` | `200`: **UserSummary** `{accountId, email, role, state, displayName, createdAt}`, newest first. `displayName` is the student's full name or the company name, or `null`. No paging. **400** unknown `role` or `state`. |
| `GET /admin/users/{id}` | Admin | — | `200` **UserDetail** = UserSummary + `stateHistory` `[{fromState, toState, reason, adminEmail, changedAt}]`, newest first. No password hash and no CV content. **404** unknown account. |
| `POST /admin/users/{id}/suspend` | Admin | `{reason?}` | `200` **UserDetail**. An empty reason is saved as **"Violated app policy"** (T2). **400** for the admin's own account (UC17 A2) or a `reason` over 500 characters. **404** unknown account. **409** already `SUSPENDED`. |
| `POST /admin/users/{id}/reactivate` | Admin | `{reason?}` | `200` **UserDetail**. **404** unknown account. **409** already `ACTIVE`. |

**UserSummary** (sample, point P-o)
```json
{
  "accountId": "00000000-0000-4000-8000-000000000103",
  "email": "recruiter-suspended@partuni.test",
  "role": "RECRUITER",
  "state": "SUSPENDED",
  "displayName": "Quán Cà Phê Mộc",
  "createdAt": "2026-12-06T01:02:00Z"
}
```

**UserDetail** (sample) = UserSummary + `stateHistory`, newest first:
```json
{
  "accountId": "00000000-0000-4000-8000-000000000103",
  "email": "recruiter-suspended@partuni.test",
  "role": "RECRUITER",
  "state": "SUSPENDED",
  "displayName": "Quán Cà Phê Mộc",
  "createdAt": "2026-12-06T01:02:00Z",
  "stateHistory": [
    { "fromState": "ACTIVE", "toState": "SUSPENDED", "reason": "Đăng tin tuyển dụng sai sự thật", "adminEmail": "admin@partuni.test", "changedAt": "2026-12-06T01:11:00Z" }
  ]
}
```
- Reactivate with an empty reason saves **"Reactivated by an administrator"** *(proposed default; the column is NOT NULL and T2 only names the suspend default)*.

- The state and its audit row are saved in one transaction (BR11, BR12) in a new table (point P-i):
  `account_state_change (change_id UUID PK, account_id → account, admin_account_id → account, state_from, state_to, reason TEXT NOT NULL, changed_at TIMESTAMPTZ)`.
- After suspension, the account's existing tokens get **401** on their next request, and its login gets **403** (v1.1 rules).
- A suspended recruiter's jobs leave search and stop accepting applications, because an open job needs an `ACTIVE` owner. Existing applications are kept (UC17 A4).
- Reactivation does not reopen or extend anything: a published job comes back to search only while its deadline is still in the future, and closed jobs stay closed (T3).
- Accounts are never deleted.

### Administrator: job postings *(UC18)*
`/admin/jobs` follows the same rules as `/admin/users`. Drafts are never listed and are **404**. Every decision carries the `version` the admin read; if the job changed since (an edit by the recruiter, another admin), the answer is **409** and nothing is saved. The new visibility and its audit row (`job_moderation`) are saved in one transaction.

| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /admin/jobs` | Admin | Optional query: `keyword` (job title or company name, ignoring case), `visibility` (`VISIBLE` or `HIDDEN`) | `200`: **AdminJobSummary** `{id, title, companyName, city, state, visibility, postedAt, deadline}`, newest posted first. No paging. **400** unknown `visibility`. |
| `GET /admin/jobs/{id}` | Admin | — | `200` **AdminJobDetail** = summary + `description, requirements, schedule, salary, version, history` `[{action, reason, adminEmail, changedAt}]`, newest first. **404** unknown job or draft. |
| `POST /admin/jobs/{id}/hide` | Admin | `{category, note?, version}`; `category` is `MISLEADING`, `PROHIBITED` or `FRAUD`; `note` at most 500 characters | `200` **AdminJobDetail** with `visibility: HIDDEN`. The saved reason is the category label, followed by `: note` when given. **400** missing or unknown `category`, missing `version`, long `note`. **409** stale `version` or already hidden. |
| `POST /admin/jobs/{id}/restore` | Admin | `{reason, version}` | `200` **AdminJobDetail** with `visibility: VISIBLE`. Publication state and deadline are untouched. **400** blank `reason` (at most 500 characters) or missing `version`. **409** stale `version` or already visible. |

A hidden job leaves `GET /jobs`, and `GET /jobs/{id}` is **404** for a student who has not applied to it (A9); an applicant still reads it, with `visibility: HIDDEN` and `acceptingApplications: false`. Applying to it is refused with **409** and creates nothing. Existing applications keep their status.

### Administrator: company verification *(UC19)*
Same rules as the other `/admin/**` endpoints. The status of a company is that of its newest request. `companyVerified` is `true` only while that request is `VERIFIED`; it is added to **JobSummary** and **JobDetail** (additive). A decision carries the request `version`; a request changed since (the recruiter renamed the company, another admin decided) answers **409** and nothing is saved. Verification never publishes jobs, grants rights or blocks anything: an unverified, complete company publishes as before.

| Endpoint | Role | Request | Response and errors |
|---|---|---|---|
| `GET /admin/verifications` | Admin | Optional query: `status` (`PENDING`, `VERIFIED`, `REJECTED`) | `200`: **VerificationSummary** `{id, companyName, businessName, status, submittedAt}`, newest first. **400** unknown `status`. |
| `GET /admin/verifications/{id}` | Admin | — | `200` **VerificationDetail** `{id, companyName, businessName, businessReference, status, reviewNote, reviewerEmail, submittedAt, reviewedAt, version, company{name, description, city, contactEmail, website, phone, industry}, history[{id, status, businessName, reviewNote, submittedAt, reviewedAt}]}`; `history` has every request of the company, newest first, this one included. **404** unknown. |
| `POST /admin/verifications/{id}/decision` | Admin | `{decision, note, version}`; `decision` is `VERIFIED` or `REJECTED`; `note` is required, at most 500 characters | `200` **VerificationDetail**. **400** missing `decision`, blank or long `note`, missing `version`. **404** unknown. **409** stale `version` or the request is no longer PENDING. |

### Security rules *(v1.2)*
- `/profile/**`, `/jobs/**`, `/cvs/**`, `/applications/**` → `STUDENT`
- `/recruiter/**` → `RECRUITER`
- `/admin/**` → `ADMINISTRATOR`
- Every other path except `/health`, `/auth/register`, `/auth/login` and `/error` requires a valid token. (In v0.1.0 unlisted paths are open to everyone, so a new `/admin` endpoint would be public without this rule.)

## 3. Backend build order
1. `/health` and `/auth`
2. `GET /jobs`
3. `/cvs`
4. Create application
5. `/recruiter/jobs`
6. *(v1.2)* Security rules, then `/profile` (UC03, unblocks B002)
7. *(v1.2)* `GET /applications` list, detail additions and `/applications/{id}/cv` (UC10)
8. *(v1.2)* `/recruiter/jobs/{jobId}/applications`, `/recruiter/applications/...` and the decision (UC13–UC15)
9. *(v1.2)* B004 salary rule on drafts
10. *(v1.2)* `account_state_change` table, admin seed account and `/admin/users` (UC17)

## 4. Not in v1.2
- CV rename (UC04, D6) and the date and time-slot filters (D7): later built (22 Dec 2026).
- Paging for list endpoints (UC06, UC13 A3, UC17): a known limitation.
- P2: UC05 photo capture is built on the device only (22 Dec 2026): the app builds the PDF and uses the normal `POST /cvs`, so the API has nothing new. UC19 company verification is built (22 Dec 2026). UC18 moderation is built (22 Dec 2026): a hidden job returns **404** to students, except a student who has already applied to it (A9).
- AI matching (D2).
