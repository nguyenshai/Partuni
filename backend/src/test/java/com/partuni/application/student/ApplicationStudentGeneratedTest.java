package com.partuni.application.student;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.partuni.application.domain.Application;
import com.partuni.application.domain.ApplicationRepository;
import com.partuni.application.domain.ApplicationStatus;
import com.partuni.application.domain.ApplicationStatusHistory;
import com.partuni.application.domain.ApplicationStatusHistoryRepository;
import com.partuni.application.domain.ApplicationViews;
import com.partuni.application.domain.HistoryEntry;
import com.partuni.application.domain.SubmittedInformation;
import com.partuni.application.domain.SubmittedInformationRepository;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.security.CurrentUser;
import com.partuni.company.Company;
import com.partuni.cv.CVFile;
import com.partuni.cv.CVService;
import com.partuni.cv.CVVersion;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobAvailability;
import com.partuni.job.domain.JobPosting;
import com.partuni.profile.PortfolioLinkDto;
import com.partuni.profile.ProfileService;
import com.partuni.profile.StudentProfile;
import com.partuni.profile.StudentProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;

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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the student side of applications. */
class ApplicationStudentGeneratedTest {

    private static final Instant NOW = Instant.parse("2026-03-01T10:00:00Z");
    private static final UUID STUDENT = UUID.randomUUID();
    private static final UUID JOB = UUID.randomUUID();

    private static JobPosting jobPosting(String title, String companyName) {
        Company company = mock(Company.class);
        when(company.getName()).thenReturn(companyName);
        JobPosting job = mock(JobPosting.class);
        when(job.getTitle()).thenReturn(title);
        when(job.getCompany()).thenReturn(company);
        return job;
    }

    @Nested
    class ApplicationResponseTests {
        @Test
        void applicationResponseCopiesTheFieldsOfTheApplication() {
            Application a = Application.submit(STUDENT, JOB, UUID.randomUUID(), NOW);

            assertThat(ApplicationResponse.from(a))
                    .isEqualTo(new ApplicationResponse(a.getId(), JOB, ApplicationStatus.PENDING, NOW));
        }

        @Test
        void applicationResponseOfNullIsRejected() {
            assertThatThrownBy(() -> ApplicationResponse.from(null)).isInstanceOf(NullPointerException.class);
        }
    }

    @Nested
    class ApplicationServiceTests {
        private ApplicationRepository applications;
        private SubmittedInformationRepository submittedInfo;
        private ApplicationStatusHistoryRepository history;
        private StudentProfileRepository profiles;
        private JobAccess jobAccess;
        private CVService cvService;
        private ProfileService profileService;
        private PlatformTransactionManager txManager;
        private ApplicationViews views;
        private final ObjectMapper json = new ObjectMapper();
        private ApplicationService service;

        @BeforeEach
        void setUp() {
            applications = mock(ApplicationRepository.class);
            submittedInfo = mock(SubmittedInformationRepository.class);
            history = mock(ApplicationStatusHistoryRepository.class);
            profiles = mock(StudentProfileRepository.class);
            jobAccess = mock(JobAccess.class);
            cvService = mock(CVService.class);
            profileService = mock(ProfileService.class);
            txManager = mock(PlatformTransactionManager.class);
            views = mock(ApplicationViews.class);
            when(txManager.getTransaction(any())).thenReturn(new SimpleTransactionStatus());
            service = serviceWith(json);
        }

        private ApplicationService serviceWith(ObjectMapper mapper) {
            return new ApplicationService(applications, submittedInfo, history, profiles, jobAccess, cvService,
                    profileService, mapper, txManager, Clock.fixed(NOW, ZoneOffset.UTC), views);
        }

        private JobPosting openJob() {
            JobPosting job = mock(JobPosting.class);
            when(jobAccess.getJob(JOB)).thenReturn(job);
            when(jobAccess.isOpen(job, NOW)).thenReturn(true);
            when(applications.findByStudentAccountIdAndJobId(STUDENT, JOB)).thenReturn(Optional.empty());
            return job;
        }

        private CVVersion usableCv() {
            CVVersion cv = new CVVersion(STUDENT, "My CV", "cv.pdf", 10, NOW);
            when(cvService.requireUsableOwnedCv(STUDENT, cv.getId())).thenReturn(cv);
            return cv;
        }

        private void profile(String name, String email) {
            when(profiles.findById(STUDENT)).thenReturn(Optional.of(new StudentProfile(STUDENT, name, email)));
        }

