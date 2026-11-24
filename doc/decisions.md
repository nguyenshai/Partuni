# Decision Log

This log records the agreed decisions and how conflicts between the source documents were resolved in these Markdown docs.

**Precedence:** the newest dated decision wins:
1. API contract v1.1 amendments A1–A19, then v1.0 (24 Nov 2026)
2. PA3 vote and Plan v0.3
3. SAD v0.4
4. Backend Design v0.1
5. Use Case Spec v1.3

Where PA4 narrowed a use case, the full specification is kept and the narrowing is noted as "Implementation".

## PA3 decisions (vote, Nov 2026)
| Topic | Decision |
|---|---|
| CVs | A student keeps **multiple PDF CVs** (≤ 10 MB each) and selects one per application. The submitted CV version is preserved. DOCX support was dropped. |
| Application states | P1 uses **Pending, Accepted, Rejected** (option A, 3 of 4 votes). Accepted and Rejected are final. |
| Authentication contract | `POST /auth/register` returns 201 and `POST /auth/login` returns 200 `{token, role, userId}`. Error codes: 400, 401, 403 (locked), 409 (duplicate email). |
| Company | One recruiter account per company. An unverified recruiter may publish valid jobs. |
| Contact | P2 external email or phone only. No in-app chat. |

## PA4 decisions (API contract v1.0, 24 Nov 2026)
| ID | Decision | Reason |
|---|---|---|
| D1 | Main use cases are **UC12** and **UC09**, with the supporting UC01, UC02, UC04 and UC06–UC08 | Confirmed in Weekly Report 07 and the Test Plan |
| D2 | **AI job matching is not in PA4.** It is a future extension. | One week left, so the two main use cases come first |
| D3 | Final UI is **Option 1 (Classic, blue)**. "Submitted" is renamed to "Pending". | The mobile code already follows this style |
| D4 | **JWT** in `Authorization: Bearer`, 24 h expiry, no refresh token. Logout deletes the token on the device. An invalid or expired token gets 401 and returns to Sign In. A locked account gets 403 at login. | Simplest option and enough for BR03 |
| D5 | CV upload is multipart to the backend, which stores it in **Cloudinary** as *authenticated*. For downloads, the backend checks permission and returns a signed URL valid for about 5 min. | The app never accesses Cloudinary directly (SAD §4.4) |
| D6 | UC04 in this release covers list, upload and remove from the library. **No rename.** Rename test cases are marked Not run. | Narrowed according to the Test Plan's fallback |
| D7 | UC07 filters are city, salary range in VND/month (min and max), skill tags and the keyword. **No day or time-slot filter.** Those test cases are marked Not run. | Not enough time to build everything |
| D8 | Registration auto-creates the student profile with the full name and a contact email equal to the registration email | UC09 needs a valid profile (BR05), and the UC03 screen is not built yet |
| D9 | The recruiter's company is **seeded** with complete data, with a minimal `GET`/`PUT /recruiter/company` | UC12 needs a complete company to publish |
| D10 | First release is tag **v0.1.0** with an APK. If the backend is not on Render by 17:00 on 25 Nov, the release runs on mock data and says so in the release notes and test report. Real integration moves to v0.2.0. | A runnable build for grading, and honest test reporting |

## API v1.1 amendments (approved)
These amendments were approved on 24 Nov 2026 after a documentation review. They are applied in [api.md](api.md) v1.1 and override v1.0 where the two differ. Inform Hải of them as the owner of the contract.

