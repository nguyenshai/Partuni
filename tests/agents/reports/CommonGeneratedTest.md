# Unit testing agent: common

- Component: `backend/src/main/java/com/partuni/common/config/TimeConfig.java`, `backend/src/main/java/com/partuni/common/Emails.java`, `backend/src/main/java/com/partuni/common/error/ApiException.java`, `backend/src/main/java/com/partuni/common/error/BadRequestException.java`, `backend/src/main/java/com/partuni/common/error/ConflictException.java`, `backend/src/main/java/com/partuni/common/error/ErrorBody.java`, `backend/src/main/java/com/partuni/common/error/ForbiddenException.java`, `backend/src/main/java/com/partuni/common/error/GlobalExceptionHandler.java`, `backend/src/main/java/com/partuni/common/error/NotFoundException.java`, `backend/src/main/java/com/partuni/common/error/UnauthorizedException.java`, `backend/src/main/java/com/partuni/common/Phones.java`, `backend/src/main/java/com/partuni/common/security/CurrentUser.java`, `backend/src/main/java/com/partuni/common/security/JwtAuthFilter.java`, `backend/src/main/java/com/partuni/common/security/SecurityConfig.java`, `backend/src/main/java/com/partuni/common/storage/CVStorage.java`, `backend/src/main/java/com/partuni/common/storage/DatabaseCVStorage.java`, `backend/src/main/java/com/partuni/common/web/PageParams.java`
- Test script: `backend/src/test/java/com/partuni/common/CommonGeneratedTest.java`
- Run at: 2026-12-26 10:48, 2.8 minutes
- Repairs used: 0 of 2
- Cases: 94/94 passed, 17 source files
- Result: **Passed**
- Files the test never names: CVStorage.java

