package com.partuni.common.error;

import org.springframework.http.HttpStatus;

/** 404: not found, or a resource the caller does not own (A2). */
public class NotFoundException extends ApiException {

    public NotFoundException(String message) {
        super(HttpStatus.NOT_FOUND, message, null);
    }
}
