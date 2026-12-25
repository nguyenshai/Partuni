# Rewrite, Steps 0-1: Baseline, Shared Code and Auth

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record a test baseline, remove the Render/Neon configuration, and move shared code and sign-in/register into the new mobile layout.

**Architecture:** Files move in place on branch `rewrite` with `git mv`; the old layout stays readable on `main`. The backend `common/` and `auth/` packages already match the new layout, so they do not move.

**Tech Stack:** Java 21, Spring Boot 3.5, Maven; Expo SDK 58, TypeScript, Jest.

**Spec:** `docs/archive/superpowers/specs/2026-12-17-rewrite-design.md`. Steps 2-6 of the spec get their own plans after this one is done.

## Global Constraints

- No new features and no new dependencies. API (`docs/api.md`), database schema and testIDs (`docs/test/test-ids.md`) stay unchanged.
- Exported names and signatures used by tests stay the same; only import paths change.
- `mobile/app/` holds route declarations only for every screen this plan moves.
- Work on `rewrite`. Commit after each task. Do not push. Stage files by name; never `mobile/.env.example` or `backend/package-lock.json`.
- A task is done only when tests pass and the test count did not drop below the Task 1 baseline.

## Review Focus

1. A 10 MB CV uploaded on a slow connection: it must not be cut off by the shorter timeout (Task 2).
2. A user signed in before the update: still signed in afterwards (Task 4).
3. A release build: contains no fake-data passwords after `mocks/` moves (Task 3).
4. A 401 on a signed-in request: still returns to Sign In after the move (Task 3, existing tests).
5. The VPS is down (502/503/504 or no answer): the message is clear and mentions no "waking up" (Task 2).

---

### Task 1: Baseline and CI

**Files:**
- Create: `docs/archive/superpowers/rewrite-progress.md`
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- Produces: baseline test counts and a "Defects found" list that later tasks append to.

- [ ] **Step 1:** In `mobile/`, run `npm ci` (`node_modules` is stale: `jest` is missing), then `npm run typecheck` and `npm test`. Expected: typecheck prints no error; note the Jest test count.
- [ ] **Step 2:** In `backend/`, with Docker running, run `./mvnw -B verify`. Expected: `BUILD SUCCESS`; note the count. The machine's default Java is 27; if the build fails for that reason, rerun with JDK 21 in `JAVA_HOME`.
- [ ] **Step 3:** If anything fails, stop and report. Do not move code on a failing baseline.
- [ ] **Step 4:** Write the counts, date and commit hash to `rewrite-progress.md`, with an empty "Defects found" table (where, what, severity, status).
- [ ] **Step 5:** In `ci.yml`, job `mobile`, add `- run: npm test` after `npm run typecheck`.
- [ ] **Step 6:** Commit `ci: run mobile tests; record rewrite baseline`.

### Task 2: Remove Render and Neon from code and config

**Files:**
- Modify: `backend/src/main/resources/application-prod.yml`, `backend/README.md`, `mobile/eas.json`, `.github/workflows/pa4-android-apk.yml`, `mobile/src/api/client.ts`, `mobile/app/(recruiter)/jobs/editor.tsx`, `backend/src/main/java/com/partuni/common/storage/DatabaseCVStorage.java`, `backend/src/main/resources/db/seed.sql` (comments only)
- Delete: `backend/Dockerfile` (and `backend/.dockerignore` if present)
- Test: `mobile/src/api/__tests__/timeout.test.ts`

**Interfaces:**
- Produces: in `client.ts`, `TIMEOUT_MS = 30_000` and `UPLOAD_TIMEOUT_MS = 90_000` (used when the body is `FormData`).

- [ ] **Step 1: Write the failing tests** (fake timers, `fetch` and `XMLHttpRequest` stubbed, `EXPO_PUBLIC_API_URL=http://x`):
  - `jsonRequest_noAnswer_abortsAfter30s`: rejects with `status 0`, message `The server took too long to respond. Try again.`
  - `upload_stillRunningAt60s_notAborted` and `upload_noAnswer_abortsAfter90s`.
  - `status503_noBody_message`: `The server is unavailable. Try again.`
- [ ] **Step 2:** Run `npx jest timeout`. Expected: FAIL.
- [ ] **Step 3:** Implement in `client.ts` with the two constants and the two messages above.
- [ ] **Step 4:** `application-prod.yml`: remove `max-lifetime` and both Neon/Render comments; keep `maximum-pool-size: 5`.
- [ ] **Step 5:** `eas.json`: remove `render-preview`. Workflow: push branches `[trung, rewrite]`; options `preview`, `vps-preview`; default and fallback `vps-preview`; APK name `PartUni-vps-preview`.
- [ ] **Step 6:** Delete the Dockerfile, remove the "Docker (optional)" section and the Docker-image wording from `backend/README.md`, and reword the Render/Neon comments. Docker for tests and the local database stays.
- [ ] **Step 7:** Run `npm test`, `npm run typecheck`, `./mvnw -B verify`. Expected: all pass. `git grep -niE "render\.com|onrender|neon" -- backend mobile/src mobile/app mobile/eas.json .github` prints only the `seed.sql` data-origin line, if kept.
- [ ] **Step 8:** Commit `chore: remove Render and Neon configuration`.

