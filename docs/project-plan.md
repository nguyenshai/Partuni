# Project Plan

Sources: *Software Development Plan (Small Project) v0.3, 14 Nov 2026*, *API contract v1.0* and *PA4 – Technical decisions and API contract v1.1* (Hải, 25 Nov 2026), which is the newest source for the PA4 schedule and tasks.

## 1. Purpose and scope
PartUni helps university students find work that fits their skills, experience and study schedules, and helps recruiters reach suitable student candidates. The plan covers Inception, Elaboration and Construction for the Android app.

The scope is **14 P1 core use cases** and **5 P2 extensions**:
- P2 covers CV photo capture without OCR, external email/phone contact and administration.
- There is no in-app chat.
- AI matching and CV analysis are future ideas.

## 2. Assumptions and constraints
- Four members follow 5 two-week sprints across 3 phases (RUP + Scrum).
- The product is an Android APK with a minimum of Android 10 (API 29). Compatibility is checked on the recorded devices and builds.
- Stack: TypeScript, React Native, Expo, Expo Router and NativeWind. Java 21 with Spring Boot 3.5 REST (Maven). PostgreSQL. Render Free with Docker (Singapore) and Neon, which also stores the CV PDFs (D5, D11, D13).
- Tests use JUnit 5 and Mockito, plus API checks on the deployed endpoints. The backend also has MockMvc and Testcontainers integration tests.
- Tools: Jira (tasks), Discord (discussion), Google Drive (files), GitHub (version control), Figma (UI). Assignments are submitted through Moodle.

## 3. Organization

| Role | Members | Coordination |
|---|---|---|
| Project Coordinator | Hải (main), Trung (support) | Priorities, meetings, reviews, handoffs |
| Requirements Analyst | Trung | Keeps the Vision and product rules clear, and explains the use cases to design and development |
| UI/UX | Minh | Designs screens from the use-case flows and shares them with Mobile |
| Mobile | Thái, Hải | Builds the Android flows from the UI and REST contracts |
| Backend | Trung, Thái | REST functions, validation, access rules |
| Database | Minh | PostgreSQL design and CV storage |
| Testing | Trung, Minh | Use-case and NFR checks, recording results and defects |
| Deployment | Hải, Thái | Backend deployment, APK handoff, configuration checks |

Mobile, Backend, Testing and Deployment are shared roles. The Jira assignee is responsible for each task.

## 4. Phases and sprints

| Sprint | Phase | Dates (2026) | Checkpoint | Focus |
|---|---|---|---|---|
| 1 | Inception | 5–18 Oct | PA0 (11 Oct), PA1 (18 Oct) | Proposal, initial Plan and Vision, UI sketches, tool setup |
| 2 | Elaboration | 19 Oct–1 Nov | PA2 | Revised Plan and Vision, use-case model and specs, UI prototype for ≥ 3 key use cases, Weekly Reports 03–04 |
| 3 | Elaboration | 2–15 Nov | PA3 | SAD, Mobile and Backend class diagrams, ER design, UI design options, use-case spec revision (SCRUM-24), Weekly Reports 05–06, initial P1 integration check |
| 4 | Construction | 16–29 Nov | PA4 | Build and integrate the P1 flows. Test validation, permissions and CV versions. First release. |
| 5 | Construction | 30 Nov–13 Dec | PA5 | Remaining P1 work and defects, repeated tests, APK and service handoff. P2 only if there is capacity. |

### Sprint 4 (PA4) schedule
| Date | Milestone |
|---|---|
| 24 Nov | API contract v1.0 finalized, then v1.1 amendments A1–A19 approved ([api.md](api.md)) |
| 25 Nov | Hải's PA4 contract v1.1 with decisions D1–D15. It is the newest source and wins where it differs from A1–A19. |
| 25 Nov | Backend and mobile integrated |
| 25 Nov | First release `v0.1.0` (tag + APK). Mock mode if the backend is not live on Render by 17:00 (D10). |
| 26–27 Nov | Test execution |
| 28 Nov | Packaging |
| 29 Nov | Submission |

