package com.partuni.company;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.security.CurrentUser;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.entry;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the company profile and company verification classes. */
class CompanyGeneratedTest {

    private static final Instant NOW = Instant.parse("2026-01-02T03:04:05Z");
    private static final Instant EARLIER = Instant.parse("2025-12-01T00:00:00Z");

    private static Company completeCompany(UUID recruiterId) {
        Company company = new Company(recruiterId);
        company.update("Acme", "We build", "Hanoi", "hr@acme.vn", "https://acme.vn", "0901234567", "IT");
        return company;
    }

    private static VerificationRequest verification(UUID companyId) {
        return new VerificationRequest(companyId, "Acme", "Acme JSC", "REF-1", EARLIER);
    }

    private static VerificationRequest decided(UUID companyId, VerificationStatus status) {
        VerificationRequest request = verification(companyId);
        request.decide(status, "note", UUID.randomUUID(), NOW);
        return request;
    }

    private static CompanyRequest companyRequest(String name) {
        return new CompanyRequest(name, "We build", "Hanoi", "hr@acme.vn", null, null, null);
    }

    @Nested
    class CompanyTests {
        @Test
        void companyNewInstanceHasIdAndOwnerButNoProfile() {
            UUID recruiterId = UUID.randomUUID();
            Company company = new Company(recruiterId);

            assertThat(company.getId()).isNotNull();
            assertThat(company.getRecruiterAccountId()).isEqualTo(recruiterId);
            assertThat(company.getName()).isNull();
            assertThat(company.isVerified()).isFalse();
            assertThat(company.isComplete()).isFalse();
        }

        @Test
        void companyUpdateStoresEveryField() {
            Company company = completeCompany(UUID.randomUUID());

            assertThat(company.getName()).isEqualTo("Acme");
            assertThat(company.getDescription()).isEqualTo("We build");
            assertThat(company.getCity()).isEqualTo("Hanoi");
            assertThat(company.getContactEmail()).isEqualTo("hr@acme.vn");
            assertThat(company.getWebsite()).isEqualTo("https://acme.vn");
            assertThat(company.getPhone()).isEqualTo("0901234567");
            assertThat(company.getIndustry()).isEqualTo("IT");
            assertThat(company.isComplete()).isTrue();
        }

        @Test
        void companyIsCompleteWithoutOptionalFields() {
            Company company = new Company(UUID.randomUUID());
            company.update("A", "B", "C", "a@b.co", null, null, null);

            assertThat(company.isComplete()).isTrue();
        }

        @ParameterizedTest
        @NullSource
        @ValueSource(strings = {"", "   "})
        void companyIsIncompleteWhenARequiredTextIsMissing(String missing) {
            Company noName = new Company(UUID.randomUUID());
            noName.update(missing, "B", "C", "a@b.co", null, null, null);
            Company noDescription = new Company(UUID.randomUUID());
            noDescription.update("A", missing, "C", "a@b.co", null, null, null);
            Company noCity = new Company(UUID.randomUUID());
            noCity.update("A", "B", missing, "a@b.co", null, null, null);

            assertThat(noName.isComplete()).isFalse();
            assertThat(noDescription.isComplete()).isFalse();
            assertThat(noCity.isComplete()).isFalse();
        }

        @ParameterizedTest
        @NullSource
        @ValueSource(strings = {"", "plain", "a@b", "a b@c.vn", "a@@c.vn"})
        void companyIsIncompleteWithAnInvalidEmail(String email) {
            Company company = new Company(UUID.randomUUID());
            company.update("A", "B", "C", email, null, null, null);

            assertThat(company.isComplete()).isFalse();
        }

        @Test
        void companyEmailLengthBoundaryIs254() {
            Company company = new Company(UUID.randomUUID());
            company.update("A", "B", "C", "a".repeat(248) + "@b.com", null, null, null);
            assertThat(company.isComplete()).isTrue();

            company.update("A", "B", "C", "a".repeat(249) + "@b.com", null, null, null);
            assertThat(company.isComplete()).isFalse();
        }

        @Test
        void companyMarkVerifiedSetsAndClearsTheBadge() {
            Company company = new Company(UUID.randomUUID());

            company.markVerified(true);
            assertThat(company.isVerified()).isTrue();

            company.markVerified(false);
            assertThat(company.isVerified()).isFalse();
        }
    }

    @Nested
    class CompanyControllerTests {
        private final CompanyService companyService = mock(CompanyService.class);
        private final VerificationService verificationService = mock(VerificationService.class);
        private final CompanyController controller = new CompanyController(companyService, verificationService);
        private final CurrentUser user = new CurrentUser(UUID.randomUUID(), null);

