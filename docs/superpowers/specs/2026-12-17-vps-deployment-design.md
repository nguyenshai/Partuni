# Design: host PartUni on a VPS

Date: 2026-12-17. Approved by Trung in chat. Deployment is Hải's role, so tell Hải before switching.

## Why
Render Free and Neon Free are too limited for the demo. An existing VPS replaces both.

## Goals
- The Android app reaches the backend at `https://partuni.werfish.site`.
- Backend and PostgreSQL run on the VPS without disturbing the Minecraft server.
- Load is 1-2 users at a time.

## Out of scope
- High availability, CI/CD deployment, monitoring services.
- Copying data from Neon.
- Changes to the Minecraft server, except lowering its memory limit if the measurements require it.

## Constraints
- About 4 GB RAM, with about 3.5 GB reported in use by Minecraft. Not yet measured with `free -h`.
- The server is public, so seed passwords from the project documents must not be used.

## Approaches
| Approach | Trade-off | Result |
|---|---|---|
| A. Backend and PostgreSQL on the VPS, memory limited | No sleeping; Minecraft may give up about 0.5 GB | Chosen |
| B. Backend on the VPS, database on Neon | Less memory, keeps Neon's slow wake-up | Fallback if A does not fit |
| C. Run the backend from swap | No change to Minecraft, but slow and unpredictable | Rejected |

## Design
```
App -> https://partuni.werfish.site (443, Caddy) -> localhost:8080 (Spring Boot) -> localhost:5432 (PostgreSQL)
```
- **DNS:** Cloudflare `A` record `partuni` to the VPS IP, DNS only (grey cloud).
- **Backend:** the built jar as a systemd service under its own user, no Docker, profile `prod`, main heap about 192 MB, listening on localhost only.
- **PostgreSQL:** installed on the VPS, small memory settings, localhost only.
- **Caddy:** HTTPS and reverse proxy.
- **Firewall:** open 80 and 443. 8080 and 5432 stay closed. Existing SSH and Minecraft rules stay.
- **Swap:** 2 GB swap file as a safety net only.
- **Data:** fresh load of the seed file, then new passwords for all seed accounts.
- **Secrets:** database password and `JWT_SECRET` live in a root-readable environment file on the VPS, never in the repo.
- **App:** new `vps-preview` profile in `mobile/eas.json`, then a new APK.
- **Docs:** a VPS setup guide, and updates to documents that name Render and Neon (`docs/architecture.md`, `docs/decisions.md`, `backend/README.md`, `README.md`).

## Left to the builder
Exact memory values, set from `free -h` on the VPS. Target for backend, PostgreSQL and Caddy together: about 0.5 GB.

## Done when
- `GET https://partuni.werfish.site/health` succeeds from outside the VPS.
- The new APK can sign in and open a CV PDF.
- Ports 8080 and 5432 are unreachable from outside.
- Minecraft still runs without new lag, and the VPS is not steadily swapping.
