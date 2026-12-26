# Unit testing agent: company

- Component: `backend/src/main/java/com/partuni/company/Company.java`, `backend/src/main/java/com/partuni/company/CompanyController.java`, `backend/src/main/java/com/partuni/company/CompanyRepository.java`, `backend/src/main/java/com/partuni/company/CompanyRequest.java`, `backend/src/main/java/com/partuni/company/CompanyResponse.java`, `backend/src/main/java/com/partuni/company/CompanyService.java`, `backend/src/main/java/com/partuni/company/VerificationDecision.java`, `backend/src/main/java/com/partuni/company/VerificationDetail.java`, `backend/src/main/java/com/partuni/company/VerificationInput.java`, `backend/src/main/java/com/partuni/company/VerificationRepository.java`, `backend/src/main/java/com/partuni/company/VerificationRequest.java`, `backend/src/main/java/com/partuni/company/VerificationResponse.java`, `backend/src/main/java/com/partuni/company/VerificationService.java`, `backend/src/main/java/com/partuni/company/VerificationStatus.java`, `backend/src/main/java/com/partuni/company/VerificationSummary.java`
- Test script: `backend/src/test/java/com/partuni/company/CompanyGeneratedTest.java`
- Run at: 2026-12-26 10:50, 2.7 minutes
- Repairs used: 0 of 2
- Cases: 78/78 passed, 15 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| VerificationServiceTests: verificationServiceDecideRefusesARequestWithoutAVersion | Passed |
| VerificationServiceTests: verificationServiceGetShowsTheReviewerEmail | Passed |
| VerificationServiceTests: verificationServiceRequestRejectsAnIncompleteCompany | Passed |
| VerificationServiceTests: verificationServiceRequestIsAllowedAfterARejection | Passed |
| VerificationServiceTests: verificationServiceDecideRejectsAndRemovesTheBadge | Passed |
| VerificationServiceTests: verificationServiceRequestConflictsWhilePending | Passed |
| VerificationServiceTests: verificationServiceDecideAcceptsA500CharacterNote | Passed |
| VerificationServiceTests: verificationServiceDecideRefusesAStaleVersion | Passed |
| VerificationServiceTests: verificationServiceGetOfAnUnknownIdIsNotFound | Passed |
| VerificationServiceTests: verificationServiceGetWithoutItsCompanyIsNotFound | Passed |
| VerificationServiceTests: verificationServiceRequestAcceptsTheMaximumLengths | Passed |
| VerificationServiceTests: verificationServiceDecideAcceptsAMatchingVersionOf127 | Passed |
| VerificationServiceTests: verificationServiceDecideRefusesAMatchingVersionAbove127 | Passed |
| VerificationServiceTests: verificationServiceDecideRefusesAnAlreadyDecidedRequest | Passed |
| VerificationServiceTests: verificationServiceDecideRejectsA501CharacterNote | Passed |
| VerificationServiceTests: verificationServiceOnRenamedUpdatesAPendingRequest | Passed |
| VerificationServiceTests: verificationServiceDecideReportsAllMissingFields | Passed |
| VerificationServiceTests: verificationServiceListFiltersByStatus | Passed |
| VerificationServiceTests: verificationServiceDecideWithoutItsCompanyIsNotFound | Passed |
| VerificationServiceTests: verificationServiceRequestRejectsTooLongValues | Passed |
| VerificationServiceTests: verificationServiceDecideVerifiesTheCompany | Passed |
| VerificationServiceTests: verificationServiceGetReturnsTheDetailWithHistory | Passed |
| VerificationServiceTests: verificationServiceDecideChecksNotFoundBeforeBadInput | Passed |
| VerificationServiceTests: verificationServiceOnRenamedLeavesARejectedRequestAlone | Passed |
| VerificationServiceTests: verificationServiceGetToleratesAMissingReviewerAccount | Passed |
| VerificationServiceTests: verificationServiceOnRenamedRemovesTheBadgeAndOpensANewRequest | Passed |
| VerificationServiceTests: verificationServiceListWithoutAStatusReturnsAll | Passed |
| VerificationServiceTests: verificationServiceRequestConflictsWhenAlreadyVerified | Passed |
| VerificationServiceTests: verificationServiceRequestSavesATrimmedPendingRequest | Passed |
| VerificationServiceTests: verificationServiceNewestReturnsTheRepositoryResult | Passed |
| VerificationServiceTests: verificationServiceOnRenamedWithoutARequestDoesNothing | Passed |
| VerificationServiceTests: verificationServiceRequestReportsEveryErrorWhenThereIsNoCompany | Passed |
| VerificationSummaryTests: verificationSummaryCopiesTheRequest | Passed |
| VerificationStatusTests: verificationStatusHasThreeValuesAndRejectsUnknownNames | Passed |
| VerificationResponseTests: verificationResponseCopiesTheRequest | Passed |
| VerificationRequestTests: verificationRequestDecideRecordsTheReview | Passed |
| VerificationRequestTests: verificationRequestRenamedToChangesOnlyTheCompanyName | Passed |
| VerificationRequestTests: verificationRequestStartsPendingAndUndecided | Passed |
| VerificationRepositoryTests: verificationRepositoryIsAJpaRepositoryWithOrderedQueries | Passed |
| VerificationInputTests: verificationInputKeepsTheRawValues | Passed |
| VerificationDetailTests: verificationDetailHoldsCompanyInfoAndHistory | Passed |
| VerificationDecisionTests: verificationDecisionHoldsItsValuesAndOffersTwoOutcomes | Passed |
| CompanyServiceTests: companyServiceGetIncludesTheNewestVerification | Passed |
| CompanyServiceTests: companyServiceSaveWithANewNameOpensARenameReview | Passed |
| CompanyServiceTests: companyServiceSaveRetriesAsAnUpdateAfterAConcurrentFirstSave | Passed |
| CompanyServiceTests: companyServiceSaveGivesUpWhenTheRetryAlsoFails | Passed |
| CompanyServiceTests: companyServiceFindByRecruiterReturnsTheRepositoryResult | Passed |
| CompanyServiceTests: companyServiceFirstSaveCreatesTheCompanyWithoutARenameReview | Passed |
| CompanyServiceTests: companyServiceGetWithoutACompanyReturnsEmpty | Passed |
| CompanyServiceTests: companyServiceSaveWithTheSameNameDoesNotOpenAReview | Passed |
| CompanyResponseTests: companyResponseWithoutARequestHasNoStatusOrNote | Passed |
| CompanyResponseTests: companyResponseEmptyHasNullFieldsAndIsIncomplete | Passed |
| CompanyResponseTests: companyResponseHidesTheNoteOfAVerifiedRequest | Passed |
| CompanyResponseTests: companyResponseShowsTheNoteOfARejectedRequest | Passed |
| CompanyRequestTests: companyRequestKeepsNullsAsNull | Passed |
| CompanyRequestTests: companyRequestRemovesPhoneSeparators | Passed |
| CompanyRequestTests: companyRequestTrimsTextFields | Passed |
| CompanyRequestTests: companyRequestTurnsBlankOptionalFieldsIntoNullButKeepsBlankRequiredOnesEmpty | Passed |
| CompanyRepositoryTests: companyRepositoryIsAJpaRepositoryWithALookupByRecruiter | Passed |
| CompanyControllerTests: companyControllerRequestVerificationAnswersCreated | Passed |
| CompanyControllerTests: companyControllerGetReturnsTheCallersCompany | Passed |
| CompanyControllerTests: companyControllerRequestVerificationDelegatesForTheCaller | Passed |
| CompanyControllerTests: companyControllerPutSavesForTheCaller | Passed |
| CompanyControllerTests: companyControllerRequestVerificationPropagatesAConflict | Passed |
| CompanyTests: companyEmailLengthBoundaryIs254 | Passed |
| CompanyTests: companyNewInstanceHasIdAndOwnerButNoProfile | Passed |
| CompanyTests: companyIsIncompleteWhenARequiredTextIsMissing(String)[1] | Passed |
| CompanyTests: companyIsIncompleteWhenARequiredTextIsMissing(String)[2] | Passed |
| CompanyTests: companyIsIncompleteWhenARequiredTextIsMissing(String)[3] | Passed |
| CompanyTests: companyIsIncompleteWithAnInvalidEmail(String)[1] | Passed |
| CompanyTests: companyIsIncompleteWithAnInvalidEmail(String)[2] | Passed |
| CompanyTests: companyIsIncompleteWithAnInvalidEmail(String)[3] | Passed |
| CompanyTests: companyIsIncompleteWithAnInvalidEmail(String)[4] | Passed |
| CompanyTests: companyIsIncompleteWithAnInvalidEmail(String)[5] | Passed |
| CompanyTests: companyIsIncompleteWithAnInvalidEmail(String)[6] | Passed |
| CompanyTests: companyUpdateStoresEveryField | Passed |
| CompanyTests: companyIsCompleteWithoutOptionalFields | Passed |
| CompanyTests: companyMarkVerifiedSetsAndClearsTheBadge | Passed |
