# PartUni Mobile

Android app built with TypeScript, React Native, Expo (SDK 58), Expo Router and NativeWind 4 (Tailwind CSS 3.4). The minimum is Android 10 (API 29), and the app is delivered as an APK. See [docs/mobile-design.md](../docs/mobile-design.md) and [docs/ui-design.md](../docs/ui-design.md). The UI style is Option 1 Classic (blue).

> **Status (v0.1.0, 26/11/2026):** UC01, UC02, UC04 (list, upload, remove), UC06–UC09, UC11 (minimal) and UC12 are implemented against the real backend ([docs/api.md](../docs/api.md)). There is no mock mode. Verified with `npx tsc --noEmit` (0 errors), `npx expo-doctor` (20/20 checks passed) and `npx expo export --platform android` (bundle builds). Not yet tested on a device or emulator.

## Setup and commands
```bash
npm install
cp .env.example .env               # then set EXPO_PUBLIC_API_URL
npx expo start                     # dev server (press "a" for an Android emulator)
npm run typecheck                  # npx tsc --noEmit
npx expo-doctor                    # dependency and config checks
npx expo export --platform android # checks that the Android bundle builds (writes dist/, gitignored)
eas build -p android --profile preview   # APK for the release (needs `eas login`)
```

Add packages with `npx expo install <package>` so the versions match the SDK.

## Environment variables
| Variable | Where | Purpose |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | `.env` for development, `eas.json` (`preview`) for the APK | Backend base URL. Android emulator + local backend: `http://10.0.2.2:8080`. Release: `v0.1.0` uses the test laptop's backend on the local Wi-Fi, `http://192.168.1.10:8080`, because Render is not deployed yet. Switch to `https://<service-name>.onrender.com` once it is. |
| `EXPO_PUBLIC_USE_MOCK` | `eas.json` | Always `"false"`. Mock mode is not implemented in v0.1.0. |

`EXPO_PUBLIC_*` values are inlined when the bundle is built, so restart `npx expo start` (or rebuild) after changing them.

Note: the Android release build blocks plain `http://` traffic by default. `app.json` sets `usesCleartextTraffic: true` so the `v0.1.0` APK can reach the laptop backend over `http://`. The phone must be on the same Wi-Fi as the laptop, the laptop's IP must still be `192.168.1.10`, and Windows Firewall must allow inbound TCP 8080. Remove the flag when the APK switches to the HTTPS Render URL.

## Behaviour notes
- Every request has a 90 s timeout (Render free tier cold start). A timeout shows "Server is waking up, try again"; no connection shows "Cannot reach the server".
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
| `(student)/applications/[id].tsx` | UC09 | Confirmation of the submitted application (Pending) |
| `(student)/cvs.tsx` | UC04 | List CVs, upload a PDF ≤ 10 MB (`expo-document-picker`), remove with confirmation |
| `(recruiter)/jobs/index.tsx` | UC12 | Own postings with state, expired flag and application count |
| `(recruiter)/jobs/editor.tsx` | UC12 | New/edit posting. Draft: save, publish, delete. Published: save changes, close. Closed: save changes, reopen with a new deadline |
| `(recruiter)/company.tsx` | UC11 | View and save the company profile (`complete` badge) |
| `(admin)/` | – | P2 placeholder (README only) |

Each group layout guards its role: signed-out users go to Sign In, and a user of the other role is sent to their own home. Both groups have a `jobs` folder, so links always include the group, e.g. `/(student)/jobs`.

## Source (`src/`)
| Folder | Contents |
|---|---|
| `api/client.ts` | `request`/`requestWithStatus`: base URL, bearer token, JSON or `FormData` (no manual multipart Content-Type), 90 s timeout, throws `ApiError {status, message, fields}`, 401 → sign-out |
| `api/` | One function per endpoint: `auth.ts`, `jobs.ts`, `cvs.ts`, `applications.ts`, `company.ts`, `recruiterJobs.ts` |
| `context/AuthContext.tsx` | Session state, sign-in, sign-out, start-up restore |
| `lib/` | `session.ts` (secure store), `format.ts` (UTC → UTC+07:00, deadline conversion, labels), `validation.ts` (email, password, phone, date, salary, skills), `useLoad.ts` (load on focus with error and retry), `routes.ts` (role homes, header style) |
| `components/` | `Button`, `TextField` (shows its field error), `ErrorBanner` (message + Retry) / `SuccessBanner`, `Screen` / `Loading` / `Card` / `InfoRow`, `StateBadge`, `Choice` (pill selector), `HeaderButton` / `SignOutButton` |
| `types/api.ts` | Payload types and enums mirroring [docs/api.md](../docs/api.md) and the backend DTOs |

Config files: `app.json` (package `com.partuni.app`, `expo-build-properties` with `minSdkVersion` 29), `eas.json`, `babel.config.js`, `metro.config.js`, `tailwind.config.js`, `global.css`, `nativewind-env.d.ts`.

## Not included in v0.1.0
- UC03 student profile (the name and contact email come from registration), portfolio links, CV rename and CV download.
- UC10 student application list (only the confirmation screen of one application).
- UC13–UC15 recruiter applicant list, applicant detail and status decisions.
- P2: UC05 camera CV scan, UC16 contact candidate, administration (UC17–UC19), AI matching.
- Mock mode, paging, day and time-slot filters.

## Sprint 5 mobile

Install the pinned packages with `npm ci` from this folder. Copy `.env.example` to `.env` and launch with `npx expo start --clear`. For live data, use a backend implementing API contract v1.2. Android emulators reach the host at `http://10.0.2.2:8080`. Physical devices need a reachable backend address.

For the Sprint 5 screen demo, set `EXPO_PUBLIC_USE_MOCKS=true`. Sign in as `student@partuni.test`, `recruiter@partuni.test` or `admin@partuni.test` using the local fixture password `PartUniDemo`. Fixtures reset on app restart. Use the live backend for the full PA4 flows. The Android submitted-CV button opens a PDF reader installed on the device.
