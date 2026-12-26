# Unit testing agent: features/admin/screens

- Component: `mobile/src/features/admin/screens/JobListScreen.tsx`, `mobile/src/features/admin/screens/JobModerationScreen.tsx`, `mobile/src/features/admin/screens/UserDetailsScreen.tsx`, `mobile/src/features/admin/screens/UserListScreen.tsx`, `mobile/src/features/admin/screens/VerificationDetailsScreen.tsx`, `mobile/src/features/admin/screens/VerificationListScreen.tsx`
- Test script: `mobile/src/__tests__/generated/features-admin-screens.generated.test.tsx`
- Run at: 2026-12-26 11:11, 2.2 minutes
- Repairs used: 0 of 2
- Cases: 61/61 passed, 6 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| JobListScreen JobListScreen shows each job with badges and the Vietnam posting date | Passed |
| JobListScreen JobListScreen falls back to the raw state when it has no label | Passed |
| JobListScreen JobListScreen opens the job when a row is pressed | Passed |
| JobListScreen JobListScreen wires the search field, button and visibility filter | Passed |
| JobListScreen JobListScreen shows the empty message for no results | Passed |
| JobListScreen JobListScreen shows loading and hides old results | Passed |
| JobListScreen JobListScreen shows an error with retry and no list | Passed |
| JobModerationScreen JobModerationScreen shows only the spinner on first load | Passed |
| JobModerationScreen JobModerationScreen keeps the job visible during a reload | Passed |
| JobModerationScreen JobModerationScreen with no job and error Not found shows a retry | Passed |
| JobModerationScreen JobModerationScreen with no job and error null shows a retry | Passed |
| JobModerationScreen JobModerationScreen shows the details and empty history | Passed |
| JobModerationScreen JobModerationScreen shows placeholders for missing values | Passed |
| JobModerationScreen JobModerationScreen lists history entries | Passed |
| JobModerationScreen JobModerationScreen shows success, action error and load error over the job | Passed |
| JobModerationScreen JobModerationScreen opens the sheet from the hide button | Passed |
| JobModerationScreen JobModerationScreen hide sheet takes a category and note, sends and closes | Passed |
| JobModerationScreen JobModerationScreen restore sheet takes a reason | Passed |
| JobModerationScreen JobModerationScreen locks the sheet while busy | Passed |
| UserDetailsScreen UserDetailsScreen shows the spinner on first load | Passed |
| UserDetailsScreen UserDetailsScreen with no user and error Forbidden shows a retry | Passed |
| UserDetailsScreen UserDetailsScreen with no user and error null shows a retry | Passed |
| UserDetailsScreen UserDetailsScreen shows an active account and can open the suspend sheet | Passed |
| UserDetailsScreen UserDetailsScreen does not let an admin suspend their own account | Passed |
| UserDetailsScreen UserDetailsScreen shows history, role fallback and missing name | Passed |
| UserDetailsScreen UserDetailsScreen suspend sheet edits the reason, sends true and closes | Passed |
| UserDetailsScreen UserDetailsScreen shows the reason error in place of the hint | Passed |
| UserDetailsScreen UserDetailsScreen reactivates a suspended account | Passed |
| UserDetailsScreen UserDetailsScreen shows banners and retries a failed reload | Passed |
| UserDetailsScreen UserDetailsScreen locks the sheet while busy | Passed |
| UserListScreen UserListScreen shows account rows and opens one | Passed |
| UserListScreen UserListScreen falls back to raw role and state values | Passed |
| UserListScreen UserListScreen wires search and both filters | Passed |
| UserListScreen UserListScreen button adminUsers.jobsButton navigates to /(admin)/jobs | Passed |
| UserListScreen UserListScreen button adminUsers.verificationsButton navigates to /(admin)/verifications | Passed |
| UserListScreen UserListScreen puts the sign out button in the header | Passed |
| UserListScreen UserListScreen shows the empty message | Passed |
| UserListScreen UserListScreen shows loading and hides old results | Passed |
| UserListScreen UserListScreen shows an error with retry and no list | Passed |
| VerificationDetailsScreen VerificationDetailsScreen shows the spinner on first load | Passed |
| VerificationDetailsScreen VerificationDetailsScreen with no request and error Not found shows a retry | Passed |
| VerificationDetailsScreen VerificationDetailsScreen with no request and error null shows a retry | Passed |
| VerificationDetailsScreen VerificationDetailsScreen shows a pending request with its profile and actions | Passed |
| VerificationDetailsScreen VerificationDetailsScreen shows placeholders for an empty profile | Passed |
| VerificationDetailsScreen VerificationDetailsScreen has no decision buttons for status VERIFIED | Passed |
| VerificationDetailsScreen VerificationDetailsScreen has no decision buttons for status REJECTED | Passed |
| VerificationDetailsScreen VerificationDetailsScreen has no decision buttons for status UNKNOWN | Passed |
| VerificationDetailsScreen VerificationDetailsScreen dates history by review time, else submission time | Passed |
| VerificationDetailsScreen VerificationDetailsScreen sheet for VERIFIED edits, sends and closes | Passed |
| VerificationDetailsScreen VerificationDetailsScreen sheet for REJECTED edits, sends and closes | Passed |
| VerificationDetailsScreen VerificationDetailsScreen shows the note error and banners | Passed |
| VerificationDetailsScreen VerificationDetailsScreen locks the sheet while busy | Passed |
| VerificationListScreen VerificationListScreen shows a PENDING row | Passed |
| VerificationListScreen VerificationListScreen shows a VERIFIED row | Passed |
| VerificationListScreen VerificationListScreen shows a REJECTED row | Passed |
| VerificationListScreen VerificationListScreen shows a UNKNOWN row | Passed |
| VerificationListScreen VerificationListScreen opens a request | Passed |
| VerificationListScreen VerificationListScreen selects and changes the status filter | Passed |
| VerificationListScreen VerificationListScreen shows the empty message | Passed |
| VerificationListScreen VerificationListScreen shows loading and hides old results | Passed |
| VerificationListScreen VerificationListScreen shows an error with retry and no list | Passed |
