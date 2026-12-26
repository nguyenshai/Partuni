# PartUni

PartUni is an Android recruitment app. It helps university students find part-time jobs, internships and graduate work that fit their skills, experience and study schedule. It also helps recruiters reach suitable student candidates.

- **Students** keep a profile and a library of PDF CVs, search and filter open jobs, apply with one selected CV, and track each application's status.
- **Recruiters** keep one company profile, create and publish job postings, review applicants and accept or reject applications.
- **Administrators** (P2, optional) manage users, moderate postings and verify companies.

> Course project for CSC13002 Introduction to Software Engineering (class 24C01), Group 01. It follows a RUP + Scrum process: 3 phases and 5 two-week sprints.

---

## Status

| Item | State |
|---|---|
| Phase | Construction (Sprint 5: 30 Nov–13 Dec 2026, PA5) |
| First release | `v0.1.0`: GitHub tag + APK, released. It was tested against a backend on the team laptop over Wi-Fi. The hosted backend is now a VPS ([deployment-vps.md](docs/deployment-vps.md)). |
| PA4 focus | Two main use cases, **UC12 Manage job postings** and **UC09 Apply for job**, plus the supporting UC01, UC02, UC04 and UC06–UC08 |
| PA4 schedule | Integration done before 25/11 → release 25/11 → tests 26–27/11 → packaging 28/11 → submission 29/11 |

See [docs/decisions.md](docs/decisions.md) for the decisions behind this scope.

## Features

Priority **P1** is the core MVP and is built first. **P2** is built after P1 if time allows.

| UC | Use case | Actor | Priority |
|---|---|---|---|
| UC01 | Register account | Guest | P1 |
| UC02 | Log in | Registered user | P1 |
| UC03 | Manage student profile | Student | P1 |
| UC04 | Manage CV & portfolio | Student | P1 |
| UC05 | Scan CV (photo capture → PDF) | Student | P2 |
| UC06 | Search jobs | Student | P1 |
| UC07 | Filter jobs | Student | P1 |
| UC08 | View job details | Student | P1 |
| UC09 | Apply for job | Student | P1 |
| UC10 | View application status | Student | P1 |
| UC11 | Manage company profile | Recruiter | P1 |
| UC12 | Manage job postings | Recruiter | P1 |
| UC13 | View applications of a job | Recruiter | P1 |
| UC14 | Review candidate profile & CV | Recruiter | P1 |
| UC15 | Update application status | Recruiter | P1 |
| UC16 | Contact candidate (external email / phone) | Recruiter | P2 |
| UC17 | Manage users | Administrator | P2 |
| UC18 | Moderate job postings | Administrator | P2 |
| UC19 | Verify company account | Administrator | P2 |

**Key product rules**
- A student may store several PDF CVs, each up to 10 MB, and picks exactly one when applying.
- A student can apply to each job only once. A retry returns the existing application.
- An application keeps a snapshot of the submitted profile, portfolio links, cover note and the exact CV version. Later edits by the student do not change it.
- Application status is **Pending → Accepted** or **Pending → Rejected**. Accepted and Rejected are final.
- Each company has one recruiter account. A company does not need to be verified to publish a valid job.

**Out of scope:** iOS, in-app chat, push notifications and external recruitment-platform integration. **Future extensions:** AI job matching and CV analysis.

## Tech stack

| Layer | Technology |
|---|---|
| Mobile app | TypeScript, React Native, Expo, Expo Router, NativeWind. Target is an Android APK with a minimum of Android 10 (API 29). |
| Backend | Java 21, Spring Boot 3.5 (REST), Spring Security (JWT), Spring Data JPA |
| Database | PostgreSQL (on the project VPS) |
| CV file storage | PostgreSQL (table `cv_file_content`), served only through the backend (D5) |
| Backend hosting | A **VPS** (Caddy + systemd), see [docs/deployment-vps.md](docs/deployment-vps.md) |
| Testing | JUnit 5, Mockito, Jest, Playwright, JaCoCo |

## Architecture

The system uses a three-tier client–server architecture. Inside the backend, the code is layered as Controller → Service → Repository.

```mermaid
flowchart TB
  subgraph P[Presentation tier - Android 10+]
    M[Mobile App<br/>React Native + Expo + NativeWind]
  end
  subgraph A[Application tier - VPS]
    B[Backend REST API<br/>Java + Spring Boot]
  end
  subgraph D[Data tier]
    DB[(PostgreSQL - VPS<br/>data + CV PDF bytes)]
  end
  M -- HTTPS REST/JSON, Bearer JWT --> B
  B -- JDBC/JPA over TLS --> DB
```

The app never accesses the database or file storage directly. Details are in [docs/architecture.md](docs/architecture.md).