        @Test
        void companyControllerGetReturnsTheCallersCompany() {
            when(companyService.get(user.accountId())).thenReturn(CompanyResponse.EMPTY);

            assertThat(controller.get(user)).isSameAs(CompanyResponse.EMPTY);
        }

        @Test
        void companyControllerPutSavesForTheCaller() {
            CompanyRequest request = companyRequest("Acme");
            when(companyService.save(user.accountId(), request)).thenReturn(CompanyResponse.EMPTY);

            assertThat(controller.put(user, request)).isSameAs(CompanyResponse.EMPTY);
        }

        @Test
        void companyControllerRequestVerificationDelegatesForTheCaller() {
            VerificationInput input = new VerificationInput("Acme JSC", "REF-1");
            VerificationResponse response = new VerificationResponse(UUID.randomUUID(), VerificationStatus.PENDING,
                    "Acme JSC", "REF-1", NOW);
            when(verificationService.request(user.accountId(), input)).thenReturn(response);

            assertThat(controller.requestVerification(user, input)).isSameAs(response);
        }

        @Test
        void companyControllerRequestVerificationPropagatesAConflict() {
            VerificationInput input = new VerificationInput("Acme JSC", "REF-1");
            when(verificationService.request(user.accountId(), input)).thenThrow(new ConflictException("pending"));

            assertThatThrownBy(() -> controller.requestVerification(user, input))
                    .isInstanceOf(ConflictException.class);
        }

        @Test
        void companyControllerRequestVerificationAnswersCreated() throws NoSuchMethodException {
            ResponseStatus status = CompanyController.class
                    .getMethod("requestVerification", CurrentUser.class, VerificationInput.class)
                    .getAnnotation(ResponseStatus.class);

            assertThat(status.value()).isEqualTo(HttpStatus.CREATED);
        }
    }

    @Nested
    class CompanyRepositoryTests {
        @Test
        void companyRepositoryIsAJpaRepositoryWithALookupByRecruiter() throws NoSuchMethodException {
            assertThat(JpaRepository.class).isAssignableFrom(CompanyRepository.class);
            assertThat(CompanyRepository.class.getMethod("findByRecruiterAccountId", UUID.class).getReturnType())
                    .isEqualTo(Optional.class);
        }
    }

    @Nested
    class CompanyRequestTests {
        @Test
        void companyRequestTrimsTextFields() {
            CompanyRequest r = new CompanyRequest(" Acme ", " We build ", " Hanoi ", " hr@acme.vn ",
                    " https://acme.vn ", "0901234567", " IT ");

            assertThat(r).isEqualTo(new CompanyRequest("Acme", "We build", "Hanoi", "hr@acme.vn",
                    "https://acme.vn", "0901234567", "IT"));
            assertThat(r.name()).isEqualTo("Acme");
            assertThat(r.contactEmail()).isEqualTo("hr@acme.vn");
            assertThat(r.website()).isEqualTo("https://acme.vn");
            assertThat(r.industry()).isEqualTo("IT");
        }

        @Test
        void companyRequestKeepsNullsAsNull() {
            CompanyRequest r = new CompanyRequest(null, null, null, null, null, null, null);

            assertThat(r.name()).isNull();
            assertThat(r.description()).isNull();
            assertThat(r.city()).isNull();
            assertThat(r.contactEmail()).isNull();
            assertThat(r.website()).isNull();
            assertThat(r.phone()).isNull();
            assertThat(r.industry()).isNull();
        }

        @Test
        void companyRequestTurnsBlankOptionalFieldsIntoNullButKeepsBlankRequiredOnesEmpty() {
            CompanyRequest r = new CompanyRequest(" ", " ", " ", " ", " ", " ", " ");

            assertThat(r.name()).isEmpty();
            assertThat(r.description()).isEmpty();
            assertThat(r.city()).isEmpty();
            assertThat(r.contactEmail()).isEmpty();
            assertThat(r.website()).isNull();
            assertThat(r.phone()).isNull();
            assertThat(r.industry()).isNull();
        }

        @Test
        void companyRequestRemovesPhoneSeparators() {
            CompanyRequest r = new CompanyRequest("A", "B", "C", "a@b.co", null, "(+84) 901.234-567", null);

            assertThat(r.phone()).isEqualTo("+84901234567");
        }
    }

    @Nested
    class CompanyResponseTests {
        @Test
        void companyResponseEmptyHasNullFieldsAndIsIncomplete() {
            assertThat(CompanyResponse.EMPTY)
                    .isEqualTo(new CompanyResponse(null, null, null, null, null, null, null, false, null, null));
        }

