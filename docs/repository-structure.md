# Repository Structure

PartUni is a monorepo with one folder per tier, following the stack in [architecture.md](architecture.md).

```
partuni/
├── README.md
├── .gitignore
├── docs/                         # project documentation (this folder)
│   └── images/                   # figures used by the docs
├── backend/                      # Java 21 · Spring Boot 3.5 · Maven → Docker → Render
│   ├── README.md
│   ├── pom.xml, mvnw, Dockerfile # (added by backend team)
│   └── src/
│       ├── main/java/com/partuni/
│       │   ├── auth/             # UC01–02
│       │   ├── profile/          # UC03, portfolio links
│       │   ├── cv/               # UC04–05
│       │   ├── company/          # UC11
│       │   ├── job/              # UC06–08, UC12
│       │   ├── application/      # UC09–10, UC13–15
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
│   ├── package.json, app.json    # (added by mobile team)
│   ├── app/                      # routes only
│   │   ├── (auth)/
│   │   ├── (student)/jobs/
│   │   ├── (recruiter)/jobs/
│   │   └── (admin)/              # P2
│   ├── assets/
│   └── src/
│       ├── api/  mocks/  context/  lib/
│       ├── components/  features/  types/  theme/
└── .github/workflows/            # CI later (backend tests, APK build)
```

The details of each tier are in [backend/README.md](../backend/README.md) and [mobile/README.md](../mobile/README.md).

> **Current state (25 Nov):** the GitHub repository currently holds the Expo mobile app at its root. It is planned to move under `mobile/` and be merged with this layout. The local `mobile/` folder is still a placeholder.

## Conventions

**Backend**
- Packages are grouped **by feature**, and each feature keeps the Controller → Service → Repository layers:
  - `XController`: REST only, with no business rules;
  - `XService`: business rules, ownership checks and transactions;
  - `XRepository`: a Spring Data JPA interface;
  - entities and DTOs sit next to them in the same package.
- To add an endpoint, find its use case in [api.md](api.md), then add it to the package that owns that use case (see the table in `backend/README.md`). Shared concerns go in `common/`.
- Errors are thrown as exceptions and mapped in `common/error` to `{"message", "fields"}` (`fields` only on 400) with 400, 401, 403, 404 or 409.
- Tests live in `src/test/java/com/partuni/<feature>/` and are named `XServiceTest` (unit) or `XControllerIT` (integration against a real DB).

**Mobile**
- `app/` holds route files only. All logic, API calls and state live in `src/`.
- Each backend resource group has one service in `src/api/`, and API types live in `src/types/`. The mocks in `src/mocks/` follow [api.md](api.md) exactly, so switching mock mode on or off needs no screen changes.

**General**
- Secrets never go into the repo. Set them as environment variables (Render dashboard, local `.env`). `.env*` is git-ignored. The app's API URL and mock switch are set in `eas.json`, not `.env` (D14).
- When the API contract changes, update [api.md](api.md), `mobile/src/types` and `mobile/src/mocks` in the same change.
- Empty folders contain a `.gitkeep`. Delete it once the folder has real files.
