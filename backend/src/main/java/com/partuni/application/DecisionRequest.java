package com.partuni.application;

/** UC15 body. {@code decision} is a string so a bad value is a 400 after the 404 check (api.md check order). */
public record DecisionRequest(String decision, String message) {
}
