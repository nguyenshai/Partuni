package com.partuni.company;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.Role;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests for company verification (UC11 A2/A3 and UC19), with every repository mocked. */
class VerificationServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");

    private final VerificationRepository requests = mock(VerificationRepository.class);
    private final CompanyRepository companies = mock(CompanyRepository.class);
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final VerificationService service = new VerificationService(requests, companies, accounts,
            Clock.fixed(NOW, ZoneOffset.UTC));

    private final UUID recruiterId = UUID.randomUUID();
    private final UUID adminId = UUID.randomUUID();
    private final Company company = new Company(recruiterId);

    @BeforeEach
    void setUp() {
        company.update("Acme", "Hiring", "Ho Chi Minh City", "hr@acme.test", null, null, "Education");
        when(companies.findByRecruiterAccountId(recruiterId)).thenReturn(Optional.of(company));
        when(companies.findById(company.getId())).thenReturn(Optional.of(company));
        when(requests.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
    }

    private VerificationRequest pending() {
        VerificationRequest request = new VerificationRequest(company.getId(), "Acme", "Acme Ltd", "0123456789", NOW);
        ReflectionTestUtils.setField(request, "version", 3L);
        when(requests.findById(request.getId())).thenReturn(Optional.of(request));
        return request;
    }

    private void newestIs(VerificationRequest request) {
        when(requests.findFirstByCompanyIdOrderBySubmittedAtDescIdDesc(company.getId()))
                .thenReturn(Optional.ofNullable(request));
    }

    @Test
    void requestOpensAPendingRequestWithTrimmedFields() {
        newestIs(null);
        VerificationResponse response = service.request(recruiterId, new VerificationInput("  Acme Ltd ", " 0123 "));
        assertThat(response.status()).isEqualTo(VerificationStatus.PENDING);
        verify(requests).saveAndFlush(any());
    }

    @Test
    void requestReportsEveryInvalidFieldAtOnce() {
        assertThatThrownBy(() -> service.request(recruiterId, new VerificationInput(" ", null)))
                .isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                        .containsKeys("businessName", "businessReference"));
        assertThatThrownBy(() -> service.request(recruiterId,
                new VerificationInput("x".repeat(201), "y".repeat(101))))
                .isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                        .containsKeys("businessName", "businessReference"));
        verify(requests, never()).saveAndFlush(any());
    }

    @Test
    void requestNeedsACompleteCompanyProfile() {
        UUID other = UUID.randomUUID();
        when(companies.findByRecruiterAccountId(other)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.request(other, new VerificationInput("Acme Ltd", "1")))
                .isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("company"));
    }

    @Test
    void requestIsRefusedWhilePendingOrAlreadyVerified() {
        newestIs(pending());
        assertThatThrownBy(() -> service.request(recruiterId, new VerificationInput("Acme Ltd", "1")))
                .isInstanceOf(ConflictException.class).hasMessageContaining("waiting");

        VerificationRequest verified = pending();
        verified.decide(VerificationStatus.VERIFIED, "ok", adminId, NOW);
        newestIs(verified);
        assertThatThrownBy(() -> service.request(recruiterId, new VerificationInput("Acme Ltd", "1")))
                .isInstanceOf(ConflictException.class).hasMessageContaining("already verified");
    }

    @Test
    void aRejectedCompanyMayRequestAgain() {
        VerificationRequest rejected = pending();
        rejected.decide(VerificationStatus.REJECTED, "no", adminId, NOW);
        newestIs(rejected);
        assertThat(service.request(recruiterId, new VerificationInput("Acme Ltd", "1")).status())
                .isEqualTo(VerificationStatus.PENDING);
    }

    @Test
    void renamingAVerifiedCompanyRemovesTheBadgeAndOpensANewRequest() {
        VerificationRequest verified = pending();
        verified.decide(VerificationStatus.VERIFIED, "ok", adminId, NOW);
        company.markVerified(true);
        newestIs(verified);
        company.update("Acme 2", "Hiring", "Ho Chi Minh City", "hr@acme.test", null, null, "Education");

        service.onRenamed(company);

        assertThat(company.isVerified()).isFalse();
        verify(requests).saveAndFlush(any());
    }

    @Test
    void renamingWhilePendingChangesTheNameAndNothingWhenThereIsNoRequest() {
        VerificationRequest pending = pending();
        newestIs(pending);
        company.update("Acme 2", "Hiring", "Ho Chi Minh City", "hr@acme.test", null, null, "Education");
        service.onRenamed(company);
        assertThat(pending.getCompanyName()).isEqualTo("Acme 2");

        newestIs(null);
        service.onRenamed(company);
        verify(requests).saveAndFlush(pending);
    }

    @Test
    void listFiltersByStatusOnlyWhenOneIsGiven() {
        VerificationRequest request = pending();
        when(requests.findAllByOrderBySubmittedAtDescIdDesc()).thenReturn(List.of(request));
        when(requests.findByStatusOrderBySubmittedAtDescIdDesc(VerificationStatus.REJECTED)).thenReturn(List.of());
        assertThat(service.list(null)).hasSize(1);
        assertThat(service.list(VerificationStatus.REJECTED)).isEmpty();
    }

    @Test
    void getShowsTheReviewerEmailAndTheCompanyHistory() {
        VerificationRequest request = pending();
        request.decide(VerificationStatus.REJECTED, "no", adminId, NOW);
        Account admin = Account.register("admin@partuni.test", "hash", Role.ADMINISTRATOR, NOW);
        when(accounts.findById(adminId)).thenReturn(Optional.of(admin));
        when(requests.findByCompanyIdOrderBySubmittedAtDescIdDesc(company.getId())).thenReturn(List.of(request));

        VerificationDetail detail = service.get(request.getId());

        assertThat(detail.reviewerEmail()).isEqualTo("admin@partuni.test");
        assertThat(detail.history()).hasSize(1);
        assertThat(detail.company().name()).isEqualTo("Acme");
    }

    @Test
    void getFailsForAnUnknownRequest() {
        assertThatThrownBy(() -> service.get(UUID.randomUUID())).isInstanceOf(NotFoundException.class);
    }

    @Test
    void verifyingMarksTheCompanyVerified() {
        VerificationRequest request = pending();
        VerificationDetail detail = service.decide(adminId, request.getId(),
                new VerificationDecision(VerificationDecision.Decision.VERIFIED, " Looks right ", 3L));
        assertThat(detail.status()).isEqualTo(VerificationStatus.VERIFIED);
        assertThat(company.isVerified()).isTrue();
        verify(companies).saveAndFlush(company);
    }

    @Test
    void rejectingKeepsTheCompanyUnverified() {
        VerificationRequest request = pending();
        service.decide(adminId, request.getId(),
                new VerificationDecision(VerificationDecision.Decision.REJECTED, "Not found", 3L));
        assertThat(company.isVerified()).isFalse();
        assertThat(request.getStatus()).isEqualTo(VerificationStatus.REJECTED);
    }

    @Test
    void aDecisionNeedsAChoiceANoteAndAVersion() {
        VerificationRequest request = pending();
        assertThatThrownBy(() -> service.decide(adminId, request.getId(), new VerificationDecision(null, " ", null)))
                .isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                        .containsKeys("decision", "note", "version"));
        assertThatThrownBy(() -> service.decide(adminId, request.getId(),
                new VerificationDecision(VerificationDecision.Decision.VERIFIED, "n".repeat(501), 3L)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void aStaleVersionOrAnAlreadyDecidedRequestIsAConflict() {
        VerificationRequest request = pending();
        assertThatThrownBy(() -> service.decide(adminId, request.getId(),
                new VerificationDecision(VerificationDecision.Decision.VERIFIED, "ok", 2L)))
                .isInstanceOf(ConflictException.class).hasMessageContaining("changed");

        request.decide(VerificationStatus.REJECTED, "no", adminId, NOW);
        assertThatThrownBy(() -> service.decide(adminId, request.getId(),
                new VerificationDecision(VerificationDecision.Decision.VERIFIED, "ok", 3L)))
                .isInstanceOf(ConflictException.class).hasMessageContaining("already decided");
    }

    @Test
    void decidingAnUnknownRequestIsNotFound() {
        assertThatThrownBy(() -> service.decide(adminId, UUID.randomUUID(),
                new VerificationDecision(VerificationDecision.Decision.VERIFIED, "ok", 1L)))
                .isInstanceOf(NotFoundException.class);
    }
}
