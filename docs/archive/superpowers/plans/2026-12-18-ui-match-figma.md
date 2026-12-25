# Plan: make the mobile UI match the Figma design (V1, Classic blue)

Source: Figma file `PartUni` (pages 02 Foundations, 03 Authentication, 04 Student, 05 Recruiter, 00 Prototype section 05 Admin), reviewed 2026-12-18.
Scope: **V1 style only** (decision D3). The V2 green variant is out of scope.
Status: **steps 0 to 8 and 10 done on 2026-12-20** (Schedule filter not built). Step 9 waits for approval. Confidence on the gap list is medium: it comes from screenshots, not from a frame-by-frame inspection. Step 0 closes that gap.

## Known gaps (code today vs Figma)

| # | Gap | Evidence |
|---|---|---|
| G1 | Student and recruiter use a header-only `Stack`. Figma has a **bottom tab bar** (student: Explore, Applications, Profile; recruiter: Jobs, Applicants). | `mobile/app/(student)/_layout.tsx`, `(recruiter)/_layout.tsx` |
| G2 | No shared design tokens. `tailwind.config.js` has an empty `theme.extend`, so colours, radii and fonts are repeated in each component. | `mobile/tailwind.config.js` |
| G3 | Screens listed in Figma with no screen in code: CV Scanner (UC05), Company verification and Request verification (UC19), Job moderation: hide and restore (UC18), Filter applications by status as a sheet, Draft saved and Close posting dialogs. | Figma pages 04, 05, 00 |
| G4 | Job Filters in Figma include Schedule; the code filters only city, salary and skills. | `features/jobs/screens/JobsListScreen.tsx`, backend `JobSearchCriteria` |
| G5 | "AI recommendations" screens exist in Figma but are a future idea (D2). | Figma 04 / 11 |

## Decisions needed from Trung before Step 2

| Decision | Option A (recommended) | Option B | Option C |
|---|---|---|---|
| How to add the bottom tab bar | Expo Router `Tabs` per role, with detail screens pushed on top | Keep `Stack` and draw a custom bar component | Leave header navigation as is |
| Backend-dependent screens (UC05 scan, UC18, UC19, Schedule filter) | Phase them last, after the visual match, because they need new endpoints | Build them together with the visual work | Skip: show only if the team wants P2 |
| AI recommendations | Do not build (D2) | Build a static placeholder | |

## Task table

| Step | Task | Files (change or create) | Done when | Effort |
|---|---|---|---|---|
| 0 | Extract tokens and measurements from Figma Foundations and Components (colours, font sizes, radii, spacing, button and chip styles). Write them down in `docs/ui-design.md`. | `docs/ui-design.md` | Token table matches Figma | S |
| 1 | Put the tokens into Tailwind (`theme.extend.colors`, radii, fonts). | `mobile/tailwind.config.js` | Config builds, typecheck passes | S |
| 2 | Align shared components with Figma: Button (primary, secondary), TextField (error state), Choice and chips, StateBadge, Screen padding, History. | `shared/components/Button.tsx`, `TextField.tsx`, `Choice.tsx`, `StateBadge.tsx`, `Screen.tsx`, `History.tsx` | Components render like Figma Components page; existing tests still pass | M |
| 3 | Bottom tab navigation (after the decision above). Student: Explore, Applications, Profile. Recruiter: Jobs, Applicants. | `app/(student)/_layout.tsx`, `app/(recruiter)/_layout.tsx`, new route folders if Option A needs groups | Tabs visible, back behaviour correct, deep links still work | M |
| 4 | Authentication screens: logo, "I am joining as" role cards, password eye toggle, inline validation error. | `features/auth/screens/SignInScreen.tsx`, `RegisterScreen.tsx`, `hooks/useRegisterForm.ts` | Match Figma frames 01 to 03 and the validation state | S |
| 5 | Student screens: Explore Jobs, Job Details, Apply, Review, Application received, My Applications and empty states, My Profile and Edit Profile, CV and Portfolio. | `features/jobs/screens/*`, `features/applications/screens/*`, `features/profile/screens/ProfileScreen.tsx`, `features/cvs/screens/CvListScreen.tsx` | Each screen compared side by side with its Figma frame | L |
| 6 | Recruiter screens: My Job Listings, Create and Edit Job, Company Profile, Job Applicants, Applicant Details, Choose status, Confirm acceptance and rejection, Close posting dialog. | `features/postings/**`, `features/company/screens/*`, `features/applicants/screens/*` | Same side-by-side check | L |
| 7 | Admin screens: Administration with Users and Jobs tabs, Suspend and Reactivate sheets. | `features/admin/screens/*`, `app/(admin)/_layout.tsx` | Same side-by-side check | M |
| 8 | Filters: add a filter sheet that looks like Figma; add the Schedule filter only if the team approves (needs backend change). | `JobsListScreen.tsx`, `features/jobs/api.ts`, backend `JobSearchCriteria`, `JobSpecifications`, tests | Filter sheet matches; backend tests cover Schedule if added | M |
| 9 | P2 screens needing new backend work: UC18 hide and restore, UC19 verification, UC05 Scan CV. One sub-plan each. | `admin/*` (backend and mobile), `features/cvs/*` | Separate plans approved first | XL |
| 10 | Verify: `npm run typecheck`, `npm test`, Android bundle, manual run on the emulator with `docs/test/mobile-sprint5-manual-checks.md`. Update `docs/ui-design.md` and `docs/mobile-design.md`. | docs | All pass; manual check recorded | M |

Order: 0 → 1 → 2 → 3 → 4, then 5, 6 and 7 in any order (each screen is its own commit), then 8, 10. Step 9 only after the decision table is answered.

## Risks

- No device or emulator was connected in the last runs (`docs/superpowers/rewrite-progress.md`), so visual checks need the Android emulator to be set up first.
- Figma is view-only for this account, so exact values must be read in Dev Mode or from exported frames; Step 0 may need access to Dev Mode.
- Changing navigation (Step 3) can break existing route links in `shared/lib/routes.ts` and the tests that use them.
