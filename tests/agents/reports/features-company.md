# Unit testing agent: features/company

- Component: `mobile/src/features/company/api.ts`, `mobile/src/features/company/hooks/useCompanyProfile.ts`, `mobile/src/features/company/screens/CompanyProfileScreen.tsx`, `mobile/src/features/company/types.ts`, `mobile/src/features/company/verification.ts`
- Test script: `mobile/src/__tests__/generated/features-company.generated.test.tsx`
- Run at: 2026-12-26 11:25, 3.9 minutes
- Repairs used: 1 of 2
- Cases: 57/57 passed, 5 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| api api getCompany requests the recruiter company | Passed |
| api api saveCompany sends a PUT with the body | Passed |
| api api requestVerification sends a POST with the body | Passed |
| api api passes request failures to the caller | Passed |
| useCompanyProfile useCompanyProfile fills the form from the first load | Passed |
| useCompanyProfile useCompanyProfile turns null and omitted fields into empty values | Passed |
| useCompanyProfile useCompanyProfile stays unfilled after a failed load and fills after reload | Passed |
| useCompanyProfile useCompanyProfile keeps edits and the old verification status on reload | Passed |
| useCompanyProfile useCompanyProfile requires name, description, city and email | Passed |
| useCompanyProfile useCompanyProfile rejects the email bad | Passed |
| useCompanyProfile useCompanyProfile rejects the email a@b | Passed |
| useCompanyProfile useCompanyProfile rejects the email a b@c.vn | Passed |
| useCompanyProfile useCompanyProfile rejects the phone 090123456 | Passed |
| useCompanyProfile useCompanyProfile rejects the phone 09012345678 | Passed |
| useCompanyProfile useCompanyProfile rejects the phone 1901234567 | Passed |
| useCompanyProfile useCompanyProfile rejects the phone +8490123456 | Passed |
| useCompanyProfile useCompanyProfile rejects the phone abc | Passed |
| useCompanyProfile useCompanyProfile saves trimmed values and fills from the response | Passed |
| useCompanyProfile useCompanyProfile sends null for a blank phone and industry | Passed |
| useCompanyProfile useCompanyProfile reports saving while the request is open | Passed |
| useCompanyProfile useCompanyProfile shows the server message and field errors when saving fails | Passed |
| useCompanyProfile useCompanyProfile uses a general message for a thrown non-error | Passed |
| useCompanyProfile useCompanyProfile clears the success message when the next save is invalid | Passed |
| useCompanyProfile useCompanyProfile prefills the business name once | Passed |
| useCompanyProfile useCompanyProfile validates the verification form and clears errors on reopen | Passed |
| useCompanyProfile useCompanyProfile submits trimmed verification details | Passed |
| useCompanyProfile useCompanyProfile keeps the sheet open when verification fails | Passed |
| CompanyProfileScreen CompanyProfileScreen shows loading before the first answer | Passed |
| CompanyProfileScreen CompanyProfileScreen shows a load error and retries | Passed |
| CompanyProfileScreen CompanyProfileScreen hides a reload error once the form is filled | Passed |
| CompanyProfileScreen CompanyProfileScreen shows a complete, unverified profile | Passed |
| CompanyProfileScreen CompanyProfileScreen explains an incomplete profile and hides the request button | Passed |
| CompanyProfileScreen CompanyProfileScreen shows the pending state | Passed |
| CompanyProfileScreen CompanyProfileScreen shows the verified state | Passed |
| CompanyProfileScreen CompanyProfileScreen shows the rejection note and allows another request | Passed |
| CompanyProfileScreen CompanyProfileScreen omits an empty rejection note | Passed |
| CompanyProfileScreen CompanyProfileScreen saves edited values | Passed |
| CompanyProfileScreen CompanyProfileScreen shows local field errors | Passed |
| CompanyProfileScreen CompanyProfileScreen shows server errors from saving | Passed |
| CompanyProfileScreen CompanyProfileScreen disables Save while saving | Passed |
| CompanyProfileScreen CompanyProfileScreen sends a verification request from the sheet | Passed |
| CompanyProfileScreen CompanyProfileScreen closes the sheet with Cancel and with the backdrop | Passed |
| CompanyProfileScreen CompanyProfileScreen locks the sheet while the request is open | Passed |
| CompanyProfileScreen CompanyProfileScreen shows a general verification error in the sheet | Passed |
| CompanyProfileScreen CompanyProfileScreen shows field errors instead of the sheet banner | Passed |
| types types has no runtime exports | Passed |
| types types allows a response without the verification fields | Passed |
| verification verification labels every status | Passed |
| verification verification verificationErrors accepts non-blank values | Passed |
| verification verification verificationErrors reports each blank field | Passed |
| verification verification canRequestVerification(true, null) is true | Passed |
| verification verification canRequestVerification(true, undefined) is true | Passed |
| verification verification canRequestVerification(true, REJECTED) is true | Passed |
| verification verification canRequestVerification(true, PENDING) is false | Passed |
| verification verification canRequestVerification(true, VERIFIED) is false | Passed |
| verification verification canRequestVerification(false, null) is false | Passed |
| verification verification canRequestVerification(false, REJECTED) is false | Passed |