| ID | Amendment | Reason |
|---|---|---|
| A1 | `requirements` (optional) is added to the job input. `companyIndustry` is removed from the job detail. | The output had a field the input could not set, and industry had no storage column |
| A2 | A resource the caller does not own returns **404** on every endpoint. **403** is used only for the wrong role, or for a suspended account at login. | v1.0 mixed 403 and 404 for the same situation |
| A3 | Reopen uses the same checks as publish: required fields, a future deadline and a complete company | v1.0 only checked the deadline, unlike the backend design |
| A4 | Publish changes `state` only and keeps `visibility`. New jobs are created `VISIBLE`. | Publishing must not undo a moderation hide (UC12 A2) |
| A5 | Optional `phone` is added to `GET`/`PUT /recruiter/company` | It exists in UC11 and the database |
| A6 | Account state is `ACTIVE` or `SUSPENDED`. "Locked" means `SUSPENDED`. In v0.1.0 a suspended account can only come from seed data. | The docs used locked and suspended inconsistently |
| A7 | Login returns **400** for a missing or malformed email or password | Matches the PA3 auth contract and UC02 A1 |
| A8 | `GET /jobs/{id}` adds `acceptingApplications` (computed by the server) and `myApplicationId` | UC08 needs both, and the app should not compute eligibility itself |
| A9 | Hidden jobs: v0.1.0 is unchanged (seed data only). With P2 moderation, a hidden job returns 404 to students, except one who has already applied. | Moderation hides fraudulent content |
| A10 | D8 (automatic profile) applies to `STUDENT` registration only. A recruiter has no company until the first `PUT /recruiter/company`. Before that, `GET` returns 200 with `null` fields and `complete: false`. | The behaviour for a new recruiter was undefined |
| A11 | `complete` means `name`, `description` and `city` are non-empty and `contactEmail` is a valid email | Defines the condition for publishing |
| A12 | Publish requirements: `title`, `description`, `skills` (≥ 1), `city`, `employmentType`, `workArrangement`, `schedule` and a future `deadline` are required. Salary is optional and ≥ 0, with min ≤ max when both are given. Skills are trimmed and de-duplicated ignoring case. | The required fields were not listed |
| A13 | State transitions: publish DRAFT→PUBLISHED, close PUBLISHED→CLOSED, reopen CLOSED→PUBLISHED, delete DRAFT only. PUT works in any state. Any other action returns **409**. | Invalid transitions had no status code |
| A14 | `GET /jobs` filters: city is an exact match ignoring case; skills must all match; salary ranges must overlap, with one-sided bounds supported and jobs without a salary excluded when filtering; sort by `postedAt` (first publish, kept on reopen) | The filter semantics were ambiguous |
| A15 | Error body adds an optional `fields` map (400 only): `{"message", "fields": {field: reason}}` | Lets the app highlight the invalid fields. Backward compatible. |
| A16 | Fixed check order for applying: 401/403 → 404 job → 200 existing application → 409 job not open → 404 CV not found or not owned → 400 CV archived or invalid → 400 profile incomplete | When several checks failed, the response was unpredictable |
| A17 | Limits: password 8–72 characters, `coverNote` ≤ 1000 characters, `displayName` defaults to the file name, deadline minute precision, `DELETE` on an already-archived CV returns 404 | The limits were unspecified |
| A18 | `GET /recruiter/jobs` adds `expired`. `applicationCount` counts all applications. | Recruiters can see expired postings |
| A19 | The `salary` display string is removed. The app formats `salaryMin`/`salaryMax` with the vi-VN locale. | The field had no column and no defined format |