        @Test
        void companyResponseWithoutARequestHasNoStatusOrNote() {
            CompanyResponse response = CompanyResponse.from(completeCompany(UUID.randomUUID()), null);

            assertThat(response).isEqualTo(new CompanyResponse("Acme", "We build", "Hanoi", "hr@acme.vn",
                    "https://acme.vn", "0901234567", "IT", true, null, null));
        }

        @Test
        void companyResponseShowsTheNoteOfARejectedRequest() {
            Company company = completeCompany(UUID.randomUUID());

            CompanyResponse response = CompanyResponse.from(company,
                    decided(company.getId(), VerificationStatus.REJECTED));

            assertThat(response.verificationStatus()).isEqualTo(VerificationStatus.REJECTED);
            assertThat(response.verificationNote()).isEqualTo("note");
        }

        @Test
        void companyResponseHidesTheNoteOfAVerifiedRequest() {
            Company company = completeCompany(UUID.randomUUID());

            CompanyResponse response = CompanyResponse.from(company,
                    decided(company.getId(), VerificationStatus.VERIFIED));

            assertThat(response.verificationStatus()).isEqualTo(VerificationStatus.VERIFIED);
            assertThat(response.verificationNote()).isNull();
        }
    }

    @Nested
    class CompanyServiceTests {
        private final CompanyRepository companies = mock(CompanyRepository.class);
        private final VerificationService verifications = mock(VerificationService.class);
        private final PlatformTransactionManager txManager = mock(PlatformTransactionManager.class);
        private final TransactionStatus txStatus = mock(TransactionStatus.class);
        private final CompanyService service = new CompanyService(companies, verifications, txManager);
        private final UUID recruiterId = UUID.randomUUID();

        private void transactionsAndSavesSucceed() {
            when(txManager.getTransaction(any())).thenReturn(txStatus);
            when(companies.saveAndFlush(any(Company.class))).thenAnswer(i -> i.getArgument(0));
        }

        @Test
        void companyServiceFindByRecruiterReturnsTheRepositoryResult() {
            Company company = completeCompany(recruiterId);
            when(companies.findByRecruiterAccountId(recruiterId)).thenReturn(Optional.of(company));

            assertThat(service.findByRecruiter(recruiterId)).containsSame(company);
        }

        @Test
        void companyServiceGetWithoutACompanyReturnsEmpty() {
            when(companies.findByRecruiterAccountId(recruiterId)).thenReturn(Optional.empty());

            assertThat(service.get(recruiterId)).isSameAs(CompanyResponse.EMPTY);
            verifyNoInteractions(verifications);
        }

        @Test
        void companyServiceGetIncludesTheNewestVerification() {
            Company company = completeCompany(recruiterId);
            when(companies.findByRecruiterAccountId(recruiterId)).thenReturn(Optional.of(company));
            when(verifications.newest(company.getId())).thenReturn(Optional.of(verification(company.getId())));

            CompanyResponse response = service.get(recruiterId);

            assertThat(response.name()).isEqualTo("Acme");
            assertThat(response.verificationStatus()).isEqualTo(VerificationStatus.PENDING);
        }

        @Test
        void companyServiceFirstSaveCreatesTheCompanyWithoutARenameReview() {
            transactionsAndSavesSucceed();
            when(companies.findByRecruiterAccountId(recruiterId)).thenReturn(Optional.empty());

            CompanyResponse response = service.save(recruiterId, companyRequest("Acme"));

            assertThat(response.name()).isEqualTo("Acme");
            assertThat(response.complete()).isTrue();
            ArgumentCaptor<Company> saved = ArgumentCaptor.forClass(Company.class);
            verify(companies).saveAndFlush(saved.capture());
            assertThat(saved.getValue().getRecruiterAccountId()).isEqualTo(recruiterId);
            verify(verifications, never()).onRenamed(any());
            verify(txManager).commit(txStatus);
        }

        @Test
        void companyServiceSaveWithANewNameOpensARenameReview() {
            transactionsAndSavesSucceed();
            Company company = completeCompany(recruiterId);
            when(companies.findByRecruiterAccountId(recruiterId)).thenReturn(Optional.of(company));

            CompanyResponse response = service.save(recruiterId, companyRequest("Acme 2"));

            assertThat(response.name()).isEqualTo("Acme 2");
            verify(verifications).onRenamed(company);
        }

        @Test
        void companyServiceSaveWithTheSameNameDoesNotOpenAReview() {
            transactionsAndSavesSucceed();
            when(companies.findByRecruiterAccountId(recruiterId))
                    .thenReturn(Optional.of(completeCompany(recruiterId)));

            CompanyResponse response = service.save(recruiterId, companyRequest("Acme"));

            assertThat(response.name()).isEqualTo("Acme");
            verify(verifications, never()).onRenamed(any());
        }