## Repository layout

```
partuni/
├── backend/   # Spring Boot REST API (Maven)
├── mobile/    # Expo Router app (TypeScript, NativeWind → APK)
└── docs/      # documentation
```

Packages, routes and conventions are described in [docs/repository-structure.md](docs/repository-structure.md).

## Running the tests

Commands are PowerShell, run from the repository root. They need JDK 21 or newer, Python 3 and Node.js; run `npm ci` once in `mobile/` and in `tests/system/`.

| Tests | Command | Coverage report |
|---|---|---|
| All backend unit tests, grouped by component | `python tests/unit/run_agents.py` | `backend/target/site/jacoco-unit/` |
| All backend unit and integration tests, with the 80% check | `cd backend; .\mvnw.cmd verify` (needs Docker) | pass/fail check only |
| All mobile unit tests | `cd mobile; npm test` | none |
| All mobile unit tests with coverage and the 80% check | `cd mobile; npm run test:coverage` | `mobile/coverage/` |
| Generate, run and report unit tests (testing agent, needs the `claude` CLI) | `python tests/agents/unit_agent.py --all` or with unit names such as `cv features/profile` | `tests/agents/reports/` |
| System tests (API and web UI) | `cd tests/system; npm test` | see below |

The system tests need a disposable database, the backend and the Expo web app running first. The full steps, including backend coverage while they run, are in [docs/TEST.md](docs/TEST.md#system-testing-and-coverage).

## Documentation

| Document | Contents |
|---|---|
| [Requirements & use cases](docs/requirements-and-use-cases.md) | Business rules BR01–BR12, application and vacancy states, use-case diagrams, full UC01–UC19 specifications |
| [Architecture](docs/architecture.md) | Goals, constraints, architectural style, components, connections, security, deployment |
| [Backend design](docs/backend-design.md) | Modules, domain model, business workflows, authorization, persistence, error handling, test scenarios |
| [Mobile design](docs/mobile-design.md) | App structure and class diagrams |
| [Database](docs/database.md) | ER model, entities, relationships, constraints, CV file storage |
| [API contract](docs/api.md) | REST endpoints, payloads and error codes (contract v1.2 and later additions) |
| [UI design](docs/ui-design.md) | Screen designs and the chosen visual option |
| [Project plan](docs/project-plan.md) | Phases, sprints, roles, tasks, risks, resources |
| [Decision log](docs/decisions.md) | Agreed decisions, resolved conflicts and open questions |
| [Repository structure](docs/repository-structure.md) | Monorepo layout and coding conventions |
| [Testing](docs/TEST.md) | How to run automated tests, test on your own laptop, and the PA5 runs |
| [VPS deployment](docs/deployment-vps.md) | Server setup, updates and rollback |
| [Backend](backend/README.md) and [mobile](mobile/README.md) guides | Setup, settings and code map of each part |
| [Seed data](docs/test/test-data.md), [test IDs](docs/test/test-ids.md), [manual checks](docs/test/mobile-sprint5-manual-checks.md) | Reference material for testing |
| [Cách từng phần hoạt động](docs/giai-thich/02-ban-do-thu-muc.md) | Vietnamese explanations of each feature (`docs/giai-thich/`) |
| [Restructure notes](docs/superpowers/rewrite-progress.md) | Results of the 17 Dec restructure and items still open |
| [PA5 report](pa/PA5/Automated_Testing_Report.md) (`main`) and [coverage on `rewrite`](pa/PA5/Coverage_Rewrite_2026-12-22.md) | Test results |
| `docs/archive/` | Plans and specs of finished work |

The original course deliverables (.docx / .pdf) are not stored in this repository. These Markdown files are the consolidated version.

## Team

| Member | Student ID | Main roles |
|---|---|---|
| Nguyễn Sơn Hải (Team Leader) | 24127163 | Coordination, automated testing and coverage, submission documents |
| Tôn Thất Nhật Minh | 24127083 | Test case execution and defect reporting, deployment and release |
| Châu Vũ Trung | 24127256 | Requirements analyst, Backend, Testing, coordination support |
| Trương Minh Quốc Thái | 24127537 | Mobile implementation, execution and tracking |

## Project links

- Figma design and prototype: <https://www.figma.com/design/lBDwPh0CZblXHSsXxXLQ0N/PartUni?node-id=0-1>
- Jira board (SCRUM): <https://vutrung2903.atlassian.net/jira/software/projects/SCRUM/boards/1>
- Shared Google Drive: <https://drive.google.com/drive/folders/1FvV2kLILqUUZQE-0bFy_SnDQ8cigt8PO?usp=sharing>
- Backend base URL: `https://partuni.werfish.site`
