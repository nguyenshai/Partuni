package com.partuni.application.student;

/** {@code created} is false when an existing application was returned (retry or duplicate). */
public record ApplyResult(ApplicationResponse application, boolean created) {
}
