package com.partuni.company;

import com.partuni.common.Emails;
import jakarta.persistence.*;

import java.util.UUID;

/** One company per recruiter account (UC11). Completeness gates publishing (A11); verification (UC19) is separate and optional. */
@Entity
@Table(name = "company")
public class Company {

    @Id
    @Column(name = "company_id")
    private UUID id;

    @Column(name = "recruiter_account_id", nullable = false, unique = true)
    private UUID recruiterAccountId;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, columnDefinition = "text")
    private String description;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(name = "contact_email", nullable = false, length = 254)
    private String contactEmail;

    @Column(length = 2048)
    private String website;

    @Column(length = 30)
    private String phone;

    @Column(length = 100)
    private String industry;

    /** True only while the newest verification request is VERIFIED (UC19); never set by the recruiter. */
    @Column(nullable = false)
    private boolean verified;

    protected Company() {
    }

    public Company(UUID recruiterAccountId) {
        this.id = UUID.randomUUID();
        this.recruiterAccountId = recruiterAccountId;
    }

    public void update(String name, String description, String city, String contactEmail, String website, String phone,
                       String industry) {
        this.name = name;
        this.description = description;
        this.city = city;
        this.contactEmail = contactEmail;
        this.website = website;
        this.phone = phone;
        this.industry = industry;
    }

    void markVerified(boolean verified) {
        this.verified = verified;
    }

    public boolean isVerified() {
        return verified;
    }

    /** A11: name, description and city are non-blank and contactEmail is a valid email. */
    public boolean isComplete() {
        return notBlank(name) && notBlank(description) && notBlank(city) && Emails.isValid(contactEmail);
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    public UUID getId() {
        return id;
    }

    public UUID getRecruiterAccountId() {
        return recruiterAccountId;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public String getCity() {
        return city;
    }

    public String getContactEmail() {
        return contactEmail;
    }

    public String getWebsite() {
        return website;
    }

    public String getPhone() {
        return phone;
    }

    public String getIndustry() {
        return industry;
    }
}
