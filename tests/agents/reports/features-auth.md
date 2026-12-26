# Unit testing agent: features/auth

- Component: `mobile/src/features/auth/api.ts`, `mobile/src/features/auth/components/BrandMark.tsx`, `mobile/src/features/auth/components/SignOutButton.tsx`, `mobile/src/features/auth/context/AuthContext.tsx`, `mobile/src/features/auth/hooks/useRegisterForm.ts`, `mobile/src/features/auth/hooks/useSignInForm.ts`, `mobile/src/features/auth/screens/RegisterScreen.tsx`, `mobile/src/features/auth/screens/SignInScreen.tsx`, `mobile/src/features/auth/session.ts`, `mobile/src/features/auth/types.ts`, `mobile/src/features/auth/validation.ts`
- Test script: `mobile/src/__tests__/generated/features-auth.generated.test.tsx`
- Run at: 2026-12-26 11:21, 1.5 minutes
- Repairs used: 0 of 2
- Cases: 63/63 passed, 11 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| @/features/auth/api api register posts the body without a token and resolves with nothing | Passed |
| @/features/auth/api api register passes on a 409 error | Passed |
| @/features/auth/api api login posts the credentials and returns the response | Passed |
| @/features/auth/api api login passes on a 401 error | Passed |
| @/features/auth/components/BrandMark BrandMark shows the letter P | Passed |
| @/features/auth/components/SignOutButton SignOutButton asks for confirmation and keeps the session until confirmed | Passed |
| @/features/auth/components/SignOutButton SignOutButton deletes the session when confirmed | Passed |
| @/features/auth/components/SignOutButton SignOutButton throws outside AuthProvider | Passed |
| @/features/auth/context/AuthContext AuthContext is loading until the stored session has been read | Passed |
| @/features/auth/context/AuthContext AuthContext is signed out when nothing is stored | Passed |
| @/features/auth/context/AuthContext AuthContext ignores a session read that finishes after unmount | Passed |
| @/features/auth/context/AuthContext AuthContext signIn trims the email, stores the session and returns it | Passed |
| @/features/auth/context/AuthContext AuthContext signIn throws the ApiError and stays signed out | Passed |
| @/features/auth/context/AuthContext AuthContext signOut clears the token, session and storage | Passed |
| @/features/auth/context/AuthContext AuthContext signs out with a notice on a 401 and can clear the notice | Passed |
| @/features/auth/context/AuthContext AuthContext signIn removes the expired notice | Passed |
| @/features/auth/context/AuthContext AuthContext useAuth throws outside AuthProvider | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm shows local errors and does not call the server | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm sends trimmed values and goes to sign in | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm flags a used email on 409 | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm shows server field errors on 400 | Passed |
| @/features/auth/hooks/useRegisterForm useRegisterForm shows a generic message for an unknown failure | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm starts empty without params | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm prefills the email after registration | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm ignores a non-string email and treats any registered text as true | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm shows local errors and does not call the server | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm signs in and stays submitting | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm shows the server message and allows a retry | Passed |
| @/features/auth/hooks/useSignInForm useSignInForm clears the expired notice when a valid form is sent | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen shows the title, hint and sign-in link | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen changes the subtitle for recruiters | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen shows validation errors on an empty submit | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen locks the fields while sending | Passed |
| @/features/auth/screens/RegisterScreen RegisterScreen offers sign in when the email is taken | Passed |
| @/features/auth/screens/SignInScreen SignInScreen shows the form and register link without banners | Passed |
| @/features/auth/screens/SignInScreen SignInScreen shows the success and expired banners | Passed |
| @/features/auth/screens/SignInScreen SignInScreen shows validation errors | Passed |
| @/features/auth/screens/SignInScreen SignInScreen submits from the keyboard and shows the server error | Passed |
| @/features/auth/session session loadSession accepts the role STUDENT | Passed |
| @/features/auth/session session loadSession accepts the role RECRUITER | Passed |
| @/features/auth/session session loadSession accepts the role ADMINISTRATOR | Passed |
| @/features/auth/session session loadSession returns null for stored value null | Passed |
| @/features/auth/session session loadSession returns null for stored value "" | Passed |
| @/features/auth/session session loadSession returns null for stored value "not json" | Passed |
| @/features/auth/session session loadSession returns null for stored value "null" | Passed |
| @/features/auth/session session loadSession returns null for stored value "{}" | Passed |
| @/features/auth/session session loadSession returns null for stored value "{\"token\":1,\"userId\":\"u\",\"role\":\"STUDENT\"}" | Passed |
| @/features/auth/session session loadSession returns null for stored value "{\"token\":\"t\",\"userId\":2,\"role\":\"STUDENT\"}" | Passed |
| @/features/auth/session session loadSession returns null for stored value "{\"token\":\"t\",\"userId\":\"u\",\"role\":\"GUEST\"}" | Passed |
| @/features/auth/session session loadSession accepts empty strings | Passed |
| @/features/auth/session session loadSession returns null when storage fails | Passed |
| @/features/auth/session session saveSession writes JSON and swallows storage errors | Passed |
| @/features/auth/session session clearSession deletes the key and swallows storage errors | Passed |
| @/features/auth/types types module has no runtime exports | Passed |
| @/features/auth/types types describe the login request and response shapes | Passed |
| @/features/auth/validation validation signInProblems accepts a valid email with spaces around it | Passed |
| @/features/auth/validation validation signInProblems rejects blank and malformed input | Passed |
| @/features/auth/validation validation signInProblems accepts a whitespace-only password | Passed |
| @/features/auth/validation validation registerProblems accepts a password of 8 characters | Passed |
| @/features/auth/validation validation registerProblems accepts a password of 72 characters | Passed |
| @/features/auth/validation validation registerProblems rejects a password of 7 characters | Passed |
| @/features/auth/validation validation registerProblems rejects a password of 73 characters | Passed |
| @/features/auth/validation validation registerProblems reports blank fields and a missing role | Passed |
