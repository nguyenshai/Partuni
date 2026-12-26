package com.partuni.application.recruiter;

import com.partuni.application.domain.Application;
import com.partuni.application.domain.ApplicationRepository;
import com.partuni.application.domain.ApplicationStatus;
import com.partuni.application.domain.ApplicationStatusHistory;
import com.partuni.application.domain.ApplicationStatusHistoryRepository;
import com.partuni.application.domain.ApplicationViews;
import com.partuni.application.domain.HistoryEntry;
import com.partuni.application.domain.SubmittedInformation;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.security.CurrentUser;
import com.partuni.company.Company;
import com.partuni.cv.CVFile;
import com.partuni.cv.CVVersion;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobPosting;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionStatus;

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
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the recruiter side of applications (UC13 to UC15). */
@ExtendWith(MockitoExtension.class)
class ApplicationRecruiterGeneratedTest {

    private static final Instant SUBMITTED = Instant.parse("2026-01-10T08:00:00Z");
    private static final Instant NOW = Instant.parse("2026-02-01T12:00:00Z");

    @Nested
    class RecruiterApplicationServiceTests {

        @Mock
        ApplicationRepository applications;
        @Mock
        ApplicationStatusHistoryRepository history;
        @Mock
        ApplicationViews views;
        @Mock
        JobAccess jobAccess;
        @Mock
        PlatformTransactionManager txManager;

        private final UUID recruiterId = UUID.randomUUID();
        private final UUID jobId = UUID.randomUUID();
        private RecruiterApplicationService service;

        @BeforeEach
        void setUp() {
            service = new RecruiterApplicationService(applications, history, views, jobAccess, txManager,
                    Clock.fixed(NOW, ZoneOffset.UTC));
        }

        private Application application() {
            return Application.submit(UUID.randomUUID(), jobId, UUID.randomUUID(), SUBMITTED);
        }

        private JobPosting stubOwnership(Application a, UUID ownerId) {
            JobPosting job = mock(JobPosting.class);
            Company company = mock(Company.class);
            when(applications.findById(a.getId())).thenReturn(Optional.of(a));
            when(jobAccess.getJobAnyState(jobId)).thenReturn(job);
            when(job.getCompany()).thenReturn(company);
            when(company.getRecruiterAccountId()).thenReturn(ownerId);
            return job;
        }

        private void stubDetail(Application a, JobPosting job, List<HistoryEntry> entries) {
            SubmittedInformation info = new SubmittedInformation(a.getId(), "{}", "[]", "Hello", SUBMITTED, "Sent CV");
            CVVersion cv = new CVVersion(a.getStudentAccountId(), "Library CV", "cv.pdf", 1234L, SUBMITTED);
            when(job.getTitle()).thenReturn("Barista");
            when(views.info(a)).thenReturn(info);
            when(views.cv(a)).thenReturn(cv);
            when(views.profile(info)).thenReturn(Map.of("fullName", "An Nguyen"));
            when(views.links(info)).thenReturn(List.of(Map.of("url", "https://example.com")));
            when(views.cvDisplayName(a)).thenReturn("Sent CV");
            when(views.history(a)).thenReturn(entries);
        }

        private TransactionStatus stubTransaction() {
            TransactionStatus status = mock(TransactionStatus.class);
            when(txManager.getTransaction(any())).thenReturn(status);
            return status;
        }

        @Test
        void RecruiterApplicationService_listForJobReturnsEveryApplicationInRepositoryOrder() {
            Application first = application();
            Application second = application();
            second.decide(ApplicationStatus.REJECTED);
            when(applications.findByJobIdOrderBySubmittedAtDescIdAsc(jobId)).thenReturn(List.of(first, second));
            when(views.applicantNames(List.of(first, second))).thenReturn(Map.of(first.getId(), "An"));

            List<ApplicantSummary> result = service.listForJob(recruiterId, jobId, null, Optional.empty());

            // A snapshot without a full name currently gives a null applicantName.
            assertThat(result).containsExactly(
                    new ApplicantSummary(first.getId(), "An", SUBMITTED, ApplicationStatus.PENDING),
                    new ApplicantSummary(second.getId(), null, SUBMITTED, ApplicationStatus.REJECTED));
            verify(jobAccess).requireOwned(recruiterId, jobId);
        }

