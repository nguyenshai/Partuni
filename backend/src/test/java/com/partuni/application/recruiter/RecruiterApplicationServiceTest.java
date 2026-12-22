package com.partuni.application.recruiter;

import com.partuni.application.domain.Application;
import com.partuni.application.domain.ApplicationRepository;
import com.partuni.application.domain.ApplicationStatus;
import com.partuni.application.domain.ApplicationStatusHistory;
import com.partuni.application.domain.ApplicationStatusHistoryRepository;
import com.partuni.application.domain.ApplicationViews;
import com.partuni.application.domain.SubmittedInformation;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import com.partuni.cv.CVFile;
import com.partuni.cv.CVVersion;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobPosting;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests for reading and deciding applications (UC14, UC15) as the recruiter who owns the job. */
class RecruiterApplicationServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");

    private final ApplicationRepository applications = mock(ApplicationRepository.class);
    private final ApplicationStatusHistoryRepository history = mock(ApplicationStatusHistoryRepository.class);
    private final ApplicationViews views = mock(ApplicationViews.class);
    private final JobAccess jobAccess = mock(JobAccess.class);
    private final RecruiterApplicationService service = new RecruiterApplicationService(applications, history, views,
            jobAccess, mock(PlatformTransactionManager.class), Clock.fixed(NOW, ZoneOffset.UTC));

    private final UUID recruiter = UUID.randomUUID();
    private final UUID jobId = UUID.randomUUID();
    private final Application application = Application.submit(UUID.randomUUID(), jobId, UUID.randomUUID(), NOW);
    private final JobPosting job = mock(JobPosting.class);

    @BeforeEach
    void setUp() {
        when(applications.findById(application.getId())).thenReturn(Optional.of(application));
        when(jobAccess.getJobAnyState(jobId)).thenReturn(job);
        when(job.getCompany()).thenReturn(new Company(recruiter));
        when(job.getTitle()).thenReturn("Barista");
        SubmittedInformation info = mock(SubmittedInformation.class);
        when(info.getCoverNote()).thenReturn("Hello");
        CVVersion cv = new CVVersion(UUID.randomUUID(), "CV", "cv.pdf", 7, NOW);
        when(views.info(application)).thenReturn(info);
        when(views.cv(application)).thenReturn(cv);
        when(views.cvDisplayName(application)).thenReturn("CV");
    }

    @Test
    void getShowsTheSubmittedSnapshotWithoutChangingTheStatus() {
        RecruiterApplicationDetail detail = service.get(recruiter, application.getId());

        assertThat(detail.jobTitle()).isEqualTo("Barista");
        assertThat(detail.coverNote()).isEqualTo("Hello");
        assertThat(application.getStatus()).isEqualTo(ApplicationStatus.PENDING);
    }

    @Test
    void anotherRecruitersApplicationLooksLikeItDoesNotExist() {
        UUID stranger = UUID.randomUUID();
        assertThatThrownBy(() -> service.get(stranger, application.getId())).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.submittedCv(stranger, application.getId()))
                .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.get(recruiter, UUID.randomUUID())).isInstanceOf(NotFoundException.class);
    }

    @Test
    void submittedCvReturnsTheStoredPdf() {
        CVFile file = new CVFile("cv.pdf", new byte[]{1});
        when(views.cvFile(application)).thenReturn(file);
        assertThat(service.submittedCv(recruiter, application.getId())).isSameAs(file);
    }

    @Test
    void acceptingRecordsTheStatusAndATrimmedMessage() {
        RecruiterApplicationDetail detail = service.decide(recruiter, application.getId(),
                new DecisionRequest(" ACCEPTED ", "  Welcome  "));

        assertThat(detail.status()).isEqualTo(ApplicationStatus.ACCEPTED);
        verify(applications).saveAndFlush(application);
        verify(history).saveAndFlush(any(ApplicationStatusHistory.class));
    }

    @Test
    void aBlankMessageIsStoredAsNoMessage() {
        service.decide(recruiter, application.getId(), new DecisionRequest("REJECTED", "   "));
        assertThat(application.getStatus()).isEqualTo(ApplicationStatus.REJECTED);
    }

    @Test
    void anUnknownDecisionOrAMissingBodyIsABadRequest() {
        assertThatThrownBy(() -> service.decide(recruiter, application.getId(), new DecisionRequest("MAYBE", null)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.decide(recruiter, application.getId(), null))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.decide(recruiter, application.getId(), new DecisionRequest(null, null)))
                .isInstanceOf(BadRequestException.class);
        verify(history, never()).saveAndFlush(any());
    }

    @Test
    void aSecondDecisionIsAConflictEvenWhenTheLockFailsAtTheDatabase() {
        application.decide(ApplicationStatus.REJECTED);
        assertThatThrownBy(() -> service.decide(recruiter, application.getId(),
                new DecisionRequest("ACCEPTED", null))).isInstanceOf(ConflictException.class);

        Application racing = Application.submit(UUID.randomUUID(), jobId, UUID.randomUUID(), NOW);
        when(applications.findById(racing.getId())).thenReturn(Optional.of(racing));
        when(applications.saveAndFlush(racing)).thenThrow(new ObjectOptimisticLockingFailureException(
                Application.class, racing.getId()));
        assertThatThrownBy(() -> service.decide(recruiter, racing.getId(), new DecisionRequest("ACCEPTED", null)))
                .isInstanceOf(ConflictException.class);
    }
}
