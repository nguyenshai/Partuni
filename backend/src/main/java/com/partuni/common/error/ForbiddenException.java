package com.partuni.common.error;

import org.springframework.http.HttpStatus;

/** 403: wrong role, or a suspended account at login (A2). */
public class ForbiddenException extends ApiException {

    public ForbiddenException(String message) {
        super(HttpStatus.FORBIDDEN, message, null);
    }
}