        @Test
        void companyServiceSaveRetriesAsAnUpdateAfterAConcurrentFirstSave() {
            when(txManager.getTransaction(any())).thenReturn(txStatus);
            Company winner = completeCompany(recruiterId);
            when(companies.findByRecruiterAccountId(recruiterId))
                    .thenReturn(Optional.empty(), Optional.of(winner));
            when(companies.saveAndFlush(any(Company.class)))
                    .thenThrow(new DataIntegrityViolationException("duplicate"))
                    .thenAnswer(i -> i.getArgument(0));

            CompanyResponse response = service.save(recruiterId, companyRequest("Acme"));

            assertThat(response.name()).isEqualTo("Acme");
            verify(companies, times(2)).saveAndFlush(any(Company.class));
            verify(txManager).rollback(txStatus);
            verify(txManager).commit(txStatus);
        }

        @Test
        void companyServiceSaveGivesUpWhenTheRetryAlsoFails() {
            when(txManager.getTransaction(any())).thenReturn(txStatus);
            when(companies.findByRecruiterAccountId(recruiterId)).thenReturn(Optional.empty());
            when(companies.saveAndFlush(any(Company.class)))
                    .thenThrow(new DataIntegrityViolationException("duplicate"));

            assertThatThrownBy(() -> service.save(recruiterId, companyRequest("Acme")))
                    .isInstanceOf(DataIntegrityViolationException.class);
            verify(companies, times(2)).saveAndFlush(any(Company.class));
        }
    }

