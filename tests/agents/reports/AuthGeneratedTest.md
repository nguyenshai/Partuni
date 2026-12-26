# Unit testing agent: auth

- Component: `backend/src/main/java/com/partuni/auth/Account.java`, `backend/src/main/java/com/partuni/auth/AccountRepository.java`, `backend/src/main/java/com/partuni/auth/AccountState.java`, `backend/src/main/java/com/partuni/auth/AuthController.java`, `backend/src/main/java/com/partuni/auth/AuthService.java`, `backend/src/main/java/com/partuni/auth/JwtService.java`, `backend/src/main/java/com/partuni/auth/LoginRequest.java`, `backend/src/main/java/com/partuni/auth/LoginResponse.java`, `backend/src/main/java/com/partuni/auth/RegisterRequest.java`, `backend/src/main/java/com/partuni/auth/Role.java`
- Test script: `backend/src/test/java/com/partuni/auth/AuthGeneratedTest.java`
- Run at: 2026-12-26 10:45, 1.9 minutes
- Repairs used: 0 of 2
- Cases: 49/49 passed, 10 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| RegisterRequestTests: RegisterRequest_rejectsABlankNameAndAMalformedEmail | Passed |
| RegisterRequestTests: RegisterRequest_rejectsValuesBeyondTheLimits | Passed |
| RegisterRequestTests: RegisterRequest_acceptsValuesAtTheLimits | Passed |
| RegisterRequestTests: RegisterRequest_trimsTheNameAndNormalizesTheEmail | Passed |
| RegisterRequestTests: RegisterRequest_requiresEveryField | Passed |
| LoginResponseTests: LoginResponse_exposesItsComponents | Passed |
| LoginResponseTests: LoginResponse_acceptsNullComponents | Passed |
| LoginRequestTests: LoginRequest_requiresEmailAndPassword | Passed |
| LoginRequestTests: LoginRequest_normalizesTheEmailButNotThePassword | Passed |
| LoginRequestTests: LoginRequest_rejectsAMalformedEmailAndABlankPassword | Passed |
| JwtServiceTests: JwtService_issueFailsForAnAccountWithoutARole | Passed |
| JwtServiceTests: JwtService_rejectsAnExpiredToken | Passed |
| JwtServiceTests: JwtService_parsesTheTokenItIssued | Passed |
| JwtServiceTests: JwtService_rejectsASecretShorterThan32Bytes | Passed |
| JwtServiceTests: JwtService_rejectsAnUnsignedToken | Passed |
| JwtServiceTests: JwtService_rejectsATokenSignedWithAnotherKey | Passed |
| JwtServiceTests: JwtService_acceptsATokenJustBeforeExpiry | Passed |
| JwtServiceTests: JwtService_rejectsMalformedEmptyAndNullTokens | Passed |
| JwtServiceTests: JwtService_rejectsMissingOrInvalidClaims | Passed |
| JwtServiceTests: JwtService_usesAStrongerAlgorithmForALongerSecret | Passed |
| AuthServiceTests: AuthService_registerRefusesAKnownEmail | Passed |
| AuthServiceTests: AuthService_loginPassesA72BytePasswordToTheEncoder | Passed |
| AuthServiceTests: AuthService_registerAcceptsA72BytePassword | Passed |
| AuthServiceTests: AuthService_loginRefusesAnOverlongPasswordEvenIfTheEncoderMatches | Passed |
| AuthServiceTests: AuthService_registerSavesAStudentAccountAndProfile | Passed |
| AuthServiceTests: AuthService_loginComparesAnUnknownEmailWithTheDummyHash | Passed |
| AuthServiceTests: AuthService_loginReturnsATokenRoleAndUserId | Passed |
| AuthServiceTests: AuthService_registerCreatesNoProfileForARecruiter | Passed |
| AuthServiceTests: AuthService_registerLetsAProfileSaveFailurePropagate | Passed |
| AuthServiceTests: AuthService_loginHidesTheSuspensionFromAWrongPassword | Passed |
| AuthServiceTests: AuthService_loginRefusesASuspendedAccountWithTheRightPassword | Passed |
| AuthServiceTests: AuthService_loginRefusesAWrongPassword | Passed |
| AuthServiceTests: AuthService_registerRefusesPasswordsOver72Bytes | Passed |
| AuthServiceTests: AuthService_registerRefusesTheAdministratorRole | Passed |
| AuthServiceTests: AuthService_registerReportsAnIntegrityViolationAsAConflict | Passed |
| AuthControllerTests: AuthController_loginReturnsTheServiceResponse | Passed |
| AuthControllerTests: AuthController_registerAnswersWithCreated | Passed |
| AuthControllerTests: AuthController_letsServiceErrorsPropagate | Passed |
| AuthControllerTests: AuthController_registerDelegatesToTheService | Passed |
| RoleTests: Role_namesAreCaseSensitive | Passed |
| RoleTests: Role_hasThreeRoles | Passed |
| AccountStateTests: AccountState_hasOnlyActiveAndSuspended | Passed |
| AccountStateTests: AccountState_hasNoLockedValue | Passed |
| AccountRepositoryTests: AccountRepository_declaresTheEmailQueries | Passed |
| AccountRepositoryTests: AccountRepository_isAJpaRepository | Passed |
| AccountTests: Account_registerGivesEveryAccountItsOwnId | Passed |
| AccountTests: Account_registerCreatesAnActiveAccountWithTheGivenValues | Passed |
| AccountTests: Account_suspendAndReactivateSwitchTheStateAndAreRepeatable | Passed |
| AccountTests: Account_registerDoesNotValidateItsArguments | Passed |