        private CVVersion readyToApply() {
            openJob();
            profile("An Nguyen", "an@example.com");
            return usableCv();
        }

        private SubmittedInformation savedInfo() {
            ArgumentCaptor<SubmittedInformation> captor = ArgumentCaptor.forClass(SubmittedInformation.class);
            verify(submittedInfo).save(captor.capture());
            return captor.getValue();
        }

        private void assertNothingSaved() {
            verify(applications, never()).saveAndFlush(any());
            verifyNoInteractions(submittedInfo, history);
        }

        @Test
        void applicationServiceApplyCreatesAPendingApplication() {
            CVVersion cv = readyToApply();

            ApplyResult result = service.apply(STUDENT, JOB, new ApplyRequest(cv.getId(), "Hello"));

            ArgumentCaptor<Application> captor = ArgumentCaptor.forClass(Application.class);
            verify(applications).saveAndFlush(captor.capture());
            Application saved = captor.getValue();
            assertThat(saved.getStudentAccountId()).isEqualTo(STUDENT);
            assertThat(saved.getCvVersionId()).isEqualTo(cv.getId());
            assertThat(result.created()).isTrue();
            assertThat(result.application())
                    .isEqualTo(new ApplicationResponse(saved.getId(), JOB, ApplicationStatus.PENDING, NOW));
            verify(txManager).commit(any());
        }

        @Test
        void applicationServiceApplyStoresTheSnapshotAndTheFirstHistoryEvent() throws Exception {
            CVVersion cv = readyToApply();
            StudentProfile p = new StudentProfile(STUDENT, null, null);
            p.replace("An Nguyen", "an@example.com", "0901234567", "Uni", "Java", "Intern", "Weekends");
            when(profiles.findById(STUDENT)).thenReturn(Optional.of(p));
            when(profileService.portfolioLinks(STUDENT))
                    .thenReturn(List.of(new PortfolioLinkDto("Git", "https://example.com/an")));

            ApplyResult result = service.apply(STUDENT, JOB, new ApplyRequest(cv.getId(), "  Hello  "));

            SubmittedInformation info = savedInfo();
            assertThat(info.getApplicationId()).isEqualTo(result.application().applicationId());
            assertThat(info.getCoverNote()).isEqualTo("Hello");
            assertThat(info.getCapturedAt()).isEqualTo(NOW);
            assertThat(info.getCvDisplayName()).isEqualTo("My CV");
            JsonNode snapshot = json.readTree(info.getProfileSnapshot());
            assertThat(snapshot.get("fullName").asText()).isEqualTo("An Nguyen");
            assertThat(snapshot.get("contactEmail").asText()).isEqualTo("an@example.com");
            assertThat(snapshot.get("phone").asText()).isEqualTo("0901234567");
            assertThat(snapshot.get("education").asText()).isEqualTo("Uni");
            assertThat(snapshot.get("skills").asText()).isEqualTo("Java");
            assertThat(snapshot.get("experience").asText()).isEqualTo("Intern");
            assertThat(snapshot.get("availability").asText()).isEqualTo("Weekends");
            JsonNode links = json.readTree(info.getPortfolioSnapshot());
            assertThat(links.size()).isEqualTo(1);
            assertThat(links.get(0).get("label").asText()).isEqualTo("Git");
            assertThat(links.get(0).get("url").asText()).isEqualTo("https://example.com/an");

            ArgumentCaptor<ApplicationStatusHistory> captor = ArgumentCaptor.forClass(ApplicationStatusHistory.class);
            verify(history).save(captor.capture());
            ApplicationStatusHistory event = captor.getValue();
            assertThat(event.getApplicationId()).isEqualTo(result.application().applicationId());
            assertThat(event.getStatusTo()).isEqualTo(ApplicationStatus.PENDING);
            assertThat(event.getMessage()).isNull();
            assertThat(event.getChangedAt()).isEqualTo(NOW);
            assertThat(event).extracting("actorAccountId").isEqualTo(STUDENT);
            assertThat(event).extracting("statusFrom").isNull();
        }

        @ParameterizedTest
        @NullSource
        @ValueSource(strings = {"", "   ", "\n\t"})
        void applicationServiceApplyStoresAMissingOrBlankCoverNoteAsNull(String note) {
            CVVersion cv = readyToApply();

            ApplyResult result = service.apply(STUDENT, JOB, new ApplyRequest(cv.getId(), note));

            assertThat(result.created()).isTrue();
            assertThat(savedInfo().getCoverNote()).isNull();
        }

