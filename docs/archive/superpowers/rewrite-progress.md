# Rewrite progress

## Test baseline (2026-12-17, commit 7f654b9)
| Suite | Result |
|---|---|
| Mobile `npm run typecheck` | no errors |
| Mobile `npm test` | 88 passed, 9 suites |
| Backend `./mvnw -B verify` | 203 passed, 0 failures |

## Defects found
| Where | What | Severity | Status |
|---|---|---|---|
| backend `job/JobService.java` | One service serves recruiters and students | Low (structure) | Fixed by the folder move |
| backend `application/{student,recruiter}/*Service.java` | Lists query the database once or more per row | Medium (slow with many rows) | Fixed: batched lookups, guarded by `ListQueryCountIT` |
| backend `job/domain/JobRepository.java` | Read the `application` table with its own SQL | Low (structure) | Fixed: `JobApplications` interface |
| backend `application/student/ApplicationService.java` | Reads `portfolio_link` with its own SQL | Low (structure) | Fixed: `ProfileService.portfolioLinks` |
| mobile `(recruiter)/jobs/editor.tsx` | Loading, actions and layout in one file of about 400 lines | Low (structure) | Fixed by the folder move |

## Steps 0-1 result (2026-12-17)
| Suite | Result |
|---|---|
| Mobile typecheck | no errors |
| Mobile `npm test` | 96 passed, 11 suites (baseline 88) |
| Backend `./mvnw -B verify` | 203 passed (baseline 203) |
| Android bundle | builds; no fake-data password in it |
| Check on a phone or emulator | **not run**: no device connected |

## Folder move result (2026-12-17)
| Suite | Result |
|---|---|
| Mobile typecheck | no errors |
| Mobile `npm test` | 98 passed, 12 suites |
| Backend `./mvnw -B verify` | 203 passed (baseline 203) |
| Endpoint mappings | identical to before the move |
| Android bundle | builds; no fake-data password in it |
| `docs/archive/test/mobile-sprint5-manual-checks.md` | **not run**: no device connected |

### Manual checks still to do
- [ ] `docs/archive/test/mobile-sprint5-manual-checks.md` on a phone or emulator
- [ ] Register a new account
- [ ] Sign in, then sign in with a wrong password
- [ ] Register with an email that already exists
- [ ] Close and reopen the app: still signed in
- [ ] Sign out

### Deferred from the steps 0-1 review
- [x] (fixed: limit is now 90 s of silence) CV upload limit was 90 s in total, not idle time: a 10 MB file needs about 0.9 Mbit/s.
- [x] No test for "401 on a real signed-in request signs out".
- [x] No answer from the server can read "Check your internet connection" although the server is down.
- [x] Opening a CV while the server is down shows "Could not open the CV (502)".
- [x] Step 6: old setup removed from the docs; Render and Neon remain only in `decisions.md`.
- [x] Spec §6 lists `context` under `shared/`; `AuthContext` is in `features/auth/`.

### Deferred from the folder-move review (cosmetic)
- [x] `shared/types/api.ts` starts with two header comments.
- [x] One comment in `ApplyScreen.tsx` is indented wrongly.
- [x] `Filter`, `RoleFilter`, `StateFilter` are imported without `type` in three list screens.

## Steps 2-6 result (2026-12-17)
| Suite | Result |
|---|---|
| Mobile typecheck | no errors |
| Mobile `npm test` | 104 passed, 13 suites |
| Backend `./mvnw -B verify` | 208 passed |
| Android bundle | builds; no fake-data password in it |
| Check on a phone or emulator | **skipped** on Trung's instruction |

The class and layout figures in `docs/images/` were not redrawn.

### Deferred from the steps 2-6 review
- [ ] `ApplicationService.listOwn` would answer 500 instead of 404 if an application's job were missing (cannot happen today).
- [ ] The snapshot test does not lock the key names or the order of portfolio links.
- [ ] `ListQueryCountIT` does not count `JdbcTemplate` queries.
- [ ] `ArchitectureTest` is a text search: it misses `join application` and fully qualified names.
- [ ] A late upload progress event could restart the timer after the request has ended (harmless).
