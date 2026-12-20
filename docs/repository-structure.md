# Repository Structure

PartUni is a monorepo with one folder per tier, following the stack in [architecture.md](architecture.md).

```
partuni/
├── README.md
├── .gitignore
├── docs/                         # project documentation (this folder)
│   └── images/                   # figures used by the docs
├── deploy/                       # systemd, Caddy and PostgreSQL files for the VPS
├── backend/                      # Java 21 · Spring Boot 3.5 · Maven → jar on the VPS
│   ├── README.md
│   ├── pom.xml, mvnw
│   ├── scripts/smoke.sh          # API smoke test: scripts/smoke.sh <base-url>
│   └── src/
│       ├── main/java/com/partuni/
│       │   ├── auth/             # UC01–02
│       │   ├── profile/          # UC03, portfolio links
│       │   ├── cv/               # UC04–05
│       │   ├── company/          # UC11
│       │   ├── job/              # UC06–08, UC12: domain/, student/, recruiter/
│       │   ├── application/      # UC09–10, UC13–15: domain/, student/, recruiter/
│       │   ├── admin/            # UC17–19 (P2)
│       │   ├── health/           # GET /health
│       │   └── common/
│       │       ├── config/       # CORS, Jackson
│       │       ├── security/     # JWT filter, SecurityConfig
│       │       ├── error/        # {"message"} error handler
│       │       └── storage/      # CVStorage + DatabaseCVStorage (PDF bytes in PostgreSQL)
│       ├── main/resources/
│       │   ├── application.yml   # (+ application-local.yml, application-prod.yml)
│       │   └── db/               # schema.sql, seed.sql
│       └── test/java/com/partuni/   # mirrors main
├── mobile/                       # TypeScript · React Native · Expo · Expo Router · NativeWind → APK
│   ├── README.md
│   ├── package.json, app.json, eas.json, .env.example
│   ├── babel.config.js, metro.config.js, tailwind.config.js, global.css
│   ├── app/                      # routes only (Expo Router)
│   │   ├── _layout.tsx, index.tsx            # AuthProvider, redirect by role
│   │   ├── (auth)/               # sign-in, register (UC01–02)
│   │   ├── (student)/
│   │   │   ├── _layout.tsx                       # Stack: (tabs) plus the detail screens
│   │   │   ├── (tabs)/                           # bottom tab bar
│   │   │   │   ├── jobs/index.tsx                # UC06–07
│   │   │   │   ├── applications/index.tsx        # UC10
│   │   │   │   └── profile.tsx                   # UC03
│   │   │   ├── jobs/[id]/index.tsx, apply.tsx    # UC08, UC09
│   │   │   ├── applications/[id].tsx             # UC09–UC10
│   │   │   └── cvs.tsx                           # UC04
│   │   ├── (recruiter)/
│   │   │   ├── _layout.tsx                       # Stack: (tabs) plus the detail screens
│   │   │   ├── (tabs)/                           # bottom tab bar
│   │   │   │   ├── jobs/index.tsx                # UC12
│   │   │   │   └── company.tsx                   # UC11
│   │   │   ├── jobs/editor.tsx                   # UC12
│   │   │   └── applicants/index.tsx, [id].tsx    # UC13–UC16
│   │   └── (admin)/
│   │       ├── _layout.tsx                   # role guard
│   │       └── users/index.tsx, [id].tsx     # UC17
│   ├── assets/images/
│   └── src/
│       ├── features/             # one folder per feature: auth, jobs, applications, cvs, profile,
│       │                         #   company, postings, applicants, admin
│       │   └── <feature>/        # api.ts, types.ts, screens/, hooks/, components/
│       └── shared/               # api/ (client, mocks/), components/, lib/, types/
└── .github/workflows/            # CI (backend and mobile tests), APK build
```

The details of each tier are in [backend/README.md](../backend/README.md) and [mobile/README.md](../mobile/README.md).

## Conventions

**Backend**
- Packages are grouped **by feature**, and each feature keeps the Controller → Service → Repository layers:
  - `XController`: REST only, with no business rules;
  - `XService`: business rules, ownership checks and transactions;
  - `XRepository`: a Spring Data JPA interface;
  - entities and DTOs sit next to them in the same package.
- `job` and `application` are split into `domain/` (entities, repositories, shared rules), `student/` and `recruiter/`. `student/` and `recruiter/` use `domain/` and never each other.
- To add an endpoint, find its use case in [api.md](api.md), then add it to the package that owns that use case (see the table in `backend/README.md`). Shared concerns go in `common/`.
- Errors are thrown as exceptions and mapped in `common/error` to `{"message", "fields"}` (`fields` only on 400) with 400, 401, 403, 404 or 409.
- Tests live in `src/test/java/com/partuni/<feature>/` and are named `XServiceTest` (unit) or `XControllerIT` (integration against a real DB).

**Mobile**
- `app/` holds route files only; each one re-exports a screen. All logic, API calls and state live in `src/`.
- Each feature has its own `api.ts`; a type lives in the feature that uses it, or in `src/shared/types/` if several do. `src/shared/` never imports from `src/features/` (the fake data imports types only). `EXPO_PUBLIC_USE_MOCKS=true` turns on a development-only fake-data mode in `src/shared/api/mocks/` (P-o, decision record pending). Tests (Jest) sit in `__tests__/` folders next to the code; run `npm test`.
- Screens show every failed request with a message and Retry, and never show a failed load as an empty list.

**General**
- Secrets never go into the repo. Set them as environment variables (`/etc/partuni/partuni.env` on the VPS, local `.env`). `.env*` is git-ignored. The app's API URL is set in `eas.json`, not `.env` (D14).
- When the API contract changes, update [api.md](api.md) and the mobile types (`types.ts` in the feature, or `src/shared/types/`) in the same change.
- Empty folders contain a `.gitkeep`. Delete it once the folder has real files.
