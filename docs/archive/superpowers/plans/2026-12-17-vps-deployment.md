# VPS Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run PartUni's backend and database on the Minecraft VPS and point the Android app at `https://partuni.werfish.site`.

**Architecture:** Caddy (HTTPS) passes requests to the Spring Boot jar on `127.0.0.1:8080`, which uses PostgreSQL on the same machine. No Docker on the VPS. No Java or app source changes.

**Tech Stack:** Java 21, systemd, PostgreSQL, Caddy, Cloudflare DNS, EAS Build.

**Spec:** `docs/archive/superpowers/specs/2026-12-17-vps-deployment-design.md`

## Global Constraints

- Address: `https://partuni.werfish.site`; Cloudflare `A` record `partuni`, DNS only.
- Backend heap `-Xmx192m`; backend, PostgreSQL and Caddy together about 0.5 GB.
- 8080 and 5432 are never reachable from outside. Existing SSH and Minecraft rules stay.
- 2 GB swap file, safety net only.
- No password from the project documents stays usable on the server. No secret is committed.
- VPS assumed to run Ubuntu 22.04+ (`apt`). Check `cat /etc/os-release` first; stop if it differs.
- Tasks 1-2 change the repo (branch `trung`). Task 3 runs on the VPS, run by Trung. Commit only if Trung asks.

## Review Focus

- Firewall change locks out SSH or Minecraft players: their ports are allowed before the firewall is enabled (Task 3).
- Seed accounts are public with documented passwords: passwords are changed before Caddy is exposed (Task 3).
- VPS reboots: PostgreSQL, PartUni and Caddy start by themselves (Task 3).
- A CV close to 10 MB with a 192 MB heap: upload and download succeed (Task 3).
- Ports 80/443 already taken, or not enough free RAM: found before anything is installed (Task 3).

---

### Task 1: Server files in `deploy/`

**Files:**
- Create: `deploy/partuni.service`, `deploy/partuni.env.example`, `deploy/Caddyfile`, `deploy/postgresql-partuni.conf`, `deploy/set-seed-passwords.sh`

**Interfaces:**
- Produces: jar at `/opt/partuni/app.jar`, env file `/etc/partuni/partuni.env`, user `partuni`, database and role `partuni`, `set-seed-passwords.sh` (run as a user that can `sudo -u postgres`).

- [ ] **Step 1: Write the service and config files**
  - `partuni.service`: `User=partuni`, `EnvironmentFile=/etc/partuni/partuni.env`, `ExecStart=/usr/bin/java -Xmx192m -XX:+UseSerialGC -jar /opt/partuni/app.jar`, `After=postgresql.service`, `Restart=on-failure`, `WantedBy=multi-user.target`.
  - `partuni.env.example`: `SPRING_PROFILES_ACTIVE=prod`, `SERVER_ADDRESS=127.0.0.1`, `PORT=8080`, `DATABASE_URL=jdbc:postgresql://localhost:5432/partuni`, `DATABASE_USERNAME=partuni`, empty `DATABASE_PASSWORD=` and `JWT_SECRET=` (at least 32 characters).
  - `Caddyfile`: site `partuni.werfish.site` with `reverse_proxy 127.0.0.1:8080`.
  - `postgresql-partuni.conf`: `listen_addresses='localhost'`, `shared_buffers=32MB`, `max_connections=20`, `work_mem=4MB`, `maintenance_work_mem=32MB`.
- [ ] **Step 2: Write `set-seed-passwords.sh`**
  - Reads three new passwords without echo (student, recruiter, admin), at least 12 characters each.
  - Updates `account.password_hash` with `crypt(<password>, gen_salt('bf', 12))` (extension `pgcrypto`). Pass values as `psql` variables through stdin, never as command arguments.
  - Student password: `student@`, `student2@`, `suspended@`. Recruiter: `recruiter@`, `recruiter-suspended@`. Admin: `admin@`. All `@partuni.test`.
  - `PSQL` environment variable overrides the command (default `sudo -u postgres psql -d partuni`).
  - One transaction; exits non-zero unless exactly 6 rows change.
