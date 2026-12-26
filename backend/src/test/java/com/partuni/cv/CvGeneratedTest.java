package com.partuni.cv;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.security.CurrentUser;
import com.partuni.common.storage.CVStorage;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.mockito.MockedStatic;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the CV library. */
class CvGeneratedTest {

    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");
    private static final UUID STUDENT = UUID.randomUUID();

    private static CVVersion cv(String displayName, String filename) {
        return new CVVersion(STUDENT, displayName, filename, 42L, NOW);
    }

    @Nested
    class CVVersionTests {
        @Test
        void CVVersionConstructorSetsTheFieldsAndTheStorageKey() {
            CVVersion version = cv("My CV", "cv.pdf");

            assertThat(version.getId()).isNotNull();
            assertThat(version.getStudentAccountId()).isEqualTo(STUDENT);
            assertThat(version.getDisplayName()).isEqualTo("My CV");
            assertThat(version.getOriginalFilename()).isEqualTo("cv.pdf");
            assertThat(version.getSizeBytes()).isEqualTo(42L);
            assertThat(version.getUploadedAt()).isEqualTo(NOW);
            assertThat(version.getPrivateObjectKey()).isEqualTo("cv_file_content/" + version.getId());
            assertThat(version.getArchivedAt()).isNull();
            assertThat(version.isArchived()).isFalse();
        }

        @Test
        void CVVersionRenameChangesOnlyTheDisplayName() {
            CVVersion version = cv("Old", "cv.pdf");

            version.rename("New");

            assertThat(version.getDisplayName()).isEqualTo("New");
            assertThat(version.getOriginalFilename()).isEqualTo("cv.pdf");
        }

        @Test
        void CVVersionArchiveRecordsTheTime() {
            CVVersion version = cv("My CV", "cv.pdf");

            version.archive(NOW);

            assertThat(version.isArchived()).isTrue();
            assertThat(version.getArchivedAt()).isEqualTo(NOW);
        }

        @Test
        void CVVersionNoArgumentConstructorLeavesTheFieldsEmpty() {
            CVVersion version = new CVVersion();

            assertThat(version.getId()).isNull();
            assertThat(version.isArchived()).isFalse();
        }
    }

    @Nested
    class CVResponseTests {
        @Test
        void CVResponseFromCopiesTheVisibleFields() {
            CVVersion version = cv("My CV", "cv.pdf");

            assertThat(CVResponse.from(version))
                    .isEqualTo(new CVResponse(version.getId(), "My CV", "cv.pdf", 42L, NOW));
        }
    }

    @Nested
    class CVServiceTests {
        private final CVVersionRepository cvs = mock(CVVersionRepository.class);
        private final CVStorage storage = mock(CVStorage.class);
        private final PdfValidator validator = mock(PdfValidator.class);
        private final CVService service =
                new CVService(cvs, storage, validator, Clock.fixed(NOW, ZoneOffset.UTC));
        private final byte[] bytes = {1, 2, 3};

        private void savingReturnsTheEntity() {
            when(cvs.saveAndFlush(any(CVVersion.class))).thenAnswer(i -> i.getArgument(0));
        }

        private CVVersion owned() {
            CVVersion version = cv("My CV", "cv.pdf");
            when(cvs.findByIdAndStudentAccountId(version.getId(), STUDENT)).thenReturn(Optional.of(version));
            return version;
        }

        @Test
        void CVServiceListMapsTheRepositoryResultInOrder() {
            CVVersion first = cv("A", "a.pdf");
            CVVersion second = cv("B", "b.pdf");
            when(cvs.findByStudentAccountIdAndArchivedAtIsNullOrderByUploadedAtDescIdAsc(STUDENT))
                    .thenReturn(List.of(first, second));

            assertThat(service.list(STUDENT))
                    .containsExactly(CVResponse.from(first), CVResponse.from(second));
        }

        @Test
        void CVServiceListIsEmptyWhenThereAreNoCvs() {
            when(cvs.findByStudentAccountIdAndArchivedAtIsNullOrderByUploadedAtDescIdAsc(STUDENT))
                    .thenReturn(List.of());

            assertThat(service.list(STUDENT)).isEmpty();
        }

        @Test
        void CVServiceUploadValidatesThenSavesThenStores() {
            savingReturnsTheEntity();

            CVResponse response = service.upload(STUDENT, bytes, "resume.pdf", "  My CV  ");

            assertThat(response.displayName()).isEqualTo("My CV");
            assertThat(response.originalFilename()).isEqualTo("resume.pdf");
            assertThat(response.sizeBytes()).isEqualTo(3L);
            assertThat(response.uploadedAt()).isEqualTo(NOW);
            InOrder order = inOrder(validator, cvs, storage);
            order.verify(validator).validate(bytes);
            order.verify(cvs).saveAndFlush(any(CVVersion.class));
            order.verify(storage).store(response.id(), bytes);
        }

