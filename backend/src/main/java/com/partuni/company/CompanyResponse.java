package com.partuni.company;

public record CompanyResponse(String name, String description, String city, String contactEmail,
                              String website, String phone, String industry, boolean complete) {

    /** A10: a recruiter with no saved company sees null fields and complete=false. */
    static final CompanyResponse EMPTY = new CompanyResponse(null, null, null, null, null, null, null, false);

    static CompanyResponse from(Company c) {
        return new CompanyResponse(c.getName(), c.getDescription(), c.getCity(), c.getContactEmail(),
                c.getWebsite(), c.getPhone(), c.getIndustry(), c.isComplete());
    }
}
