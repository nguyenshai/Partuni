# Finish the rewrite (steps 2-6) Implementation Plan

> Executed with superpowers:executing-plans (Native), on branch `rewrite`.

**Goal:** fix the recorded defects feature by feature, then make the docs match the code.
**Spec:** docs/archive/superpowers/specs/2026-12-17-rewrite-design.md

## Global Constraints
- No new features or dependencies. API paths, status codes, JSON shapes, DB schema and testIDs stay.
- Each fix has a test that failed first. Test counts never drop (mobile 98, backend 203).
- One commit per task, no push. Never stage `mobile/.env.example` or `backend/package-lock.json`.
- Live checks on a phone are skipped on Trung's instruction (2026-12-17); recorded as not run.

## Review Focus
1. A list returns different rows, order or values after the query batching.
2. An application or profile snapshot changes shape when portfolio links move to `ProfileService`.
3. A slow but progressing upload is aborted, or a stalled one never is.
4. A 401 during a real request no longer signs out.
5. A doc states something the code does not do.

## Tasks
1. **Company and postings.** `ArchitectureTest` (source scan): `job/` holds no SQL on `application`; `student/` and `recruiter/` do not import each other. Then `job/domain/JobApplications` (interface: `findApplicationId`, `countByJob`) implemented in `application/domain`. Explanation `docs/giai-thich/03-cong-ty-va-tin.md`.
2. **Profile and CV.** Architecture rule: only `profile/` touches `portfolio_link`; `ProfileService.portfolioLinks(studentId)` serves the snapshot. Upload timeout counts silence, not total time. Opening a CV on 502/503/504 says the server is unavailable. Explanation `04-ho-so-va-cv.md`.
3. **Applications.** `ListQueryCountIT`: both application lists use the same number of statements for 1 and 4 rows. Batch the lookups. Explanation `05-ung-tuyen-va-duyet.md`.
4. **Shared leftovers and admin.** Test that a 401 on a signed-in request signs out; clearer "cannot reach" message; the three cosmetic review findings; explanation `06-quan-tri.md` (admin list reads profile and company tables on purpose).
5. **Docs.** Render and Neon only in `docs/decisions.md`; old paths and class names updated; class diagrams marked as out of date.
