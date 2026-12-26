# Code coverage on the `rewrite` branch (22 Dec 2026)

Measured after porting Nguyễn Sơn Hải's PA5 automated tests (commit `63ede99`) to the `rewrite` package layout and adding unit tests for the largest untested services. This file does not replace `pa/PA5/Automated_Testing_Report.md`, whose figures were measured on `main` at `55d2272`.

## Update 26 Dec 2026

The current figures, with the unit testing agent's tests and the version-check fix. They are the ones in `pa/PA5/Automated_Testing_Report.md`.

| Execution | Tests passed | Lines | Branches | Methods |
| --- | --- | --- | --- | --- |
| Backend unit tests only (`*Test`) | 837/837 | **99.26%** (1481/1492) | 99.49% (584/587) | 98.65% (512/519) |
| Mobile unit tests | 1190/1190 | **99.66%** (1779/1785) | 96.78% (1592/1645) | 99.27% (544/548) |
| Backend during system tests | 179/179 | **95.84%** (1430/1492) | 86.54% (508/587) | 93.26% (484/519) |

`mvnw verify` (unit and integration tests together) was not measured again on this date.

## Update 25 Dec 2026

Newer figures than the table under "Results". Measured on the working tree of `rewrite` with JDK 27.

| Execution | Lines | Branches | Methods |
| --- | --- | --- | --- |
| Backend unit tests only (`*Test`) | **88.58%** (1319/1489) | 81.83% (482/589) | 86.51% (449/519) |
| Backend all tests (`mvnw verify`) | **98.79%** (1471/1489) | 92.53% (545/589) | 97.50% (506/519) |
| Mobile, every file in `src/shared`, `src/features` and `app` | **98.65%** (1761/1785) | 87.59% (1441/1645) | 97.44% (534/548) |

- Mobile: 362 tests passed (46 suites), statements 96.93%. Backend: 390 tests in `mvnw verify`, no failures. `collectCoverageFrom` now also counts screens (`.tsx`) and `app/`.
- Mobile screen tests replace the hook or API with fake data. They check what a screen shows and which function a press calls; they do not replace checks on a device (camera, file picker, keyboard).
- Added backend unit tests: `ControllerDelegationTest`, `ProfileValidationTest`.
- On Windows with JDK 27, set `JAVA_TOOL_OPTIONS=-Djdk.net.unixdomain.tmpdir=C:\Users\Public` before Maven (see `docs/TEST.md`).

## Results

| Execution | Lines | Branches | Methods | Threshold 80% (lines) |
| --- | --- | --- | --- | --- |
| Backend unit tests only (`*Test`) | **80.59%** (1204/1494) | 77.76% (458/589) | 74.37% (386/519) | Met |
| Backend all tests, unit and integration (`*Test` and `*IT`) | **98.46%** (1471/1494) | 90.66% (534/589) | 97.30% (505/519) | Met |
| Mobile, `src/shared/api` and `src/shared/lib` | **83.20%** (406/488) | n/a | n/a | Met |
| Mobile, every file counted by `collectCoverageFrom` | 39.89% (590/1479) | 49.95% | 43.86% | Not met |

- Backend unit tests before this work: 41.50% lines (620/1494), measured on `rewrite` after the port. Hải measured 50.14% on `main`.
- Backend tests: 379 run, 0 failures, 0 errors, 0 skipped. Mobile tests: 166 passed (20 suites).
- Playwright (`tests/system`): API project 81/81 and Chromium project 10/10 passed against a local backend and the Expo web build. Code coverage of the running backend during the Playwright run was not re-measured.
- Mobile scope: Hải's report counted only `src/api` and `src/lib`; those folders are now `src/shared/api` and `src/shared/lib`. The wider figure includes `src/features/**/*.ts` (screens' API wrappers and form logic), which have few unit tests. It is shown so the gap is visible, not hidden.

## Unit tests added for the 80% target (backend)

| Test class | Covers |
| --- | --- |
| `VerificationServiceTest` (15) | Company verification request, rename, admin decision, stale version (UC11 A2/A3, UC19) |
| `ApplicationServiceTest` (10) | Apply, duplicate, closed job, profile checks, list and detail (UC09, UC10) |
| `AdminJobServiceTest` (8) | Hide and restore job postings (UC18) |
| `AdminUserServiceTest` (7) | Suspend and reactivate accounts (UC17) |
| `CVLibraryServiceTest` (10) | Upload, rename, remove, download CVs (UC04) |
| `GlobalExceptionHandlerTest` (9) | Error body `{message, fields?}` for each mapped failure |
| `ApplicationViewsTest` (7) | Snapshots, history and CV file shown to both sides |
| `JwtAuthFilterTest` (3) | Bearer token, suspended and deleted accounts |
| `RecruiterApplicationServiceTest` (7) | View and decide applications (UC14, UC15) |
| `AuthRegistrationLoginTest` (7) | Register and sign in (UC01, UC02) |
| `JobAccessTest` (6) | Open, closed, expired, hidden and unavailable jobs |
| `PageParamsTest` (4), `JobModerationReasonsTest` (2) | Paging parameters; hide reason for recruiters |

Ported from Hải's tests: `RecruiterJobServiceTest` (4) and `StudentJobServiceTest` (4) replace `JobServiceTest`, because `JobService` became two services.

System tests were run again on 25 Dec 2026 after adding the last scenarios: 161/161 passed (118 API, 43 Chromium). Backend coverage during that run: lines 92.48% (1377/1489), branches 73.85% (435/589, below 80%), methods 92.29% (479/519). Closing a posting and deleting a draft are tested through the API only: their confirmation uses `Alert.alert`, which does nothing on Expo Web. These replace the Playwright figures above; the full tables are in `pa/PA5/Automated_Testing_Report.md`.

## Hard to test, to be done later (25 Dec 2026)

| Part | Why it is hard | Covered today by | What to do later |
| --- | --- | --- | --- |
| Camera scan (UC05-01, 02, 04, 05) | Needs a real camera and the permission dialog | Web system tests with a fake picture; Jest with a mocked camera | Run by hand on an Android phone |
| File picker, opening a PDF, mail and phone apps (UC04, UC10, UC14, UC16) | Depends on other apps on the device | Jest with the device libraries mocked | Run by hand on a phone, including the earlier "cannot open CV" defect (B005) |
| On-screen keyboard over bottom sheets | Layout only shows on a device | Jest with mocked keyboard events | Check by eye on a phone |
| Saving while offline (UC18-06, UC19-07) | The web test fakes the network loss | System tests | Repeat in airplane mode on a phone |
| `JobSpecifications`, `SecurityConfig` | A unit test would have to mock much of Spring and JPA | Integration tests | Keep them as integration tests |
| Fake-data mode `mobile/src/shared/api/mocks` (16 lines) | Not part of the release app | Partly by Jest | Leave as is |

## How to reproduce

```bash
cd backend
mvn -q test -Dtest='*Test'                                   # unit tests only
mvn -q jacoco:report -Djacoco.dataFile=target/jacoco-verification.exec
# report: backend/target/site/jacoco/jacoco.csv
mvn -q test                                                  # unit and integration tests
cd ../mobile && npx jest --coverage                          # mobile
```

Evidence: [jacoco-unit-rewrite.csv](evidence/jacoco-unit-rewrite.csv), [jacoco-full-rewrite.csv](evidence/jacoco-full-rewrite.csv), [jest-coverage-rewrite.json](evidence/jest-coverage-rewrite.json).
