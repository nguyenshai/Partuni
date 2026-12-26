# Unit testing agent: features/applications

- Component: `mobile/src/features/applications/api.ts`, `mobile/src/features/applications/hooks/useApplicationDetails.ts`, `mobile/src/features/applications/hooks/useApplicationsList.ts`, `mobile/src/features/applications/hooks/useApply.ts`, `mobile/src/features/applications/screens/ApplicationDetailsScreen.tsx`, `mobile/src/features/applications/screens/ApplicationsListScreen.tsx`, `mobile/src/features/applications/screens/ApplyScreen.tsx`, `mobile/src/features/applications/types.ts`
- Test script: `mobile/src/__tests__/generated/features-applications.generated.test.tsx`
- Run at: 2026-12-26 11:19, 3.8 minutes
- Repairs used: 1 of 2
- Cases: 58/58 passed, 8 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| @/features/applications/api api apply reports a 201 as a new application and encodes the job id | Passed |
| @/features/applications/api api apply reports a 200 as an existing application | Passed |
| @/features/applications/api api apply passes a 409 through | Passed |
| @/features/applications/api api listApplications sends the optional status and accepts an empty list | Passed |
| @/features/applications/api api listApplications passes a 400 through | Passed |
| @/features/applications/api api getApplication encodes the id and returns the detail | Passed |
| @/features/applications/api api getApplication passes a 404 through | Passed |
| @/features/applications/api api submittedCvPath encodes the id, including an empty one | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails loads the application named in the route | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails requests the text 'undefined' when the route has no id | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails exposes a load error | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails opens the CV only once on a double tap | Passed |
| @/features/applications/hooks/useApplicationDetails useApplicationDetails shows a CV error and clears it on the next successful try | Passed |
| @/features/applications/hooks/useApplicationsList useApplicationsList starts with all applications | Passed |
| @/features/applications/hooks/useApplicationsList useApplicationsList reloads with the chosen filter and back to all | Passed |
| @/features/applications/hooks/useApplicationsList useApplicationsList exposes a load error | Passed |
| @/features/applications/hooks/useApply useApply loads the job, CVs and profile | Passed |
| @/features/applications/hooks/useApply useApply exposes a failure of any of the three loads | Passed |
| @/features/applications/hooks/useApply useApply requires a CV before review | Passed |
| @/features/applications/hooks/useApply useApply accepts a cover note of exactly 1000 characters | Passed |
| @/features/applications/hooks/useApply useApply rejects a cover note of 1001 characters | Passed |
| @/features/applications/hooks/useApply useApply does not submit without a selected CV | Passed |
| @/features/applications/hooks/useApply useApply sends a trimmed note and records a new application | Passed |
| @/features/applications/hooks/useApply useApply omits a blank note and opens an existing application | Passed |
| @/features/applications/hooks/useApply useApply submits twice when confirm is called twice before a re-render | Passed |
| @/features/applications/hooks/useApply useApply marks a job as not open on 409 | Passed |
| @/features/applications/hooks/useApply useApply returns to the first step for a cover note field error | Passed |
| @/features/applications/hooks/useApply useApply drops the CV and reloads after a CV field error | Passed |
| @/features/applications/hooks/useApply useApply drops the CV and reloads after a 404 | Passed |
| @/features/applications/hooks/useApply useApply stays on review after a non-API error | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen shows a spinner during the first load | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen shows the error and retries | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen shows a fallback message for an empty response | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen shows the submitted snapshot | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen uses fallbacks for missing values and a closed job | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen opens the CV and shows its error | Passed |
| @/features/applications/screens/ApplicationDetailsScreen ApplicationDetailsScreen navigates to the job and back to the job list | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen shows the loading text | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen lists applications and opens one | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen offers browsing when there are no applications | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen filters by PENDING | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen filters by ACCEPTED | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen filters by REJECTED | Passed |
| @/features/applications/screens/ApplicationsListScreen ApplicationsListScreen shows an error instead of the empty state and retries | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen shows a spinner during the first load | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen shows a load error and retries | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen links to an existing application | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen blocks a job that is not accepting applications | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen disables review when the CV library is empty | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen lists CVs, validates the choice and marks the selected one | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen counts the cover note and rejects one that is too long | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen reviews the application and allows editing | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen requires a complete profile before confirming | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen disables both actions while submitting | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen shows the success view and its two exits | Passed |
| @/features/applications/screens/ApplyScreen ApplyScreen offers only going back after a 409 | Passed |
| @/features/applications/types types module has no runtime exports | Passed |
| @/features/applications/types types ApplyRequest allows the cover note to be left out | Passed |
