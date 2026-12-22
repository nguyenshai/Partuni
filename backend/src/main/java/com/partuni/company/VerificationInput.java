package com.partuni.company;

/** Body of POST /recruiter/company/verification. Both fields are checked by the service so both errors are reported. */
public record VerificationInput(String businessName, String businessReference) {
}