### Task 3: Move shared mobile code

**Files:**
- Move: `src/components/*` → `src/shared/components/`; `src/api/client.ts` → `src/shared/api/client.ts`; `src/api/mocks/` → `src/shared/api/mocks/`; `src/lib/{format,validation,useLoad,routes,pdf}.ts` → `src/shared/lib/` (all under `mobile/`)
- Move tests with their code: `mocks.test.ts`, `timeout.test.ts` → `src/shared/api/__tests__/`; `format`, `validation`, `pdf` tests → `src/shared/lib/__tests__/`
- Modify: imports across `mobile/app` and `mobile/src`; `mobile/package.json` (`collectCoverageFrom`)

**Interfaces:**
- Produces: import paths `@/shared/components/*`, `@/shared/api/client`, `@/shared/lib/*`. `client.ts` still loads the fake data with `require("./mocks")`.
- Stays for later steps: the other `src/api/*.ts`, `src/lib/{jobForm,profileForm,contact}.ts`, `src/types/api.ts`.

- [ ] **Step 1:** `git mv` the files above.
- [ ] **Step 2:** Update every import and `jest.mock` path. Set `collectCoverageFrom` to `src/shared/**/*.{ts,tsx}`, `src/features/**/*.ts`, `src/api/**/*.ts`, `src/lib/**/*.ts`, excluding `__tests__`.
- [ ] **Step 3:** Run `npm run typecheck` and `npm test`. Expected: pass, same count as after Task 2, including the 401 tests.
- [ ] **Step 4:** Run `npm run export:android`, then `grep -ra "PartUniStudent!2026" dist`. Expected: no output.
- [ ] **Step 5:** Commit `refactor(mobile): move shared code to src/shared`.

### Task 4: Auth feature

**Files:**
- Move: `src/api/auth.ts` → `src/features/auth/api.ts`; `src/context/AuthContext.tsx` → `src/features/auth/context/AuthContext.tsx`; `src/lib/session.ts` → `src/features/auth/session.ts`; `session.test.ts` → `src/features/auth/__tests__/`
- Create: `src/features/auth/{types.ts,validation.ts}`, `hooks/{useSignInForm,useRegisterForm}.ts`, `screens/{SignInScreen,RegisterScreen}.tsx`, `__tests__/validation.test.ts`
- Modify: `app/(auth)/sign-in.tsx`, `app/(auth)/register.tsx`, `src/types/api.ts`, imports of `AuthContext` and `session`

**Interfaces:**
- `types.ts`: `RegisterRequest`, `LoginRequest`, `LoginResponse` (moved out of `src/types/api.ts`; `Role` stays there).
- `validation.ts`: `signInProblems(email: string, password: string): Record<string, string>`; `registerProblems(input: { fullName: string; email: string; password: string; role: Role | null }): Record<string, string>`.
- Hooks return the screen's values, setters, `errors`, `message`, `submitting`, `submit()`; `useRegisterForm` also `emailTaken`.
- `AuthContext.tsx` lives in the auth feature, not in `shared/`, so shared code never imports a feature.

- [ ] **Step 1: Write the failing tests:**
  - `signInProblems("", "")` equals `{ email: "Email is required", password: "Password is required" }`.
  - `signInProblems("abc", "x")` equals `{ email: "Invalid email" }`.
  - `registerProblems({ fullName: " ", email: "a@b.co", password: "12345678", role: null })` equals `{ fullName: "Full name is required", role: "Choose Student or Recruiter" }`.
  - In `session.test.ts`: a value stored under `partuni.session` loads unchanged, for `STUDENT`.
- [ ] **Step 2:** Run `npx jest features/auth`. Expected: FAIL.
- [ ] **Step 3:** Implement `validation.ts` (password rule from `passwordProblem`), move files, split each screen into hook and screen with the same JSX, texts and testIDs. Each route file becomes a single re-export of its screen's default export.
- [ ] **Step 4:** Run `npm run typecheck` and `npm test`. Expected: pass.
- [ ] **Step 5:** Commit `refactor(mobile): auth feature folder`.

### Task 5: Check by hand and explain

**Files:**
- Create: `docs/giai-thich/01-phan-chung-va-dang-nhap.md`
- Modify: `docs/archive/superpowers/rewrite-progress.md`

- [ ] **Step 1:** Start the local backend (`docs/TEST.md`) and `npx expo start -c`. On a phone or emulator: register, sign in, wrong password, register an existing email, restart the app (still signed in), sign out. Record pass or fail. If no device is available, say so; do not mark it passed.
- [ ] **Step 2:** Write the explanation in Vietnamese, at most one page: how a sign-in travels from the screen to the database and back, naming the files; how the token is stored and checked.
- [ ] **Step 3:** Record final counts and any defects in `rewrite-progress.md`.
- [ ] **Step 4:** Commit `docs: explain shared code and auth`.