        @Test
        void RecruiterApplicationService_listForJobFiltersByStatusBeforeCuttingThePage() {
            Application rejected = application();
            rejected.decide(ApplicationStatus.REJECTED);
            Application pendingOne = application();
            Application pendingTwo = application();
            when(applications.findByJobIdOrderBySubmittedAtDescIdAsc(jobId))
                    .thenReturn(List.of(rejected, pendingOne, pendingTwo));
            when(views.applicantNames(List.of(pendingTwo))).thenReturn(Map.of());

            List<ApplicantSummary> result = service.listForJob(recruiterId, jobId, ApplicationStatus.PENDING,
                    Optional.of(PageRequest.of(1, 1)));

            assertThat(result).extracting(ApplicantSummary::applicationId).containsExactly(pendingTwo.getId());
        }

        @Test
        void RecruiterApplicationService_listForJobReturnsNothingForAPageStartingAtTheEnd() {
            when(applications.findByJobIdOrderBySubmittedAtDescIdAsc(jobId))
                    .thenReturn(List.of(application(), application()));
            when(views.applicantNames(List.of())).thenReturn(Map.of());

            assertThat(service.listForJob(recruiterId, jobId, null, Optional.of(PageRequest.of(1, 2)))).isEmpty();
        }

        @Test
        void RecruiterApplicationService_listForJobRejectsAnotherRecruitersJob() {
            when(jobAccess.requireOwned(recruiterId, jobId)).thenThrow(new ForbiddenException("not yours"));

            assertThatThrownBy(() -> service.listForJob(recruiterId, jobId, null, Optional.empty()))
                    .isInstanceOf(ForbiddenException.class);
            verifyNoInteractions(applications, views);
        }

        @Test
        void RecruiterApplicationService_listForJobReportsAnUnknownJob() {
            when(jobAccess.requireOwned(recruiterId, jobId)).thenThrow(new NotFoundException("Job not found"));

            assertThatThrownBy(() -> service.listForJob(recruiterId, jobId, null, Optional.empty()))
                    .isInstanceOf(NotFoundException.class).hasMessage("Job not found");
            verifyNoInteractions(applications, views);
        }

        @Test
        void RecruiterApplicationService_getBuildsTheDetailWithoutChangingTheStatus() {
            Application a = application();
            JobPosting job = stubOwnership(a, recruiterId);
            List<HistoryEntry> entries = List.of(new HistoryEntry(ApplicationStatus.PENDING, SUBMITTED, null));
            stubDetail(a, job, entries);

            RecruiterApplicationDetail result = service.get(recruiterId, a.getId());

            assertThat(result).isEqualTo(new RecruiterApplicationDetail(a.getId(), jobId, "Barista",
                    ApplicationStatus.PENDING, SUBMITTED, "Hello", Map.of("fullName", "An Nguyen"),
                    List.of(Map.of("url", "https://example.com")),
                    new RecruiterApplicationDetail.CvInfo("Sent CV", "cv.pdf", 1234L), entries));
            assertThat(a.getStatus()).isEqualTo(ApplicationStatus.PENDING);
            verify(applications, never()).saveAndFlush(any());
        }

        @Test
        void RecruiterApplicationService_getReportsAMissingApplication() {
            UUID id = UUID.randomUUID();
            when(applications.findById(id)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.get(recruiterId, id))
                    .isInstanceOf(NotFoundException.class).hasMessage("Application not found");
        }

        @Test
        void RecruiterApplicationService_getHidesAnotherRecruitersApplication() {
            Application a = application();
            stubOwnership(a, UUID.randomUUID());

            assertThatThrownBy(() -> service.get(recruiterId, a.getId()))
                    .isInstanceOf(NotFoundException.class).hasMessage("Application not found");
            verifyNoInteractions(views);
        }

        @Test
        void RecruiterApplicationService_getPropagatesAMissingSnapshot() {
            Application a = application();
            stubOwnership(a, recruiterId);
            when(views.info(a)).thenThrow(new IllegalStateException("No snapshot"));

            assertThatThrownBy(() -> service.get(recruiterId, a.getId()))
                    .isInstanceOf(IllegalStateException.class).hasMessage("No snapshot");
        }

        @Test
        void RecruiterApplicationService_submittedCvReturnsTheStoredFile() {
            Application a = application();
            stubOwnership(a, recruiterId);
            CVFile file = new CVFile("cv.pdf", new byte[]{1, 2});
            when(views.cvFile(a)).thenReturn(file);

            assertThat(service.submittedCv(recruiterId, a.getId())).isSameAs(file);
        }

        @Test
        void RecruiterApplicationService_submittedCvHidesAnotherRecruitersFile() {
            Application a = application();
            stubOwnership(a, UUID.randomUUID());

            assertThatThrownBy(() -> service.submittedCv(recruiterId, a.getId()))
                    .isInstanceOf(NotFoundException.class);
            verifyNoInteractions(views);
        }

