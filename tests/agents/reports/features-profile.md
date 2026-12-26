# Unit testing agent: features/profile

- Component: `mobile/src/features/profile/api.ts`, `mobile/src/features/profile/hooks/useProfile.ts`, `mobile/src/features/profile/profileForm.ts`, `mobile/src/features/profile/screens/ProfileScreen.tsx`
- Test script: `mobile/src/__tests__/generated/features-profile.generated.test.tsx`
- Run at: 2026-12-26 10:40, 3.7 minutes
- Repairs used: 1 of 2
- Cases: 35/35 passed, 4 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| @/features/profile/api api getProfile requests /profile and returns the profile | Passed |
| @/features/profile/api api saveProfile sends a PUT with the body | Passed |
| @/features/profile/api api getProfile and saveProfile pass request errors through | Passed |
| @/features/profile/profileForm profileForm toProfileForm turns nulls and missing links into empty values | Passed |
| @/features/profile/profileForm profileForm toProfileForm copies values and only label and url of each link | Passed |
| @/features/profile/profileForm profileForm isBlankLink is true only when both fields are blank | Passed |
| @/features/profile/profileForm profileForm buildProfileInput trims, normalizes the phone and nulls blank text | Passed |
| @/features/profile/profileForm profileForm buildProfileInput requires name and email and rejects a bad phone | Passed |
| @/features/profile/profileForm profileForm buildProfileInput accepts name, email and text at their limits | Passed |
| @/features/profile/profileForm profileForm buildProfileInput rejects values one over their limits | Passed |
| @/features/profile/profileForm profileForm buildProfileInput checks link label and url limits | Passed |
| @/features/profile/profileForm profileForm buildProfileInput keys link errors by the row index, blank rows included | Passed |
| @/features/profile/profileForm profileForm buildProfileInput accepts a link that is only a scheme | Passed |
| @/features/profile/profileForm profileForm buildProfileInput allows MAX_LINKS links and rejects one more | Passed |
| @/features/profile/hooks/useProfile useProfile fills the form from the loaded profile without guarding navigation | Passed |
| @/features/profile/hooks/useProfile useProfile stays unfilled when loading fails | Passed |
| @/features/profile/hooks/useProfile useProfile keeps the user's edits on reload | Passed |
| @/features/profile/hooks/useProfile useProfile adds, edits and removes link rows | Passed |
| @/features/profile/hooks/useProfile useProfile asks before leaving with unsaved edits and dispatches on Discard | Passed |
| @/features/profile/hooks/useProfile useProfile removes the leave guard when the edit is reverted | Passed |
| @/features/profile/hooks/useProfile useProfile save drops blank rows, stores the server values and clears the guard | Passed |
| @/features/profile/hooks/useProfile useProfile save with invalid input sets errors and sends nothing | Passed |
| @/features/profile/hooks/useProfile useProfile removeLink clears every error, including errors of other fields | Passed |
| @/features/profile/hooks/useProfile useProfile failed save keeps the input and shows the server errors | Passed |
| @/features/profile/hooks/useProfile useProfile failed save with an unknown value shows the generic message | Passed |
| @/features/profile/hooks/useProfile useProfile turns the guard off while saving and overwrites edits made meanwhile | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows a spinner during the first load | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the load error and recovers on Retry | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the loaded values and the complete badge | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the incomplete badge and validation errors | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen adds a link, shows its errors and removes it | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen disables Add link at the limit | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the too many links error | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen disables Save while saving and then shows success | Passed |
| @/features/profile/screens/ProfileScreen ProfileScreen shows the server message and field errors after a failed save | Passed |
