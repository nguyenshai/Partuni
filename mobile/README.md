# PartUni Mobile

Android app built with TypeScript, React Native, Expo (SDK 58), Expo Router and NativeWind 4 (Tailwind CSS 3.4). The minimum is Android 10 (API 29), and the app is delivered as an APK. See [docs/mobile-design.md](../docs/mobile-design.md) and [docs/ui-design.md](../docs/ui-design.md). The UI style is Option 1 Classic (blue).

> **Status (Sprint 5):** UC01, UC02, UC03, UC04 (list, upload, remove), UC06–UC16 and UC17 (admin user list, suspend, reactivate) are implemented against API contract v1.2 ([docs/api.md](../docs/api.md)). `npm test` (Jest) and `npm run typecheck` pass, `npx expo export --platform android` builds the bundle, and `npx expo-doctor` reports one patch-version mismatch (`expo`, `expo-router`; fix with `npx expo install --check`). The screens are not yet checked on a device or against a real backend; the manual checks are listed in [docs/test/mobile-sprint5-manual-checks.md](../docs/test/mobile-sprint5-manual-checks.md).

## Setup and commands
```bash
npm install
cp .env.example .env               # then set EXPO_PUBLIC_API_URL
npx expo start                     # dev server (press "a" for an Android emulator)
npm run typecheck                  # npx tsc --noEmit
npm test                           # Jest unit tests (npm run test:coverage for coverage)
npx expo-doctor                    # dependency and config checks
npx expo export --platform android # checks that the Android bundle builds (writes dist/, gitignored)
eas build -p android --profile preview   # APK for the release (needs `eas login`)
```

Add packages with `npx expo install <package>` so the versions match the SDK.

## Environment variables
| Variable | Where | Purpose |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | `.env` for development, `eas.json` (`preview`) for the APK | Backend base URL. Android emulator + local backend: `http://10.0.2.2:8080`. Hosted backend: `https://partuni.werfish.site` (EAS profile `vps-preview`). `v0.1.0` used the test laptop at `http://192.168.1.10:8080`. |
| `EXPO_PUBLIC_USE_MOCKS` | `.env` for development, `eas.json` | `true` turns on the fake-data mode for development: the v1.2 endpoints and login are answered from the sample data in `src/shared/api/mocks/` (kept in memory, reset on restart), and every other path still goes to the real backend. `false` (default, and the value in `eas.json`) always uses the real backend. |

`EXPO_PUBLIC_*` values are inlined when the bundle is built, so restart `npx expo start` (or rebuild) after changing them.

Note: the Android release build blocks plain `http://` traffic by default. `app.json` sets `usesCleartextTraffic: true` so the `v0.1.0` APK can reach the laptop backend over `http://`. The phone must be on the same Wi-Fi as the laptop, the laptop's IP must still be `192.168.1.10`, and Windows Firewall must allow inbound TCP 8080. Remove the flag once no build uses the laptop backend over `http://`.

## Behaviour notes
- A request is given up after 30 s (90 s for a CV upload) and shows "The server took too long to respond". A 502, 503 or 504 without a message shows "The server is unavailable"; no connection shows "Cannot reach the server".
- Error bodies `{message, fields?}` are shown as is: `message` in a red banner, `fields[name]` under the matching input. A failed load shows the message with **Retry**, never an empty list.
- Any 401 on a signed-in request clears the session and returns to Sign In.
- The session (`token`, `role`, `userId`) is stored with `expo-secure-store`. Sign out deletes it.
- Times are shown in Vietnam time (UTC+07:00). A deadline is typed as `YYYY-MM-DD` and sent as `YYYY-MM-DDT16:59:00Z` (23:59 in Vietnam).
- Skills are typed comma-separated; they are trimmed and de-duplicated ignoring case.
- Company phone (optional): spaces, dots, dashes and parentheses are removed, then it must match `^(0|\+84)[0-9]{9}$`.