- [ ] **Step 3: Test the script on a throwaway database**
  Start `docker run --rm -d --name pu-seed -e POSTGRES_PASSWORD=x -e POSTGRES_DB=partuni postgres:17`, load `backend/src/main/resources/db/schema.sql` then `seed.sql`, run the script with `PSQL="docker exec -i pu-seed psql -U postgres -d partuni"`.
  Expected: exit 0, and `SELECT count(*) FROM account WHERE email LIKE '%@partuni.test' AND password_hash = crypt('<new password of that role>', password_hash)` totals 6 across the three roles. Then `docker stop pu-seed`.
- [ ] **Step 4: Build the jar**
  Run in `backend/`: `./mvnw -B package` (Docker running). Expected: `BUILD SUCCESS`, `target/partuni-backend-*.jar` exists.
- [ ] **Step 5: Commit** `deploy/` as `chore(deploy): VPS service, proxy and database config`.

### Task 2: App build profile and documents

**Files:**
- Modify: `mobile/eas.json`, `README.md`, `backend/README.md`, `docs/architecture.md`, `docs/decisions.md`
- Create: `docs/deployment-vps.md`

**Interfaces:**
- Consumes: paths and names from Task 1.
- Produces: EAS profile `vps-preview`; the guide Task 3 follows.

- [ ] **Step 1: Add profile `vps-preview`** to `mobile/eas.json`: `extends: "preview"`, `env.EXPO_PUBLIC_API_URL: "https://partuni.werfish.site"`, `env.EXPO_PUBLIC_USE_MOCKS: "false"`.
  Check: `node -e "console.log(require('./mobile/eas.json').build['vps-preview'].env.EXPO_PUBLIC_API_URL)"` prints the address.
- [ ] **Step 2: Write `docs/deployment-vps.md`** with the commands for Task 3, in its order, plus "update the server" (copy new jar, restart) and "roll back" (stop `partuni`, restore the previous jar).
- [ ] **Step 3: Update documents.** Replace Render/Neon as the current host in the four files; add decision `D21` in `docs/decisions.md` (17 Dec: VPS replaces Render and Neon, supersedes D13 and the Neon part of D5) and a change-history row. Keep old entries as history.
  Check: `git grep -n -i -E "render|neon" -- README.md backend/README.md docs/architecture.md` shows only history.
- [ ] **Step 4: Commit** as `docs: host the backend on the VPS`.

### Task 3: Set up the VPS (Trung runs, guide from Task 2)

**Files:** none in the repo.

- [ ] **Step 1: Measure.** `free -h`, `ps aux --sort=-rss | head -5`, `sudo ss -tlnp`, `cat /etc/os-release`.
  Go on only if 80 and 443 are free and `available` memory is at least 600 MB, or will be after lowering Minecraft's `-Xmx` by 512 MB. Otherwise stop and use approach B from the spec.
- [ ] **Step 2: Swap.** Add a 2 GB `/swapfile` (in `/etc/fstab`) if `swapon --show` is empty; set `vm.swappiness=10`.
- [ ] **Step 3: Install** `openjdk-21-jre-headless`, `postgresql`, and Caddy from its official apt repository. Stop Caddy (`sudo systemctl stop caddy`) until Step 6.
- [ ] **Step 4: Database and backend.** Add the Postgres config, create role and database `partuni`, create user `partuni`, copy the jar, fill `/etc/partuni/partuni.env` (mode 600, root), enable and start `partuni`.
  Expected: `curl http://127.0.0.1:8080/health` returns 200.
- [ ] **Step 5: Data.** Load `seed.sql`, then run `set-seed-passwords.sh`. Expected: exit 0.
- [ ] **Step 6: Expose.** Add the DNS record. In the firewall (and the provider's panel), allow SSH and the Minecraft port first, then 80 and 443. Install the Caddyfile, `sudo systemctl enable --now caddy`.
- [ ] **Step 7: Verify from outside the VPS.**
  - `curl -i https://partuni.werfish.site/health` returns 200.
  - `curl -m 5 http://<vps-ip>:8080/health` and a connection to port 5432 fail.
  - `scripts/smoke.sh https://partuni.werfish.site` passes, run with a PDF just under 10 MB. It creates test records; drop and reseed the database afterwards.
- [ ] **Step 8: APK.** In `mobile/`: `npm install`, `eas build -p android --profile vps-preview`. Install it; sign in as the student and open a CV PDF.
- [ ] **Step 9: Reboot and watch.** After `sudo reboot`, `/health` returns 200 without manual starts. With Minecraft in use, `vmstat 5` shows `si`/`so` mostly 0 and players notice no new lag.