        @ParameterizedTest
        @ValueSource(strings = {"ACCEPTED", "REJECTED", "  ACCEPTED  "})
        void RecruiterApplicationService_decideSavesTheStatusAndItsHistoryRow(String value) {
            ApplicationStatus expected = ApplicationStatus.valueOf(value.trim());
            TransactionStatus status = stubTransaction();
            Application a = application();
            JobPosting job = stubOwnership(a, recruiterId);
            stubDetail(a, job, List.of());

            RecruiterApplicationDetail result = service.decide(recruiterId, a.getId(),
                    new DecisionRequest(value, "  Well done  "));

            assertThat(result.status()).isEqualTo(expected);
            assertThat(a.getStatus()).isEqualTo(expected);
            verify(applications).saveAndFlush(a);
            ArgumentCaptor<ApplicationStatusHistory> row = ArgumentCaptor.forClass(ApplicationStatusHistory.class);
            verify(history).saveAndFlush(row.capture());
            assertThat(row.getValue().getApplicationId()).isEqualTo(a.getId());
            assertThat(row.getValue().getStatusTo()).isEqualTo(expected);
            assertThat(row.getValue().getMessage()).isEqualTo("Well done");
            assertThat(row.getValue().getChangedAt()).isEqualTo(NOW);
            assertThat(row.getValue()).extracting("actorAccountId", "statusFrom")
                    .containsExactly(recruiterId, ApplicationStatus.PENDING);
            verify(txManager).commit(status);
        }

        @ParameterizedTest
        @NullSource
        @ValueSource(strings = {"", "   "})
        void RecruiterApplicationService_decideStoresNoMessageWhenItIsMissingOrBlank(String message) {
            stubTransaction();
            Application a = application();
            JobPosting job = stubOwnership(a, recruiterId);
            stubDetail(a, job, List.of());

            service.decide(recruiterId, a.getId(), new DecisionRequest("REJECTED", message));

            ArgumentCaptor<ApplicationStatusHistory> row = ArgumentCaptor.forClass(ApplicationStatusHistory.class);
            verify(history).saveAndFlush(row.capture());
            assertThat(row.getValue().getMessage()).isNull();
        }

        @Test
        void RecruiterApplicationService_decideAccepts500CharactersMeasuredAfterTrimming() {
            stubTransaction();
            Application a = application();
            JobPosting job = stubOwnership(a, recruiterId);
            stubDetail(a, job, List.of());
            String message = "x".repeat(RecruiterApplicationService.MESSAGE_MAX);

            service.decide(recruiterId, a.getId(), new DecisionRequest("ACCEPTED", " " + message + " "));

            ArgumentCaptor<ApplicationStatusHistory> row = ArgumentCaptor.forClass(ApplicationStatusHistory.class);
            verify(history).saveAndFlush(row.capture());
            assertThat(row.getValue().getMessage()).isEqualTo(message).hasSize(500);
        }

        @Test
        void RecruiterApplicationService_decideRejects501Characters() {
            TransactionStatus status = stubTransaction();
            Application a = application();
            stubOwnership(a, recruiterId);

            assertThatThrownBy(() -> service.decide(recruiterId, a.getId(),
                    new DecisionRequest("ACCEPTED", "x".repeat(501))))
                    .isInstanceOf(BadRequestException.class).hasMessage("Invalid data: message")
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsOnlyKeys("message"));
            assertThat(a.getStatus()).isEqualTo(ApplicationStatus.PENDING);
            verify(txManager).rollback(status);
            verifyNoInteractions(history);
        }

