package com.partuni.common.error;

import org.springframework.http.HttpStatus;

import java.util.Map;

public class BadRequestException extends ApiException {

    public BadRequestException(String message) {
        super(HttpStatus.BAD_REQUEST, message, null);
    }

    public BadRequestException(String message, Map<String, String> fields) {
        super(HttpStatus.BAD_REQUEST, message, fields);
    }
}
