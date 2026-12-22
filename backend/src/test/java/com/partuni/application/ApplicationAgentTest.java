package com.partuni.application;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import com.partuni.application.domain.Application;
import com.partuni.application.domain.ApplicationRepository;
import com.partuni.application.domain.ApplicationStatus;
import com.partuni.application.domain.ApplicationStatusHistoryRepository;
import com.partuni.application.domain.ApplicationViews;
import com.partuni.application.recruiter.ApplicantSummary;
import com.partuni.application.recruiter.DecisionRequest;
import com.partuni.application.recruiter.RecruiterApplicationService;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobPosting;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class ApplicationAgentTest {
    private final UUID recruiter = UUID.randomUUID();
    private final UUID job = UUID.randomUUID();
    private final ApplicationRepository repository = mock(ApplicationRepository.class);
    private final ApplicationStatusHistoryRepository history = mock(ApplicationStatusHistoryRepository.class);
    private final JobAccess jobs = mock(JobAccess.class);
    private final RecruiterApplicationService service = new RecruiterApplicationService(repository, history,
            mock(ApplicationViews.class), jobs, mock(PlatformTransactionManager.class), Clock.systemUTC());

    @ParameterizedTest
    @EnumSource(value = ApplicationStatus.class, names = {"ACCEPTED", "REJECTED"})
    void generateApplicantFilterCases(ApplicationStatus status) {
        Application decided = application();
        decided.decide(status);
        when(repository.findByJobIdOrderBySubmittedAtDescIdAsc(job)).thenReturn(List.of(application(), decided));
        assertThat(service.listForJob(recruiter, job, status, Optional.empty())).extracting(ApplicantSummary::applicationId)
                .containsExactly(decided.getId());
        verify(jobs).requireOwned(recruiter, job);
    }

    @Test
    void decisionOneCharacterOverLimitDoesNotWrite() {
        Application application = ownedApplication();
        assertThatThrownBy(() -> service.decide(recruiter, application.getId(),
                new DecisionRequest("ACCEPTED", "x".repeat(501)))).isInstanceOf(BadRequestException.class);
        assertThat(application.getStatus()).isEqualTo(ApplicationStatus.PENDING);
        verifyNoInteractions(history);
    }

    @Test
    void maximumLengthMessagePassesValidationAndDetectsPreviousDecision() {
        Application application = ownedApplication();
        application.decide(ApplicationStatus.REJECTED);
        assertThatThrownBy(() -> service.decide(recruiter, application.getId(),
                new DecisionRequest("ACCEPTED", "x".repeat(500)))).isInstanceOf(ConflictException.class);
        verifyNoInteractions(history);
    }

    @Test
    void unknownApplicationFailsBeforeDecisionValidation() {
        assertThatThrownBy(() -> service.decide(recruiter, UUID.randomUUID(), null))
                .isInstanceOf(NotFoundException.class);
        verifyNoInteractions(history, jobs);
    }

    private Application application() {
        return Application.submit(UUID.randomUUID(), job, UUID.randomUUID(), Instant.EPOCH);
    }

    private Application ownedApplication() {
        Application application = application();
        JobPosting posting = mock(JobPosting.class);
        when(posting.getCompany()).thenReturn(new Company(recruiter));
        when(jobs.getJobAnyState(job)).thenReturn(posting);
        when(repository.findById(application.getId())).thenReturn(Optional.of(application));
        return application;
    }
}
