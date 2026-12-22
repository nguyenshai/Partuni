# Admin

UC17 Manage users (api.md v1.2): `GET /admin/users`, `GET /admin/users/{id}`, suspend and reactivate,
with an audit row in `account_state_change` for every change. ADMINISTRATOR only; admin accounts
exist only in the seed data (`admin@partuni.test`).

UC18 Moderate job postings: `GET /admin/jobs`, `GET /admin/jobs/{id}`, hide and restore. A decision carries the job `version` (409 if stale) and writes a `job_moderation` row in the same transaction. `JobModerationReasons` tells the job feature why a job is hidden (`JobModerations`), so the recruiter list can show it.

UC19 Verify companies: `GET /admin/verifications`, `GET /admin/verifications/{id}`, `POST /admin/verifications/{id}/decision` (controller here, rules in `company/VerificationService`). The recruiter side is `POST /recruiter/company/verification`. A decision carries the request `version` (409 if stale).
