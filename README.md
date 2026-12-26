# PartUni

PartUni is an Android recruitment app. It helps university students find part-time jobs, internships and graduate work that fit their skills, experience and study schedule, and helps recruiters reach suitable student candidates.

> Course project for CSC13002 Introduction to Software Engineering (class 24C01), Group 01. It follows a RUP + Scrum process: 3 phases and 5 two-week sprints.

**Contents:** [Features](#features-by-role) · [Requirements](#requirements) · [Install and run](#install-and-run) · [Environment variables](#environment-variables) · [Tests](#tests-and-coverage) · [Documentation](#documentation) · [Team](#team)

## Features by role

| Role | What they can do | Use cases |
|---|---|---|
| Guest | Register as a student or a recruiter | UC01 |
| Any account | Log in; suspended accounts are refused | UC02 |
| Student | Edit a profile with portfolio links; keep a library of PDF CVs (up to 10 MB each); scan a paper CV with the camera into a PDF; search and filter jobs; view job details; apply with one chosen CV; follow application status | UC03–UC10 |
| Recruiter | Keep a company profile; draft, publish, close and reopen job postings; review applicants and their CVs; accept or reject; contact a candidate by email or phone | UC11–UC16 |
| Administrator | Search, suspend and reactivate users; hide or restore job postings; verify companies | UC17–UC19 |

Product rules:

- A student applies to each job only once. A retry returns the existing application.
- An application keeps a snapshot of the profile, portfolio links, cover note and the exact CV version at the time of applying.
- Application status goes from **Pending** to **Accepted** or **Rejected**, and both are final.
- Each company has one recruiter account. It does not need to be verified to publish a job.

Not included: iOS, in-app chat, push notifications, external recruitment platforms and AI job matching.

## Tech stack and layout

| Layer | Technology |
|---|---|
| Mobile app (`mobile/`) | TypeScript, React Native 0.88, Expo SDK 58, Expo Router, NativeWind 4. Minimum Android 10 (API 29) |
| Backend (`backend/`) | Java 21, Spring Boot 3.5.16 REST API, Spring Security with JWT (a signed login token), Spring Data JPA |
| Database | PostgreSQL 16. CV files are stored in it and served only through the backend |
| Hosting (`deploy/`) | A VPS with Caddy and systemd |
| Tests (`tests/`, and next to the code) | JUnit 5, Mockito, Jest, Playwright, JaCoCo, Istanbul |

The app talks to the backend over HTTP(S) and never reaches the database directly. See [docs/architecture.md](docs/architecture.md).

## Requirements

| Tool | Version | Used for |
|---|---|---|
| JDK | 21 or newer | Backend. Maven is not needed: use the included wrapper `mvnw.cmd` |
| Node.js with npm | `^22.13.0`, `^24.3.0` or 26 and newer | Mobile app and system tests |
| Docker Desktop, running | any recent version | PostgreSQL, backend integration tests |
| Git | any recent version | Getting the source |
| Expo Go on a phone or Android emulator | a version that supports Expo SDK 58 | Running the app on Android (not needed for the web version) |
| Python | 3 | Test runner scripts |
| Claude Code CLI (`claude`), signed in | any recent version | Only for the testing agent |

## Install and run

Commands are **PowerShell on Windows**, and each block starts from the repository root. On macOS or Linux, use `sh mvnw` instead of `.\mvnw.cmd` and set variables with `export`.

```powershell
git clone https://github.com/nguyenshai/Partuni.git
```

### 1. Start the database

```powershell
docker run -d --name partuni-db -e POSTGRES_DB=partuni -e POSTGRES_USER=partuni -e POSTGRES_PASSWORD=partuni -p 5432:5432 postgres:16-alpine
```

Next time, start the same container with `docker start partuni-db`.

### 2. Start the backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

It serves `http://localhost:8080`, creates the tables on start and needs no settings for local use. Leave this terminal open. To check it, open <http://localhost:8080/health>, which shows `{"status":"ok"}`.

If it stops with `Unable to establish loopback connection` (JDK 27 on Windows), run this first in the same terminal and start it again:

```powershell
$env:JAVA_TOOL_OPTIONS='-Djdk.net.unixdomain.tmpdir=C:\Users\Public'
```

### 3. Load the demo data

Run once, after the backend has started, in a second terminal:

```powershell
docker cp backend/src/main/resources/db/seed.sql partuni-db:/tmp/seed.sql
```

```powershell
docker exec partuni-db psql -X -v ON_ERROR_STOP=1 -U partuni -d partuni -f /tmp/seed.sql
```

| Demo account | Password | Role |
|---|---|---|
| `student@partuni.test` | `PartUniStudent!2026` | Student with 2 CVs and 1 application |
| `recruiter@partuni.test` | `PartUniRecruiter!2026` | Recruiter with a company and one job |
| `admin@partuni.test` | `PartUniAdmin!2026` | Administrator |
| `suspended@partuni.test` | `PartUniStudent!2026` | Suspended student (login is refused) |

These are for local testing only.

**Job deadlines in the demo data are fixed, and the last one is 31 December 2026.** After that the student job list is empty: sign in as the recruiter and publish a job, or reopen one with a new deadline.

### 4. Run the app

Install once:

```powershell
cd mobile
npm ci
Copy-Item .env.example .env
```

Set `EXPO_PUBLIC_API_URL` in `mobile/.env` for where the app will run:

| Where the app runs | `EXPO_PUBLIC_API_URL` |
|---|---|
| Web browser on this computer | `http://localhost:8080` |
| Android emulator | `http://10.0.2.2:8080` |
| Expo Go on a phone on the same Wi-Fi | `http://<computer-IP>:8080` (the Wi-Fi IPv4 address shown by `ipconfig`) |

Start the app from `mobile/`:

```powershell
npx expo start --clear
```

- **Web:** press `w`, or open <http://localhost:8081>. The first load takes longer while the bundle is built.
- **Android emulator:** start the emulator, then press `a`.
- **Phone:** install Expo Go and scan the QR code.

Restart with `--clear` after changing `.env`. If the phone cannot open `http://<computer-IP>:8080/health` in its browser, set the Wi-Fi network to **Private** or allow TCP port 8080 in Windows Firewall. More fixes are in [docs/TEST.md](docs/TEST.md#5-troubleshooting).

### Released APK and hosted backend

- [Release v0.2.0](https://github.com/nguyenshai/Partuni/releases/tag/v0.2.0) is the current APK (`PartUni.apk`). It connects to the team's server, so no local backend is needed: download it, install it on an Android phone or drag it onto an emulator, then register or sign in. The app still shows version 0.1.0.
- The team's server is `https://partuni.werfish.site` ([setup guide](docs/deployment-vps.md)). It can be a few commits behind this source. Its sample accounts do not use the passwords of the seed file.
- [Release v0.1.0](https://github.com/nguyenshai/Partuni/releases/tag/v0.1.0) is the older Sprint 4 build. It expects a backend at `http://192.168.1.10:8080` on the same Wi-Fi.

## Environment variables

Local development needs only the two mobile variables. Never commit real values.

| Variable | Used by | Sample value | Required |
|---|---|---|---|
| `EXPO_PUBLIC_API_URL` | app (`mobile/.env`) | `http://10.0.2.2:8080` | yes |
| `EXPO_PUBLIC_USE_MOCKS` | app | `false` (`true` answers login and some endpoints from sample data) | no |
| `DATABASE_URL` | backend | `jdbc:postgresql://localhost:5432/partuni` | production only |
| `DATABASE_USERNAME` | backend | `partuni` | production only |
| `DATABASE_PASSWORD` | backend | `change-me` | production only |
| `JWT_SECRET` | backend | a random text of at least 32 characters | production only |
| `SPRING_PROFILES_ACTIVE` | backend | `local` (default) or `prod` | no |
| `PORT` | backend | `8080` | no |
| `SERVER_ADDRESS` | backend | `127.0.0.1` | no |
| `CORS_ALLOWED_ORIGINS` | backend | `http://localhost:*` (web browsers allowed to call the API) | no |

## Tests and coverage

Run `npm ci` once in `mobile/` and in `tests/system/`. Stop a running backend before `mvnw verify` or `mvnw package`, because Windows locks its `jar` file.

### Unit tests

| What | Command | Coverage report |
|---|---|---|
| Backend unit tests, grouped by component | `python tests/unit/run_agents.py` | `backend/target/site/jacoco-unit/` |
| Backend unit and integration tests with the 80% check (needs Docker) | `cd backend; .\mvnw.cmd verify` | pass or fail |
| Mobile unit tests with the 80% check | `cd mobile; npm run test:coverage -- --runInBand --json --outputFile=coverage/jest-results.json` | `mobile/coverage/` |

`--runInBand` runs one test file at a time. Without it, some screen tests can time out on a busy computer.

### Testing agent (generates unit tests)

[tests/agents/unit_agent.py](tests/agents/unit_agent.py) asks the Claude Code CLI to write a test file for one source folder, runs it, and sends errors back for at most two repairs.

```powershell
python tests/agents/unit_agent.py cv features/profile --model sonnet
```

```powershell
python tests/agents/unit_agent.py --all --model sonnet
```

`--all` skips folders whose report already says Passed. Reports are in `tests/agents/reports/`.

### System tests

These drive the real backend over HTTP and the app in its web version. Use a throwaway database, because the tests create many records.

1. Start a test database:

   ```powershell
   docker run --rm -d --name partuni-pa5-system -e POSTGRES_PASSWORD=partuni -e POSTGRES_USER=partuni -e POSTGRES_DB=partuni -p 127.0.0.1:55432:5432 postgres:16-alpine
   ```

2. In a new terminal, build and start the backend with JaCoCo (the Java coverage tool), from `backend/`:

   ```powershell
   .\mvnw.cmd -B '-Dmaven.test.skip=true' package dependency:copy '-Dartifact=org.jacoco:org.jacoco.agent:0.8.16:jar:runtime' '-DoutputDirectory=target'
   ```

   ```powershell
   $env:DATABASE_URL='jdbc:postgresql://127.0.0.1:55432/partuni'; $env:PORT='18080'; java '-javaagent:target/org.jacoco.agent-0.8.16-runtime.jar=output=tcpserver,address=127.0.0.1,port=16300' -jar target/partuni-backend-0.0.1-SNAPSHOT.jar
   ```

3. Load the demo data, from the root:

   ```powershell
   docker cp backend/src/main/resources/db/seed.sql partuni-pa5-system:/tmp/seed.sql
   ```

   ```powershell
   docker exec partuni-pa5-system psql -X -v ON_ERROR_STOP=1 -U partuni -d partuni -f /tmp/seed.sql
   ```

4. In a new terminal, start the web app from `mobile/`:

   ```powershell
   $env:EXPO_PUBLIC_API_URL='http://127.0.0.1:18080'; $env:EXPO_PUBLIC_USE_MOCKS='false'; npm run start -- --web --port 18081
   ```

   Open <http://127.0.0.1:18081> once and wait for the sign-in screen. Otherwise the first browser test can time out while the bundle is built.

5. Run the tests from `tests/system/`:

   ```powershell
   npx playwright install chromium
   ```

   ```powershell
   npm test
   ```

   To use an installed browser instead, skip the install and set `$env:PARTUNI_BROWSER_CHANNEL='msedge'` (or `'chrome'`). For other ports, set `PARTUNI_API_URL` and `PARTUNI_WEB_URL`. Results are in `tests/system/playwright-report/`.

6. While the backend still runs, export its coverage from `backend/`:

   ```powershell
   .\mvnw.cmd -B jacoco:dump '-Djacoco.port=16300' '-Djacoco.destFile=target/jacoco-system.exec' '-Djacoco.append=false' jacoco:report '-Djacoco.dataFile=target/jacoco-system.exec' '-Djacoco.outputDirectory=target/site/jacoco-system'
   ```

7. Stop the backend and Expo with `Ctrl+C`, then `docker stop partuni-pa5-system`.

To measure how much of the **app** code the system tests run, set `$env:COVERAGE='1'` before steps 4 and 5 and add `--clear` to step 4. The report goes to `tests/system/coverage/`. See [docs/TEST.md](docs/TEST.md#app-mobile-coverage-from-the-system-tests).

`python tests/report.py` combines the results into `pa/PA5/`. It overwrites the report there, and needs the unit, mobile and system results from the commands above.

### Latest recorded results (26 December 2026)

| Run | Passed | Line coverage |
|---|---|---|
| Backend unit tests | 837/837 | 99.26% |
| Mobile unit tests | 1190/1190 | 99.66% |
| System tests, app code | 241/241 scenarios | 88.33% (statements 86.68%, branches 82.57%) |
| System tests, backend code | earlier run, 179/179 scenarios | 95.84% |

The results come from the [PA5 report](pa/PA5/Automated_Testing_Report.md), which also lists functional coverage (85/85 features). Backend coverage was not measured again after the 62 browser scenarios were added. Android-only code cannot run on the web; Android features such as the camera scan need checking on an emulator or phone.

## Documentation

| Document | Contents |
|---|---|
| [Requirements and use cases](docs/requirements-and-use-cases.md) | Business rules, states, diagrams, UC01–UC19 |
| [Architecture](docs/architecture.md) | Style, components, security, deployment |
| [Backend design](docs/backend-design.md), [mobile design](docs/mobile-design.md), [UI design](docs/ui-design.md) | Design of each part |
| [Database](docs/database.md), [API contract](docs/api.md) | Data model and REST endpoints |
| [Project plan](docs/project-plan.md), [decision log](docs/decisions.md) | Sprints, roles, risks and agreed decisions |
| [Repository structure](docs/repository-structure.md) | Layout and coding conventions |
| [Backend guide](backend/README.md), [mobile guide](mobile/README.md) | Settings and code map |
| [Testing](docs/TEST.md) | Automated and manual testing, troubleshooting |
| [VPS deployment](docs/deployment-vps.md) | Server setup, updates and rollback |
| [PA5 report](pa/PA5/Automated_Testing_Report.md) | Test results and coverage |
| [Vietnamese explanations](docs/giai-thich/02-ban-do-thu-muc.md) | How each part works |

## Team

| Member | Student ID | Main roles |
|---|---|---|
| Nguyễn Sơn Hải (Team Leader) | 24127163 | Coordination, automated testing and coverage, submission documents |
| Tôn Thất Nhật Minh | 24127083 | Test case execution and defect reporting, deployment and release |
| Châu Vũ Trung | 24127256 | Requirements analyst, backend, testing, coordination support |
| Trương Minh Quốc Thái | 24127537 | Mobile implementation, execution and tracking |

## Project links

- [Figma design and prototype](https://www.figma.com/design/lBDwPh0CZblXHSsXxXLQ0N/PartUni?node-id=0-1)
- [Jira board (SCRUM)](https://vutrung2903.atlassian.net/jira/software/projects/SCRUM/boards/1)
- [Shared Google Drive](https://drive.google.com/drive/folders/1FvV2kLILqUUZQE-0bFy_SnDQ8cigt8PO?usp=sharing)