        @ParameterizedTest
        @NullSource
        @ValueSource(strings = {"", "PENDING", "accepted", "MAYBE"})
        void RecruiterApplicationService_decideRejectsAnInvalidDecision(String value) {
            stubTransaction();
            Application a = application();
            stubOwnership(a, recruiterId);

            assertThatThrownBy(() -> service.decide(recruiterId, a.getId(), new DecisionRequest(value, null)))
                    .isInstanceOf(BadRequestException.class).hasMessage("Invalid data: decision")
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsOnlyKeys("decision"));
            verify(applications, never()).saveAndFlush(any());
            verifyNoInteractions(history);
        }

        @Test
        void RecruiterApplicationService_decideRejectsAMissingBody() {
            stubTransaction();
            Application a = application();
            stubOwnership(a, recruiterId);

            assertThatThrownBy(() -> service.decide(recruiterId, a.getId(), null))
                    .isInstanceOf(BadRequestException.class).hasMessage("Invalid data: decision");
        }

        @Test
        void RecruiterApplicationService_decideReportsBothInvalidFields() {
            stubTransaction();
            Application a = application();
            stubOwnership(a, recruiterId);

            assertThatThrownBy(() -> service.decide(recruiterId, a.getId(),
                    new DecisionRequest("NO", "x".repeat(501))))
                    .isInstanceOf(BadRequestException.class).hasMessage("Invalid data: decision, message")
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                            .containsOnlyKeys("decision", "message"));
        }

        @Test
        void RecruiterApplicationService_decideChecksExistenceBeforeTheBody() {
            stubTransaction();
            UUID id = UUID.randomUUID();
            when(applications.findById(id)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.decide(recruiterId, id, null))
                    .isInstanceOf(NotFoundException.class);
        }

        @Test
        void RecruiterApplicationService_decideHidesAnotherRecruitersApplication() {
            stubTransaction();
            Application a = application();
            stubOwnership(a, UUID.randomUUID());

            assertThatThrownBy(() -> service.decide(recruiterId, a.getId(), new DecisionRequest("ACCEPTED", null)))
                    .isInstanceOf(NotFoundException.class);
            assertThat(a.getStatus()).isEqualTo(ApplicationStatus.PENDING);
            verifyNoInteractions(history);
        }

        @Test
        void RecruiterApplicationService_decideChecksTheBodyBeforeTheConflict() {
            stubTransaction();
            Application a = application();
            a.decide(ApplicationStatus.ACCEPTED);
            stubOwnership(a, recruiterId);

            assertThatThrownBy(() -> service.decide(recruiterId, a.getId(), new DecisionRequest("NO", null)))
                    .isInstanceOf(BadRequestException.class);
        }

        @ParameterizedTest
        @ValueSource(strings = {"ACCEPTED", "REJECTED"})
        void RecruiterApplicationService_decideRefusesASecondDecision(String previous) {
            stubTransaction();
            Application a = application();
            a.decide(ApplicationStatus.valueOf(previous));
            stubOwnership(a, recruiterId);

            assertThatThrownBy(() -> service.decide(recruiterId, a.getId(), new DecisionRequest("ACCEPTED", null)))
                    .isInstanceOf(ConflictException.class)
                    .hasMessage("This application has already been decided. Reload it to see its status.");
            assertThat(a.getStatus()).isEqualTo(ApplicationStatus.valueOf(previous));
            verify(applications, never()).saveAndFlush(any());
            verifyNoInteractions(history);
        }

        @Test
        void RecruiterApplicationService_decideTurnsAConcurrentSaveIntoAConflict() {
            TransactionStatus status = stubTransaction();
            Application a = application();
            stubOwnership(a, recruiterId);
            when(applications.saveAndFlush(a))
                    .thenThrow(new ObjectOptimisticLockingFailureException(Application.class, a.getId()));

            assertThatThrownBy(() -> service.decide(recruiterId, a.getId(), new DecisionRequest("ACCEPTED", null)))
                    .isInstanceOf(ConflictException.class).hasMessageContaining("already been decided");
            verify(txManager).rollback(status);
            verifyNoInteractions(history);
        }

        @Test
        void RecruiterApplicationService_decideTurnsALockingFailureAtCommitIntoAConflict() {
            TransactionStatus status = stubTransaction();
            Application a = application();
            JobPosting job = stubOwnership(a, recruiterId);
            stubDetail(a, job, List.of());
            doThrow(new ObjectOptimisticLockingFailureException(Application.class, a.getId()))
                    .when(txManager).commit(status);

            assertThatThrownBy(() -> service.decide(recruiterId, a.getId(), new DecisionRequest("REJECTED", null)))
                    .isInstanceOf(ConflictException.class).hasMessageContaining("already been decided");
        }
    }

    @Nested
    class RecruiterApplicationControllerTests {

        @Mock
        RecruiterApplicationService service;

        private final UUID accountId = UUID.randomUUID();
        private final UUID id = UUID.randomUUID();
        private final CurrentUser user = new CurrentUser(accountId, null);
        private RecruiterApplicationController controller;

        @BeforeEach
        void setUp() {
            controller = new RecruiterApplicationController(service);
        }

        private RecruiterApplicationDetail sample() {
            return new RecruiterApplicationDetail(id, UUID.randomUUID(), "Barista", ApplicationStatus.PENDING,
                    SUBMITTED, null, Map.of(), List.of(),
                    new RecruiterApplicationDetail.CvInfo("CV", "cv.pdf", 1L), List.of());
        }

        @Test
        void RecruiterApplicationController_listWithoutPagingAsksForTheFullList() {
            List<ApplicantSummary> rows = List.of(
                    new ApplicantSummary(id, "An", SUBMITTED, ApplicationStatus.PENDING));
            when(service.listForJob(accountId, id, null, Optional.empty())).thenReturn(rows);

            assertThat(controller.list(user, id, null, null, null)).isEqualTo(rows);
        }

        @Test
        void RecruiterApplicationController_listPassesTheStatusAndPage() {
            Optional<Pageable> page = Optional.of(PageRequest.of(2, 50));
            List<ApplicantSummary> rows = List.of(
                    new ApplicantSummary(id, "An", SUBMITTED, ApplicationStatus.ACCEPTED));
            when(service.listForJob(accountId, id, ApplicationStatus.ACCEPTED, page)).thenReturn(rows);

            assertThat(controller.list(user, id, ApplicationStatus.ACCEPTED, 2, 50)).isEqualTo(rows);
        }

        @ParameterizedTest
        @ValueSource(ints = {0, 51})
        void RecruiterApplicationController_listRejectsAPageSizeOutOfRange(int size) {
            assertThatThrownBy(() -> controller.list(user, id, null, 0, size))
                    .isInstanceOf(BadRequestException.class);
            verifyNoInteractions(service);
        }

        @Test
        void RecruiterApplicationController_listRejectsANegativePage() {
            assertThatThrownBy(() -> controller.list(user, id, null, -1, 10))
                    .isInstanceOf(BadRequestException.class);
            verifyNoInteractions(service);
        }

        @Test
        void RecruiterApplicationController_getReturnsTheServiceDetail() {
            RecruiterApplicationDetail detail = sample();
            when(service.get(accountId, id)).thenReturn(detail);

            assertThat(controller.get(user, id)).isSameAs(detail);
        }

        @Test
        void RecruiterApplicationController_getPropagatesNotFound() {
            when(service.get(accountId, id)).thenThrow(new NotFoundException("Application not found"));

            assertThatThrownBy(() -> controller.get(user, id)).isInstanceOf(NotFoundException.class);
        }

        @Test
        void RecruiterApplicationController_cvIsAPdfAttachment() {
            byte[] content = {1, 2, 3};
            when(service.submittedCv(accountId, id)).thenReturn(new CVFile("resume.pdf", content));

            ResponseEntity<byte[]> response = controller.cv(user, id);

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PDF);
            assertThat(response.getHeaders().getContentDisposition().getType()).isEqualTo("attachment");
            assertThat(response.getHeaders().getContentDisposition().getFilename()).isEqualTo("resume.pdf");
            assertThat(response.getBody()).containsExactly(content);
        }

        @Test
        void RecruiterApplicationController_decideDelegatesTheRequest() {
            DecisionRequest request = new DecisionRequest("ACCEPTED", "Hi");
            RecruiterApplicationDetail detail = sample();
            when(service.decide(accountId, id, request)).thenReturn(detail);

            assertThat(controller.decide(user, id, request)).isSameAs(detail);
        }

        @Test
        void RecruiterApplicationController_decidePassesAMissingBodyToTheService() {
            when(service.decide(accountId, id, null)).thenThrow(new BadRequestException("Invalid data: decision"));

            assertThatThrownBy(() -> controller.decide(user, id, null))
                    .isInstanceOf(BadRequestException.class).hasMessage("Invalid data: decision");
        }
    }

    @Nested
    class RecordTests {

        @Test
        void ApplicantSummary_keepsItsComponents() {
            UUID id = UUID.randomUUID();

            ApplicantSummary summary = new ApplicantSummary(id, "An", SUBMITTED, ApplicationStatus.PENDING);

            assertThat(summary.applicationId()).isEqualTo(id);
            assertThat(summary.applicantName()).isEqualTo("An");
            assertThat(summary.submittedAt()).isEqualTo(SUBMITTED);
            assertThat(summary.status()).isEqualTo(ApplicationStatus.PENDING);
        }

        @Test
        void DecisionRequest_keepsRawValuesWithoutValidation() {
            DecisionRequest request = new DecisionRequest(" maybe ", null);

            assertThat(request.decision()).isEqualTo(" maybe ");
            assertThat(request.message()).isNull();
        }

        @Test
        void RecruiterApplicationDetail_cvInfoKeepsItsComponents() {
            RecruiterApplicationDetail.CvInfo cv = new RecruiterApplicationDetail.CvInfo("CV", "cv.pdf", 0L);

            assertThat(cv.displayName()).isEqualTo("CV");
            assertThat(cv.originalFilename()).isEqualTo("cv.pdf");
            assertThat(cv.sizeBytes()).isZero();
        }
    }
}
