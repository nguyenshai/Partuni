# Unit testing agent: features/jobs

- Component: `mobile/src/features/jobs/api.ts`, `mobile/src/features/jobs/filterForm.ts`, `mobile/src/features/jobs/hooks/useJobDetails.ts`, `mobile/src/features/jobs/hooks/useJobsList.ts`, `mobile/src/features/jobs/screens/JobDetailsScreen.tsx`, `mobile/src/features/jobs/screens/JobsListScreen.tsx`, `mobile/src/features/jobs/types.ts`
- Test script: `mobile/src/__tests__/generated/features-jobs.generated.test.tsx`
- Run at: 2026-12-26 11:28, 1.8 minutes
- Repairs used: 0 of 2
- Cases: 53/53 passed, 7 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| @/features/jobs/api api searchJobs sends every criterion with the page and page size | Passed |
| @/features/jobs/api api searchJobs without a page leaves page and size undefined | Passed |
| @/features/jobs/api api searchJobs passes on a server error | Passed |
| @/features/jobs/api api getJob encodes the id | Passed |
| @/features/jobs/api api getJob passes on a 404 | Passed |
| @/features/jobs/api api getJob throws for an id that cannot be encoded | Passed |
| @/features/jobs/filterForm filterForm has empty monthly defaults | Passed |
| @/features/jobs/filterForm filterForm returns nothing for blank input | Passed |
| @/features/jobs/filterForm filterForm builds trimmed params and chips | Passed |
| @/features/jobs/filterForm filterForm accepts zero and equal bounds | Passed |
| @/features/jobs/filterForm filterForm sends the hourly period only with a salary bound | Passed |
| @/features/jobs/filterForm filterForm rejects decimal and negative amounts | Passed |
| @/features/jobs/filterForm filterForm rejects a minimum one above the maximum | Passed |
| @/features/jobs/hooks/useJobDetails useJobDetails loads the job named in the route | Passed |
| @/features/jobs/hooks/useJobDetails useJobDetails reports the server message | Passed |
| @/features/jobs/hooks/useJobDetails useJobDetails requests the text 'undefined' when the route has no id | Passed |
| @/features/jobs/hooks/useJobsList useJobsList loads the first page without criteria | Passed |
| @/features/jobs/hooks/useJobsList useJobsList searches with the trimmed keyword | Passed |
| @/features/jobs/hooks/useJobsList useJobsList applies the draft only on Apply | Passed |
| @/features/jobs/hooks/useJobsList useJobsList discards an unapplied draft when the sheet is reopened | Passed |
| @/features/jobs/hooks/useJobsList useJobsList keeps the sheet open on invalid input | Passed |
| @/features/jobs/hooks/useJobsList useJobsList clears filters but keeps the keyword | Passed |
| @/features/jobs/hooks/useJobsList useJobsList appends the next page without repeating rows | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen shows a spinner during the first load | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen shows the error and retries | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen shows a fallback message for an empty response | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen shows the details and opens the apply screen | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen handles missing optional values | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen links to an existing application even when closed | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen disables Apply for a closed job | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen disables Apply for a hidden job | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen disables Apply for a expired job | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen disables Apply for a other job | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen treats a deadline equal to now as expired | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen is not expired one millisecond before the deadline | Passed |
| @/features/jobs/screens/JobDetailsScreen JobDetailsScreen trusts the server flag over a passed deadline | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows the loading state and disables search and clear | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows the empty message | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows a job card and opens it | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows fallbacks for a job with missing values | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows a load error instead of the empty message and retries | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen searches when the keyword is submitted | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen searches when Search is pressed | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen applies filters and shows chips | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen shows a filter error and closes the sheet from the backdrop | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen clears all filters | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen loads more jobs | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen keeps the rows when loading more fails | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen opens My CVs from the header | Passed |
| @/features/jobs/screens/JobsListScreen JobsListScreen signs out after confirmation even if sign-out fails | Passed |
| @/features/jobs/types types module has no runtime exports | Passed |
| @/features/jobs/types types JobSearchParams allows every field to be omitted | Passed |
| @/features/jobs/types types JobSearchParams rejects an unknown pay period at type level | Passed |