        @Test
        void CVServiceUploadWithoutDisplayNameUsesTheFilenameWithoutPdf() {
            savingReturnsTheEntity();

            assertThat(service.upload(STUDENT, bytes, "Resume.PDF", null).displayName()).isEqualTo("Resume");
            assertThat(service.upload(STUDENT, bytes, "notes.txt", "   ").displayName()).isEqualTo("notes.txt");
        }

        @Test
        void CVServiceUploadFallsBackToCvWhenNothingIsLeftOfTheFilename() {
            savingReturnsTheEntity();

            CVResponse response = service.upload(STUDENT, bytes, ".pdf", null);

            assertThat(response.displayName()).isEqualTo("CV");
            assertThat(response.originalFilename()).isEqualTo(".pdf");
        }

        @Test
        void CVServiceUploadAcceptsADisplayNameOf255Characters() {
            savingReturnsTheEntity();
            String name = "a".repeat(255);

            assertThat(service.upload(STUDENT, bytes, "cv.pdf", name).displayName()).isEqualTo(name);
        }

        @Test
        void CVServiceUploadRejectsADisplayNameOf256Characters() {
            assertThatThrownBy(() -> service.upload(STUDENT, bytes, "cv.pdf", "a".repeat(256)))
                    .isInstanceOf(BadRequestException.class)
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("displayName"));
            verifyNoInteractions(cvs, storage);
        }

        @Test
        void CVServiceUploadStoresNothingWhenValidationFails() {
            BadRequestException failure = new BadRequestException("bad", Map.of("file", "bad"));
            doThrow(failure).when(validator).validate(bytes);

            assertThatThrownBy(() -> service.upload(STUDENT, bytes, "cv.pdf", null)).isSameAs(failure);
            verifyNoInteractions(cvs, storage);
        }

        @Test
        void CVServiceRenameTrimsAndAppliesTheName() {
            CVVersion version = owned();

            CVResponse response = service.rename(STUDENT, version.getId(), "  New name ");

            assertThat(response.displayName()).isEqualTo("New name");
            assertThat(version.getDisplayName()).isEqualTo("New name");
        }

