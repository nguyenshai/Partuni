package com.partuni.application.domain;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.partuni.common.storage.CVStorage;
import com.partuni.cv.CVFile;
import com.partuni.cv.CVVersion;
import com.partuni.cv.CVVersionRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Unit tests for the parts of an application that students and recruiters both read. */
class ApplicationViewsTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");

    private final SubmittedInformationRepository submittedInfo = mock(SubmittedInformationRepository.class);
    private final ApplicationStatusHistoryRepository history = mock(ApplicationStatusHistoryRepository.class);
    private final CVVersionRepository cvs = mock(CVVersionRepository.class);
    private final CVStorage storage = mock(CVStorage.class);
    private final ApplicationViews views = new ApplicationViews(submittedInfo, history, cvs, storage,
            new ObjectMapper());

    private final UUID student = UUID.randomUUID();
    private final CVVersion cv = new CVVersion(student, "Library name", "cv.pdf", 5, NOW);
    private final Application application = Application.submit(student, UUID.randomUUID(), cv.getId(), NOW);

    private SubmittedInformation info(String profile, String links, String cvName) {
        SubmittedInformation info = new SubmittedInformation(application.getId(), profile, links, "Hello", NOW, cvName);
        when(submittedInfo.findById(application.getId())).thenReturn(Optional.of(info));
        return info;
    }

    @Test
    void infoParsesTheProfileAndLinkSnapshots() {
        SubmittedInformation info = info("{\"fullName\":\"An\",\"skills\":\"Java\"}",
                "[{\"label\":\"GitHub\",\"url\":\"https://github.com/an\"}]", null);

        assertThat(views.info(application)).isSameAs(info);
        assertThat(views.profile(info)).containsEntry("fullName", "An").containsEntry("skills", "Java");
        assertThat(views.links(info)).hasSize(1).first().satisfies(l -> assertThat(l).containsEntry("label", "GitHub"));
    }

    @Test
    void aMissingSnapshotOrABrokenOneIsAnInternalError() {
        assertThatThrownBy(() -> views.info(application)).isInstanceOf(IllegalStateException.class);
        SubmittedInformation broken = new SubmittedInformation(application.getId(), "{not json", "[]", null, NOW, null);
        assertThatThrownBy(() -> views.profile(broken)).isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Unreadable");
    }

    @Test
    void applicantNamesSkipSnapshotsWithoutAName() {
        Application other = Application.submit(UUID.randomUUID(), UUID.randomUUID(), cv.getId(), NOW);
        SubmittedInformation named = new SubmittedInformation(application.getId(), "{\"fullName\":\"An\"}", "[]",
                null, NOW, null);
        SubmittedInformation unnamed = new SubmittedInformation(other.getId(), "{}", "[]", null, NOW, null);
        when(submittedInfo.findAllById(List.of(application.getId(), other.getId()))).thenReturn(List.of(named, unnamed));

        Map<UUID, String> names = views.applicantNames(List.of(application, other));

        assertThat(names).containsOnlyKeys(application.getId()).containsEntry(application.getId(), "An");
    }

    @Test
    void historyIsMappedInTheOrderTheRepositoryReturnsIt() {
        when(history.findByApplicationIdOrderByChangedAtAscIdAsc(application.getId())).thenReturn(List.of(
                new ApplicationStatusHistory(application.getId(), student, null, ApplicationStatus.PENDING, null, NOW),
                new ApplicationStatusHistory(application.getId(), UUID.randomUUID(), ApplicationStatus.PENDING,
                        ApplicationStatus.ACCEPTED, "Welcome", NOW.plusSeconds(60))));

        assertThat(views.history(application)).extracting(HistoryEntry::status)
                .containsExactly(ApplicationStatus.PENDING, ApplicationStatus.ACCEPTED);
    }

    @Test
    void theCvNameIsTheOneSubmittedOrTheLibraryNameForOldSnapshots() {
        when(cvs.findById(cv.getId())).thenReturn(Optional.of(cv));
        info("{}", "[]", "Sent name");
        assertThat(views.cvDisplayName(application)).isEqualTo("Sent name");

        info("{}", "[]", null);
        assertThat(views.cvDisplayName(application)).isEqualTo("Library name");
    }

    @Test
    void theSubmittedPdfIsReturnedEvenIfItWasRemovedFromTheLibrary() {
        cv.archive(NOW);
        when(cvs.findById(cv.getId())).thenReturn(Optional.of(cv));
        when(storage.load(cv.getId())).thenReturn(Optional.of(new byte[]{1, 2, 3}));

        CVFile file = views.cvFile(application);

        assertThat(file.filename()).isEqualTo("cv.pdf");
        assertThat(file.content()).containsExactly(1, 2, 3);
    }

    @Test
    void aMissingCvRowOrMissingBytesIsAnInternalError() {
        assertThatThrownBy(() -> views.cv(application)).isInstanceOf(IllegalStateException.class);
        when(cvs.findById(cv.getId())).thenReturn(Optional.of(cv));
        when(storage.load(cv.getId())).thenReturn(Optional.empty());
        assertThatThrownBy(() -> views.cvFile(application)).isInstanceOf(IllegalStateException.class);
    }
}