## Conflicts resolved in these docs
| # | Conflict | Sources | Resolution |
|---|---|---|---|
| C1 | **UC05 scan output:** separate JPEG/PNG image attachments vs. a PDF built on the device | Use Case Spec BR04/UC05 vs. SAD §4 and the Mobile class diagram | **PDF on the device**, uploaded through the normal CV upload. Image attachments are removed from BR04, BR06, UC04, UC05, UC09, UC10 and UC14. *(team decision, 24 Nov)* |
| C2 | **AI job matching:** "future idea", "stretch goal if time allows" and "not in PA4" | Plan v0.3 / SAD v0.4 / D2 | **Future extension**, outside the committed scope. The SAD's backend-only design is kept as a sketch, and the UI shortcut is a placeholder. *(team decision, 24 Nov)* |
| C3 | **JobPosting fields:** ER has `location` and a single `salary` with no skills. The API has `city`, `salaryMin/Max` and `skills[]`. | ER model vs. API contract | **Follow the API contract.** The ER figure is annotated. `published_at` is added for `postedAt`. *(team decision, 24 Nov)* |
| C4 | Hosting and storage providers "not selected yet" | SAD §2 and §4.4 vs. Plan v0.3 and D5/D10 | Render (Docker), Neon and Cloudinary |
| C5 | Token mechanism, upload transport and CV download listed as open | SAD and Backend Design §10 | Resolved by D4 and D5 |
| C6 | Planned REST paths `/students/me`, `/documents` | SAD §4.2 | Replaced by the API contract paths (`/cvs`, `/recruiter/...`) |
| C7 | Search keyword fields: job, skill and company (Vision) vs. title, company and description (spec) | Backend Design §8 | Title, company name and description (BR09, API) |
| C8 | UI label "Submitted" vs. status Pending | UI report vs. PA3 vote | Pending (D3) |
| C9 | `Role` enum shows only Student and Recruiter, while the text names three roles | SAD §4.2 | ADMINISTRATOR is included for P2 and cannot be registered publicly |
| C10 | Mobile language "JavaScript / TypeScript" vs. "TypeScript" | SAD vs. Plan v0.3 and the Mobile diagrams | TypeScript |

## Diagram name mapping
The class diagrams and the ER figure were drawn before API contract v1.0. This table maps the names they use to the current names in [api.md](api.md) and [database.md](database.md).

| In diagrams | Current name |
|---|---|
| `location`, `requiredSkills`, `skillTags` | `city`, `skills` |
| `salary`, `salaryInfo`, `SalaryRangeVnd` | `salaryMin` / `salaryMax` (VND per month) |
| `visible: boolean` | `visibility` (`VISIBLE` / `HIDDEN`) |
| `active: boolean` (Account) | `account_state` |
| `availableInLibrary` (CVVersion) | `archived_at` is null |
| `academicBackground`, `projects` (CurrentProfile) | `education` (there is no projects field) |
| `JobPatch` (mobile) | full `JobInput` on PUT |
| `ApplicationDetail` (mobile) | `ApplicationSummary` in v0.1.0; full detail comes later |
| `renameCv()` (mobile) | not in v0.1.0 (D6) |

## Known gaps in the source material
- The **Vision Document v0.2** (FR01–FR19, NFR01–NFR10) is referenced but not in `doc/`.
- The SAD references **Use Case Specification v1.4** (15 Nov), but the repository has v1.3 (9 Nov). The Plan calls the SCRUM-24 output "v2"; this is the v1.2–v1.3 revision.
- The **rule diagrams D1–D5** from the Backend Design are not in `doc/`.
- The **Test Plan** and **Weekly Report 07** are referenced by the API contract but not in `doc/`.
- The SAD **Deployment** and **Implementation** views are still to be written (PA4).
- The ER model does not yet include **P2 records** (verification requests, moderation and suspension audit).

## Still open
| Topic | Notes |
|---|---|
| UC13–UC15 endpoints | Recruiter applicant list, detail, CV download and decision (with an optional message) are not in API v1.0 |
| UC03 / UC10 endpoints | Profile and portfolio endpoints, and the student's application list |
| Concurrency mechanism | Optimistic locking via `Application.version_no` is proposed |
| Cross-store cleanup | Rules for staging and cleaning up unreferenced Cloudinary objects |
| Status history display | How much of the actor, time and message history the UI shows |
| Paging | Paging for list endpoints (UC06, UC13) |
| Unassigned PA4 screens | D1 includes UC01, UC02 and UC04, but the PA4 task list assigns only the UC06–UC09 and UC12 screens. Hải to confirm whether the sign-in, register and CV library screens already exist in the mobile code. |
