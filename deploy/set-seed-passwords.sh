#!/usr/bin/env bash
# Replaces the documented seed passwords. Run once, after seed.sql and before the server is public.
# Asks for three passwords: student, recruiter, admin (each 12 to 72 bytes).
# PSQL overrides the database command; default: sudo -u postgres psql -d partuni
set -euo pipefail

PSQL="${PSQL:-sudo -u postgres psql -d partuni}"

ask() { # ask VARIABLE LABEL
  local value bytes
  IFS= read -rsp "New $2 password: " value
  echo >&2
  bytes=$(printf '%s' "$value" | wc -c)
  if [ "$bytes" -lt 12 ] || [ "$bytes" -gt 72 ]; then
    echo "The $2 password must be 12 to 72 bytes long. Nothing was changed." >&2
    exit 1
  fi
  case "$value" in
    'PartUniStudent!2026' | 'PartUniRecruiter!2026' | 'PartUniAdmin!2026')
      echo "That password is written in the project documents. Nothing was changed." >&2
      exit 1 ;;
  esac
  printf -v "$1" '%s' "$value"
}

quote() { # quote a value for psql's \set
  local value="${1//\\/\\\\}"
  printf "'%s'" "${value//\'/\\\'}"
}

ask student student
ask recruiter recruiter
ask admin admin

# Passwords go through stdin so they never appear in the process list.
# $PSQL is split on spaces on purpose: it is a command with arguments.
{
  printf '\\set student %s\n' "$(quote "$student")"
  printf '\\set recruiter %s\n' "$(quote "$recruiter")"
  printf '\\set admin %s\n' "$(quote "$admin")"
  cat <<'SQL'
\set QUIET on
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
WITH wanted(email, password) AS (VALUES
    ('student@partuni.test', :'student'),
    ('student2@partuni.test', :'student'),
    ('suspended@partuni.test', :'student'),
    ('recruiter@partuni.test', :'recruiter'),
    ('recruiter-suspended@partuni.test', :'recruiter'),
    ('admin@partuni.test', :'admin')
), changed AS (
    UPDATE account SET password_hash = crypt(wanted.password, gen_salt('bf', 12))
    FROM wanted WHERE account.email = wanted.email
    RETURNING 1
)
SELECT count(*) = 6 AS all_changed FROM changed \gset
\if :all_changed
    COMMIT;
    \echo 'Changed the passwords of 6 seed accounts.'
\else
    \warn 'Expected 6 seed accounts. Load seed.sql first. Nothing was changed.'
    SELECT 1 / 0;
\endif
SQL
} | $PSQL -v ON_ERROR_STOP=1 -q
