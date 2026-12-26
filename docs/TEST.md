# Testing PartUni Locally

How to run the automated tests, start the app on your own laptop for manual testing, and fix the usual connection problems. For build and deploy details, see [backend/README.md](../backend/README.md) and [mobile/README.md](../mobile/README.md).

## 1. Prerequisites

| Tool | Why |
|---|---|
| JDK 21 or newer | Builds and runs the backend. Use the wrapper `./mvnw` (`mvnw.cmd` in cmd/PowerShell), not a system Maven. |
| Docker Desktop, **running** | The local database (`partuni-db`) and the backend integration tests (Testcontainers starts its own PostgreSQL). |
| Node.js + npm | The mobile app (`npm install` in `mobile/`). |
| One app target | The Android emulator (Android Studio), **Expo Go** on an Android phone on the same Wi-Fi as the laptop, or a web browser (Expo web). |

## 2. Automated tests

### Backend
```bash
cd backend
./mvnw test
```
For environments without Docker, JDK 21 can run the same tests against an isolated PostgreSQL 16.4 process:
```bash
./mvnw -Dpartuni.test.database=embedded verify
```
This mode downloads platform-specific test binaries, requires a non-root OS user, and uses no shared database. The default command still uses Docker/Testcontainers. Mockito is started as a Java agent so tests also work where dynamic attach is disabled.

