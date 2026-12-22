package com.partuni.cv;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.storage.CVStorage;
import org.junit.jupiter.api.Test;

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

/** Unit tests for the CV library (UC04): upload, list, rename, remove, download and use when applying. */
class CVLibraryServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");
    private static final byte[] PDF = "%PDF-1.4 test".getBytes();

    private final CVVersionRepository cvs = mock(CVVersionRepository.class);
    private final CVStorage storage = mock(CVStorage.class);
    private final PdfValidator validator = mock(PdfValidator.class);
    private final CVService service = new CVService(cvs, storage, validator, Clock.fixed(NOW, ZoneOffset.UTC));

    private final UUID student = UUID.randomUUID();
    private final CVVersion cv = new CVVersion(student, "My CV", "my-cv.pdf", 10, NOW);

    private void owned() {
        when(cvs.findByIdAndStudentAccountId(cv.getId(), student)).thenReturn(Optional.of(cv));
    }

    @Test
    void listReturnsTheLibraryOfTheStudent() {
        when(cvs.findByStudentAccountIdAndArchivedAtIsNullOrderByUploadedAtDescIdAsc(student)).thenReturn(List.of(cv));
        assertThat(service.list(student)).extracting(CVResponse::displayName).containsExactly("My CV");
    }

    @Test
    void uploadValidatesThenStoresTheMetadataAndTheBytes() {
        when(cvs.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));

        CVResponse saved = service.upload(student, PDF, "C:\\docs\\Resume.PDF", null);

        assertThat(saved.displayName()).isEqualTo("Resume");
        assertThat(saved.originalFilename()).isEqualTo("Resume.PDF");
        verify(validator).validate(PDF);
        verify(storage).store(any(UUID.class), any(byte[].class));
    }

    @Test
    void uploadUsesTheGivenNameTrimmedAndFallsBackToCvForABlankFilename() {
        when(cvs.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
        assertThat(service.upload(student, PDF, "a.pdf", "  Backend CV ").displayName()).isEqualTo("Backend CV");
        assertThat(service.upload(student, PDF, null, null).originalFilename()).isEqualTo("cv.pdf");
        assertThat(service.upload(student, PDF, ".pdf", null).displayName()).isEqualTo("CV");
    }

    @Test
    void uploadRejectsADisplayNameOver255CharactersBeforeStoring() {
        assertThatThrownBy(() -> service.upload(student, PDF, "a.pdf", "n".repeat(256)))
                .isInstanceOf(BadRequestException.class);
        verify(storage, never()).store(any(), any());
    }

    @Test
    void renameChangesOnlyTheLibraryName() {
        owned();
        assertThat(service.rename(student, cv.getId(), "  New name ").displayName()).isEqualTo("New name");
        assertThat(cv.getOriginalFilename()).isEqualTo("my-cv.pdf");
    }

    @Test
    void renameNeedsANonBlankShortNameForAnOwnedCv() {
        owned();
        assertThatThrownBy(() -> service.rename(student, cv.getId(), "  ")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.rename(student, cv.getId(), null)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.rename(student, cv.getId(), "n".repeat(256)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.rename(student, UUID.randomUUID(), "Name"))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void archiveRemovesTheCvFromTheLibraryButOnlyOnce() {
        owned();
        service.archive(student, cv.getId());
        assertThat(cv.isArchived()).isTrue();
        assertThat(cv.getArchivedAt()).isEqualTo(NOW);
        assertThatThrownBy(() -> service.archive(student, cv.getId())).isInstanceOf(NotFoundException.class);
    }

    @Test
    void downloadReturnsTheStoredFileAndFailsWhenTheBytesAreMissing() {
        owned();
        when(storage.load(cv.getId())).thenReturn(Optional.of(PDF));
        CVFile file = service.download(student, cv.getId());
        assertThat(file.filename()).isEqualTo("my-cv.pdf");
        assertThat(file.content()).isEqualTo(PDF);

        when(storage.load(cv.getId())).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.download(student, cv.getId())).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void applyingNeedsAnOwnedCvThatIsStillInTheLibrary() {
        owned();
        assertThat(service.requireUsableOwnedCv(student, cv.getId())).isSameAs(cv);

        assertThatThrownBy(() -> service.requireUsableOwnedCv(student, UUID.randomUUID()))
                .isInstanceOf(NotFoundException.class);
        cv.archive(NOW);
        assertThatThrownBy(() -> service.requireUsableOwnedCv(student, cv.getId()))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void aVeryLongFilenameKeepsItsTailWithTheExtension() {
        String longName = "x".repeat(300) + ".pdf";
        String kept = CVService.baseName(longName);
        assertThat(kept).hasSize(255).endsWith(".pdf");
        assertThat(CVService.baseName("   ")).isEqualTo("cv.pdf");
        assertThat(CVService.baseName("dir/")).isEqualTo("cv.pdf");
    }
}
