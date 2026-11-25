#!/usr/bin/env bash
# End-to-end smoke test of the main flows (UC12 then UC09) against a running backend.
# Usage: scripts/smoke.sh [BASE_URL] [PDF_FILE]
#   BASE_URL defaults to http://localhost:8080; PDF_FILE is any small readable PDF (optional:
#   a tiny one is generated when omitted).
# Needs: bash, curl. Prints each step and stops at the first unexpected status.
set -euo pipefail

BASE="${1:-http://localhost:8080}"
PDF="${2:-}"
RUN="$(date +%s)"
PASS="Valid@123"
trap 'rm -f .smoke_body' EXIT

step() { printf '\n== %s\n' "$*"; }
call() { # call METHOD PATH EXPECTED_STATUS [TOKEN] [JSON_BODY]
  local method="$1" path="$2" expected="$3" token="${4:-}" body="${5:-}"
  local args=(-s -o .smoke_body -w '%{http_code}' -X "$method" "$BASE$path")
  [ -n "$token" ] && args+=(-H "Authorization: Bearer $token")
  [ -n "$body" ] && args+=(-H 'Content-Type: application/json' -d "$body")
  local code; code="$(curl "${args[@]}")"
  echo "$method $path -> $code"; cat .smoke_body; echo
  [ "$code" = "$expected" ] || { echo "Expected $expected"; exit 1; }
}
field() { sed -n "s/.*\"$1\":\"\([^\"]*\)\".*/\1/p" .smoke_body; }

step "Health"
call GET /health 200

step "Recruiter registers, logs in and saves the company (UC01, UC02, UC11)"
call POST /auth/register 201 "" "{\"fullName\":\"Smoke Recruiter\",\"email\":\"rec.$RUN@pu.test\",\"password\":\"$PASS\",\"role\":\"RECRUITER\"}"
call POST /auth/login 200 "" "{\"email\":\"rec.$RUN@pu.test\",\"password\":\"$PASS\"}"
REC="$(field token)"
call PUT /recruiter/company 200 "$REC" '{"name":"Smoke Coffee","description":"Coffee shop","city":"Ho Chi Minh City","contactEmail":"hr@smoke.test"}'

step "Recruiter creates and publishes a job (UC12)"
DEADLINE="$(date -u -d '+7 days' +%Y-%m-%dT%H:%M:00Z 2>/dev/null || date -u -v+7d +%Y-%m-%dT%H:%M:00Z)"
call POST /recruiter/jobs 201 "$REC" "{\"title\":\"Smoke Barista $RUN\",\"description\":\"Make coffee\",\"skills\":[\"Coffee\"],\"city\":\"Ho Chi Minh City\",\"employmentType\":\"PART_TIME\",\"workArrangement\":\"ON_SITE\",\"schedule\":\"Weekends\",\"deadline\":\"$DEADLINE\",\"salaryMin\":3000000,\"salaryMax\":5000000}"
JOB="$(field id)"
call POST "/recruiter/jobs/$JOB/publish" 200 "$REC"

step "Student registers and finds the job (UC01, UC02, UC06-UC08)"
call POST /auth/register 201 "" "{\"fullName\":\"Smoke Student\",\"email\":\"stu.$RUN@pu.test\",\"password\":\"$PASS\",\"role\":\"STUDENT\"}"
call POST /auth/login 200 "" "{\"email\":\"stu.$RUN@pu.test\",\"password\":\"$PASS\"}"
STU="$(field token)"
call GET "/jobs?keyword=Smoke%20Barista%20$RUN" 200 "$STU"
call GET "/jobs/$JOB" 200 "$STU"

step "Student uploads a CV (UC04)"
if [ -z "$PDF" ]; then
  # Relative path: a native Windows curl (Git Bash) cannot read /tmp.
  PDF="smoke_cv_$RUN.pdf"
  trap 'rm -f "$PDF" .smoke_body' EXIT
  printf '%s\n' '%PDF-1.4' '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj' \
    '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj' \
    '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj' \
    'trailer<</Root 1 0 R>>' '%%EOF' > "$PDF"
fi
code="$(curl -s -o .smoke_body -w '%{http_code}' -X POST "$BASE/cvs" -H "Authorization: Bearer $STU" -F "file=@$PDF;type=application/pdf")"
echo "POST /cvs -> $code"; cat .smoke_body; echo
[ "$code" = "201" ] || { echo "Expected 201"; exit 1; }
CV="$(field id)"
# D5: the download is the PDF itself, not JSON.
ctype="$(curl -s -o .smoke_body -w '%{http_code} %{content_type}' "$BASE/cvs/$CV/download" -H "Authorization: Bearer $STU")"
echo "GET /cvs/$CV/download -> $ctype"
case "$ctype" in "200 application/pdf"*) ;; *) echo "Expected 200 application/pdf"; exit 1 ;; esac
[ "$(head -c 5 .smoke_body)" = "%PDF-" ] || { echo "Downloaded body is not a PDF"; exit 1; }

step "Student applies (UC09), retry returns the same application"
call POST "/jobs/$JOB/applications" 201 "$STU" "{\"cvVersionId\":\"$CV\",\"coverNote\":\"Smoke test\"}"
APP="$(field applicationId)"
call POST "/jobs/$JOB/applications" 200 "$STU" "{\"cvVersionId\":\"$CV\"}"
call GET "/applications/$APP" 200 "$STU"

step "Recruiter sees the application count"
call GET /recruiter/jobs 200 "$REC"

printf '\nSMOKE TEST PASSED\n'
