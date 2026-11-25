# PartUni Mobile

Android app built with TypeScript, React Native, Expo, Expo Router and NativeWind. The minimum is Android 10 (API 29), and the app is delivered as an APK. See [docs/mobile-design.md](../docs/mobile-design.md) and [docs/ui-design.md](../docs/ui-design.md). The UI style is Option 1 Classic (blue).

> Status: folder skeleton only. The mobile team adds `package.json`, `app.json`, `tsconfig.json` and the NativeWind/Tailwind config (create-expo-app with the Expo Router template).

## Planned commands
```bash
npm install
npx expo start                     # dev
EXPO_PUBLIC_USE_MOCK=true npx expo start   # mock mode (D10)
eas build -p android --profile preview      # APK for the release
```

## Environment variables
| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | Backend base URL (`https://<service-name>.onrender.com`) |
| `EXPO_PUBLIC_USE_MOCK` | `true` uses `src/mocks` instead of the real API |

## Routes (`app/`, Expo Router)
| Group | Screens | Use cases |
|---|---|---|
| `(auth)/` | sign-in, register | UC01–UC02 |
| `(student)/` | `jobs/` (list, `[id]`, apply, review), cvs, applications, profile | UC03–UC04, UC06–UC10 |
| `(recruiter)/` | `jobs/` (list, editor, `[id]/applicants`), company | UC11–UC15 |
| `(admin)/` | P2 placeholder | UC17–UC19 |

The root layout plays the `RootNavigator` role: it picks the route group from the role in `AuthContext` and sends signed-out users to `(auth)`.

## Source (`src/`)
| Folder | Contents |
|---|---|
| `api/` | `ApiClient` (bearer token, `{message}` errors, 401 → sign-out), `AuthService`, `JobService`, `DocumentService`, `ApplicationService`, `CompanyService`, `ProfileService` |
| `mocks/` | Mock data and handlers that match [docs/api.md](../docs/api.md) |
| `context/` | `AuthContext` |
| `lib/` | `SessionStore` (expo-secure-store), validation, date formatting (UTC → UTC+07:00) |
| `components/` | Shared UI components |
| `features/` | Feature hooks and components: `jobs`, `cv`, `apply`, `postings`, `applications` |
| `types/` | TypeScript types mirroring the API payloads |
| `theme/` | NativeWind tokens (blue Classic) |