| Test case | Result |
| --- | --- |
| PageParamsTests: PageParams_withoutPageAndSizeIsEmpty | Passed |
| PageParamsTests: PageParams_fillsInDefaults | Passed |
| PageParamsTests: PageParams_rejectsSizeOutOfRange(int)[1] | Passed |
| PageParamsTests: PageParams_rejectsSizeOutOfRange(int)[2] | Passed |
| PageParamsTests: PageParams_rejectsSizeOutOfRange(int)[3] | Passed |
| PageParamsTests: PageParams_rejectsANegativePage | Passed |
| PageParamsTests: PageParams_acceptsSizeBoundaries(int)[1] | Passed |
| PageParamsTests: PageParams_acceptsSizeBoundaries(int)[2] | Passed |
| DatabaseCVStorageTests: DatabaseCVStorage_loadReturnsTheStoredBytes | Passed |
| DatabaseCVStorageTests: DatabaseCVStorage_storePropagatesADatabaseError | Passed |
| DatabaseCVStorageTests: DatabaseCVStorage_loadIsEmptyWithoutARow | Passed |
| DatabaseCVStorageTests: DatabaseCVStorage_rowMapperReadsTheFirstColumn | Passed |
| DatabaseCVStorageTests: DatabaseCVStorage_storeInsertsTheBytes | Passed |
| SecurityConfigTests: SecurityConfig_passwordEncoderUsesBcrypt | Passed |
| SecurityConfigTests: SecurityConfig_writesJsonFor401And403 | Passed |
| SecurityConfigTests: SecurityConfig_appliesRoleRulesByPathAndProtectsUnlistedPaths | Passed |
| SecurityConfigTests: SecurityConfig_addsTheJwtFilterAndDisablesStatefulLogin | Passed |
| SecurityConfigTests: SecurityConfig_configuresCorsForEveryPath | Passed |
| SecurityConfigTests: SecurityConfig_propagatesABuildFailure | Passed |
| JwtAuthFilterTests: JwtAuthFilter_ignoresASuspendedAccount | Passed |
| JwtAuthFilterTests: JwtAuthFilter_authenticatesAnActiveAccountUsingItsStoredRole | Passed |
| JwtAuthFilterTests: JwtAuthFilter_propagatesARepositoryFailure | Passed |
| JwtAuthFilterTests: JwtAuthFilter_ignoresAnInvalidToken | Passed |
| JwtAuthFilterTests: JwtAuthFilter_passesThroughWithoutABearerHeader(String)[1] | Passed |
| JwtAuthFilterTests: JwtAuthFilter_passesThroughWithoutABearerHeader(String)[2] | Passed |
| JwtAuthFilterTests: JwtAuthFilter_passesThroughWithoutABearerHeader(String)[3] | Passed |
| JwtAuthFilterTests: JwtAuthFilter_passesThroughWithoutABearerHeader(String)[4] | Passed |
| JwtAuthFilterTests: JwtAuthFilter_passesThroughWithoutABearerHeader(String)[5] | Passed |
| JwtAuthFilterTests: JwtAuthFilter_ignoresADeletedAccount | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_treatsAnUnparsablePathIdAsNotFound | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_omitsFieldsWhenThereAreNoFieldErrors | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_mapsAnUnsupportedContentTypeTo400 | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_dropsFieldsOnOtherStatuses | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_reportsAMalformedBody | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_mapsAStaleWriteTo409 | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_reportsAMissingParameter | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_mapsAnUnknownRouteTo404 | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_usesADefaultMessageWithoutDetail | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_keepsAFrameworkClientStatusAndDetail | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_mapsAWrongMethodTo405 | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_reportsAMissingPart | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_reportsAMalformedUpload | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_hidesServerErrors | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_reportsAnOversizedUpload | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_keepsFieldsOnA400 | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_reportsAnUnparsableQueryValue | Passed |
| GlobalExceptionHandlerTests: GlobalExceptionHandler_keepsTheFirstMessagePerInvalidField | Passed |
| ErrorBodyTests: ErrorBody_ofHasNoFields | Passed |
| ApiExceptionTests: ConflictException_is409 | Passed |
| ApiExceptionTests: ApiException_rejectsANullFieldValue | Passed |
| ApiExceptionTests: ApiException_turnsNullAndEmptyFieldsIntoNull | Passed |
| ApiExceptionTests: BadRequestException_is400WithOptionalFields | Passed |
| ApiExceptionTests: ForbiddenException_is403 | Passed |
| ApiExceptionTests: NotFoundException_is404 | Passed |
| ApiExceptionTests: ApiException_keepsStatusMessageAndACopyOfFields | Passed |
| ApiExceptionTests: UnauthorizedException_is401 | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[1] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[2] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[3] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[4] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[5] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[6] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[7] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[8] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[9] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[10] | Passed |
| PhonesTests: Phones_rejectsOtherInput(String)[11] | Passed |
| PhonesTests: Phones_acceptsVietnameseNumbers(String)[1] | Passed |
| PhonesTests: Phones_acceptsVietnameseNumbers(String)[2] | Passed |
| PhonesTests: Phones_acceptsVietnameseNumbers(String)[3] | Passed |
| PhonesTests: Phones_acceptsVietnameseNumbers(String)[4] | Passed |
| PhonesTests: Phones_acceptsVietnameseNumbers(String)[5] | Passed |
| PhonesTests: Phones_normalizeReturnsEmptyForSeparatorsOnly | Passed |
| PhonesTests: Phones_messageDescribesTheRule | Passed |
| PhonesTests: Phones_normalizeTurnsNullAndBlankIntoNull | Passed |
| PhonesTests: Phones_normalizeRemovesSeparators | Passed |
| EmailsTests: Emails_lengthLimitIs254 | Passed |
| EmailsTests: Emails_acceptsConsecutiveDotsInTheDomain | Passed |
| EmailsTests: Emails_normalizeIgnoresTheDefaultLocale | Passed |
| EmailsTests: Emails_normalizeTrimsAndLowercases | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[1] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[2] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[3] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[4] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[5] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[6] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[7] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[8] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[9] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[10] | Passed |
| EmailsTests: Emails_rejectsMalformedAddresses(String)[11] | Passed |
| EmailsTests: Emails_acceptsOrdinaryAddresses(String)[1] | Passed |
| EmailsTests: Emails_acceptsOrdinaryAddresses(String)[2] | Passed |
| TimeConfigTests: TimeConfig_clockIsUtcAndTicksInMicroseconds | Passed |
