# Mobile test IDs

Shared buttons and fields use the screen prefix and the lower-camel-case English label. Choice IDs append the option value. Repeated application and account rows use their API IDs. The source rules are in `mobile/src/lib/testId.ts`.

| Screen | Controls |
|---|---|
| signIn | `signIn.email`, `signIn.password`, `signIn.logIn`, `signIn.register` |
| register | `register.fullName`, `register.email`, `register.password`, `register.signIn` |
| explore | `explore.myProfile`, `explore.myApplications`, `explore.filters`, `explore.search`, `explore.job.{jobId}` |
| apply | `apply.manageCvs`, `apply.cv.{cvId}`, `apply.reviewApplication`, `apply.confirmSubmission` |
| cvs | `cvs.upload`, `cvs.retry` |
| profile | `profile.fullName`, `profile.contactEmail`, `profile.phone`, `profile.education`, `profile.skills`, `profile.experience`, `profile.availability`, `profile.addLink`, `profile.saveProfile`, `profile.label{index}`, `profile.url{index}` |
| myApplications | `myApplications.view.{applicationId}`, `myApplications.applicationStatus.{status}` |
| application | `application.openSubmittedPdf`, `application.viewJob` |
| postings | `postings.job.{jobId}`, `postings.viewApplicants` |
| applicants | `applicants.view.{applicationId}`, `applicants.applicationStatus.{status}` |
| candidate | `candidate.accept`, `candidate.reject`, `candidate.emailCandidate`, `candidate.callCandidate`, `candidate.openSubmittedPdf`, `candidate.decisionMessageOptional` |
| users | `users.nameOrEmail`, `users.searchUsers`, `users.view.{accountId}` |
| account | `account.reasonOptional`, `account.suspendAccount`, `account.reactivateAccount` |
