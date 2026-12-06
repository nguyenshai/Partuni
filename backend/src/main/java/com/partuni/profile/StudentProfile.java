package com.partuni.profile;

import jakarta.persistence.*;

import java.util.UUID;

/** The student's current profile (CurrentProfile in the class diagram). */
@Entity
@Table(name = "student_profile")
public class StudentProfile {

    @Id
    @Column(name = "student_account_id")
    private UUID studentAccountId;

    @Column(name = "full_name", length = 200)
    private String fullName;

    @Column(name = "contact_email", length = 254)
    private String contactEmail;

    @Column(length = 30)
    private String phone;

    @Column(columnDefinition = "text")
    private String education;

    @Column(columnDefinition = "text")
    private String skills;

    @Column(columnDefinition = "text")
    private String experience;

    @Column(columnDefinition = "text")
    private String availability;

    protected StudentProfile() {
    }

    /** D8: registration creates the profile from the full name and the registration email. */
    public StudentProfile(UUID studentAccountId, String fullName, String contactEmail) {
        this.studentAccountId = studentAccountId;
        this.fullName = fullName;
        this.contactEmail = contactEmail;
    }

    public UUID getStudentAccountId() {
        return studentAccountId;
    }

    public String getFullName() {
        return fullName;
    }

    public String getContactEmail() {
        return contactEmail;
    }

    public String getPhone() {
        return phone;
    }

    public String getEducation() {
        return education;
    }

    public String getSkills() {
        return skills;
    }

    public String getExperience() {
        return experience;
    }

    public String getAvailability() {
        return availability;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public void setContactEmail(String contactEmail) {
        this.contactEmail = contactEmail;
    }

    /** UC03: replaces every field of the profile with already validated values. */
    public void replace(String fullName, String contactEmail, String phone, String education, String skills,
                        String experience, String availability) {
        this.fullName = fullName;
        this.contactEmail = contactEmail;
        this.phone = phone;
        this.education = education;
        this.skills = skills;
        this.experience = experience;
        this.availability = availability;
    }
}
