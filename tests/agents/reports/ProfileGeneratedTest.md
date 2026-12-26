# Unit testing agent: profile

- Component: `backend/src/main/java/com/partuni/profile/PortfolioLinkDto.java`, `backend/src/main/java/com/partuni/profile/ProfileController.java`, `backend/src/main/java/com/partuni/profile/ProfileService.java`, `backend/src/main/java/com/partuni/profile/StudentProfile.java`, `backend/src/main/java/com/partuni/profile/StudentProfileInput.java`, `backend/src/main/java/com/partuni/profile/StudentProfileRepository.java`, `backend/src/main/java/com/partuni/profile/StudentProfileResponse.java`
- Test script: `backend/src/test/java/com/partuni/profile/ProfileGeneratedTest.java`
- Run at: 2026-12-26 10:52, 1.9 minutes
- Repairs used: 0 of 2
- Cases: 31/31 passed, 7 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| DataTypeTests: StudentProfileRepository_isAJpaRepository | Passed |
| DataTypeTests: PortfolioLinkDto_keepsItsValuesAndAllowsNull | Passed |
| DataTypeTests: StudentProfileResponse_comparesByValue | Passed |
| DataTypeTests: StudentProfileInput_keepsItsValuesAndAllowsNullLinks | Passed |
| StudentProfileTests: StudentProfile_replaceOverwritesEveryFieldIncludingWithNull | Passed |
| StudentProfileTests: StudentProfile_constructorSetsOnlyTheIdNameAndEmail | Passed |
| StudentProfileTests: StudentProfile_settersChangeTheNameAndEmailWithoutValidation | Passed |
| StudentProfileTests: StudentProfile_noArgumentConstructorLeavesTheProfileEmpty | Passed |
| ProfileControllerTests: ProfileController_getReturnsTheCallersProfile | Passed |
| ProfileControllerTests: ProfileController_getFailsWithoutAnAuthenticatedUser | Passed |
| ProfileControllerTests: ProfileController_replacePassesTheBodyToTheService | Passed |
| ProfileControllerTests: ProfileController_replaceTurnsAMissingBodyIntoAnEmptyInput | Passed |
| ProfileControllerTests: ProfileController_replaceLetsValidationErrorsThrough | Passed |
| ProfileServiceTests: ProfileService_replaceCreatesTheProfileWhenNoneExists | Passed |
| ProfileServiceTests: ProfileService_replaceTrimsAndSavesEveryField | Passed |
| ProfileServiceTests: ProfileService_replaceRejectsAHostWithAnUnderscore | Passed |
| ProfileServiceTests: ProfileService_getCreatesAnEmptyProfileWhenNoneExists | Passed |
| ProfileServiceTests: ProfileService_replaceRejectsUrlsThatAreNotHttpLinksWithAHost | Passed |
| ProfileServiceTests: ProfileService_replaceRequiresLabelAndUrlForNullOrBlankLinks | Passed |
| ProfileServiceTests: ProfileService_portfolioLinksPropagatesADatabaseFailure | Passed |
| ProfileServiceTests: ProfileService_replaceAcceptsAnInternationalPhone | Passed |
| ProfileServiceTests: ProfileService_portfolioLinksMapsEachRowToALink | Passed |
| ProfileServiceTests: ProfileService_replaceRejectsElevenLinksAndDoesNotValidateTheEleventh | Passed |
| ProfileServiceTests: ProfileService_replaceRejectsAPhoneMadeOnlyOfSeparators | Passed |
| ProfileServiceTests: ProfileService_replaceReportsInvalidEmailAndPhone | Passed |
| ProfileServiceTests: ProfileService_replaceRejectsMissingRequiredFieldsAndSavesNothing | Passed |
| ProfileServiceTests: ProfileService_replaceSavesLinksInOrderAfterDeletingTheOldOnes | Passed |
| ProfileServiceTests: ProfileService_getReturnsTheStoredProfileWithItsLinks | Passed |
| ProfileServiceTests: ProfileService_replaceAcceptsValuesAtTheMaximumLengths | Passed |
| ProfileServiceTests: ProfileService_replaceRejectsValuesOneOverTheMaximumLengths | Passed |
| ProfileServiceTests: ProfileService_toResponseIsIncompleteWithoutANameOrAValidEmail | Passed |