- Docker must be running for the default mode. Integration tests (`*IT`) run against a real PostgreSQL started by Testcontainers; unit tests are `*Test`.
- Verified locally on 28 Nov 2026 on Windows with Temurin JDK 21.0.13.1: **169 tests, 0 failures, 0 errors, 0 skipped**, using `sh mvnw -Dpartuni.test.database=embedded verify`; JAR packaging passed. In PowerShell, quote the `-Dpartuni.test.database=embedded` argument. Docker/Testcontainers mode and `scripts/smoke.sh` were not run in this verification.
- Mobile (28 Nov 2026, Node 24.21.0): clean `npm ci`, `npm run typecheck`, `npx expo-doctor` **20/20**, and `npm run export:android` passed after aligning Expo dependencies. `npm audit` reports three moderate findings through Expo/fingerprint/minimatch; its suggested automatic fix changes the Expo major version and was not applied. APK/device testing was not run. The original integration commit `7b13618` also passed [GitHub Actions](https://github.com/nguyenshai/Partuni/actions/runs/46142043923). These historical results do not verify later commits.
- Reports go to `backend/target/surefire-reports/`. Old report files can stay there from earlier runs, so check the file dates.

| Test class | What it checks |
|---|---|
| `HealthControllerIT` | `GET /health` |
| `AuthControllerIT`, `AuthServiceTest`, `JwtServiceTest` | Register, log in, suspended account, JWT (UC01, UC02) |
| `CompanyControllerIT`, `PhonesTest` | Company profile and the phone rule (UC11) |
| `RecruiterJobControllerIT`, `JobPostingTest`, `SalaryTextTest` | Draft, publish, close, reopen, edit, delete; another recruiter's job (UC12) |
| `JobSearchControllerIT`, `JobSearchCriteriaTest` | Search and filters, job details (UC06–UC08) |
| `CVControllerIT`, `CVServiceTest`, `CVUploadAtomicityIT`, `OversizeUploadIT`, `PdfValidatorTest` | CV list, upload, remove, download, PDF checks, 10 MB limit (UC04) |
| `ApplicationControllerIT`, `StudentApplicationsIT`, `RecruiterApplicationControllerIT` | Apply, duplicate and closed jobs (UC09); my applications (UC10); view and decide (UC13–UC15) |
| `ProfileControllerIT`, `AdminUserControllerIT` | Profile and portfolio links (UC03); suspend and reactivate (UC17) |
| `ArchitectureTest`, `ListQueryCountIT` | Feature boundaries; application lists use a fixed number of queries |
| `GlobalExceptionHandlerIT` | Error body format `{message, fields?}` |
| `CorsIT` | Browser pre-request check (CORS) from the Expo web origins |

### Smoke test (any running backend)
```bash
cd backend
scripts/smoke.sh http://localhost:8080      # or https://partuni.werfish.site
```
It registers a new recruiter and student, publishes a job, uploads a CV and applies, and stops at the first wrong status code. Run it in Git Bash on Windows.

### Mobile
The mobile Jest suite does not drive the UI (browser tests are in [PA5 automated testing](#pa5-automated-testing)); `structure.test.ts` checks that route files only re-export a screen and that no `testID` changed. These checks must pass before a release (from `mobile/`):
```bash
npm run typecheck                    # npx tsc --noEmit, expect 0 errors
npm test -- --runInBand              # Sprint 5 mobile unit tests
npx expo-doctor                      # dependency and config checks
npx expo export --platform android   # the Android bundle builds
```

## 3. Running the stack for manual testing

1. **Database** (first time only; afterwards `docker start partuni-db`):
   ```bash
   docker run -d --name partuni-db -e POSTGRES_DB=partuni -e POSTGRES_USER=partuni \
     -e POSTGRES_PASSWORD=partuni -p 5432:5432 postgres:16-alpine
   ```
2. **Backend** on port 8080 (it creates the tables when it starts):
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```
3. **Health check:** `GET http://localhost:8080/health` returns `{"status":"ok"}`. There is no `/actuator/health` (it returns 404).
4. **Seed data** (once, after the backend has started once):
   ```bash
   cd backend
   docker exec -i partuni-db psql -U partuni -d partuni -v ON_ERROR_STOP=1 < src/main/resources/db/seed.sql
   ```
   Running it again changes nothing. What it contains is described in [database.md §7](database.md).
5. **Mobile app** (from `mobile/`, after setting `.env` as in section 4):
   ```bash
   npx expo start -c
   ```
   Then press `a` for the emulator, scan the QR code with Expo Go, or press `w` for the web version. The Metro dev server uses port 8081.

## 4. Pointing the app at the backend

`EXPO_PUBLIC_API_URL` in `mobile/.env` (copy from `.env.example`; the file is gitignored) tells the app where the backend is.

| Target | `EXPO_PUBLIC_API_URL` |
|---|---|
| Android emulator | `http://10.0.2.2:8080` (the emulator's name for the laptop), or the LAN IP below |
| Expo Go on a phone | `http://<LAN-IP>:8080`, for example `http://192.168.1.10:8080` |
| Expo web in a browser | `http://localhost:8080` or `http://<LAN-IP>:8080` |
| APK v0.1.0 (PA4) | `http://192.168.1.10:8080`, baked into the tagged build for the test laptop. Both devices need the same reachable Wi-Fi network. |
| Hosted APK (`vps-preview`) | `https://partuni.werfish.site` in `eas.json`; verify `GET /health` and device connectivity before testing. A configured URL alone is not deployment evidence. |

- Find the LAN IP with `ipconfig`: the **IPv4 Address** under the Wi-Fi adapter (not the WSL or VPN adapters). It can change when you reconnect to Wi-Fi.
- The LAN IP works for all three dev targets, so it is the simplest choice.
- `EXPO_PUBLIC_*` values are read when the bundle is built: after changing `.env`, stop Expo and run `npx expo start -c`.
- To check that the phone can reach the backend, open `http://<LAN-IP>:8080/health` in the phone's browser. If it shows `{"status":"ok"}`, Expo Go can connect too.

## 5. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Expo Go shows "Cannot reach the server" | `.env` still has `10.0.2.2` (only works in the emulator). Set the LAN IP and restart with `npx expo start -c`. |
| The phone's browser cannot open `http://<LAN-IP>:8080/health`, but the laptop can | Windows Firewall blocks it, usually because the Wi-Fi network is set to **Public**. Set the network to **Private** (Settings → Network → Wi-Fi → network properties), or in an **admin** PowerShell run: `New-NetFirewallRule -DisplayName "PartUni backend 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Any`. The phone and laptop must be on the same Wi-Fi (guest networks often block devices from each other). |
| Expo web: requests fail with a CORS error, or the browser's pre-request check (OPTIONS) gets `403` | The page's origin is not allowed. The backend allows `http://localhost:*`, `http://127.0.0.1:*` and `http://192.168.*.*:*` by default (`partuni.cors.allowed-origins`, override with the `CORS_ALLOWED_ORIGINS` environment variable). Restart the backend after changing it. Android and Expo Go do not use CORS. |
| `GET /jobs` returns `401` | Expected without a token: sign in first. `/jobs`, `/cvs` and `/applications` need a STUDENT token, `/recruiter/**` a RECRUITER token. |
| `GET /actuator/health` returns `404` | Expected: the health check is `GET /health`. |
| Backend fails to start: port 8080 in use | Find the process with `netstat -ano \| findstr :8080`, then check it in Task Manager (by PID) before stopping it. It is often an old `java.exe` backend. |
| `./mvnw test` fails with Testcontainers / "Could not find a valid Docker environment" | Docker Desktop is not running. Start it and wait until it says "Engine running". |
| Login fails with the old password `Partuni@123` | That seed was replaced (decision D20). Use the passwords in section 6. |
| Apply to "Software Engineer Intern" says applications are closed | Its deadline is 30 Nov 2026. Sign in as the recruiter and reopen it with a new deadline (UC12). |

## 6. Test accounts (from `seed.sql`)

| Email | Password | Role | Expected |
|---|---|---|---|
| `student@partuni.test` | `PartUniStudent!2026` | STUDENT | Logs in. Has 2 CVs and 1 PENDING application. |
| `recruiter@partuni.test` | `PartUniRecruiter!2026` | RECRUITER | Logs in. Owns "DIGI-TEXX VIETNAM LTD." and its job "Software Engineer Intern" (deadline **30 Nov 2026**). |
| `suspended@partuni.test` | `PartUniStudent!2026` | STUDENT (SUSPENDED) | Login returns `403`. |
| `source-…@partuni.invalid` | – | RECRUITER | Own the other 25 listed companies. Cannot log in with any password. |

The seed has 45 jobs: 37 open (listed by `GET /jobs`), 2 closed, 2 expired, 2 hidden, 1 draft and 1 owned by a suspended recruiter. You can also register new accounts in the app; the test cases use their own (`@pu.test`, `Valid@123`).

All seed accounts and fixed record IDs are listed in [test/test-data.md](test/test-data.md), and the mobile testIDs in [test/test-ids.md](test/test-ids.md).

These accounts are for local and test environments only. Never put database hosts, users or passwords in this repository.

## 7. Test plan, test cases and results

These files are kept outside the repository, in the team's `sprint/Sprint 4/` folder:

| File | Use |
|---|---|
| `PartUni_Test_Plan_v4.docx` | Scope, environments and procedure for the LAN test with the real API and PostgreSQL. |
| `PartUni_Test_Cases_v5.xlsx` | 167 cases for all 19 use cases, 6–13 each. Deferred features are marked *Not run*. |
| `PartUni_Test_Report.xlsx` | Environments, defects and three embedded screenshots. The Galaxy A15 device evidence is also recorded in `results_A15.csv`. |

Record the result, date, tester and environment (APK, emulator, Expo Go or web, and the backend URL) for each case. For a failed case, describe the defect and add its Jira key if one was created. Known differences between the test cases and the API are listed in [decisions.md](decisions.md) (for example TC-UC12-12 expects 404, the API returns 403).

### Verification of the integrated branch (29 Nov 2026)

The working tree integrating `7b13618` with `origin/trung` at `bb4fb9f` passed:
- Temurin JDK 21.0.13.1: `sh mvnw '-Dpartuni.test.database=embedded' verify` - 169 tests, 0 failures/errors/skips; JAR packaged.
- Node 24.21.0: `npm ci`, `npm run typecheck`, `npx expo-doctor` (20/20) and `npm run export:android`.

`npm ci` still reports three moderate audit findings. Docker mode, smoke tests, APK builds and device tests were not run locally for this integration. Check the Actions run attached to the resulting merge commit for hosted verification.

### Evidence scope and document versions

The versioned test plan v4, cases v5, report and `results_A15.csv` are in the team's [Delivery folder](https://drive.google.com/drive/folders/1uCGsjwo7x3LhQNrXu9svqMGEQ9qQ_4_C). The [Tests folder](https://drive.google.com/drive/folders/10pAi0j3p7bVwlreeMwIvVOPmg_NjQ3oj) also contains unversioned plan/cases files and a separate report. Check the exact file and execution scope when comparing results; do not combine counts from different reports or assume they are identical.

Existing device evidence refers to APK v0.1.0 / commit `281d75a`, not automatically to this branch. Backend tests, Expo Doctor and bundle export do not replace a phone/emulator retest of CV upload (DEF-01). Record the tested SHA/tag, API URL, device and date for each manual run.

Coverage thresholds (80%): `./mvnw verify` fails when lines, branches or methods of the whole backend test run drop below it (JaCoCo `check`), and `npm run test:coverage` fails when lines, statements, branches or functions of the mobile app do (Jest `coverageThreshold`). To run only some mobile tests, use `npx jest <name>` without `--coverage`.

`Verify PartUni` runs backend verification and mobile typecheck/Expo Doctor/export. The separate `PA4 Android APK` workflow can check out tag `v0.1.0` for `preview`; that build does not validate the latest branch. Its push trigger is limited to `trung`, so pushing `thai/pa4-tracking` does not produce a new APK.

## PA5 automated testing

Run these commands from the repository checkout. The PA5 feature inventory is in [features.json](../tests/system/features.json). The system suite exercises HTTP against the real backend and UI against the Expo Web client. APK and Android-specific behavior are outside this execution.

### Unit testing

From the repository root, run `python tests/unit/run_agents.py` using Python 3, Java 21 or later, and the checked-in Maven wrapper. The command runs every `*Test` class with JUnit and Mockito (not the `*IT` integration tests) and groups the results by component, taken from the package folder. JaCoCo writes HTML and XML to `backend/target/site/jacoco-unit/`. Test outcomes are written to `backend/target/surefire-unit/` and `backend/target/unit-agents.json`.

For mobile logic, run `npm ci` in `mobile/`, then run `npm run test:coverage -- --runInBand --json --outputFile=coverage/jest-results.json`. Jest writes coverage to `mobile/coverage/`. Backend `mvnw verify` still runs the existing integration suite in addition to unit tests.

### Testing agent (generates unit tests)

`tests/agents/unit_agent.py` writes, runs and reports unit tests one folder at a time, without manual steps. It needs the Claude Code CLI (`claude`), signed in, on `PATH`.

```powershell
python tests/agents/unit_agent.py cv features/profile --model sonnet
python tests/agents/unit_agent.py --all --model sonnet
```

- Units: 12 backend folders under `com/partuni` and 13 mobile folders under `mobile/src`, listed at the top of the script. A feature folder over about 30 KB of source is split into its subfolders. `mobile/app` (route files), type declarations and mock data are not units.
- Flow per unit: send the folder's sources and the project classes they import to the CLI, save the returned test file, run it (Maven, or Jest followed by `tsc`), and send any error back for at most two repairs.
- Output: `<Folder>GeneratedTest.java` in the unit's test package, `mobile/src/__tests__/generated/<folder>.generated.test.tsx`, and one report per unit in `tests/agents/reports/`.
- A test file that still fails is moved to `tests/agents/reports/failed/`, so the build keeps working, and the command exits with code 1.
- `--all` skips units whose report already says Passed. Name a unit to generate it again.
- The agent writes only its own test files. The CLI is started with no tools, so it cannot read or change the repository itself.
- A passing generated test shows what the code does now, not that the behaviour is right. Comments that start with "Possible defect", "Likely defect" or "DEFECT" mark behaviour to check.
- In the run of 26 Dec 2026 a unit took 1 to 6 minutes.

### System testing and coverage

1. Start a disposable PostgreSQL instance from the repo root.

   ```powershell
   docker run --rm -d --name partuni-pa5-system -e POSTGRES_PASSWORD=partuni -e POSTGRES_USER=partuni -e POSTGRES_DB=partuni -p 127.0.0.1:55432:5432 postgres:16-alpine
   ```

2. In `backend/`, build and start the application with JaCoCo. These commands use PowerShell. On macOS/Linux use `sh mvnw` and export the same variables in the shell.

   ```powershell
   .\mvnw.cmd -B '-Dmaven.test.skip=true' package dependency:copy '-Dartifact=org.jacoco:org.jacoco.agent:0.8.16:jar:runtime' '-DoutputDirectory=target'
   $env:DATABASE_URL='jdbc:postgresql://127.0.0.1:55432/partuni'
   $env:PORT='18080'
   java '-javaagent:target/org.jacoco.agent-0.8.16-runtime.jar=output=tcpserver,address=127.0.0.1,port=16300' -jar target/partuni-backend-0.0.1-SNAPSHOT.jar
   ```

   If the backend stops with `Unable to establish loopback connection` (seen on 25 Dec 2026 with JDK 27 on Windows), add `'-Djdk.net.unixdomain.tmpdir=C:\Users\Public'` before `-javaagent` in the `java` command.

3. After `http://127.0.0.1:18080/health` responds, seed the database from the repository root.

   ```powershell
   docker cp backend/src/main/resources/db/seed.sql partuni-pa5-system:/tmp/seed.sql
   docker exec partuni-pa5-system psql -X -v ON_ERROR_STOP=1 -U partuni -d partuni -f /tmp/seed.sql
   ```

4. In `mobile/`, run `npm ci` once and start Expo Web in a separate terminal.

   ```powershell
   $env:EXPO_PUBLIC_API_URL='http://127.0.0.1:18080'
   $env:EXPO_PUBLIC_USE_MOCKS='false'
   npm run start -- --web --port 18081
   ```

5. In `tests/system/`, run `npm ci`, `npx playwright install chromium`, then `npm test`. To use an installed browser, set `PARTUNI_BROWSER_CHANNEL` to `msedge` or `chrome` before the test run. The HTML report is in `tests/system/playwright-report/`. JSON results and failure traces are in `tests/system/test-results/`.

6. While the backend is still running, export system coverage from `backend/`.

   ```powershell
   .\mvnw.cmd -B jacoco:dump '-Djacoco.port=16300' '-Djacoco.destFile=target/jacoco-system.exec' '-Djacoco.append=false' jacoco:report '-Djacoco.dataFile=target/jacoco-system.exec' '-Djacoco.outputDirectory=target/site/jacoco-system'
   ```

7. Generate the combined report from the root with `python tests/report.py`. Stop the backend and Expo servers after exporting the evidence. Stop the disposable database with `docker stop partuni-pa5-system`.

#### App (mobile) coverage from the system tests

PA5 also asks for coverage of the app under system testing. Set `COVERAGE=1` to instrument `mobile/app` and `mobile/src` with Istanbul; without it, builds and Metro behave as before. Tests, mocks (`src/shared/api/mocks`) and `.d.ts` files are not measured. Steps 1-3 above stay the same.

1. In `mobile/`, start Expo Web with coverage. `--clear` is needed the first time; the instrumented transform cache is separate from the normal one.

   ```powershell
   $env:COVERAGE='1'
   $env:EXPO_PUBLIC_API_URL='http://127.0.0.1:18080'
   $env:EXPO_PUBLIC_USE_MOCKS='false'
   npx expo start --web --port 18081 --clear
   ```

2. In `tests/system/`, run the whole suite with the same variable.

   ```powershell
   $env:COVERAGE='1'
   npm test
   ```

The run prints the totals and writes `tests/system/coverage/`: `index.html`, `coverage-summary.json` and the raw per-page files in `raw/`. Files the app never loaded count as 0%. Android-only code (opening or sharing a PDF, printing a scanned CV) cannot run on Web and stays in the total. Result on 26 December 2026 (241/241 passed): statements 86.68%, branches 82.57%, functions 86.57%, lines 88.33%, saved as `pa/PA5/evidence/istanbul-system-app*`.
