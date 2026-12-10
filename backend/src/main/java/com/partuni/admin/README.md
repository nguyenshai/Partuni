# Admin

UC17 Manage users (api.md v1.2): `GET /admin/users`, `GET /admin/users/{id}`, suspend and reactivate,
with an audit row in `account_state_change` for every change. ADMINISTRATOR only; admin accounts
exist only in the seed data (`admin@partuni.test`).

UC18 (moderate job postings) and UC19 (verify companies) are still P2 and not built.