    @Nested
    class VerificationDecisionTests {
        @Test
        void verificationDecisionHoldsItsValuesAndOffersTwoOutcomes() {
            VerificationDecision decision = new VerificationDecision(VerificationDecision.Decision.REJECTED, "no", 3L);

            assertThat(decision.decision()).isEqualTo(VerificationDecision.Decision.REJECTED);
            assertThat(decision.note()).isEqualTo("no");
            assertThat(decision.version()).isEqualTo(3L);
            assertThat(VerificationDecision.Decision.values()).containsExactly(
                    VerificationDecision.Decision.VERIFIED, VerificationDecision.Decision.REJECTED);
            assertThatThrownBy(() -> VerificationDecision.Decision.valueOf("PENDING"))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Nested
    class VerificationDetailTests {
        @Test
        void verificationDetailHoldsCompanyInfoAndHistory() {
            VerificationDetail.CompanyInfo info = new VerificationDetail.CompanyInfo("Acme", "d", "c", "a@b.co",
                    null, null, null);
            VerificationDetail.HistoryEntry entry = new VerificationDetail.HistoryEntry(UUID.randomUUID(),
                    VerificationStatus.PENDING, "Acme JSC", null, NOW, null);
            VerificationDetail detail = new VerificationDetail(entry.id(), "Acme", "Acme JSC", "REF-1",
                    VerificationStatus.PENDING, null, null, NOW, null, 0L, info, List.of(entry));

            assertThat(detail.company()).isEqualTo(info);
            assertThat(detail.history()).containsExactly(entry);
            assertThat(detail.version()).isZero();
        }
    }

    @Nested
    class VerificationInputTests {
        @Test
        void verificationInputKeepsTheRawValues() {
            VerificationInput input = new VerificationInput("  Acme  ", null);

            assertThat(input.businessName()).isEqualTo("  Acme  ");
            assertThat(input.businessReference()).isNull();
        }
    }

    @Nested
    class VerificationRepositoryTests {
        @Test
        void verificationRepositoryIsAJpaRepositoryWithOrderedQueries() throws NoSuchMethodException {
            assertThat(JpaRepository.class).isAssignableFrom(VerificationRepository.class);
            assertThat(VerificationRepository.class
                    .getMethod("findFirstByCompanyIdOrderBySubmittedAtDescIdDesc", UUID.class).getReturnType())
                    .isEqualTo(Optional.class);
            assertThat(VerificationRepository.class
                    .getMethod("findByCompanyIdOrderBySubmittedAtDescIdDesc", UUID.class).getReturnType())
                    .isEqualTo(List.class);
            assertThat(VerificationRepository.class
                    .getMethod("findByStatusOrderBySubmittedAtDescIdDesc", VerificationStatus.class).getReturnType())
                    .isEqualTo(List.class);
            assertThat(VerificationRepository.class
                    .getMethod("findAllByOrderBySubmittedAtDescIdDesc").getReturnType())
                    .isEqualTo(List.class);
        }
    }

    @Nested
    class VerificationRequestTests {
        @Test
        void verificationRequestStartsPendingAndUndecided() {
            UUID companyId = UUID.randomUUID();
            VerificationRequest r = verification(companyId);

            assertThat(r.getId()).isNotNull();
            assertThat(r.getCompanyId()).isEqualTo(companyId);
            assertThat(r.getCompanyName()).isEqualTo("Acme");
            assertThat(r.getBusinessName()).isEqualTo("Acme JSC");
            assertThat(r.getBusinessReference()).isEqualTo("REF-1");
            assertThat(r.getStatus()).isEqualTo(VerificationStatus.PENDING);
            assertThat(r.getSubmittedAt()).isEqualTo(EARLIER);
            assertThat(r.getReviewNote()).isNull();
            assertThat(r.getReviewerAccountId()).isNull();
            assertThat(r.getReviewedAt()).isNull();
            assertThat(r.getVersion()).isNull();
        }

        @Test
        void verificationRequestDecideRecordsTheReview() {
            VerificationRequest r = verification(UUID.randomUUID());
            UUID reviewer = UUID.randomUUID();

            r.decide(VerificationStatus.REJECTED, "bad", reviewer, NOW);

            assertThat(r.getStatus()).isEqualTo(VerificationStatus.REJECTED);
            assertThat(r.getReviewNote()).isEqualTo("bad");
            assertThat(r.getReviewerAccountId()).isEqualTo(reviewer);
            assertThat(r.getReviewedAt()).isEqualTo(NOW);
        }

        @Test
        void verificationRequestRenamedToChangesOnlyTheCompanyName() {
            VerificationRequest r = verification(UUID.randomUUID());

            r.renamedTo("New");

            assertThat(r.getCompanyName()).isEqualTo("New");
            assertThat(r.getBusinessName()).isEqualTo("Acme JSC");
        }
    }

    @Nested
    class VerificationResponseTests {
        @Test
        void verificationResponseCopiesTheRequest() {
            VerificationRequest r = verification(UUID.randomUUID());

            assertThat(VerificationResponse.from(r)).isEqualTo(new VerificationResponse(r.getId(),
                    VerificationStatus.PENDING, "Acme JSC", "REF-1", EARLIER));
        }
    }

    @Nested
    class VerificationStatusTests {
        @Test
        void verificationStatusHasThreeValuesAndRejectsUnknownNames() {
            assertThat(VerificationStatus.values()).containsExactly(
                    VerificationStatus.PENDING, VerificationStatus.VERIFIED, VerificationStatus.REJECTED);
            assertThatThrownBy(() -> VerificationStatus.valueOf("UNKNOWN"))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Nested
    class VerificationSummaryTests {
        @Test
        void verificationSummaryCopiesTheRequest() {
            VerificationRequest r = verification(UUID.randomUUID());

            assertThat(VerificationSummary.from(r)).isEqualTo(new VerificationSummary(r.getId(), "Acme", "Acme JSC",
                    VerificationStatus.PENDING, EARLIER));
        }
    }

    @Nested
    class VerificationServiceTests {
        private final VerificationRepository requests = mock(VerificationRepository.class);
        private final CompanyRepository companies = mock(CompanyRepository.class);
        private final AccountRepository accounts = mock(AccountRepository.class);
        private final VerificationService service = new VerificationService(requests, companies, accounts,
                Clock.fixed(NOW, ZoneOffset.UTC));
        private final UUID recruiterId = UUID.randomUUID();
        private final UUID adminId = UUID.randomUUID();
        private final Company company = completeCompany(recruiterId);

        private void newestIs(VerificationRequest request) {
            when(requests.findFirstByCompanyIdOrderBySubmittedAtDescIdDesc(company.getId()))
                    .thenReturn(Optional.ofNullable(request));
        }

        private void recruiterHasCompany() {
            when(companies.findByRecruiterAccountId(recruiterId)).thenReturn(Optional.of(company));
            when(requests.saveAndFlush(any(VerificationRequest.class))).thenAnswer(i -> i.getArgument(0));
        }

        private VerificationRequest stored(long version) {
            VerificationRequest request = verification(company.getId());
            ReflectionTestUtils.setField(request, "version", version);
            when(requests.findById(request.getId())).thenReturn(Optional.of(request));
            when(companies.findById(company.getId())).thenReturn(Optional.of(company));
            when(requests.findByCompanyIdOrderBySubmittedAtDescIdDesc(company.getId()))
                    .thenReturn(List.of(request));
            return request;
        }

        private VerificationDecision approve(String note, Long version) {
            return new VerificationDecision(VerificationDecision.Decision.VERIFIED, note, version);
        }

        @Test
        void verificationServiceNewestReturnsTheRepositoryResult() {
            VerificationRequest request = verification(company.getId());
            newestIs(request);

            assertThat(service.newest(company.getId())).containsSame(request);
        }

        @Test
        void verificationServiceRequestSavesATrimmedPendingRequest() {
            recruiterHasCompany();
            newestIs(null);

            VerificationResponse response = service.request(recruiterId,
                    new VerificationInput("  Acme JSC ", " REF-1 "));

            assertThat(response.id()).isNotNull();
            assertThat(response.status()).isEqualTo(VerificationStatus.PENDING);
            assertThat(response.businessName()).isEqualTo("Acme JSC");
            assertThat(response.businessReference()).isEqualTo("REF-1");
            assertThat(response.submittedAt()).isEqualTo(NOW);
        }

        @Test
        void verificationServiceRequestIsAllowedAfterARejection() {
            recruiterHasCompany();
            newestIs(decided(company.getId(), VerificationStatus.REJECTED));

            VerificationResponse response = service.request(recruiterId, new VerificationInput("B", "R"));

            assertThat(response.status()).isEqualTo(VerificationStatus.PENDING);
        }

        @Test
        void verificationServiceRequestAcceptsTheMaximumLengths() {
            recruiterHasCompany();
            newestIs(null);

            VerificationResponse response = service.request(recruiterId,
                    new VerificationInput(" " + "n".repeat(200) + " ", "r".repeat(100)));

            assertThat(response.businessName()).hasSize(200);
            assertThat(response.businessReference()).hasSize(100);
        }

        @Test
        void verificationServiceRequestRejectsTooLongValues() {
            recruiterHasCompany();

            assertThatThrownBy(() -> service.request(recruiterId,
                    new VerificationInput("n".repeat(201), "r".repeat(101))))
                    .isInstanceOfSatisfying(BadRequestException.class, e -> assertThat(e.getFields()).containsOnly(
                            entry("businessName", "At most 200 characters"),
                            entry("businessReference", "At most 100 characters")));
            verify(requests, never()).saveAndFlush(any());
        }

        @Test
        void verificationServiceRequestReportsEveryErrorWhenThereIsNoCompany() {
            when(companies.findByRecruiterAccountId(recruiterId)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.request(recruiterId, new VerificationInput(null, "  ")))
                    .isInstanceOfSatisfying(BadRequestException.class, e -> assertThat(e.getFields()).containsOnly(
                            entry("company", "Complete your company profile first"),
                            entry("businessName", "Required"),
                            entry("businessReference", "Required")))
                    .hasMessage("Invalid data: company, businessName, businessReference");
        }

        @Test
        void verificationServiceRequestRejectsAnIncompleteCompany() {
            when(companies.findByRecruiterAccountId(recruiterId))
                    .thenReturn(Optional.of(new Company(recruiterId)));

            assertThatThrownBy(() -> service.request(recruiterId, new VerificationInput("B", "R")))
                    .isInstanceOfSatisfying(BadRequestException.class,
                            e -> assertThat(e.getFields()).containsOnlyKeys("company"));
        }

        @Test
        void verificationServiceRequestConflictsWhilePending() {
            recruiterHasCompany();
            newestIs(verification(company.getId()));

            assertThatThrownBy(() -> service.request(recruiterId, new VerificationInput("B", "R")))
                    .isInstanceOf(ConflictException.class)
                    .hasMessage("A verification request is already waiting for review");
            verify(requests, never()).saveAndFlush(any());
        }

        @Test
        void verificationServiceRequestConflictsWhenAlreadyVerified() {
            recruiterHasCompany();
            newestIs(decided(company.getId(), VerificationStatus.VERIFIED));

            assertThatThrownBy(() -> service.request(recruiterId, new VerificationInput("B", "R")))
                    .isInstanceOf(ConflictException.class)
                    .hasMessage("This company is already verified");
            verify(requests, never()).saveAndFlush(any());
        }

        @Test
        void verificationServiceOnRenamedWithoutARequestDoesNothing() {
            newestIs(null);
            company.markVerified(true);

            service.onRenamed(company);

            assertThat(company.isVerified()).isTrue();
            verify(requests, never()).saveAndFlush(any());
        }

        @Test
        void verificationServiceOnRenamedRemovesTheBadgeAndOpensANewRequest() {
            newestIs(decided(company.getId(), VerificationStatus.VERIFIED));
            company.markVerified(true);

            service.onRenamed(company);

            assertThat(company.isVerified()).isFalse();
            ArgumentCaptor<VerificationRequest> saved = ArgumentCaptor.forClass(VerificationRequest.class);
            verify(requests).saveAndFlush(saved.capture());
            assertThat(saved.getValue().getStatus()).isEqualTo(VerificationStatus.PENDING);
            assertThat(saved.getValue().getCompanyName()).isEqualTo("Acme");
            assertThat(saved.getValue().getBusinessName()).isEqualTo("Acme JSC");
            assertThat(saved.getValue().getBusinessReference()).isEqualTo("REF-1");
            assertThat(saved.getValue().getSubmittedAt()).isEqualTo(NOW);
        }

        @Test
        void verificationServiceOnRenamedUpdatesAPendingRequest() {
            VerificationRequest pending = verification(company.getId());
            newestIs(pending);
            company.update("Renamed", "d", "c", "a@b.co", null, null, null);

            service.onRenamed(company);

            assertThat(pending.getCompanyName()).isEqualTo("Renamed");
            verify(requests).saveAndFlush(pending);
        }

        @Test
        void verificationServiceOnRenamedLeavesARejectedRequestAlone() {
            VerificationRequest rejected = decided(company.getId(), VerificationStatus.REJECTED);
            newestIs(rejected);
            company.update("Renamed", "d", "c", "a@b.co", null, null, null);

            service.onRenamed(company);

            assertThat(rejected.getCompanyName()).isEqualTo("Acme");
            verify(requests, never()).saveAndFlush(any());
        }

        @Test
        void verificationServiceListWithoutAStatusReturnsAll() {
            VerificationRequest r = verification(company.getId());
            when(requests.findAllByOrderBySubmittedAtDescIdDesc()).thenReturn(List.of(r));

            assertThat(service.list(null)).containsExactly(VerificationSummary.from(r));
        }

        @Test
        void verificationServiceListFiltersByStatus() {
            when(requests.findByStatusOrderBySubmittedAtDescIdDesc(VerificationStatus.REJECTED))
                    .thenReturn(List.of());

            assertThat(service.list(VerificationStatus.REJECTED)).isEmpty();
            verify(requests, never()).findAllByOrderBySubmittedAtDescIdDesc();
        }

        @Test
        void verificationServiceGetReturnsTheDetailWithHistory() {
            VerificationRequest r = stored(2L);

            VerificationDetail detail = service.get(r.getId());

            assertThat(detail.id()).isEqualTo(r.getId());
            assertThat(detail.companyName()).isEqualTo("Acme");
            assertThat(detail.version()).isEqualTo(2L);
            assertThat(detail.reviewerEmail()).isNull();
            assertThat(detail.company()).isEqualTo(new VerificationDetail.CompanyInfo("Acme", "We build", "Hanoi",
                    "hr@acme.vn", "https://acme.vn", "0901234567", "IT"));
            assertThat(detail.history()).containsExactly(new VerificationDetail.HistoryEntry(r.getId(),
                    VerificationStatus.PENDING, "Acme JSC", null, EARLIER, null));
            verifyNoInteractions(accounts);
        }

        @Test
        void verificationServiceGetShowsTheReviewerEmail() {
            VerificationRequest r = stored(1L);
            r.decide(VerificationStatus.VERIFIED, "ok", adminId, NOW);
            Account account = mock(Account.class);
            when(account.getEmail()).thenReturn("admin@partuni.vn");
            when(accounts.findById(adminId)).thenReturn(Optional.of(account));

            assertThat(service.get(r.getId()).reviewerEmail()).isEqualTo("admin@partuni.vn");
        }

        @Test
        void verificationServiceGetToleratesAMissingReviewerAccount() {
            VerificationRequest r = stored(1L);
            r.decide(VerificationStatus.VERIFIED, "ok", adminId, NOW);
            when(accounts.findById(adminId)).thenReturn(Optional.empty());

            assertThat(service.get(r.getId()).reviewerEmail()).isNull();
        }

        @Test
        void verificationServiceGetOfAnUnknownIdIsNotFound() {
            UUID id = UUID.randomUUID();
            when(requests.findById(id)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.get(id))
                    .isInstanceOf(NotFoundException.class)
                    .hasMessage("Verification request not found");
        }

        @Test
        void verificationServiceGetWithoutItsCompanyIsNotFound() {
            VerificationRequest r = stored(1L);
            when(companies.findById(company.getId())).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.get(r.getId()))
                    .isInstanceOf(NotFoundException.class)
                    .hasMessage("Company not found");
        }

        @Test
        void verificationServiceDecideVerifiesTheCompany() {
            VerificationRequest r = stored(0L);

            VerificationDetail detail = service.decide(adminId, r.getId(), approve(" ok ", 0L));

            assertThat(detail.status()).isEqualTo(VerificationStatus.VERIFIED);
            assertThat(detail.reviewNote()).isEqualTo("ok");
            assertThat(detail.reviewedAt()).isEqualTo(NOW);
            assertThat(r.getReviewerAccountId()).isEqualTo(adminId);
            assertThat(company.isVerified()).isTrue();
            verify(requests).saveAndFlush(r);
            verify(companies).saveAndFlush(company);
        }

        @Test
        void verificationServiceDecideRejectsAndRemovesTheBadge() {
            VerificationRequest r = stored(0L);
            company.markVerified(true);

            VerificationDetail detail = service.decide(adminId, r.getId(),
                    new VerificationDecision(VerificationDecision.Decision.REJECTED, "no", 0L));

            assertThat(detail.status()).isEqualTo(VerificationStatus.REJECTED);
            assertThat(company.isVerified()).isFalse();
        }

        @Test
        void verificationServiceDecideAcceptsA500CharacterNote() {
            VerificationRequest r = stored(0L);

            VerificationDetail detail = service.decide(adminId, r.getId(), approve("x".repeat(500), 0L));

            assertThat(detail.reviewNote()).hasSize(500);
        }

        @Test
        void verificationServiceDecideRejectsA501CharacterNote() {
            VerificationRequest r = stored(0L);

            assertThatThrownBy(() -> service.decide(adminId, r.getId(), approve("x".repeat(501), 0L)))
                    .isInstanceOfSatisfying(BadRequestException.class, e -> assertThat(e.getFields())
                            .containsOnly(entry("note", "At most 500 characters")));
            assertThat(r.getStatus()).isEqualTo(VerificationStatus.PENDING);
        }

        @Test
        void verificationServiceDecideReportsAllMissingFields() {
            VerificationRequest r = stored(0L);

            assertThatThrownBy(() -> service.decide(adminId, r.getId(), new VerificationDecision(null, null, null)))
                    .isInstanceOfSatisfying(BadRequestException.class, e -> assertThat(e.getFields()).containsOnly(
                            entry("decision", "Required"),
                            entry("note", "Required"),
                            entry("version", "Required")))
                    .hasMessage("Invalid data: decision, note, version");
        }

        @Test
        void verificationServiceDecideChecksNotFoundBeforeBadInput() {
            UUID id = UUID.randomUUID();
            when(requests.findById(id)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.decide(adminId, id, new VerificationDecision(null, null, null)))
                    .isInstanceOf(NotFoundException.class);
        }

        @Test
        void verificationServiceDecideRefusesAStaleVersion() {
            VerificationRequest r = stored(2L);

            assertThatThrownBy(() -> service.decide(adminId, r.getId(), approve("ok", 1L)))
                    .isInstanceOf(ConflictException.class)
                    .hasMessageContaining("changed since you opened it");
            verify(requests, never()).saveAndFlush(any());
        }

        @Test
        void verificationServiceDecideRefusesARequestWithoutAVersion() {
            VerificationRequest r = verification(company.getId());
            when(requests.findById(r.getId())).thenReturn(Optional.of(r));

            assertThatThrownBy(() -> service.decide(adminId, r.getId(), approve("ok", 0L)))
                    .isInstanceOf(ConflictException.class);
        }

        @Test
        void verificationServiceDecideAcceptsAMatchingVersionOf127() {
            VerificationRequest r = stored(127L);

            assertThat(service.decide(adminId, r.getId(), approve("ok", 127L)).status())
                    .isEqualTo(VerificationStatus.VERIFIED);
        }

        @Test
        void verificationServiceDecideAcceptsAMatchingVersionAbove127() {
            // Above 127 equal versions are different Long objects, so this fails if they are compared by reference.
            VerificationRequest r = stored(128L);

            assertThatCode(() -> service.decide(adminId, r.getId(), approve("ok", 128L)))
                    .doesNotThrowAnyException();
        }

        @Test
        void verificationServiceDecideRefusesAnAlreadyDecidedRequest() {
            VerificationRequest r = stored(1L);
            r.decide(VerificationStatus.REJECTED, "no", adminId, EARLIER);

            assertThatThrownBy(() -> service.decide(adminId, r.getId(), approve("ok", 1L)))
                    .isInstanceOf(ConflictException.class)
                    .hasMessage("This request was already decided");
            assertThat(r.getStatus()).isEqualTo(VerificationStatus.REJECTED);
        }

        @Test
        void verificationServiceDecideWithoutItsCompanyIsNotFound() {
            VerificationRequest r = stored(1L);
            when(companies.findById(company.getId())).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.decide(adminId, r.getId(), approve("ok", 1L)))
                    .isInstanceOf(NotFoundException.class)
                    .hasMessage("Company not found");
            verify(companies, never()).saveAndFlush(any());
        }
    }
}
