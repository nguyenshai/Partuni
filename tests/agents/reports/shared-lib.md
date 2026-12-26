# Unit testing agent: shared/lib

- Component: `mobile/src/shared/lib/format.ts`, `mobile/src/shared/lib/pages.ts`, `mobile/src/shared/lib/pdf.ts`, `mobile/src/shared/lib/routes.ts`, `mobile/src/shared/lib/slots.ts`, `mobile/src/shared/lib/useLoad.ts`, `mobile/src/shared/lib/usePagedLoad.ts`, `mobile/src/shared/lib/validation.ts`
- Test script: `mobile/src/__tests__/generated/shared-lib.generated.test.tsx`
- Run at: 2026-12-26 11:34, 1.6 minutes
- Repairs used: 0 of 2
- Cases: 121/121 passed, 8 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| @/shared/lib/format format: shifts UTC to Vietnam time | Passed |
| @/shared/lib/format format: rolls over to the next year at 17:00 UTC | Passed |
| @/shared/lib/format format: uses fallbacks for null | Passed |
| @/shared/lib/format format: uses fallbacks for undefined | Passed |
| @/shared/lib/format format: uses fallbacks for "" | Passed |
| @/shared/lib/format format: uses fallbacks for "nonsense" | Passed |
| @/shared/lib/format format: builds a deadline from a trimmed date without validating it | Passed |
| @/shared/lib/format format: size of 0 bytes is "0 B" | Passed |
| @/shared/lib/format format: size of 1023 bytes is "1023 B" | Passed |
| @/shared/lib/format format: size of 1024 bytes is "1 KB" | Passed |
| @/shared/lib/format format: size of 1536 bytes is "2 KB" | Passed |
| @/shared/lib/format format: size of 1048576 bytes is "1.0 MB" | Passed |
| @/shared/lib/format format: size of 1536000 bytes is "1.5 MB" | Passed |
| @/shared/lib/format format: size just below 1 MB is shown as 1024 KB | Passed |
| @/shared/lib/format format: salary units and pay periods | Passed |
| @/shared/lib/format format: enum labels | Passed |
| @/shared/lib/pages pages: appends new rows, skips shown ones and keeps the input unchanged | Passed |
| @/shared/lib/pages pages: handles empty lists | Passed |
| @/shared/lib/pages pages: keeps duplicates that are within the new page | Passed |
| @/shared/lib/pdf pdf: downloads with the token and shares the file | Passed |
| @/shared/lib/pdf pdf: sends no Authorization header when signed out | Passed |
| @/shared/lib/pdf pdf: saves "my cv/2026?.PDF" as "my cv_2026_.PDF" | Passed |
| @/shared/lib/pdf pdf: saves "resume" as "resume.pdf" | Passed |
| @/shared/lib/pdf pdf: saves "../a.pdf" as ".._a.pdf" | Passed |
| @/shared/lib/pdf pdf: saves "" as ".pdf" | Passed |
| @/shared/lib/pdf pdf: saves "Hồ sơ" as "H_ s_.pdf" | Passed |
| @/shared/lib/pdf pdf: uses a bare file name without a cache directory | Passed |
| @/shared/lib/pdf pdf: refuses to open in fake-data mode | Passed |
| @/shared/lib/pdf pdf: rejects the unconfigured API URL "" | Passed |
| @/shared/lib/pdf pdf: rejects the unconfigured API URL "https://<your-server>" | Passed |
| @/shared/lib/pdf pdf: removes the partial file when the download fails, even if cleanup fails | Passed |
| @/shared/lib/pdf pdf: HTTP 401 fails with "Your session has expired. Please sign in again." | Passed |
| @/shared/lib/pdf pdf: HTTP 403 fails with "You are not allowed to open this CV." | Passed |
| @/shared/lib/pdf pdf: HTTP 404 fails with "The CV could not be found." | Passed |
| @/shared/lib/pdf pdf: HTTP 502 fails with "The server is unavailable. Try again." | Passed |
| @/shared/lib/pdf pdf: HTTP 503 fails with "The server is unavailable. Try again." | Passed |
| @/shared/lib/pdf pdf: HTTP 504 fails with "The server is unavailable. Try again." | Passed |
| @/shared/lib/pdf pdf: HTTP 500 fails with "Could not open the CV (500)." | Passed |
| @/shared/lib/pdf pdf: HTTP 206 fails with "Could not open the CV (206)." | Passed |
| @/shared/lib/pdf pdf: fails when sharing is unavailable | Passed |
| @/shared/lib/pdf pdf: fails when sharing is check fails | Passed |
| @/shared/lib/pdf pdf: removes the file when the share sheet fails | Passed |
| @/shared/lib/routes routes: home for "STUDENT" is "/(student)/jobs" | Passed |
| @/shared/lib/routes routes: home for "RECRUITER" is "/(recruiter)/jobs" | Passed |
| @/shared/lib/routes routes: home for "ADMINISTRATOR" is "/(admin)/users" | Passed |
| @/shared/lib/routes routes: home for null is "/(auth)/sign-in" | Passed |
| @/shared/lib/routes routes: home for undefined is "/(auth)/sign-in" | Passed |
| @/shared/lib/routes routes: home for "GUEST" is "/(auth)/sign-in" | Passed |
| @/shared/lib/routes routes: header options | Passed |
| @/shared/lib/routes routes: tab bar options extend the header options | Passed |
| @/shared/lib/slots slots: days, periods and labels | Passed |
| @/shared/lib/slots slots: builds and parses a slot | Passed |
| @/shared/lib/slots slots: rejects "" | Passed |
| @/shared/lib/slots slots: rejects "SAT" | Passed |
| @/shared/lib/slots slots: rejects "SAT_MORNING_X" | Passed |
| @/shared/lib/slots slots: rejects "XYZ_MORNING" | Passed |
| @/shared/lib/slots slots: rejects "SAT_NIGHT" | Passed |
| @/shared/lib/slots slots: rejects "sat_morning" | Passed |
| @/shared/lib/slots slots: sorts, removes duplicates and drops invalid values | Passed |
| @/shared/lib/slots slots: toggles a slot on and off | Passed |
| @/shared/lib/slots slots: formats a list in week order | Passed |
| @/shared/lib/useLoad useLoad: is loading, then returns the data | Passed |
| @/shared/lib/useLoad useLoad: turns a rejection into an error and recovers on reload | Passed |
| @/shared/lib/useLoad useLoad: catches a synchronous throw of a non-Error | Passed |
| @/shared/lib/useLoad useLoad: keeps the old data when a reload fails | Passed |
| @/shared/lib/useLoad useLoad: a slow old response does not overwrite a newer one | Passed |
| @/shared/lib/useLoad useLoad: ignores a response after blur and loads again on focus | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: a short first page has no more | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: a failed first load has no data | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: loadMore does nothing before the first page arrives | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: loadMore appends the next page without repeated rows | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: ignores a second loadMore while one is running | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: a failed loadMore keeps the rows and can be retried | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: reload fetches all shown pages again | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: reload stops at the first short page | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: reset goes back to the first page | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: drops a late loadMore response after reset | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: drops a late loadMore error after reset | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: a reload during loadMore makes the next loadMore skip a page | Passed |
| @/shared/lib/usePagedLoad usePagedLoad: loadMore still requests when hasMore is false | Passed |
| @/shared/lib/validation validation: limits and phone message | Passed |
| @/shared/lib/validation validation: email "a@b.co" is valid: true | Passed |
| @/shared/lib/validation validation: email "  a@b.co  " is valid: true | Passed |
| @/shared/lib/validation validation: email "a@b" is valid: false | Passed |
| @/shared/lib/validation validation: email "a b@c.co" is valid: false | Passed |
| @/shared/lib/validation validation: email "a@@b.co" is valid: false | Passed |
| @/shared/lib/validation validation: email "" is valid: false | Passed |
| @/shared/lib/validation validation: password "" gives "Password is required" | Passed |
| @/shared/lib/validation validation: password "        " gives "Password is required" | Passed |
| @/shared/lib/validation validation: password "aaaaaaa" gives "Password must be 8 to 72 characters" | Passed |
| @/shared/lib/validation validation: password "aaaaaaaa" gives null | Passed |
| @/shared/lib/validation validation: password "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" gives null | Passed |
| @/shared/lib/validation validation: password "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" gives "Password must be 8 to 72 characters" | Passed |
| @/shared/lib/validation validation: normalizes phone separators | Passed |
| @/shared/lib/validation validation: phone "0901234567" is valid: true | Passed |
| @/shared/lib/validation validation: phone "+84 901 234 567" is valid: true | Passed |
| @/shared/lib/validation validation: phone "090123456" is valid: false | Passed |
| @/shared/lib/validation validation: phone "09012345678" is valid: false | Passed |
| @/shared/lib/validation validation: phone "84901234567" is valid: false | Passed |
| @/shared/lib/validation validation: phone "09012345ab" is valid: false | Passed |
| @/shared/lib/validation validation: date "2028-02-29" is valid: true | Passed |
| @/shared/lib/validation validation: date " 2026-12-31 " is valid: true | Passed |
| @/shared/lib/validation validation: date "2026-02-29" is valid: false | Passed |
| @/shared/lib/validation validation: date "2026-13-01" is valid: false | Passed |
| @/shared/lib/validation validation: date "2026-00-10" is valid: false | Passed |
| @/shared/lib/validation validation: date "2026-1-01" is valid: false | Passed |
| @/shared/lib/validation validation: date "" is valid: false | Passed |
| @/shared/lib/validation validation: money "" parses to undefined | Passed |
| @/shared/lib/validation validation: money "   " parses to undefined | Passed |
| @/shared/lib/validation validation: money "0" parses to 0 | Passed |
| @/shared/lib/validation validation: money "1500000" parses to 1500000 | Passed |
| @/shared/lib/validation validation: money "1.500.000" parses to 1500000 | Passed |
| @/shared/lib/validation validation: money "1,500,000" parses to 1500000 | Passed |
| @/shared/lib/validation validation: money "1 500 000" parses to 1500000 | Passed |
| @/shared/lib/validation validation: money "1.5" parses to NaN | Passed |
| @/shared/lib/validation validation: money "2,5" parses to NaN | Passed |
| @/shared/lib/validation validation: money "-1" parses to NaN | Passed |
| @/shared/lib/validation validation: money "abc" parses to NaN | Passed |
| @/shared/lib/validation validation: money "1.500,000" parses to 1500000 | Passed |
| @/shared/lib/validation validation: parses skills without blanks or case duplicates | Passed |
| @/shared/lib/validation validation: blank text becomes null | Passed |