        @Test
        void CVServiceRenameRejectsAMissingOrBlankName() {
            for (String name : Arrays.asList(null, "", "   ")) {
                assertThatThrownBy(() -> service.rename(STUDENT, UUID.randomUUID(), name))
                        .isInstanceOf(BadRequestException.class)
                        .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                                .containsKey("displayName"));
            }
            verifyNoInteractions(cvs);
        }

        @Test
        void CVServiceRenameAllows255CharactersButNot256() {
            CVVersion version = owned();

            assertThat(service.rename(STUDENT, version.getId(), "a".repeat(255)).displayName()).hasSize(255);
            assertThatThrownBy(() -> service.rename(STUDENT, version.getId(), "b".repeat(256)))
                    .isInstanceOf(BadRequestException.class);
            assertThat(version.getDisplayName()).isEqualTo("a".repeat(255));
        }

        @Test
        void CVServiceRenameOfAnArchivedCvIsNotFound() {
            CVVersion version = owned();
            version.archive(NOW);

            assertThatThrownBy(() -> service.rename(STUDENT, version.getId(), "New"))
                    .isInstanceOf(NotFoundException.class);
            assertThat(version.getDisplayName()).isEqualTo("My CV");
        }

        @Test
        void CVServiceArchiveSetsTheClockTime() {
            CVVersion version = owned();

            service.archive(STUDENT, version.getId());

            assertThat(version.getArchivedAt()).isEqualTo(NOW);
            verifyNoInteractions(storage);
        }

        @Test
        void CVServiceArchiveOfAMissingCvIsNotFound() {
            UUID id = UUID.randomUUID();
            when(cvs.findByIdAndStudentAccountId(id, STUDENT)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.archive(STUDENT, id)).isInstanceOf(NotFoundException.class);
        }

        @Test
        void CVServiceDownloadReturnsTheOriginalFilenameAndBytes() {
            CVVersion version = owned();
            when(storage.load(version.getId())).thenReturn(Optional.of(bytes));

            CVFile file = service.download(STUDENT, version.getId());

            assertThat(file.filename()).isEqualTo("cv.pdf");
            assertThat(file.content()).containsExactly(1, 2, 3);
        }

        @Test
        void CVServiceDownloadFailsWhenTheStoredFileIsMissing() {
            CVVersion version = owned();
            when(storage.load(version.getId())).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.download(STUDENT, version.getId()))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining(version.getId().toString());
        }

        @Test
        void CVServiceDownloadOfAnArchivedCvIsNotFound() {
            CVVersion version = owned();
            version.archive(NOW);

            assertThatThrownBy(() -> service.download(STUDENT, version.getId()))
                    .isInstanceOf(NotFoundException.class);
            verifyNoInteractions(storage);
        }

        @Test
        void CVServiceRequireUsableOwnedCvReturnsAnActiveCv() {
            CVVersion version = owned();

            assertThat(service.requireUsableOwnedCv(STUDENT, version.getId())).isSameAs(version);
        }

        @Test
        void CVServiceRequireUsableOwnedCvRejectsARemovedCv() {
            CVVersion version = owned();
            version.archive(NOW);

            assertThatThrownBy(() -> service.requireUsableOwnedCv(STUDENT, version.getId()))
                    .isInstanceOf(BadRequestException.class)
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("cvVersionId"));
        }

        @Test
        void CVServiceRequireUsableOwnedCvIsNotFoundForAnUnownedCv() {
            UUID id = UUID.randomUUID();
            when(cvs.findByIdAndStudentAccountId(id, STUDENT)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.requireUsableOwnedCv(STUDENT, id))
                    .isInstanceOf(NotFoundException.class);
        }

        @Test
        void CVServiceBaseNameDefaultsWhenThereIsNoName() {
            for (String filename : Arrays.asList(null, "", "   ", "folder/", "folder\\   ")) {
                assertThat(CVService.baseName(filename)).isEqualTo("cv.pdf");
            }
        }

        @Test
        void CVServiceBaseNameDropsUnixAndWindowsPaths() {
            assertThat(CVService.baseName("/home/me/a.pdf")).isEqualTo("a.pdf");
            assertThat(CVService.baseName("C:\\Users\\me\\b.pdf")).isEqualTo("b.pdf");
            assertThat(CVService.baseName("  c.pdf  ")).isEqualTo("c.pdf");
        }

        @Test
        void CVServiceBaseNameKeepsTheTailOfALongName() {
            String exact = "a".repeat(251) + ".pdf";

            assertThat(CVService.baseName(exact)).isEqualTo(exact);
            assertThat(CVService.baseName("x" + exact)).isEqualTo(exact);
        }

        @Test
        void CVServiceBaseNameDoesNotSplitASurrogatePair() {
            String tail = "a".repeat(254);

            assertThat(CVService.baseName("\uD83D\uDE00" + tail)).isEqualTo(tail);
        }
    }

    @Nested
    class PdfValidatorTests {
        private final PdfValidator validator = new PdfValidator();
        private final byte[] pdf = "%PDF-1.7".getBytes(StandardCharsets.US_ASCII);

        private void assertRejected(byte[] bytes, String reason) {
            assertThatThrownBy(() -> validator.validate(bytes))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage(reason)
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields().get("file")).isEqualTo(reason));
        }

        private PDDocument document(boolean encrypted, int pages) {
            PDDocument doc = mock(PDDocument.class);
            when(doc.isEncrypted()).thenReturn(encrypted);
            when(doc.getNumberOfPages()).thenReturn(pages);
            return doc;
        }

        @Test
        void PdfValidatorRejectsNullAndEmptyFiles() {
            assertRejected(null, "The file is empty");
            assertRejected(new byte[0], "The file is empty");
        }

        @Test
        void PdfValidatorRejectsAFileOneByteOverTheLimit() {
            assertRejected(new byte[(int) PdfValidator.MAX_BYTES + 1], "The file is larger than 10 MB");
        }

        @Test
        void PdfValidatorAcceptsAFileExactlyAtTheLimit() throws IOException {
            byte[] bytes = Arrays.copyOf(pdf, (int) PdfValidator.MAX_BYTES);
            PDDocument doc = document(false, 1);
            try (MockedStatic<Loader> loader = mockStatic(Loader.class)) {
                loader.when(() -> Loader.loadPDF(any(byte[].class))).thenReturn(doc);

                assertThatCode(() -> validator.validate(bytes)).doesNotThrowAnyException();
            }
        }

        @Test
        void PdfValidatorRejectsContentWithoutThePdfHeader() {
            assertRejected("%PDF".getBytes(StandardCharsets.US_ASCII), "The file is not a PDF");
            assertRejected("hello world".getBytes(StandardCharsets.US_ASCII), "The file is not a PDF");
        }

        @Test
        void PdfValidatorAcceptsAReadablePdfAndClosesIt() throws IOException {
            PDDocument doc = document(false, 1);
            try (MockedStatic<Loader> loader = mockStatic(Loader.class)) {
                loader.when(() -> Loader.loadPDF(any(byte[].class))).thenReturn(doc);

                assertThatCode(() -> validator.validate(pdf)).doesNotThrowAnyException();
            }
            verify(doc).close();
        }

        @Test
        void PdfValidatorRejectsAnEncryptedDocument() {
            PDDocument doc = document(true, 1);
            try (MockedStatic<Loader> loader = mockStatic(Loader.class)) {
                loader.when(() -> Loader.loadPDF(any(byte[].class))).thenReturn(doc);

                assertRejected(pdf, "The PDF is password-protected");
            }
        }

        @Test
        void PdfValidatorRejectsADocumentWithoutPages() {
            PDDocument doc = document(false, 0);
            try (MockedStatic<Loader> loader = mockStatic(Loader.class)) {
                loader.when(() -> Loader.loadPDF(any(byte[].class))).thenReturn(doc);

                assertRejected(pdf, "The PDF is not readable");
            }
        }

        @Test
        void PdfValidatorReportsAPasswordErrorAsPasswordProtected() {
            try (MockedStatic<Loader> loader = mockStatic(Loader.class)) {
                loader.when(() -> Loader.loadPDF(any(byte[].class))).thenThrow(InvalidPasswordException.class);

                assertRejected(pdf, "The PDF is password-protected");
            }
        }

        @Test
        void PdfValidatorReportsAParseErrorAsNotReadable() {
            try (MockedStatic<Loader> loader = mockStatic(Loader.class)) {
                loader.when(() -> Loader.loadPDF(any(byte[].class))).thenThrow(new IOException("corrupt"));

                assertRejected(pdf, "The PDF is not readable");
            }
        }
    }

    @Nested
    class CVControllerTests {
        private final CVService service = mock(CVService.class);
        private final CVController controller = new CVController(service);
        private final CurrentUser user = new CurrentUser(STUDENT, null);
        private final UUID id = UUID.randomUUID();
        private final CVResponse response = new CVResponse(id, "My CV", "cv.pdf", 3L, NOW);

        @Test
        void CVControllerListUsesTheCallersAccount() {
            when(service.list(STUDENT)).thenReturn(List.of(response));

            assertThat(controller.list(user)).containsExactly(response);
        }

        @Test
        void CVControllerUploadPassesTheBytesAndNames() throws IOException {
            byte[] bytes = {1, 2, 3};
            MockMultipartFile file = new MockMultipartFile("file", "cv.pdf", "application/pdf", bytes);
            when(service.upload(STUDENT, bytes, "cv.pdf", "My CV")).thenReturn(response);

            assertThat(controller.upload(user, file, "My CV")).isEqualTo(response);
        }

        @Test
        void CVControllerUploadPropagatesAReadFailure() throws IOException {
            MultipartFile file = mock(MultipartFile.class);
            IOException failure = new IOException("read failed");
            when(file.getBytes()).thenThrow(failure);

            assertThatThrownBy(() -> controller.upload(user, file, null)).isSameAs(failure);
            verifyNoInteractions(service);
        }

        @Test
        void CVControllerRenamePassesTheNewName() {
            when(service.rename(STUDENT, id, "New")).thenReturn(response);

            assertThat(controller.rename(user, id, new RenameRequest("New"))).isEqualTo(response);
        }

        @Test
        void CVControllerDeleteArchivesTheCv() {
            controller.delete(user, id);

            verify(service).archive(STUDENT, id);
        }

        @Test
        void CVControllerDeletePropagatesNotFound() {
            NotFoundException failure = new NotFoundException("CV not found");
            doThrow(failure).when(service).archive(STUDENT, id);

            assertThatThrownBy(() -> controller.delete(user, id)).isSameAs(failure);
        }

        @Test
        void CVControllerDownloadReturnsAPdfAttachment() {
            byte[] bytes = {1, 2, 3};
            when(service.download(STUDENT, id)).thenReturn(new CVFile("r\u00e9sum\u00e9.pdf", bytes));

            ResponseEntity<byte[]> result = controller.download(user, id);

            assertThat(result.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(result.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PDF);
            assertThat(result.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION))
                    .startsWith("attachment")
                    .contains("filename*=UTF-8''r%C3%A9sum%C3%A9.pdf");
            assertThat(result.getBody()).containsExactly(1, 2, 3);
        }
    }
}
