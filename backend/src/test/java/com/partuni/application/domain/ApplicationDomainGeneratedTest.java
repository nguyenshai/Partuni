package com.partuni.application.domain;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.partuni.common.storage.CVStorage;
import com.partuni.cv.CVFile;
import com.partuni.cv.CVVersion;
import com.partuni.cv.CVVersionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the application domain: entities, the job-facing adapter, the shared views and the PDF download. */
class ApplicationDomainGeneratedTest {

    private static final Instant NOW = Instant.parse("2026-03-01T10:15:30Z");

    private static Application newApplication() {
        return Application.submit(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), NOW);
    }

    private static SubmittedInformation snapshot(UUID applicationId, String profile, String links, String cvName) {
        return new SubmittedInformation(applicationId, profile, links, "note", NOW, cvName);
    }

    @Nested
    class ApplicationTest {
        @Test
        void Application_submitCreatesAPendingApplicationWithTheGivenValues() {
            UUID student = UUID.randomUUID();
            UUID job = UUID.randomUUID();
            UUID cv = UUID.randomUUID();

            Application a = Application.submit(student, job, cv, NOW);

            assertThat(a.getId()).isNotNull();
            assertThat(a.getStudentAccountId()).isEqualTo(student);
            assertThat(a.getJobId()).isEqualTo(job);
            assertThat(a.getCvVersionId()).isEqualTo(cv);
            assertThat(a.getStatus()).isEqualTo(ApplicationStatus.PENDING);
            assertThat(a.getSubmittedAt()).isEqualTo(NOW);
        }

        @Test
        void Application_everySubmissionGetsItsOwnId() {
            assertThat(newApplication().getId()).isNotEqualTo(newApplication().getId());
        }

        @Test
        void Application_submitDoesNotValidateNullArguments() {
            // Possible defect: nulls are only rejected later by the database constraints.
            Application a = Application.submit(null, null, null, null);

            assertThat(a.getStudentAccountId()).isNull();
            assertThat(a.getJobId()).isNull();
            assertThat(a.getCvVersionId()).isNull();
            assertThat(a.getSubmittedAt()).isNull();
            assertThat(a.getStatus()).isEqualTo(ApplicationStatus.PENDING);
        }

        @Test
        void Application_decideAcceptsOrRejects() {
            Application accepted = newApplication();
            Application rejected = newApplication();

            accepted.decide(ApplicationStatus.ACCEPTED);
            rejected.decide(ApplicationStatus.REJECTED);

            assertThat(accepted.getStatus()).isEqualTo(ApplicationStatus.ACCEPTED);
            assertThat(rejected.getStatus()).isEqualTo(ApplicationStatus.REJECTED);
        }

        @Test
        void Application_decideAlsoOverwritesAFinalDecision() {
            // Possible defect: Accepted and Rejected are documented as final, but the entity has no guard.
            Application a = newApplication();
            a.decide(ApplicationStatus.ACCEPTED);

            a.decide(ApplicationStatus.REJECTED);
            assertThat(a.getStatus()).isEqualTo(ApplicationStatus.REJECTED);

            a.decide(ApplicationStatus.PENDING);
            assertThat(a.getStatus()).isEqualTo(ApplicationStatus.PENDING);
        }

        @Test
        void Application_decideAcceptsNull() {
            // Possible defect: a null decision is not rejected by the entity.
            Application a = newApplication();

            a.decide(null);

            assertThat(a.getStatus()).isNull();
        }
    }

    @Nested
    class ApplicationStatusTest {
        @Test
        void ApplicationStatus_hasExactlyThreeValuesInOrder() {
            assertThat(ApplicationStatus.values()).containsExactly(
                    ApplicationStatus.PENDING, ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED);
        }

        @Test
        void ApplicationStatus_rejectsAnUnknownName() {
            assertThatThrownBy(() -> ApplicationStatus.valueOf("WITHDRAWN"))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Nested
    class ApplicationStatusHistoryTest {
        @Test
        void ApplicationStatusHistory_keepsAllValues() {
            UUID application = UUID.randomUUID();
            UUID actor = UUID.randomUUID();

            ApplicationStatusHistory h = new ApplicationStatusHistory(application, actor,
                    ApplicationStatus.PENDING, ApplicationStatus.ACCEPTED, "Welcome", NOW);

            assertThat(h.getApplicationId()).isEqualTo(application);
            assertThat(h.getStatusTo()).isEqualTo(ApplicationStatus.ACCEPTED);
            assertThat(h.getMessage()).isEqualTo("Welcome");
            assertThat(h.getChangedAt()).isEqualTo(NOW);
            assertThat(ReflectionTestUtils.getField(h, "id")).isNotNull();
            assertThat(ReflectionTestUtils.getField(h, "actorAccountId")).isEqualTo(actor);
            assertThat(ReflectionTestUtils.getField(h, "statusFrom")).isEqualTo(ApplicationStatus.PENDING);
        }

        @Test
        void ApplicationStatusHistory_theSubmissionEventHasNoPreviousStatusOrMessage() {
            ApplicationStatusHistory h = new ApplicationStatusHistory(UUID.randomUUID(), UUID.randomUUID(),
                    null, ApplicationStatus.PENDING, null, NOW);

            assertThat(ReflectionTestUtils.getField(h, "statusFrom")).isNull();
            assertThat(h.getStatusTo()).isEqualTo(ApplicationStatus.PENDING);
            assertThat(h.getMessage()).isNull();
        }
    }

    @Nested
    class SubmittedInformationTest {
        @Test
        void SubmittedInformation_keepsAllValues() {
            UUID application = UUID.randomUUID();

            SubmittedInformation info = new SubmittedInformation(application, "{}", "[]", "Hello", NOW, "My CV");

            assertThat(info.getApplicationId()).isEqualTo(application);
            assertThat(info.getProfileSnapshot()).isEqualTo("{}");
            assertThat(info.getPortfolioSnapshot()).isEqualTo("[]");
            assertThat(info.getCoverNote()).isEqualTo("Hello");
            assertThat(info.getCapturedAt()).isEqualTo(NOW);
            assertThat(info.getCvDisplayName()).isEqualTo("My CV");
        }

        @Test
        void SubmittedInformation_allowsNoCoverNoteAndNoCvName() {
            SubmittedInformation info = new SubmittedInformation(UUID.randomUUID(), "{}", "[]", null, NOW, null);

            assertThat(info.getCoverNote()).isNull();
            assertThat(info.getCvDisplayName()).isNull();
        }

        @Test
        void SubmittedInformation_doesNotLimitTheCoverNoteLength() {
            // The 1000 character limit is only a column definition; the entity does not check it.
            String note = "a".repeat(1001);

            SubmittedInformation info = new SubmittedInformation(UUID.randomUUID(), "{}", "[]", note, NOW, null);

            assertThat(info.getCoverNote()).hasSize(1001);
        }
    }

    @Nested
    class ApplicationsOfJobsTest {
        private final ApplicationRepository repository = mock(ApplicationRepository.class);
        private final ApplicationsOfJobs ofJobs = new ApplicationsOfJobs(repository);

        @Test
        void ApplicationsOfJobs_findsTheIdOfTheStudentsApplication() {
            Application a = newApplication();
            when(repository.findByStudentAccountIdAndJobId(a.getStudentAccountId(), a.getJobId()))
                    .thenReturn(Optional.of(a));

            assertThat(ofJobs.findApplicationId(a.getStudentAccountId(), a.getJobId())).contains(a.getId());
        }

        @Test
        void ApplicationsOfJobs_returnsEmptyWhenTheStudentHasNotApplied() {
            UUID student = UUID.randomUUID();
            UUID job = UUID.randomUUID();
            when(repository.findByStudentAccountIdAndJobId(student, job)).thenReturn(Optional.empty());

            assertThat(ofJobs.findApplicationId(student, job)).isEmpty();
        }

        @Test
        void ApplicationsOfJobs_countingNoJobsDoesNotQuery() {
            assertThat(ofJobs.countByJob(List.of())).isEmpty();
            verifyNoInteractions(repository);
        }

        @Test
        void ApplicationsOfJobs_countsApplicationsPerJobAndOmitsJobsWithoutAny() {
            UUID first = UUID.randomUUID();
            UUID second = UUID.randomUUID();
            UUID none = UUID.randomUUID();
            List<UUID> ids = List.of(first, second, none);
            when(repository.countByJobIds(ids))
                    .thenReturn(List.of(new Object[]{first, 2L}, new Object[]{second, 1L}));

            Map<UUID, Long> counts = ofJobs.countByJob(ids);

            assertThat(counts).containsExactlyInAnyOrderEntriesOf(Map.of(first, 2L, second, 1L));
            assertThat(counts).doesNotContainKey(none);
        }

        @Test
        void ApplicationsOfJobs_duplicateRowsForOneJobFail() {
            UUID job = UUID.randomUUID();
            when(repository.countByJobIds(List.of(job)))
                    .thenReturn(List.of(new Object[]{job, 1L}, new Object[]{job, 2L}));

            assertThatThrownBy(() -> ofJobs.countByJob(List.of(job))).isInstanceOf(IllegalStateException.class);
        }

        @Test
        void ApplicationsOfJobs_nullJobIdsAreAnError() {
            assertThatThrownBy(() -> ofJobs.countByJob(null)).isInstanceOf(NullPointerException.class);
        }
    }

    @Nested
    class ApplicationViewsTest {
        private SubmittedInformationRepository submittedInfo;
        private ApplicationStatusHistoryRepository history;
        private CVVersionRepository cvs;
        private CVStorage storage;
        private ApplicationViews views;
        private Application application;
        private CVVersion cv;

        @BeforeEach
        void setUp() {
            submittedInfo = mock(SubmittedInformationRepository.class);
            history = mock(ApplicationStatusHistoryRepository.class);
            cvs = mock(CVVersionRepository.class);
            storage = mock(CVStorage.class);
            views = new ApplicationViews(submittedInfo, history, cvs, storage, new ObjectMapper());
            cv = new CVVersion(UUID.randomUUID(), "Library name", "resume.pdf", 3, NOW);
            application = Application.submit(UUID.randomUUID(), UUID.randomUUID(), cv.getId(), NOW);
        }

        @Test
        void ApplicationViews_infoReturnsTheSnapshot() {
            SubmittedInformation info = snapshot(application.getId(), "{}", "[]", null);
            when(submittedInfo.findById(application.getId())).thenReturn(Optional.of(info));

            assertThat(views.info(application)).isSameAs(info);
        }

        @Test
        void ApplicationViews_infoFailsWithoutASnapshot() {
            when(submittedInfo.findById(application.getId())).thenReturn(Optional.empty());

            assertThatThrownBy(() -> views.info(application))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage("No snapshot for application " + application.getId());
        }

        @Test
        void ApplicationViews_profileReadsTheJsonInItsOriginalOrder() {
            SubmittedInformation info = snapshot(application.getId(),
                    "{\"fullName\":\"An\",\"year\":3,\"bio\":null}", "[]", null);

            Map<String, Object> profile = views.profile(info);

            assertThat(profile.keySet()).containsExactly("fullName", "year", "bio");
            assertThat(profile).containsEntry("fullName", "An").containsEntry("year", 3).containsEntry("bio", null);
        }

        @Test
        void ApplicationViews_profileRejectsUnreadableJson() {
            for (String bad : List.of("", "{", "[]", "not json")) {
                SubmittedInformation info = snapshot(application.getId(), bad, "[]", null);

                assertThatThrownBy(() -> views.profile(info))
                        .isInstanceOf(IllegalStateException.class)
                        .hasMessage("Unreadable snapshot")
                        .hasCauseInstanceOf(java.io.IOException.class);
            }
        }

        @Test
        void ApplicationViews_profileWithANullStringIsAnIllegalArgument() {
            // A missing snapshot is not wrapped in "Unreadable snapshot"; Jackson's own exception escapes.
            SubmittedInformation info = snapshot(application.getId(), null, "[]", null);

            assertThatThrownBy(() -> views.profile(info)).isInstanceOf(IllegalArgumentException.class);
        }

        @Test
        void ApplicationViews_profileOfJsonNullIsNull() {
            // Possible defect: the literal "null" yields a null map instead of an error.
            assertThat(views.profile(snapshot(application.getId(), "null", "[]", null))).isNull();
        }

        @Test
        void ApplicationViews_linksReadsTheList() {
            SubmittedInformation info = snapshot(application.getId(), "{}",
                    "[{\"label\":\"GitHub\",\"url\":\"https://example.com/a\"}]", null);

            assertThat(views.links(info)).containsExactly(
                    Map.<String, Object>of("label", "GitHub", "url", "https://example.com/a"));
        }

        @Test
        void ApplicationViews_linksCanBeEmpty() {
            assertThat(views.links(snapshot(application.getId(), "{}", "[]", null))).isEmpty();
        }

        @Test
        void ApplicationViews_linksRejectsAnObjectInsteadOfAList() {
            SubmittedInformation info = snapshot(application.getId(), "{}", "{}", null);

            assertThatThrownBy(() -> views.links(info))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage("Unreadable snapshot");
        }

        @Test
        void ApplicationViews_applicantNamesMapsIdsToNamesAndSkipsMissingNames() {
            Application named = newApplication();
            Application numeric = newApplication();
            Application unnamed = newApplication();
            Application nullName = newApplication();
            when(submittedInfo.findAllById(List.of(named.getId(), numeric.getId(), unnamed.getId(), nullName.getId())))
                    .thenReturn(List.of(
                            snapshot(named.getId(), "{\"fullName\":\"An\"}", "[]", null),
                            // A non-text name is converted to text rather than rejected.
                            snapshot(numeric.getId(), "{\"fullName\":42}", "[]", null),
                            snapshot(unnamed.getId(), "{}", "[]", null),
                            snapshot(nullName.getId(), "{\"fullName\":null}", "[]", null)));

            Map<UUID, String> names = views.applicantNames(List.of(named, numeric, unnamed, nullName));

            assertThat(names).containsExactlyInAnyOrderEntriesOf(Map.of(named.getId(), "An", numeric.getId(), "42"));
        }

        @Test
        void ApplicationViews_applicantNamesOfNoApplicationsIsEmpty() {
            when(submittedInfo.findAllById(List.of())).thenReturn(List.of());

            assertThat(views.applicantNames(List.of())).isEmpty();
        }

        @Test
        void ApplicationViews_applicantNamesFailsOnOneUnreadableSnapshot() {
            when(submittedInfo.findAllById(List.of(application.getId())))
                    .thenReturn(List.of(snapshot(application.getId(), "{", "[]", null)));

            assertThatThrownBy(() -> views.applicantNames(List.of(application)))
                    .isInstanceOf(IllegalStateException.class);
        }

        @Test
        void ApplicationViews_applicantNamesFailsOnAJsonNullProfile() {
            // Defect: a "null" profile causes a NullPointerException for the whole list.
            when(submittedInfo.findAllById(List.of(application.getId())))
                    .thenReturn(List.of(snapshot(application.getId(), "null", "[]", null)));

            assertThatThrownBy(() -> views.applicantNames(List.of(application)))
                    .isInstanceOf(NullPointerException.class);
        }

        @Test
        void ApplicationViews_historyMapsEventsInRepositoryOrder() {
            Instant later = NOW.plusSeconds(60);
            when(history.findByApplicationIdOrderByChangedAtAscIdAsc(application.getId())).thenReturn(List.of(
                    new ApplicationStatusHistory(application.getId(), UUID.randomUUID(), null,
                            ApplicationStatus.PENDING, null, NOW),
                    new ApplicationStatusHistory(application.getId(), UUID.randomUUID(), ApplicationStatus.PENDING,
                            ApplicationStatus.REJECTED, "Sorry", later)));

            assertThat(views.history(application)).containsExactly(
                    new HistoryEntry(ApplicationStatus.PENDING, NOW, null),
                    new HistoryEntry(ApplicationStatus.REJECTED, later, "Sorry"));
        }

        @Test
        void ApplicationViews_historyCanBeEmpty() {
            when(history.findByApplicationIdOrderByChangedAtAscIdAsc(application.getId())).thenReturn(List.of());

            assertThat(views.history(application)).isEmpty();
        }

        @Test
        void ApplicationViews_cvReturnsTheSubmittedVersion() {
            when(cvs.findById(cv.getId())).thenReturn(Optional.of(cv));

            assertThat(views.cv(application)).isSameAs(cv);
        }

        @Test
        void ApplicationViews_cvFailsWhenTheVersionIsMissing() {
            when(cvs.findById(cv.getId())).thenReturn(Optional.empty());

            assertThatThrownBy(() -> views.cv(application))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage("No CV " + cv.getId());
        }

        @Test
        void ApplicationViews_cvDisplayNamePrefersTheNameAsSubmitted() {
            when(submittedInfo.findById(application.getId()))
                    .thenReturn(Optional.of(snapshot(application.getId(), "{}", "[]", "Sent name")));

            assertThat(views.cvDisplayName(application)).isEqualTo("Sent name");
            verifyNoInteractions(cvs);
        }

        @Test
        void ApplicationViews_cvDisplayNameKeepsAnEmptySubmittedName() {
            when(submittedInfo.findById(application.getId()))
                    .thenReturn(Optional.of(snapshot(application.getId(), "{}", "[]", "")));

            assertThat(views.cvDisplayName(application)).isEmpty();
        }

        @Test
        void ApplicationViews_cvDisplayNameFallsBackToTheLibraryNameForOldRows() {
            when(submittedInfo.findById(application.getId()))
                    .thenReturn(Optional.of(snapshot(application.getId(), "{}", "[]", null)));
            when(cvs.findById(cv.getId())).thenReturn(Optional.of(cv));

            assertThat(views.cvDisplayName(application)).isEqualTo("Library name");
        }

        @Test
        void ApplicationViews_cvDisplayNameFailsWithoutASnapshot() {
            when(submittedInfo.findById(application.getId())).thenReturn(Optional.empty());

            assertThatThrownBy(() -> views.cvDisplayName(application)).isInstanceOf(IllegalStateException.class);
        }

        @Test
        void ApplicationViews_cvFileReturnsTheStoredBytesEvenWhenArchived() {
            byte[] pdf = {1, 2, 3};
            cv.archive(NOW);
            when(cvs.findById(cv.getId())).thenReturn(Optional.of(cv));
            when(storage.load(cv.getId())).thenReturn(Optional.of(pdf));

            CVFile file = views.cvFile(application);

            assertThat(file.filename()).isEqualTo("resume.pdf");
            assertThat(file.content()).containsExactly(pdf);
            verify(storage).load(cv.getId());
        }

        @Test
        void ApplicationViews_cvFileFailsWhenNothingIsStored() {
            when(cvs.findById(cv.getId())).thenReturn(Optional.of(cv));
            when(storage.load(cv.getId())).thenReturn(Optional.empty());

            assertThatThrownBy(() -> views.cvFile(application))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage("No stored file for CV " + cv.getId());
        }

        @Test
        void ApplicationViews_cvFileDoesNotReadStorageWhenTheVersionIsMissing() {
            when(cvs.findById(any(UUID.class))).thenReturn(Optional.empty());

            assertThatThrownBy(() -> views.cvFile(application)).isInstanceOf(IllegalStateException.class);
            verifyNoInteractions(storage);
        }
    }

    @Nested
    class HistoryEntryTest {
        @Test
        void HistoryEntry_exposesItsValuesAndComparesByValue() {
            HistoryEntry entry = new HistoryEntry(ApplicationStatus.ACCEPTED, NOW, "Yes");

            assertThat(entry.status()).isEqualTo(ApplicationStatus.ACCEPTED);
            assertThat(entry.changedAt()).isEqualTo(NOW);
            assertThat(entry.message()).isEqualTo("Yes");
            assertThat(entry).isEqualTo(new HistoryEntry(ApplicationStatus.ACCEPTED, NOW, "Yes"));
            assertThat(entry).isNotEqualTo(new HistoryEntry(ApplicationStatus.REJECTED, NOW, "Yes"));
        }
    }

    @Nested
    class PdfTest {
        @Test
        void Pdf_attachmentReturnsTheBytesAsAPdfDownload() {
            byte[] content = {37, 80, 68, 70};

            ResponseEntity<byte[]> response = Pdf.attachment(new CVFile("resume.pdf", content));

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PDF);
            assertThat(response.getBody()).containsExactly(content);
            String header = response.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION);
            assertThat(header).startsWith("attachment");
            assertThat(ContentDisposition.parse(header).getFilename()).isEqualTo("resume.pdf");
        }

        @Test
        void Pdf_attachmentEncodesANonAsciiFilename() {
            String name = "H\u1ed3 s\u01a1.pdf";

            ResponseEntity<byte[]> response = Pdf.attachment(new CVFile(name, new byte[]{1}));

            String header = response.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION);
            assertThat(header).contains("filename*=UTF-8''");
            assertThat(ContentDisposition.parse(header).getFilename()).isEqualTo(name);
        }

        @Test
        void Pdf_attachmentAllowsAnEmptyFile() {
            ResponseEntity<byte[]> response = Pdf.attachment(new CVFile("empty.pdf", new byte[0]));

            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(response.getBody()).isEmpty();
        }

        @Test
        void Pdf_attachmentOfNoFileIsAnError() {
            assertThatThrownBy(() -> Pdf.attachment(null)).isInstanceOf(NullPointerException.class);
        }
    }

    /** The repositories are interfaces run by Spring Data, so only their declarations are checked here. */
    @Nested
    class RepositoryTest {
        @Test
        void ApplicationRepository_declaresItsFinders() throws NoSuchMethodException {
            String one = "java.util.Optional<com.partuni.application.domain.Application>";
            String many = "java.util.List<com.partuni.application.domain.Application>";
            Class<ApplicationRepository> type = ApplicationRepository.class;

            assertThat(JpaRepository.class).isAssignableFrom(type);
            assertThat(type.getMethod("findByStudentAccountIdAndJobId", UUID.class, UUID.class)
                    .getGenericReturnType().getTypeName()).isEqualTo(one);
            assertThat(type.getMethod("findByIdAndStudentAccountId", UUID.class, UUID.class)
                    .getGenericReturnType().getTypeName()).isEqualTo(one);
            assertThat(type.getMethod("findByStudentAccountIdOrderBySubmittedAtDescIdAsc", UUID.class)
                    .getGenericReturnType().getTypeName()).isEqualTo(many);
            assertThat(type.getMethod("findByJobIdOrderBySubmittedAtDescIdAsc", UUID.class)
                    .getGenericReturnType().getTypeName()).isEqualTo(many);
        }

        @Test
        void ApplicationRepository_countByJobIdsGroupsByJob() throws NoSuchMethodException {
            var method = ApplicationRepository.class.getMethod("countByJobIds", Collection.class);

            assertThat(method.getAnnotation(Query.class).value()).isEqualTo(
                    "select a.jobId, count(a) from Application a where a.jobId in :jobIds group by a.jobId");
            assertThat(method.getParameters()[0].getAnnotation(Param.class).value()).isEqualTo("jobIds");
        }

        @Test
        void ApplicationStatusHistoryRepository_declaresTheOrderedFinder() throws NoSuchMethodException {
            var method = ApplicationStatusHistoryRepository.class
                    .getMethod("findByApplicationIdOrderByChangedAtAscIdAsc", UUID.class);

            assertThat(JpaRepository.class).isAssignableFrom(ApplicationStatusHistoryRepository.class);
            assertThat(method.getGenericReturnType().getTypeName())
                    .isEqualTo("java.util.List<com.partuni.application.domain.ApplicationStatusHistory>");
        }

        @Test
        void SubmittedInformationRepository_isAJpaRepositoryKeyedByUuid() {
            assertThat(SubmittedInformationRepository.class.getGenericInterfaces()[0].getTypeName()).isEqualTo(
                    "org.springframework.data.jpa.repository.JpaRepository"
                            + "<com.partuni.application.domain.SubmittedInformation, java.util.UUID>");
        }
    }
}
