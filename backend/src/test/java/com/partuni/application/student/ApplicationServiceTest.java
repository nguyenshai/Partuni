package com.partuni.application.student;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.partuni.application.domain.Application;
import com.partuni.application.domain.ApplicationRepository;
import com.partuni.application.domain.ApplicationStatus;
import com.partuni.application.domain.ApplicationStatusHistory;
import com.partuni.application.domain.ApplicationStatusHistoryRepository;
import com.partuni.application.domain.ApplicationViews;
import com.partuni.application.domain.SubmittedInformation;
import com.partuni.application.domain.SubmittedInformationRepository;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import com.partuni.cv.CVService;
import com.partuni.cv.CVVersion;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobAvailability;
import com.partuni.job.domain.JobPosting;
import com.partuni.profile.ProfileService;
import com.partuni.profile.StudentProfile;
import com.partuni.profile.StudentProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests for applying (UC09) and reading own applications (UC10); every collaborator is mocked. */
class ApplicationServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");

    private final ApplicationRepository applications = mock(ApplicationRepository.class);
    private final SubmittedInformationRepository submittedInfo = mock(SubmittedInformationRepository.class);
    private final ApplicationStatusHistoryRepository history = mock(ApplicationStatusHistoryRepository.class);
    private final StudentProfileRepository profiles = mock(StudentProfileRepository.class);
    private final JobAccess jobAccess = mock(JobAccess.class);
    private final CVService cvService = mock(CVService.class);
    private final ProfileService profileService = mock(ProfileService.class);
    private final ApplicationViews views = mock(ApplicationViews.class);
    private final ApplicationService service = new ApplicationService(applications, submittedInfo, history, profiles,
            jobAccess, cvService, profileService, new ObjectMapper(), mock(PlatformTransactionManager.class),
            Clock.fixed(NOW, ZoneOffset.UTC), views);

    private final UUID student = UUID.randomUUID();
    private final UUID jobId = UUID.randomUUID();
    private final UUID cvId = UUID.randomUUID();
    private final JobPosting job = mock(JobPosting.class);
    private final CVVersion cv = mock(CVVersion.class);
    private final StudentProfile profile = new StudentProfile(student, "Student One", "student@partuni.test");

    @BeforeEach
    void setUp() {
        when(jobAccess.getJob(jobId)).thenReturn(job);
        when(jobAccess.isOpen(job, NOW)).thenReturn(true);
        when(applications.findByStudentAccountIdAndJobId(student, jobId)).thenReturn(Optional.empty());
        when(cv.getId()).thenReturn(cvId);
        when(cv.getDisplayName()).thenReturn("My CV");
        when(cvService.requireUsableOwnedCv(student, cvId)).thenReturn(cv);
        when(profiles.findById(student)).thenReturn(Optional.of(profile));
        when(profileService.portfolioLinks(student)).thenReturn(List.of());
    }

    @Test
    void applyStoresTheApplicationItsSnapshotAndTheFirstHistoryEntry() {
        ApplyResult result = service.apply(student, jobId, new ApplyRequest(cvId, "  Hello  "));

        assertThat(result.created()).isTrue();
        verify(applications).saveAndFlush(any(Application.class));
        verify(submittedInfo).save(any(SubmittedInformation.class));
        verify(history).save(any(ApplicationStatusHistory.class));
    }

    @Test
    void applyReturnsTheExistingApplicationEvenWhenTheJobClosed() {
        Application existing = Application.submit(student, jobId, cvId, NOW);
        when(applications.findByStudentAccountIdAndJobId(student, jobId)).thenReturn(Optional.of(existing));
        when(jobAccess.isOpen(job, NOW)).thenReturn(false);

        ApplyResult result = service.apply(student, jobId, new ApplyRequest(cvId, null));

        assertThat(result.created()).isFalse();
        verify(applications, never()).saveAndFlush(any());
    }

    @Test
    void applyIsRefusedWhenTheJobIsNotOpen() {
        when(jobAccess.isOpen(job, NOW)).thenReturn(false);
        assertThatThrownBy(() -> service.apply(student, jobId, new ApplyRequest(cvId, null)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void applyNeedsACvAndACoverNoteWithinTheLimit() {
        assertThatThrownBy(() -> service.apply(student, jobId, new ApplyRequest(null, null)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.apply(student, jobId, new ApplyRequest(cvId, "x".repeat(1001))))
                .isInstanceOf(BadRequestException.class);
        // exactly 1000 characters is fine, and a blank note is stored as none
        assertThat(service.apply(student, jobId, new ApplyRequest(cvId, "x".repeat(1000))).created()).isTrue();
        assertThat(service.apply(student, jobId, new ApplyRequest(cvId, "   ")).created()).isTrue();
    }

    @Test
    void applyNeedsANamedProfileWithAValidContactEmail() {
        when(profiles.findById(student)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.apply(student, jobId, new ApplyRequest(cvId, null)))
                .isInstanceOf(BadRequestException.class);

        when(profiles.findById(student)).thenReturn(Optional.of(new StudentProfile(student, " ", "a@partuni.test")));
        assertThatThrownBy(() -> service.apply(student, jobId, new ApplyRequest(cvId, null)))
                .isInstanceOf(BadRequestException.class);

        when(profiles.findById(student)).thenReturn(Optional.of(new StudentProfile(student, "Name", "not-an-email")));
        assertThatThrownBy(() -> service.apply(student, jobId, new ApplyRequest(cvId, null)))
                .isInstanceOf(BadRequestException.class);
        verify(applications, never()).saveAndFlush(any());
    }

    @Test
    void aConcurrentDuplicateReturnsTheWinnerInsteadOfFailing() {
        Application winner = Application.submit(student, jobId, cvId, NOW);
        when(applications.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("unique"));
        when(applications.findByStudentAccountIdAndJobId(student, jobId))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(winner));

        ApplyResult result = service.apply(student, jobId, new ApplyRequest(cvId, null));

        assertThat(result.created()).isFalse();
    }

    @Test
    void aDuplicateErrorWithoutAnExistingApplicationIsRethrown() {
        when(applications.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("other"));
        assertThatThrownBy(() -> service.apply(student, jobId, new ApplyRequest(cvId, null)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void listOwnFiltersByStatusAndAddsJobNameAndAvailability() {
        Application pending = Application.submit(student, jobId, cvId, NOW);
        Application accepted = Application.submit(student, jobId, cvId, NOW);
        accepted.decide(ApplicationStatus.ACCEPTED);
        when(applications.findByStudentAccountIdOrderBySubmittedAtDescIdAsc(student))
                .thenReturn(List.of(pending, accepted));
        when(job.getTitle()).thenReturn("Barista");
        when(job.getCompany()).thenReturn(companyNamed("Highlands"));
        when(jobAccess.getAllAnyState(any())).thenReturn(Map.of(jobId, job));
        when(jobAccess.availabilities(any(), any())).thenReturn(Map.of(jobId, JobAvailability.OPEN));

        assertThat(service.listOwn(student, null)).hasSize(2);
        List<ApplicationListItem> onlyAccepted = service.listOwn(student, ApplicationStatus.ACCEPTED);
        assertThat(onlyAccepted).hasSize(1);
        assertThat(onlyAccepted.get(0).jobAvailability()).isEqualTo(JobAvailability.OPEN);
    }

    @Test
    void getOwnAndSubmittedCvAreHiddenFromOtherStudents() {
        UUID applicationId = UUID.randomUUID();
        when(applications.findByIdAndStudentAccountId(applicationId, student)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.getOwn(student, applicationId)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.submittedCv(student, applicationId)).isInstanceOf(NotFoundException.class);
    }

    @Test
    void getOwnCombinesTheApplicationItsJobAndTheSubmittedInformation() {
        Application application = Application.submit(student, jobId, cvId, NOW);
        SubmittedInformation info = mock(SubmittedInformation.class);
        when(info.getCoverNote()).thenReturn("Hello");
        when(applications.findByIdAndStudentAccountId(application.getId(), student))
                .thenReturn(Optional.of(application));
        when(jobAccess.getJobAnyState(jobId)).thenReturn(job);
        when(job.getTitle()).thenReturn("Barista");
        when(job.getCompany()).thenReturn(companyNamed("Highlands"));
        when(jobAccess.availability(job, NOW)).thenReturn(JobAvailability.CLOSED);
        when(views.info(application)).thenReturn(info);
        when(views.cvDisplayName(application)).thenReturn("My CV");

        StudentApplicationDetail detail = service.getOwn(student, application.getId());

        assertThat(detail.coverNote()).isEqualTo("Hello");
        assertThat(detail.jobAvailability()).isEqualTo(JobAvailability.CLOSED);
        assertThat(detail.companyName()).isEqualTo("Highlands");
    }

    private static Company companyNamed(String name) {
        Company company = new Company(UUID.randomUUID());
        company.update(name, "About", "Ho Chi Minh City", "hr@test.test", null, null, null);
        return company;
    }
}