        @Test
        void applicationServiceApplyAcceptsACoverNoteOf1000CharactersAfterTrimming() {
            CVVersion cv = readyToApply();
            String note = "a".repeat(1000);

            service.apply(STUDENT, JOB, new ApplyRequest(cv.getId(), "  " + note + "  "));

            assertThat(ApplicationService.COVER_NOTE_MAX).isEqualTo(1000);
            assertThat(savedInfo().getCoverNote()).isEqualTo(note);
        }

        @Test
        void applicationServiceApplyRejectsACoverNoteOf1001Characters() {
            CVVersion cv = readyToApply();
            ApplyRequest request = new ApplyRequest(cv.getId(), "a".repeat(1001));

            assertThatThrownBy(() -> service.apply(STUDENT, JOB, request))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("The cover note is longer than 1000 characters")
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                            .containsEntry("coverNote", "At most 1000 characters"));
            assertNothingSaved();
            verify(txManager).rollback(any());
        }

        @Test
        void applicationServiceApplyReportsAMissingJobFirst() {
            when(jobAccess.getJob(JOB)).thenThrow(new NotFoundException("Job not found"));

            assertThatThrownBy(() -> service.apply(STUDENT, JOB, new ApplyRequest(null, null)))
                    .isInstanceOf(NotFoundException.class).hasMessage("Job not found");
            assertNothingSaved();
            verifyNoInteractions(cvService);
        }

        @Test
        void applicationServiceApplyReturnsTheExistingApplicationWithoutFurtherChecks() {
            JobPosting job = openJob();
            Application existing = Application.submit(STUDENT, JOB, UUID.randomUUID(), NOW.minusSeconds(60));
            when(applications.findByStudentAccountIdAndJobId(STUDENT, JOB)).thenReturn(Optional.of(existing));

            ApplyResult result = service.apply(STUDENT, JOB, new ApplyRequest(null, null));

            assertThat(result.created()).isFalse();
            assertThat(result.application()).isEqualTo(ApplicationResponse.from(existing));
            verify(jobAccess, never()).isOpen(job, NOW);
            verifyNoInteractions(cvService);
            assertNothingSaved();
        }

        @Test
        void applicationServiceApplyRejectsAClosedJobBeforeCheckingTheCv() {
            JobPosting job = openJob();
            when(jobAccess.isOpen(job, NOW)).thenReturn(false);

            assertThatThrownBy(() -> service.apply(STUDENT, JOB, new ApplyRequest(null, null)))
                    .isInstanceOf(ConflictException.class)
                    .hasMessage("This job is no longer accepting applications");
            verifyNoInteractions(cvService);
            assertNothingSaved();
        }