### PA4 tasks (due 25 Nov)
| Member | Task |
|---|---|
| Thái, Trung (backend) | Implement the endpoints in the [API build order](api.md#3-backend-build-order): `/health` and `/auth` → `GET /jobs` → `/cvs` → apply → `/recruiter/jobs`. Deploy to Render with the Dockerfile, with the Neon connection settings and `JWT_SECRET` in environment variables. Tell Hải as soon as `/health` and `/auth` work. Put the full backend URL in the README. |
| Minh (database, seed data) | Create the tables on Neon. Load the seed data with one seed SQL file in the Neon SQL Editor (see [database.md §7](database.md#7-seed-data-pa4-test-environment)). Share the test accounts. Create `cv_file_content` and test storing and reading a 10 MB PDF. |
| Hải (mobile, release) | Build the UC06–UC09 and UC12 screens and connect them to the API, with a mock mode. Build the APK and create release `v0.1.0`. |
| Trung (test) | Update the Test Plan for decisions D4, D6 and D7 (remove the matching TBD items). |

### Release v0.1.0 (D10, D14, D15)
- The APK is built with Expo EAS Build, profile `preview`. The API URL and the mock switch are set in `eas.json`, not in `.env` (D14).
- The release is created by hand on the GitHub website, with tag `v0.1.0`, and the APK is attached by hand (D15).
- Mock fallback (D10): if the backend is not live on Render by 17:00 on 25 Nov, `v0.1.0` ships in mock mode, and both the release notes and the test report say so. The build with real integration then becomes `v0.2.0`.
- Not in `v0.1.0`: UC03 profile editing, UC10 application list, UC13–UC15 recruiter review, P2 administration, CV rename (D6), the day/time-slot filter (D7), AI matching (D2) and paging.

### Sprint 3 task register (PA3)
| Jira | Task | Assignee |
|---|---|---|
| SCRUM-24 | Use-case specification revision ("v2" in Jira; produced v1.2–v1.3) | Thái |
| SCRUM-25 | Software architecture (SAD) | Hải |
| SCRUM-26 | Backend class diagrams | Trung |
| SCRUM-27 | Mobile class diagrams | Thái |
| SCRUM-28 | Database design (ER) | Minh |
| SCRUM-29 | UI Design (2 options per screen) | Minh |
| SCRUM-30 | Weekly Reports 05 and 06 | Trung |

### Sprint 2 task register (PA2)
| Jira | Task | Owner | Due |
|---|---|---|---|
| SCRUM-14 | Update Project Plan | Trung | 30 Oct |
| SCRUM-15 / 16 | Update Vision Document | Hải / Trung | 24 Oct |
| SCRUM-17 / 18 | Use-case diagrams | Hải / Thái | 23 Oct |
| SCRUM-19 | UI prototype for 3 key use cases | Minh | 26 Oct |
| SCRUM-20 | UI prototype report | Minh | 28 Oct |
| SCRUM-21 | Use-case specifications | Thái | 28 Oct |
| SCRUM-22 | Weekly Reports 03–04 | Trung | 30 Oct |
| SCRUM-23 | Final verification and packaging | Hải | 31 Oct |

### Sprint 1 (reference)
SCRUM-1 proposal (Hải, Thái) · SCRUM-2 / 7 Weekly Reports 01–02 (Trung) · SCRUM-5 interview summary (Minh) · SCRUM-6 workflow (Thái) · SCRUM-8 system flowchart (Hải) · SCRUM-9 Figma UI (Minh) · SCRUM-10 Report 02 (all) · SCRUM-11 contact the instructor (Thái).

## 5. Estimation
Work is estimated per sprint output with relative points (1, 2, 3, 5, 8). These are planning estimates, not measured hours. At the start of each sprint, the team confirms availability and splits the work into Jira tasks, keeping the last 1–2 days for review. Re-estimate after the first integrated P1 flow, and postpone P2 if needed.

## 6. Requirements management
- For topics decided in the PA3 vote, the vote record and Plan v0.3 apply until the other documents are aligned. The Vision is the reference for everything else. PA4 decisions take precedence over both ([decisions.md](decisions.md)). Among them, Hải's PA4 contract v1.1 of 25 Nov is the newest; the earlier v1.1 amendments A1–A19 still apply where it is silent.
- Trung checks that requirements, use cases and UI stay consistent (FR → UC → UI).

## 7. Risks

| Rank | Risk | Owner | Mitigation |
|---|---|---|---|
| Medium | R1. Documents disagree on names, scope or flows | Trung | Compare FR → UC → UI regularly. Agree the requirement and update every affected document together. |
| High | R2. Mobile, Backend and Database don't connect as expected | Thái | Agree the API and data model, then try a P1 flow early. Check backend memory and startup time, APK connectivity and CV delivery before demos. Fall back to mock mode for `v0.1.0` if the backend is not live in time (D10). |
| Medium | R3. Extra features exceed capacity | Hải | Keep P1/P2 priorities clear and postpone extensions (P2, AI) when needed |
| High | R4. Tasks stay too general or pile up near the deadline | Hải, Trung | Give every task an owner, output, draft date and review point |
| Medium | R5. UI or document links are hard to access | Minh | Test links with another account and include screenshots |
| Medium | R6. Shared roles cause overlap or leave little review time | Hải | Raise conflicts early and reorder or support the work |

## 8. Resources

| Resource | Link |
|---|---|
| Project notes | <https://docs.google.com/document/d/1gRJz_x-JPXOnol6Ghpyg91yeXwGu2bKurlAsChYv04w/edit> |
| Jira board | <https://vutrung2903.atlassian.net/jira/software/projects/SCRUM/boards/1> |
| Shared Google Drive | <https://drive.google.com/drive/folders/1FvV2kLILqUUZQE-0bFy_SnDQ8cigt8PO?usp=sharing> |
| Figma | <https://www.figma.com/design/lBDwPh0CZblXHSsXxXLQ0N/PartUni?node-id=0-1> |
| Discord | Team invite link (see the Plan document) |
