package com.partuni.company;

public record CompanyResponse(String name, String description, String city, String contactEmail,
                              String website, String phone, String industry, boolean complete,
                              VerificationStatus verificationStatus, String verificationNote) {

    /** A10: a recruiter with no saved company sees null fields and complete=false. */
    static final CompanyResponse EMPTY = new CompanyResponse(null, null, null, null, null, null, null, false, null, null);

    /**
     * {@code verificationStatus} is the status of the newest request, null if none was made (UC19);
     * {@code verificationNote} is the reviewer's note while that request is REJECTED.
     */
    static CompanyResponse from(Company c, VerificationRequest newest) {
        return new CompanyResponse(c.getName(), c.getDescription(), c.getCity(), c.getContactEmail(),
                c.getWebsite(), c.getPhone(), c.getIndustry(), c.isComplete(),
                newest == null ? null : newest.getStatus(),
                newest != null && newest.getStatus() == VerificationStatus.REJECTED ? newest.getReviewNote() : null);
    }
}
