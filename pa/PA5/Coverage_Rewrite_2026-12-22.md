# Code coverage on the `rewrite` branch (22 Dec 2026)

Measured after porting Nguyễn Sơn Hải's PA5 automated tests (commit `63ede99`) to the `rewrite` package layout and adding unit tests for the largest untested services. This file does not replace `Automated_Testing_Report.md`, whose figures were measured on `main` at `55d2272`.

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

## Still not unit-tested

- `JobSpecifications` (search query building, 56 lines) and `SecurityConfig` (37 lines) are only covered by integration tests.
- Controllers have no unit tests; integration tests cover them.
- Mobile screens (`*.tsx`) have no automated UI tests. Android flows still need device checks.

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
