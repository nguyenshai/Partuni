# Decision Log

This log records the agreed decisions and how conflicts between the source documents were resolved in these Markdown docs.

**Precedence:** the newest dated decision wins:
0. **PA4 implementation decisions** D16–D20 and test-case decisions T1–T3 (26 Nov 2026, team)
1. **PA4 contract v1.1** by Hải (25 Nov 2026, shared by Hải, not stored in the repo): decisions D1–D15 and the API contract
2. Team amendments A1–A19 (24 Nov 2026), only where Hải's v1.1 is silent (see [status](#api-v11-amendments-approved))
3. API contract v1.0 (24 Nov 2026)
4. PA3 vote and Plan v0.3
5. SAD v0.4
6. Backend Design v0.1
7. Use Case Spec v1.3

Superseded entries are kept and marked, not deleted, so this file shows how each decision changed. The [change history](#change-history) at the end lists every update by date.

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
| D5 | ~~CV upload is multipart to the backend, which stores it in **Cloudinary** as *authenticated*. For downloads, the backend checks permission and returns a signed URL valid for about 5 min.~~ **Superseded 25 Nov by [D5 (v1.1)](#pa4-decisions-update-contract-v11-25-nov-2026).** | The app never accesses Cloudinary directly (SAD §4.4) |
| D6 | UC04 in this release covers list, upload and remove from the library. ~~**No rename.** Rename test cases are marked Not run.~~ Rename was added on 20 Dec 2026. | Narrowed according to the Test Plan's fallback |
| D7 | UC07 filters are city, salary range in VND (min and max), skill tags and the keyword. ~~No day or time-slot filter.~~ *Update 22 Dec 2026: the salary now has a pay period (`MONTH` or `HOUR`) and the filter respects it. Jobs can list working slots (day × morning/afternoon/evening, table `job_posting_slot`) and students filter by them: a job matches only if all its slots are inside the student's selection, and a job with no slots matches no slot filter.* | Not enough time to build everything |
| D8 | Registration auto-creates the student profile with the full name and a contact email equal to the registration email | UC09 needs a valid profile (BR05), and the UC03 screen is not built yet |
| D9 | The recruiter's company is **seeded** with complete data, with a minimal `GET`/`PUT /recruiter/company` | UC12 needs a complete company to publish |
| D10 | First release is tag **v0.1.0** with an APK. ~~If the backend is not on Render by 17:00 on 25 Nov, the release runs on mock data and says so in the release notes and test report. Real integration moves to v0.2.0.~~ The mock fallback is **dropped on 26 Nov ([D16](#pa4-implementation-decisions-26-nov-2026))**. | A runnable build for grading, and honest test reporting |

## PA4 decisions update (contract v1.1, 25 Nov 2026)
Hải finalized v1.1 on 25 Nov 2026 because the team had not answered the open questions. Technologies were chosen to be easy and free. D1–D4 and D6–D10 are unchanged from v1.0. D5 is replaced, and D11–D15 are new. Report any further change to Hải first.

| ID | Decision | Reason |
|---|---|---|
| D5 (v1.1) | CV upload is multipart to the backend. The backend stores the bytes in table **`cv_file_content (cv_version_id, content bytea)`** in Neon, behind the `CVStorage` interface. For downloads, the backend checks permission and **returns the PDF itself**. Cloudinary is dropped. | No extra service, account, key or signed link. Render Free has no persistent disk, and Cloudinary Free blocks PDF delivery by default. A few dozen PDFs fit easily in Neon's 0.5 GB. Moving to another file store later only needs a new `CVStorage` implementation. |
| D11 | Backend: **Java 21, Spring Boot 3** (Maven) with Spring Web, Security, Data JPA, Validation, the PostgreSQL driver and jjwt. Passwords are hashed with BCrypt. | Common libraries with plenty of tutorials |
| D12 | Hibernate creates and updates the tables (`ddl-auto=update`). Minh runs one seed SQL file once in the Neon SQL Editor. No migration tool in this release. | Fastest option, no extra tools |
| D13 | Render: Docker runtime, Free plan, Singapore region, health check path `/health`, JVM memory capped in the Dockerfile. Optional: UptimeRobot (free) calls `/health` every 5 min during testing and the demo so the service does not sleep. | About 512 MB of RAM, and the service sleeps after 15 min |
| D14 | App build: **Expo EAS Build**, profile `preview`, producing an APK (free Expo account). The API URL ~~and the mock switch~~ goes in `eas.json`, not `.env` (no mock mode, D16). | EAS only uses files in Git. `.env` is ignored, so the app would have no API URL. |
| D15 | Release: create release **v0.1.0** on the GitHub website and attach the APK by hand | Simplest option, no CI to configure |

**How the backend follows it (25 Nov, branch `backend/scrum-44`, commit `b471502`):**
- Spring Boot **3.5.16**. Before Hibernate runs, `backend/src/main/resources/db/schema.sql` (`CREATE TABLE IF NOT EXISTS`) runs on every start, so constraints and indexes exist too. Hibernate `update` then adds anything missing. Minh can also run `schema.sql` in Neon directly.
- `cv_file_content` is written in the same transaction as `cv_version`, so a failed write leaves no CV without a file. Its rows are never deleted. Removing a CV only sets `archived_at`.
- `company.industry` (nullable) was added so `GET /jobs/{id}` can return `companyIndustry`. It is optional in `PUT /recruiter/company`.

## PA4 implementation decisions (26 Nov 2026)
Taken while building UC09 and UC12 end to end.
| ID | Decision | Reason |
|---|---|---|
| D16 | `v0.1.0` uses **real data only**: the app talks to the backend on Render and Neon. No mock mode is built (`EXPO_PUBLIC_USE_MOCK` stays `"false"` and is unused). Replaces the D10 mock fallback. | The backend was ready, and one code path is less likely to fail |
| D17 | Work happens on branch **`trung`**. `master` is not touched until the team agrees to merge. | Keeps `master` stable before the first release |
| D18 | The mobile app is built from scratch in `mobile/` with **Expo SDK 58**, Expo Router, TypeScript and **NativeWind 4 + Tailwind 3.4**. Code is kept simple, and every failed request is shown with a message and Retry (a failed load is never shown as an empty list). | No earlier mobile code existed |
| D19 | Device and APK testing is postponed until after deployment. Until then the app is checked with `tsc`, `expo-doctor`, an Android bundle export and API calls against the local backend. | No Android SDK on the dev machine and no deployed backend yet |
| D20 | The seed data is **Minh's Neon data** (real job listings, 2 real CV PDFs, 1 application), converted to the backend schema in `public`. The seed accounts use Minh's passwords (`PartUniStudent!2026`, `PartUniRecruiter!2026`); the old `Partuni@123` seed is removed. Minh's own `partuni` schema (5-state application workflow, title-case enum values) is not used by the backend. | Real data was ready and the team already had these passwords; changing the backend to his schema would have meant redoing UC09/UC12 and the test cases |

**Implementation notes (26 Nov):**
- Seed data is in `backend/src/main/resources/db/seed.sql`. It can be run more than once safely (see [database.md §7](database.md#7-seed-data-pa4-test-environment)).
- Phone format T1 is enforced in `PUT /recruiter/company` (`common/Phones.java`) and in the mobile company form.
- Editing a job keeps its exact saved deadline unless the recruiter changes the date. A new or changed date means 23:59 Vietnam time (UTC+7) that day.
- The app waits up to ~90 s per request because Render Free can take about a minute to wake up. If creating a new job gets no response, the app warns that the draft may already have been saved.
- Salary inputs accept plain digits or correct thousands groups (`1.500.000`). Decimals such as `1.5` are rejected.
- Job search loads companies and skills in batches (`hibernate.default_batch_fetch_size: 50`) instead of one query per job.
- Prod database pool: `hikari.max-lifetime: 240000` so connections are renewed before Neon auto-suspends.

## Hosting decision (17 Dec 2026)

| ID | Decision | Reason |
|---|---|---|
| D21 | The backend and PostgreSQL run on a **VPS** at `https://partuni.werfish.site` (Caddy, systemd, no Docker). This replaces Render (D13) and Neon (the database named in D5 and D16). CV files stay in PostgreSQL. See [deployment-vps.md](deployment-vps.md). | The Render and Neon free tiers were too limited for the demo |

**Retired preview (record moved from `Repo_and_Release_Links.txt`):** `https://partuni-backend.onrender.com`, preview APK from [this run](https://github.com/nguyenshai/Partuni/actions/runs/46252409904), built from `trung` at commit bb4fb9f. Health, registration and login answered correctly from outside. The submitted Galaxy A15 results used the LAN APK, not this preview.

## API v1.1 amendments (approved)
These amendments were approved on 24 Nov 2026 after a documentation review. They override v1.0 where the two differ. Inform Hải of them as the owner of the contract.

**Status after Hải's contract v1.1 (25 Nov):** where the two differ, Hải's v1.1 wins (team decision, 25 Nov). A1, A3 and A19 are **superseded**, and A2 is **partly superseded**. The other amendments are compatible with v1.1, either additive or covering points v1.1 leaves open, so they still apply. [api.md](api.md) reflects this.

| ID | Amendment | Reason |
|---|---|---|
| A1 | `requirements` (optional) is added to the job input. ~~`companyIndustry` is removed from the job detail.~~ **25 Nov:** `requirements` stays. `companyIndustry` is back (v1.1), stored in the new nullable `company.industry`. | The output had a field the input could not set, and industry had no storage column |
| A2 | A resource the caller does not own returns **404** on every endpoint. **403** is used only for the wrong role, or for a suspended account at login. **25 Nov, partly superseded:** v1.1 says `PUT /recruiter/jobs/{id}` returns 403 for another recruiter's job, so every `/recruiter/jobs/{id}` endpoint now returns **403** for another recruiter's job and **404** for an unknown one. CVs and applications keep 404, which v1.1 allows ("403 or 404"). | v1.0 mixed 403 and 404 for the same situation |
| A3 | ~~Reopen uses the same checks as publish: required fields, a future deadline and a complete company~~ **Superseded 25 Nov:** reopen checks only that the new deadline is in the future (v1.1). To keep reopened jobs valid, `PUT` on a `CLOSED` job re-checks the publish rules except the deadline. A saved company is always complete, because `PUT /recruiter/company` requires every field that counts toward completeness. | v1.0 only checked the deadline, unlike the backend design |
| A4 | Publish changes `state` only and keeps `visibility`. New jobs are created `VISIBLE`. | Publishing must not undo a moderation hide (UC12 A2) |
| A5 | Optional `phone` is added to `GET`/`PUT /recruiter/company` | It exists in UC11 and the database |
| A6 | Account state is `ACTIVE` or `SUSPENDED`. "Locked" means `SUSPENDED`. In v0.1.0 a suspended account can only come from seed data. | The docs used locked and suspended inconsistently |
| A7 | Login returns **400** for a missing or malformed email or password | Matches the PA3 auth contract and UC02 A1 |
| A8 | `GET /jobs/{id}` adds `acceptingApplications` (computed by the server) and `myApplicationId` | UC08 needs both, and the app should not compute eligibility itself |
| A9 | Hidden jobs: v0.1.0 was unchanged (seed data only). Since UC18 (22 Dec 2026) a hidden job returns 404 to students, except one who has already applied. | Moderation hides fraudulent content |
| A10 | D8 (automatic profile) applies to `STUDENT` registration only. A recruiter has no company until the first `PUT /recruiter/company`. Before that, `GET` returns 200 with `null` fields and `complete: false`. | The behaviour for a new recruiter was undefined |
| A11 | `complete` means `name`, `description` and `city` are non-empty and `contactEmail` is a valid email | Defines the condition for publishing |
| A12 | Publish requirements: `title`, `description`, `skills` (≥ 1), `city`, `employmentType`, `workArrangement`, `schedule` and a future `deadline` are required. Salary is optional and ≥ 0, with min ≤ max when both are given. Skills are trimmed and de-duplicated ignoring case. | The required fields were not listed |
| A13 | State transitions: publish DRAFT→PUBLISHED, close PUBLISHED→CLOSED, reopen CLOSED→PUBLISHED, delete DRAFT only. PUT works in any state. Any other action returns **409**. | Invalid transitions had no status code |
| A14 | `GET /jobs` filters: city is an exact match ignoring case; skills must all match; salary ranges must overlap, with one-sided bounds supported and jobs without a salary excluded when filtering; sort by `postedAt` (first publish, kept on reopen) | The filter semantics were ambiguous |
| A15 | Error body adds an optional `fields` map (400 only): `{"message", "fields": {field: reason}}` | Lets the app highlight the invalid fields. Backward compatible. |
| A16 | Fixed check order for applying: 401/403 → 404 job → 200 existing application → 409 job not open → 404 CV not found or not owned → 400 CV archived or invalid → 400 profile incomplete | When several checks failed, the response was unpredictable |
| A17 | Limits: password 8–72 characters, `coverNote` ≤ 1000 characters, `displayName` defaults to the file name, deadline minute precision, `DELETE` on an already-archived CV returns 404 | The limits were unspecified |
| A18 | `GET /recruiter/jobs` adds `expired`. `applicationCount` counts all applications. | Recruiters can see expired postings |
| A19 | ~~The `salary` display string is removed. The app formats `salaryMin`/`salaryMax` with the vi-VN locale.~~ **Superseded 25 Nov:** `salary` is back (v1.1). The server builds it from `salaryMin`/`salaryMax` with vi-VN grouping, for example `"3.000.000 - 5.000.000 VND/tháng"`, `"Từ 3.000.000 VND/tháng"`, `"Đến 5.000.000 VND/tháng"`, or `null`. | The field had no column and no defined format |

## Conflicts resolved in these docs
| # | Conflict | Sources | Resolution |
|---|---|---|---|
| C1 | **UC05 scan output:** separate JPEG/PNG image attachments vs. a PDF built on the device | Use Case Spec BR04/UC05 vs. SAD §4 and the Mobile class diagram | **PDF on the device**, uploaded through the normal CV upload. Image attachments are removed from BR04, BR06, UC04, UC05, UC09, UC10 and UC14. *(team decision, 24 Nov)* |
| C2 | **AI job matching:** "future idea", "stretch goal if time allows" and "not in PA4" | Plan v0.3 / SAD v0.4 / D2 | **Future extension**, outside the committed scope. The SAD's backend-only design is kept as a sketch, and the UI shortcut is a placeholder. *(team decision, 24 Nov)* |
| C3 | **JobPosting fields:** ER has `location` and a single `salary` with no skills. The API has `city`, `salaryMin/Max` and `skills[]`. | ER model vs. API contract | **Follow the API contract.** The ER figure is annotated. `published_at` is added for `postedAt`. *(team decision, 24 Nov)* |
| C4 | Hosting and storage providers "not selected yet" | SAD §2 and §4.4 vs. Plan v0.3 and D5/D10 | Render (Docker) and Neon. CV files are also in Neon (D5 v1.1). Cloudinary was chosen on 24 Nov and dropped on 25 Nov. |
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
| `renameCv()` (mobile) | added on 20 Dec 2026 (`PATCH /cvs/{id}`) |

## Known gaps in the source material
- The **Vision Document v0.2** (FR01–FR19, NFR01–NFR10) is referenced but not in `docs/`.
- The SAD references **Use Case Specification v1.4** (15 Nov), but the repository has v1.3 (9 Nov). The Plan calls the SCRUM-24 output "v2"; this is the v1.2–v1.3 revision.
- The **rule diagrams D1–D5** from the Backend Design are not in `docs/`.
- The **Test Plan** (`sprint/Sprint 4/PartUni_Test_Plan.docx`, updated 25 Nov for D4, D6 and D7) is outside this folder, and **Weekly Report 07** is not in `docs/`.
- The SAD **Deployment** and **Implementation** views are still to be written (PA4).
- The ER model does not yet include **P2 records** (verification requests, moderation and suspension audit).

## Test-case decisions (26 Nov 2026)
| ID | Decision | Reason |
|---|---|---|
| T1 | **Phone format.** Phone stays optional (UC03 student profile, UC11 company). If given, spaces, dots, dashes and parentheses are removed and the result must be `0` + 9 digits (e.g. `0901234567`) or `+84` + 9 digits (e.g. `+84901234567`). It is stored in that normalized form. Otherwise `400` with `fields.phone`. Enforced in `PUT /recruiter/company` and the mobile company form. | The spec said "contact formats" with no rule. |
| T2 | **Suspension reason (UC17, P2).** The reason is optional. If the admin leaves it empty, the system records the general reason **"Violated app policy"**. | BR11 needs a recorded "why" without blocking the admin. |
| T3 | **Reactivation (UC17, P2).** After reactivation, a Published job reappears in search only while its own deadline has not passed. A job whose deadline passed during the suspension stays out of search. Closed jobs stay Closed. | BR07: the deadline decides availability. |

## Still open
| Topic | Notes |
|---|---|
| UC13–UC15 endpoints | Recruiter applicant list, detail, CV download and decision (with an optional message) are not in API v1.0 |
| UC03 / UC10 endpoints | Profile and portfolio endpoints, and the student's application list |
| Concurrency mechanism | **Resolved for UC09:** `UNIQUE (student_account_id, job_id)` plus retry returns the existing application, and `Application.version_no` is ready for optimistic locking in UC15 decisions |
| ~~Cross-store cleanup~~ | **Resolved 25 Nov:** there is no second store. CV bytes are in the same database and transaction (D5 v1.1). |
| Status history display | How much of the actor, time and message history the UI shows |
| Paging | Paging for list endpoints (UC06, UC13) |
| ~~Unassigned PA4 screens~~ | **Resolved 26 Nov:** no mobile code existed. The sign-in, register, CV library and company screens were built together with UC06–UC09 and UC12 (D18). |
| TC-UC12-12 expected code | The test case expects 404 for another recruiter's job, but the API returns **403** (contract v1.1). The team decides whether to change the test case. |

## PA5 automated system testing

| ID | Decision | Reason |
| --- | --- | --- |
| D22 | Use Playwright for HTTP tests against the Spring Boot application and browser tests against Expo Web. Run both against disposable PostgreSQL data and collect the backend execution with JaCoCo. | The application already has a web target and stable testIDs. One runner exports scenario results, traces, and the feature mapping for PA5. |

## Change history
Newest first. Each entry says what changed in these docs and why.

| Date | Change | By |
|---|---|---|
| 25 Dec 2026 | Renumbered the PA5 Playwright decision from D21 to D22, because D21 was already the VPS hosting decision. | Trung |
| 17 Dec 2026 | Added D21: hosting moves from Render and Neon to a VPS. README, backend README, architecture, mobile README and TEST.md updated; added deployment-vps.md. | Trung |
| 26 Nov 2026 | Added D20: the seed is Minh's Neon data converted to the backend schema, with his passwords. Database §7 and the backend README seed section rewritten. | Trung |
| 26 Nov 2026 | Added PA4 implementation decisions D16–D19 (real data only, branch `trung`, mobile stack, device testing postponed) and implementation notes. D10 mock fallback and the D14 mock switch struck out. Resolved "Unassigned PA4 screens". Docs updated to match: project plan, mobile design, repository structure, database seed, API phone rule. Discord link added. | Trung |
| 26 Nov 2026 | Added test-case decisions T1 (phone format), T2 (default suspension reason) and T3 (reactivation follows the job deadline). | Trung |
| 25 Nov 2026 | Adopted **Hải's PA4 contract v1.1**: D5 replaced (CVs in Neon `cv_file_content`, PDF returned directly) and D11–D15 added. A1, A3 and A19 superseded, A2 partly superseded. Backend aligned (Spring Boot 3.5.16, `ddl-auto=update` after `schema.sql`, 403 for another recruiter's job, deadline-only reopen, `salary` and `companyIndustry` back). [api.md](api.md) and the other docs were updated to match, and so was the Test Plan (D4, D6, D7). | Trung |
| 25 Nov 2026 | Renamed the docs folder `doc/` to `docs/`. Links updated. | Trung |
| 24 Nov 2026 | Approved the API amendments A1–A19 after the documentation review. Recorded conflicts C1–C10. | Team |
| 24 Nov 2026 | API contract v1.0 and decisions D1–D10 finalized by Hải | Hải |