        @Test
        void applicationServiceApplyRequiresACv() {
            openJob();

            assertThatThrownBy(() -> service.apply(STUDENT, JOB, new ApplyRequest(null, "Hi")))
                    .isInstanceOf(BadRequestException.class).hasMessage("Choose a CV")
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                            .containsEntry("cvVersionId", "Required"));
            verifyNoInteractions(cvService);
            assertNothingSaved();
        }

        @Test
        void applicationServiceApplyPassesOnAnUnusableCv() {
            openJob();
            UUID cvId = UUID.randomUUID();
            when(cvService.requireUsableOwnedCv(STUDENT, cvId)).thenThrow(new NotFoundException("CV not found"));

            assertThatThrownBy(() -> service.apply(STUDENT, JOB, new ApplyRequest(cvId, null)))
                    .isInstanceOf(NotFoundException.class).hasMessage("CV not found");
            assertNothingSaved();
        }

        @Test
        void applicationServiceApplyRequiresAProfile() {
            openJob();
            CVVersion cv = usableCv();
            when(profiles.findById(STUDENT)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.apply(STUDENT, JOB, new ApplyRequest(cv.getId(), null)))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Complete your profile (name and contact email) before applying");
            assertNothingSaved();
        }

        @ParameterizedTest
        @NullSource
        @ValueSource(strings = {"", "   "})
        void applicationServiceApplyRequiresAName(String name) {
            openJob();
            CVVersion cv = usableCv();
            profile(name, "an@example.com");

            assertThatThrownBy(() -> service.apply(STUDENT, JOB, new ApplyRequest(cv.getId(), null)))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Complete your profile (name and contact email) before applying");
            assertNothingSaved();
        }

        @ParameterizedTest
        @NullSource
        @ValueSource(strings = {"", "an", "an@example", "a n@example.com"})
        void applicationServiceApplyRequiresAValidContactEmail(String email) {
            openJob();
            CVVersion cv = usableCv();
            profile("An Nguyen", email);

            assertThatThrownBy(() -> service.apply(STUDENT, JOB, new ApplyRequest(cv.getId(), null)))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Complete your profile (name and contact email) before applying");
            assertNothingSaved();
        }

        @Test
        void applicationServiceApplyReturnsTheWinnerOfAConcurrentDuplicate() {
            CVVersion cv = readyToApply();
            Application winner = Application.submit(STUDENT, JOB, cv.getId(), NOW);
            when(applications.findByStudentAccountIdAndJobId(STUDENT, JOB))
                    .thenReturn(Optional.empty(), Optional.of(winner));
            when(applications.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("duplicate"));

            ApplyResult result = service.apply(STUDENT, JOB, new ApplyRequest(cv.getId(), null));

            assertThat(result.created()).isFalse();
            assertThat(result.application()).isEqualTo(ApplicationResponse.from(winner));
            verify(txManager).rollback(any());
            verify(txManager).commit(any());
            verifyNoInteractions(submittedInfo, history);
        }

        @Test
        void applicationServiceApplyRethrowsAnIntegrityErrorThatIsNotADuplicate() {
            CVVersion cv = readyToApply();
            DataIntegrityViolationException failure = new DataIntegrityViolationException("other");
            when(applications.saveAndFlush(any())).thenThrow(failure);

            assertThatThrownBy(() -> service.apply(STUDENT, JOB, new ApplyRequest(cv.getId(), null)))
                    .isSameAs(failure);
            verify(txManager, times(2)).rollback(any());
        }

        @Test
        void applicationServiceApplyFailsWhenTheSnapshotCannotBeSerialized() throws Exception {
            CVVersion cv = readyToApply();
            ObjectMapper broken = mock(ObjectMapper.class);
            JsonProcessingException cause = mock(JsonProcessingException.class);
            when(broken.writeValueAsString(any())).thenThrow(cause);

            assertThatThrownBy(() -> serviceWith(broken).apply(STUDENT, JOB, new ApplyRequest(cv.getId(), null)))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage("Could not serialize snapshot")
                    .hasCause(cause);
            verify(txManager).rollback(any());
            verifyNoInteractions(submittedInfo, history);
        }

        @Test
        void applicationServiceListOwnKeepsTheRepositoryOrderAndMapsEveryField() {
            UUID secondJob = UUID.randomUUID();
            Application first = Application.submit(STUDENT, JOB, UUID.randomUUID(), NOW);
            Application second = Application.submit(STUDENT, secondJob, UUID.randomUUID(), NOW.minusSeconds(60));
            second.decide(ApplicationStatus.REJECTED);
            when(applications.findByStudentAccountIdOrderBySubmittedAtDescIdAsc(STUDENT))
                    .thenReturn(List.of(first, second));
            JobPosting a = jobPosting("Barista", "Acme");
            JobPosting b = jobPosting("Tutor", "Beta");
            when(jobAccess.getAllAnyState(List.of(JOB, secondJob))).thenReturn(Map.of(JOB, a, secondJob, b));
            when(jobAccess.availabilities(any(), eq(NOW)))
                    .thenReturn(Map.of(JOB, JobAvailability.OPEN, secondJob, JobAvailability.CLOSED));

            assertThat(service.listOwn(STUDENT, null)).containsExactly(
                    new ApplicationListItem(first.getId(), JOB, "Barista", "Acme", ApplicationStatus.PENDING,
                            NOW, JobAvailability.OPEN),
                    new ApplicationListItem(second.getId(), secondJob, "Tutor", "Beta", ApplicationStatus.REJECTED,
                            NOW.minusSeconds(60), JobAvailability.CLOSED));
        }

        @Test
        void applicationServiceListOwnFiltersByStatus() {
            UUID secondJob = UUID.randomUUID();
            Application pending = Application.submit(STUDENT, JOB, UUID.randomUUID(), NOW);
            Application accepted = Application.submit(STUDENT, secondJob, UUID.randomUUID(), NOW);
            accepted.decide(ApplicationStatus.ACCEPTED);
            when(applications.findByStudentAccountIdOrderBySubmittedAtDescIdAsc(STUDENT))
                    .thenReturn(List.of(pending, accepted));
            JobPosting job = jobPosting("Tutor", "Beta");
            when(jobAccess.getAllAnyState(List.of(secondJob))).thenReturn(Map.of(secondJob, job));
            when(jobAccess.availabilities(any(), eq(NOW)))
                    .thenReturn(Map.of(secondJob, JobAvailability.EXPIRED));

            assertThat(service.listOwn(STUDENT, ApplicationStatus.ACCEPTED))
                    .extracting(ApplicationListItem::applicationId)
                    .containsExactly(accepted.getId());
        }

        @Test
        void applicationServiceListOwnIsEmptyWithoutApplications() {
            when(applications.findByStudentAccountIdOrderBySubmittedAtDescIdAsc(STUDENT)).thenReturn(List.of());

            assertThat(service.listOwn(STUDENT, null)).isEmpty();
        }

        @Test
        void applicationServiceListOwnFailsWhenAJobIsMissing() {
            Application a = Application.submit(STUDENT, JOB, UUID.randomUUID(), NOW);
            when(applications.findByStudentAccountIdOrderBySubmittedAtDescIdAsc(STUDENT)).thenReturn(List.of(a));
            when(jobAccess.getAllAnyState(List.of(JOB))).thenReturn(Map.of());

            // Possible defect: a missing job is not handled, so one orphaned row breaks the whole list.
            assertThatThrownBy(() -> service.listOwn(STUDENT, null)).isInstanceOf(NullPointerException.class);
        }

        @Test
        void applicationServiceGetOwnAssemblesTheDetail() {
            UUID cvId = UUID.randomUUID();
            Application a = Application.submit(STUDENT, JOB, cvId, NOW);
            SubmittedInformation info = new SubmittedInformation(a.getId(), "{}", "[]", "Hello", NOW, "My CV");
            JobPosting job = jobPosting("Barista", "Acme");
            Map<String, Object> submitted = Map.of("fullName", "An Nguyen");
            List<Map<String, Object>> links = List.of(Map.of("label", "Git"));
            List<HistoryEntry> events = List.of(new HistoryEntry(ApplicationStatus.PENDING, NOW, null));
            when(applications.findByIdAndStudentAccountId(a.getId(), STUDENT)).thenReturn(Optional.of(a));
            when(jobAccess.getJobAnyState(JOB)).thenReturn(job);
            when(jobAccess.availability(job, NOW)).thenReturn(JobAvailability.UNAVAILABLE);
            when(views.info(a)).thenReturn(info);
            when(views.cvDisplayName(a)).thenReturn("My CV");
            when(views.profile(info)).thenReturn(submitted);
            when(views.links(info)).thenReturn(links);
            when(views.history(a)).thenReturn(events);

            assertThat(service.getOwn(STUDENT, a.getId())).isEqualTo(new StudentApplicationDetail(
                    a.getId(), JOB, "Barista", "Acme", ApplicationStatus.PENDING, NOW, cvId, "Hello",
                    JobAvailability.UNAVAILABLE, "My CV", submitted, links, events));
        }

        @Test
        void applicationServiceGetOwnHidesApplicationsOfOthers() {
            UUID id = UUID.randomUUID();
            when(applications.findByIdAndStudentAccountId(id, STUDENT)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.getOwn(STUDENT, id))
                    .isInstanceOf(NotFoundException.class).hasMessage("Application not found");
            verifyNoInteractions(views, jobAccess);
        }

        @Test
        void applicationServiceSubmittedCvReturnsTheStoredFile() {
            Application a = Application.submit(STUDENT, JOB, UUID.randomUUID(), NOW);
            CVFile file = new CVFile("cv.pdf", new byte[]{1, 2});
            when(applications.findByIdAndStudentAccountId(a.getId(), STUDENT)).thenReturn(Optional.of(a));
            when(views.cvFile(a)).thenReturn(file);

            assertThat(service.submittedCv(STUDENT, a.getId())).isSameAs(file);
        }

        @Test
        void applicationServiceSubmittedCvHidesApplicationsOfOthers() {
            UUID id = UUID.randomUUID();
            when(applications.findByIdAndStudentAccountId(id, STUDENT)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.submittedCv(STUDENT, id))
                    .isInstanceOf(NotFoundException.class).hasMessage("Application not found");
            verifyNoInteractions(views);
        }
    }

    @Nested
    class ApplicationControllerTests {
        private ApplicationService service;
        private ApplicationController controller;
        private final CurrentUser user = new CurrentUser(STUDENT, null);

        @BeforeEach
        void setUp() {
            service = mock(ApplicationService.class);
            controller = new ApplicationController(service);
        }

        private ApplicationResponse response() {
            return new ApplicationResponse(UUID.randomUUID(), JOB, ApplicationStatus.PENDING, NOW);
        }

        @Test
        void applicationControllerApplyAnswers201ForANewApplication() {
            ApplyRequest request = new ApplyRequest(UUID.randomUUID(), "Hi");
            ApplicationResponse body = response();
            when(service.apply(STUDENT, JOB, request)).thenReturn(new ApplyResult(body, true));

            ResponseEntity<ApplicationResponse> result = controller.apply(user, JOB, request);

            assertThat(result.getStatusCode()).isEqualTo(HttpStatus.CREATED);
            assertThat(result.getBody()).isEqualTo(body);
        }

        @Test
        void applicationControllerApplyAnswers200ForAnExistingApplication() {
            ApplyRequest request = new ApplyRequest(UUID.randomUUID(), null);
            ApplicationResponse body = response();
            when(service.apply(STUDENT, JOB, request)).thenReturn(new ApplyResult(body, false));

            ResponseEntity<ApplicationResponse> result = controller.apply(user, JOB, request);

            assertThat(result.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(result.getBody()).isEqualTo(body);
        }

        @Test
        void applicationControllerApplyTurnsAMissingBodyIntoAnEmptyRequest() {
            ApplicationResponse body = response();
            when(service.apply(STUDENT, JOB, new ApplyRequest(null, null))).thenReturn(new ApplyResult(body, false));

            assertThat(controller.apply(user, JOB, null).getBody()).isEqualTo(body);
        }

        @Test
        void applicationControllerApplyPassesOnServiceErrors() {
            ConflictException failure = new ConflictException("closed");
            when(service.apply(STUDENT, JOB, new ApplyRequest(null, null))).thenThrow(failure);

            assertThatThrownBy(() -> controller.apply(user, JOB, null)).isSameAs(failure);
        }

        @Test
        void applicationControllerListPassesTheStatusFilter() {
            List<ApplicationListItem> items = List.of(new ApplicationListItem(UUID.randomUUID(), JOB, "Barista",
                    "Acme", ApplicationStatus.ACCEPTED, NOW, JobAvailability.OPEN));
            when(service.listOwn(STUDENT, ApplicationStatus.ACCEPTED)).thenReturn(items);

            assertThat(controller.list(user, ApplicationStatus.ACCEPTED)).isEqualTo(items);
        }

        @Test
        void applicationControllerListWithoutAStatusAsksForEverything() {
            when(service.listOwn(STUDENT, null)).thenReturn(List.of());

            assertThat(controller.list(user, null)).isEmpty();
            verify(service).listOwn(STUDENT, null);
        }

        @Test
        void applicationControllerGetReturnsTheDetail() {
            UUID id = UUID.randomUUID();
            StudentApplicationDetail detail = new StudentApplicationDetail(id, JOB, "Barista", "Acme",
                    ApplicationStatus.PENDING, NOW, UUID.randomUUID(), null, JobAvailability.OPEN, "My CV",
                    Map.of(), List.of(), List.of());
            when(service.getOwn(STUDENT, id)).thenReturn(detail);

            assertThat(controller.get(user, id)).isSameAs(detail);
        }

        @Test
        void applicationControllerGetPassesOnNotFound() {
            UUID id = UUID.randomUUID();
            when(service.getOwn(STUDENT, id)).thenThrow(new NotFoundException("Application not found"));

            assertThatThrownBy(() -> controller.get(user, id)).isInstanceOf(NotFoundException.class);
        }

        @Test
        void applicationControllerCvReturnsAPdfAttachment() {
            UUID id = UUID.randomUUID();
            byte[] content = {1, 2, 3};
            when(service.submittedCv(STUDENT, id)).thenReturn(new CVFile("resume.pdf", content));

            ResponseEntity<byte[]> result = controller.cv(user, id);

            assertThat(result.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(result.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PDF);
            assertThat(result.getHeaders().getContentDisposition().getType()).isEqualTo("attachment");
            assertThat(result.getHeaders().getContentDisposition().getFilename()).isEqualTo("resume.pdf");
            assertThat(result.getBody()).isEqualTo(content);
        }

        @Test
        void applicationControllerCvPassesOnNotFound() {
            UUID id = UUID.randomUUID();
            when(service.submittedCv(STUDENT, id)).thenThrow(new NotFoundException("Application not found"));

            assertThatThrownBy(() -> controller.cv(user, id)).isInstanceOf(NotFoundException.class);
        }
    }
}