## Routes (`app/`, Expo Router)
| Route | UC | Screen |
|---|---|---|
| `_layout.tsx` | – | Root: `AuthProvider` and the route groups (`RootNavigator` role) |
| `index.tsx` | – | Redirects by role: student → `(student)/jobs`, recruiter → `(recruiter)/jobs`, signed out → `(auth)/sign-in` |
| `(auth)/sign-in.tsx` | UC02 | Log in; shows the server message for 400/401/403 |
| `(auth)/register.tsx` | UC01 | Full name, email, password, role; 400 field errors, 409 email in use |
| `(student)/jobs/index.tsx` | UC06, UC07 | Keyword search with city, salary min/max (VND/month) and skills filters |
| `(student)/jobs/[id]/index.tsx` | UC08 | Job details. Apply only if `acceptingApplications && !myApplicationId`; otherwise a link to the existing application or the reason Apply is disabled |
| `(student)/jobs/[id]/apply.tsx` | UC09 | Choose one CV, cover note ≤ 1000, review, confirm. 201 and 200 are both success; 409/400/404 shown |
| `(student)/applications/index.tsx` | UC10 | My applications, newest first, with a status filter and an empty state |
| `(student)/applications/[id].tsx` | UC09, UC10 | Application detail: submitted snapshot, status history, open the submitted CV; shows the Pending confirmation after applying |
| `(student)/profile.tsx` | UC03 | Edit the student profile and portfolio links; asks before discarding changes |
| `(student)/cvs.tsx` | UC04 | List CVs, upload a PDF ≤ 10 MB (`expo-document-picker`), remove with confirmation |
| `(recruiter)/jobs/index.tsx` | UC12 | Own postings with state, expired flag and application count |
| `(recruiter)/jobs/editor.tsx` | UC12 | New/edit posting. Draft: save, publish, delete. Published: save changes, close. Closed: save changes, reopen with a new deadline |
| `(recruiter)/company.tsx` | UC11 | View and save the company profile (`complete` badge) |
| `(recruiter)/applicants/index.tsx` | UC13 | Applicants of one posting with a status filter |
| `(recruiter)/applicants/[id].tsx` | UC14, UC15, UC16 | Applicant review (snapshot, CV, history), Accept or Reject with an optional message, email or call the applicant |
| `(admin)/_layout.tsx` | – | Admin group: role guard and header |
| `(admin)/users/index.tsx` | UC17 | User list with search, role and state filters |
| `(admin)/users/[id].tsx` | UC17 | User detail with state history; suspend (reason) or reactivate. Own account cannot be suspended |

Each group layout guards its role: signed-out users go to Sign In, and a user of the other role is sent to their own home. Both groups have a `jobs` folder, so links always include the group, e.g. `/(student)/jobs`.

## Source (`src/`)
The code is moving to one folder per feature ([rewrite design](../docs/superpowers/specs/2026-12-17-rewrite-design.md)). Sign-in and register have moved; the other features have not yet.

| Folder | Contents |
|---|---|
| `shared/api/client.ts` | `request`/`requestWithStatus`: base URL, bearer token, JSON or `FormData` (no manual multipart Content-Type), 30 s timeout (90 s for `FormData`), throws `ApiError {status, message, fields}`, 401 → sign-out |
| `shared/api/mocks/` | Fake-data mode (`EXPO_PUBLIC_USE_MOCKS=true`): `fixtures.ts` (seed-based sample data) and `index.ts` (`mockRequest`) |
| `shared/components/` | `Button`, `TextField` (shows its field error), `ErrorBanner` (message + Retry) / `SuccessBanner`, `Screen` / `Loading` / `Card` / `InfoRow`, `StateBadge`, `Choice` (pill selector), `HeaderButton`, `History` (status history list) |
| `shared/lib/` | `format.ts` (UTC → UTC+07:00, deadline conversion, labels), `validation.ts` (email, password, phone, date, salary, skills), `useLoad.ts` (load on focus with error and retry), `routes.ts` (role homes, header style), `pdf.ts` (`openPdf`: download a PDF with `expo-file-system/legacy` and open it with `expo-sharing`) |
| `features/auth/` | `screens/`, `hooks/`, `context/AuthContext.tsx` (session state, sign-in, sign-out, start-up restore), `session.ts` (secure store), `api.ts`, `types.ts`, `validation.ts`, `components/SignOutButton.tsx` |
| `api/` | Not moved yet, one function per endpoint: `jobs.ts`, `cvs.ts`, `applications.ts`, `company.ts`, `recruiterJobs.ts`, `profile.ts`, `recruiterApplications.ts`, `admin.ts` |
| `lib/` | Not moved yet: `jobForm.ts` (job editor form logic), `profileForm.ts` (profile form logic), `contact.ts` (email and phone links) |
| `types/api.ts` | Payload types and enums mirroring [docs/api.md](../docs/api.md) and the backend DTOs (auth requests are in `features/auth/types.ts`) |

Tests are in `__tests__/` folders next to the code and run with `npm test`.

Config files: `app.json` (package `com.partuni.app`, `expo-build-properties` with `minSdkVersion` 29), `eas.json`, `babel.config.js`, `metro.config.js`, `tailwind.config.js`, `global.css`, `nativewind-env.d.ts`.

## Not included
- CV rename, day and time-slot filters, paging.
- UC05 camera CV scan, UC18, UC19 and AI matching.
