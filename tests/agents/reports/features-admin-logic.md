# Unit testing agent: features/admin/logic

- Component: `mobile/src/features/admin/api.ts`, `mobile/src/features/admin/hooks/useAdminJobList.ts`, `mobile/src/features/admin/hooks/useJobModeration.ts`, `mobile/src/features/admin/hooks/useUserDetails.ts`, `mobile/src/features/admin/hooks/useUserList.ts`, `mobile/src/features/admin/hooks/useVerificationDetails.ts`, `mobile/src/features/admin/hooks/useVerificationList.ts`, `mobile/src/features/admin/moderation.ts`, `mobile/src/features/admin/types.ts`
- Test script: `mobile/src/__tests__/generated/features-admin-logic.generated.test.tsx`
- Run at: 2026-12-26 11:12, 1.4 minutes
- Repairs used: 0 of 2
- Cases: 43/43 passed, 9 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| @/features/admin/api api lists users with all filters and with none | Passed |
| @/features/admin/api api encodes ids in every detail path | Passed |
| @/features/admin/api api suspend and reactivate trim the reason and omit a blank one | Passed |
| @/features/admin/api api leaves the 500 character limit to the server | Passed |
| @/features/admin/api api lists jobs and verifications with their filters | Passed |
| @/features/admin/api api hide sends a trimmed note only when there is one | Passed |
| @/features/admin/api api restore and decision trim their text, even to empty | Passed |
| @/features/admin/api api passes request errors through | Passed |
| @/features/admin/hooks/useAdminJobList useAdminJobList loads without filters | Passed |
| @/features/admin/hooks/useAdminJobList useAdminJobList searches only on demand and combines filters | Passed |
| @/features/admin/hooks/useAdminJobList useAdminJobList reports a load error | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration requires a category before hiding | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration hides a job and resets the form | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration restores a hidden job after a non-blank reason | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration replaces the action result with freshly loaded data | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration reloads on a 409 conflict | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration shows other errors without reloading | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration ignores a double tap | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration does not send before the job is loaded | Passed |
| @/features/admin/hooks/useJobModeration useJobModeration requests the text undefined when the route has no id | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails loads the account and exposes the session | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails suspends with a reason | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails reactivates without sending the typed reason | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails keeps the sheet open for a reason error | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails has no reason message for a 400 without fields | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails reloads on a 409 conflict | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails closes the sheet on a network error | Passed |
| @/features/admin/hooks/useUserDetails useUserDetails ignores a double tap | Passed |
| @/features/admin/hooks/useUserList useUserList searches only on demand and combines filters | Passed |
| @/features/admin/hooks/useUserList useUserList reports a load error | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails does not send while the sheet is closed | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails requires a note | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails sends the VERIFIED decision | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails sends the REJECTED decision | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails reloads on a 409 conflict | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails shows other errors | Passed |
| @/features/admin/hooks/useVerificationDetails useVerificationDetails ignores a double tap | Passed |
| @/features/admin/hooks/useVerificationList useVerificationList starts with pending and switches filters | Passed |
| @/features/admin/hooks/useVerificationList useVerificationList reports a load error | Passed |
| @/features/admin/moderation moderation offers three hide categories | Passed |
| @/features/admin/moderation moderation requires a hide category | Passed |
| @/features/admin/moderation moderation rejects blank restore reasons and review notes | Passed |
| @/features/admin/types types module has no runtime exports | Passed |
