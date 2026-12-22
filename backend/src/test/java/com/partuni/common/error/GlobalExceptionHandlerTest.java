package com.partuni.common.error;

import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpInputMessage;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.lang.reflect.Method;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

/** Unit tests for the error body format {message, fields?} of every mapped failure (api.md section 1). */
class GlobalExceptionHandlerTest {
    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @SuppressWarnings("unused")
    private void sample(@PathVariable UUID id, String plain) {
    }

    private MethodParameter parameter(int index) throws NoSuchMethodException {
        Method method = GlobalExceptionHandlerTest.class.getDeclaredMethod("sample", UUID.class, String.class);
        return new MethodParameter(method, index);
    }

    private static void expect(ResponseEntity<ErrorBody> response, HttpStatus status, String message) {
        assertThat(response.getStatusCode()).isEqualTo(status);
        assertThat(response.getBody().message()).isEqualTo(message);
    }

    @Test
    void apiExceptionsKeepTheirStatusAndOnlyBadRequestShowsFields() {
        ResponseEntity<ErrorBody> bad = handler.api(new BadRequestException("Invalid data", Map.of("a", "Required")));
        expect(bad, HttpStatus.BAD_REQUEST, "Invalid data");
        assertThat(bad.getBody().fields()).containsEntry("a", "Required");

        ResponseEntity<ErrorBody> conflict = handler.api(new ConflictException("Taken"));
        expect(conflict, HttpStatus.CONFLICT, "Taken");
        assertThat(conflict.getBody().fields()).isNull();
        expect(handler.api(new NotFoundException("Missing")), HttpStatus.NOT_FOUND, "Missing");
        expect(handler.api(new ForbiddenException("No")), HttpStatus.FORBIDDEN, "No");
    }

    @Test
    void aStaleWriteIsAConflict() {
        expect(handler.staleWrite(new ObjectOptimisticLockingFailureException(Object.class, "id")),
                HttpStatus.CONFLICT, "This item changed since you opened it; reload and try again");
    }

    @Test
    void validationErrorsListTheFirstMessagePerField() throws Exception {
        BeanPropertyBindingResult result = new BeanPropertyBindingResult(new Object(), "body");
        result.rejectValue(null, "x", "General");
        result.addError(new org.springframework.validation.FieldError("body", "email", "Must be valid"));
        result.addError(new org.springframework.validation.FieldError("body", "email", "Second message"));

        ResponseEntity<ErrorBody> response = handler.invalid(new MethodArgumentNotValidException(parameter(1), result));

        expect(response, HttpStatus.BAD_REQUEST, "Invalid data");
        assertThat(response.getBody().fields()).containsOnlyKeys("email").containsEntry("email", "Must be valid");
    }

    @Test
    void anUnreadableBodyAndAnUnsupportedContentTypeAreBadRequests() {
        ResponseEntity<ErrorBody> unreadable = handler.unreadable(
                new HttpMessageNotReadableException("bad json", mock(HttpInputMessage.class)));
        expect(unreadable, HttpStatus.BAD_REQUEST, "Malformed request body");
        assertThat(unreadable.getBody().fields()).isNull();
        expect(handler.mediaType(new HttpMediaTypeNotSupportedException("text/xml")),
                HttpStatus.BAD_REQUEST, "Unsupported content type");
    }

    @Test
    void aBadPathIdIsNotFoundButABadQueryValueIsABadRequest() throws Exception {
        expect(handler.typeMismatch(new MethodArgumentTypeMismatchException("x", UUID.class, "id", parameter(0), null)),
                HttpStatus.NOT_FOUND, "Not found");
        ResponseEntity<ErrorBody> query = handler.typeMismatch(
                new MethodArgumentTypeMismatchException("x", String.class, "page", parameter(1), null));
        expect(query, HttpStatus.BAD_REQUEST, "Invalid data");
        assertThat(query.getBody().fields()).containsEntry("page", "Invalid value");
    }

    @Test
    void missingParametersAndPartsNameTheField() {
        assertThat(handler.missingParam(new MissingServletRequestParameterException("size", "int"))
                .getBody().fields()).containsEntry("size", "Required");
        assertThat(handler.missingPart(new MissingServletRequestPartException("file"))
                .getBody().fields()).containsEntry("file", "Required");
    }

    @Test
    void uploadsAreMappedToFileFieldErrors() {
        ResponseEntity<ErrorBody> tooLarge = handler.tooLarge(new MaxUploadSizeExceededException(10));
        expect(tooLarge, HttpStatus.BAD_REQUEST, "The file is larger than 10 MB");
        assertThat(tooLarge.getBody().fields()).containsKey("file");
        expect(handler.multipart(new MultipartException("broken")), HttpStatus.BAD_REQUEST, "Malformed upload");
    }

    @Test
    void unknownRoutesAndWrongMethodsKeepTheirStatus() {
        expect(handler.noRoute(new NoResourceFoundException(HttpMethod.GET, "/nope")),
                HttpStatus.NOT_FOUND, "Not found");
        expect(handler.method(new HttpRequestMethodNotSupportedException("PATCH")),
                HttpStatus.METHOD_NOT_ALLOWED, "Method not allowed");
    }

    @Test
    void otherSpringClientErrorsKeepTheirStatusAndEverythingElseIsA500() throws Exception {
        ResponseEntity<ErrorBody> header = handler.unexpected(new MissingRequestHeaderException("X-Id", parameter(1)));
        assertThat(header.getStatusCode().is4xxClientError()).isTrue();

        ResponseEntity<ErrorBody> crash = handler.unexpected(new IllegalStateException("secret detail"));
        expect(crash, HttpStatus.INTERNAL_SERVER_ERROR, "Internal error");
    }
}
