# Unit testing agent: features/applicants

- Component: `mobile/src/features/applicants/api.ts`, `mobile/src/features/applicants/contact.ts`, `mobile/src/features/applicants/hooks/useApplicantDetails.ts`, `mobile/src/features/applicants/hooks/useApplicantsList.ts`, `mobile/src/features/applicants/screens/ApplicantDetailsScreen.tsx`, `mobile/src/features/applicants/screens/ApplicantsListScreen.tsx`, `mobile/src/features/applicants/types.ts`
- Test script: `mobile/src/__tests__/generated/features-applicants.generated.test.tsx`
- Run at: 2026-12-26 11:44, 3.6 minutes
- Repairs used: 1 of 2
- Cases: 53/53 passed, 7 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| api api listApplicants without status or page sends no size and encodes the job id | Passed |
| api api listApplicants sends the page size for page 0 and the status | Passed |
| api api getApplicant requests the encoded application | Passed |
| api api decide posts the decision body | Passed |
| api api applicantCvPath builds an encoded path | Passed |
| api api getApplicant passes on a request error | Passed |
| contact contact MAX_DECISION_MESSAGE is 500 | Passed |
| contact contact mailtoUrl encodes the address and subject but keeps @ | Passed |
| contact contact mailtoUrl uses a default subject only for a null title | Passed |
| contact contact telUrl prefixes the phone without cleaning it | Passed |
| useApplicantDetails useApplicantDetails loads the application from the route id | Passed |
| useApplicantDetails useApplicantDetails reports a load failure | Passed |
| useApplicantDetails useApplicantDetails send trims the message and shows the accepted result | Passed |
| useApplicantDetails useApplicantDetails send omits a blank message when rejecting | Passed |
| useApplicantDetails useApplicantDetails send ignores a second call while the first is pending | Passed |
| useApplicantDetails useApplicantDetails send returns to choose with the field error on 400 | Passed |
| useApplicantDetails useApplicantDetails send has no message error for a 400 without that field | Passed |
| useApplicantDetails useApplicantDetails send reloads the application on 409 | Passed |
| useApplicantDetails useApplicantDetails send shows other errors on the details step | Passed |
| useApplicantDetails useApplicantDetails openCv opens the PDF path with the file name | Passed |
| useApplicantDetails useApplicantDetails openCv shows a failure and allows a retry | Passed |
| useApplicantDetails useApplicantDetails openCv ignores a double tap | Passed |
| useApplicantDetails useApplicantDetails openLink opens a web link regardless of scheme case | Passed |
| useApplicantDetails useApplicantDetails openLink blocks a non-web link when web only | Passed |
| useApplicantDetails useApplicantDetails openLink reports a link that cannot be opened | Passed |
| useApplicantsList useApplicantsList loads the first page of all statuses | Passed |
| useApplicantsList useApplicantsList choose reloads with the chosen status | Passed |
| useApplicantsList useApplicantsList loadMore appends the next page without duplicates | Passed |
| useApplicantsList useApplicantsList marks a 403 as forbidden and clears it after a good reload | Passed |
| useApplicantsList useApplicantsList does not mark other errors as forbidden | Passed |
| useApplicantsList useApplicantsList requests the text undefined when the job id is missing | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows a spinner during the first load | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows a load error and retries | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows a fallback message for an empty response | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows the submitted information | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen uses fallbacks and hides actions for a decided application without contacts | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen email and call buttons open their links | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen opens web portfolio links and refuses others | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen opens the CV and shows a failure | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen choose step requires a choice and can be cancelled | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen confirm step summarises a rejection and can go back | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen confirms an acceptance with a message | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen disables the confirm step while sending | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen shows the field error on the choose step | Passed |
| ApplicantDetailsScreen ApplicantDetailsScreen keeps old data with Retry when the reload after a 409 fails | Passed |
| ApplicantsListScreen ApplicantsListScreen shows loading text and the job title | Passed |
| ApplicantsListScreen ApplicantsListScreen lists applicants and opens one | Passed |
| ApplicantsListScreen ApplicantsListScreen shows a different empty text after filtering | Passed |
| ApplicantsListScreen ApplicantsListScreen retries after an error | Passed |
| ApplicantsListScreen ApplicantsListScreen hides Retry for a forbidden job | Passed |
| ApplicantsListScreen ApplicantsListScreen keeps the rows when Load more fails, then loads the rest | Passed |
| types types module exports no runtime values | Passed |
| types types DecisionRequest allows the message to be omitted | Passed |
