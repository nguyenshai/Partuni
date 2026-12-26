# Test data (seed) — Sprint 5

> **T-11 / point P-p.** Every account and record that `backend/src/main/resources/db/seed.sql` creates, with fixed IDs, so test cases (M-2), automated tests (H-7) and the mobile fake data (Th-12) all use the same records. Draft 06/12/2026 by Trung; Minh to review.
>
> Run the seed once after the backend has created the tables: see the header of `seed.sql`. It is idempotent (running it again changes nothing). These are **test accounts for the test environment only**.

Fixed IDs added in Sprint 5 all look like `00000000-0000-4000-8000-000000000NNN`; below they are shortened to **`…NNN`**.

## 1. Accounts

| Email | Password | Role | State | ID | Notes |
|---|---|---|---|---|---|
| `student@partuni.test` | `PartUniStudent!2026` | STUDENT | ACTIVE | `444bf9ef-21f7-5cdc-a19f-9631d7124984` | Trần Thị Lan. 2 CVs, 5 applications (one per status/availability case) |
| `student2@partuni.test` | `PartUniStudent!2026` | STUDENT | ACTIVE | `…102` | Nguyễn Minh Khoa. 1 CV, 1 portfolio link, 2 PENDING applications |
| `suspended@partuni.test` | `PartUniStudent!2026` | STUDENT | SUSPENDED | `00000000-0000-4000-8000-000000000003` | Login → 403. Audit row `…701` |
| `recruiter@partuni.test` | `PartUniRecruiter!2026` | RECRUITER | ACTIVE | `ef8f9a19-d013-59c7-b89e-127377f4170d` | Company DIGI-TEXX VIETNAM LTD. (complete). Jobs in every state |
| `recruiter-suspended@partuni.test` | `PartUniRecruiter!2026` | RECRUITER | SUSPENDED | `…103` | Company "Quán Cà Phê Mộc". Its open job is UNAVAILABLE. Audit row `…702` |
| `admin@partuni.test` | `PartUniAdmin!2026` | ADMINISTRATOR | ACTIVE | `…101` | The only admin. Cannot suspend itself (400) |

`source-…@partuni.invalid` recruiters own the 27 imported public job listings; they cannot sign in.

## 2. Jobs used by the Sprint 5 flows

The other seeded jobs come from public listings (PA4) plus 12 extra open jobs (IDs `…801`–`…812`, some paid by the hour). Their open deadlines are in January 2027; one listing stays expired (`4a01f53b-…`).

| ID | Title | Owner | State | Visibility | Deadline (UTC) | Student sees `jobAvailability` |
|---|---|---|---|---|---|---|
| `4d0818b5-24e0-5689-aff2-54a3da406f28` | Software Engineer Intern | recruiter@ | PUBLISHED | VISIBLE | 2026-11-30 16:59 (passed) | EXPIRED |
| `…301` | Nhân viên nhập liệu bán thời gian | recruiter@ | PUBLISHED | VISIBLE | 2027-01-29 16:59 | OPEN |
| `…302` | QA Tester Intern | recruiter@ | CLOSED | VISIBLE | 2026-12-20 16:59 | CLOSED |
| `…303` | Marketing Intern (nháp) | recruiter@ | DRAFT | VISIBLE | — | (not visible to students) |
| `…304` | Customer Support Part-time | recruiter@ | PUBLISHED | HIDDEN | 2027-01-29 16:59 | UNAVAILABLE |
| `…305` | Phục vụ quán cà phê | recruiter-suspended@ | PUBLISHED | VISIBLE | 2027-01-29 16:59 | UNAVAILABLE (owner suspended) |

Use `…303` (draft) for UC12 publish/delete tests and B004 (salary min > max is rejected even on a draft).

## 3. CVs

| ID | Owner | Display name | Notes |
|---|---|---|---|
| `1295dec6-7239-5d2a-be15-bef14152defc` | student@ | CV - Trần Thị Lan | Used by all of her applications |
| `b27c453f-a35a-5a81-8a60-8aff740d906e` | student@ | CV Thực tập - Trần Thị Lan | Unused: good for "remove CV" tests |
| `…401` | student2@ | CV - Nguyễn Minh Khoa | Same PDF bytes as the first CV |

## 4. Applications (one per case)

| ID | Student | Job | Status | History | Use it for |
|---|---|---|---|---|---|
| `92caee99-8cf0-51e7-b234-912c931312a7` | student@ | Software Engineer Intern | PENDING | submitted | UC10 `EXPIRED`; UC14 view; **UC15 accept/reject** (allowed whatever the job state) |
| `…501` | student@ | `…301` Nhập liệu | ACCEPTED | submitted → ACCEPTED with message | UC10 detail with recruiter message; UC15 409 (already decided) |
| `…502` | student@ | `…302` QA Tester (closed) | REJECTED | submitted → REJECTED with message | UC10 `jobAvailability = CLOSED`; UC13 list on a closed job |
| `…503` | student2@ | Software Engineer Intern | PENDING | submitted | UC13 two applicants on one job; UC15 second decision |
| `…504` | student2@ | `…301` Nhập liệu | PENDING | submitted | UC13 status filter (`PENDING` vs `ACCEPTED` on the same job) |
| `…505` | student@ | `…304` (hidden) | PENDING | submitted | UC10 `UNAVAILABLE` (hidden job) |
| `…506` | student@ | `…305` (suspended owner) | PENDING | submitted | UC10 `UNAVAILABLE`; UC17 A4 (applications kept after suspension) |

Recruiter view (`recruiter@partuni.test`): Software Engineer Intern has 2 applicants (both PENDING), `…301` has 2 (1 ACCEPTED, 1 PENDING), `…302` has 1 (REJECTED), `…304` has 1 (PENDING).

## 5. Admin audit rows (UC17)

| ID | Account | From → To | Reason |
|---|---|---|---|
| `…701` | suspended@ | ACTIVE → SUSPENDED | Violated app policy (default reason, T2) |
| `…702` | recruiter-suspended@ | ACTIVE → SUSPENDED | Đăng tin tuyển dụng sai sự thật |

## 6. Rules for testers

- **Tests that change data** (accept/reject, suspend/reactivate, profile save) change the shared database. Prefer creating your own accounts through `/auth/register` for destructive tests, or note which seed record you used so it can be reset.
- **Reset:** re-running `seed.sql` does **not** undo changes (`ON CONFLICT DO NOTHING`). To reset, recreate the database (local Docker) or recreate it on the VPS ([deployment-vps.md](../deployment-vps.md), step 7).
- **Dates:** open jobs close between 17/01/2027 and 31/01/2027. After that every job shows EXPIRED and the seed needs new deadlines. A database seeded earlier keeps its old dates until it is recreated.
