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
| `docs/test/mobile-sprint5-manual-checks.md` | **not run**: no device connected |

### Manual checks still to do
- [ ] `docs/test/mobile-sprint5-manual-checks.md` on a phone or emulator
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
- [ ] Step 6: old setup still described in `docs/mobile-design.md`, `repository-structure.md`, `decisions.md`, `api.md`, `Repo_and_Release_Links.txt`, `deployment-vps.md`.
- [x] Spec §6 lists `context` under `shared/`; `AuthContext` is in `features/auth/`.

### Deferred from the folder-move review (cosmetic)
- [x] `shared/types/api.ts` starts with two header comments.
- [x] One comment in `ApplyScreen.tsx` is indented wrongly.
- [x] `Filter`, `RoleFilter`, `StateFilter` are imported without `type` in three list screens.
