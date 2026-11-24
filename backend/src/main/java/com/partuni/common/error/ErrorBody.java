package com.partuni.common.error;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.Map;

/** Error response body. {@code fields} is only present on 400 responses (A15). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorBody(String message, Map<String, String> fields) {

    public static ErrorBody of(String message) {
        return new ErrorBody(message, null);
    }
}
