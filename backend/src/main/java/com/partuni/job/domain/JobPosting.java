package com.partuni.job.domain;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.company.Company;
import jakarta.persistence.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * A job posting and its lifecycle (D5, A13): publish DRAFT→PUBLISHED, close PUBLISHED→CLOSED,
 * reopen CLOSED→PUBLISHED, delete DRAFT only. Expiry never changes the state.
 * Every method that depends on time takes {@code now} so callers use one server instant.
 */
@Entity
@Table(name = "job_posting")
public class JobPosting {

    @Id
    @Column(name = "job_id")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(length = 200)
    private String title;

    @Column(columnDefinition = "text")
    private String description;

    @Column(columnDefinition = "text")
    private String requirements;

    @ElementCollection
    @CollectionTable(name = "job_posting_skill", joinColumns = @JoinColumn(name = "job_id"))
    @OrderColumn(name = "position")
    @Column(name = "skill", length = 100, nullable = false)
    private List<String> skills = new ArrayList<>();

    @Column(length = 100)
    private String city;

    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type", length = 20)
    private EmploymentType employmentType;

    @Enumerated(EnumType.STRING)
    @Column(name = "work_arrangement", length = 20)
    private WorkArrangement workArrangement;

    @Column(length = 500)
    private String schedule;

    @Column(name = "salary_min")
    private Long salaryMin;

    @Column(name = "salary_max")
    private Long salaryMax;

    /** Working slots as {@link WorkSlot#value()} strings; none means the job did not say. */
    @ElementCollection
    @CollectionTable(name = "job_posting_slot", joinColumns = @JoinColumn(name = "job_id"))
    @Column(name = "slot", length = 16, nullable = false)
    private Set<String> slots = new HashSet<>();

    /** What salaryMin/salaryMax are per; MONTH for jobs saved before the field existed. */
    @Enumerated(EnumType.STRING)
    @Column(name = "pay_period", nullable = false, length = 10)
    private PayPeriod payPeriod = PayPeriod.MONTH;

    @Column(name = "deadline_at")
    private Instant deadline;

    @Enumerated(EnumType.STRING)
    @Column(name = "publication_state", nullable = false, length = 20)
    private JobStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Visibility visibility;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    /** Optimistic lock: every change bumps it, so an admin decision on stale data is refused (UC18). */
    @Version
    @Column(name = "version_no", nullable = false)
    private Long version;

    /** First publication time ("postedAt"); kept when the job is reopened. */
    @Column(name = "published_at")
    private Instant publishedAt;

    protected JobPosting() {
    }

    /** New jobs are DRAFT and VISIBLE (A4). */
    public static JobPosting createDraft(Company company, Instant now) {
        JobPosting job = new JobPosting();
        job.id = UUID.randomUUID();
        job.company = company;
        job.status = JobStatus.DRAFT;
        job.visibility = Visibility.VISIBLE;
        job.createdAt = now;
        return job;
    }

    /** Replaces every content field (PUT semantics). The state is not changed. */
    public void apply(JobInput in) {
        List<WorkSlot> newSlots = in.slots() == null ? null : WorkSlot.parseAll(in.slots());
        title = blankToNull(in.title());
        description = blankToNull(in.description());
        requirements = blankToNull(in.requirements());
        setSkills(in.skills());
        city = blankToNull(in.city());
        employmentType = in.employmentType();
        workArrangement = in.workArrangement();
        schedule = blankToNull(in.schedule());
        deadline = toMinute(in.deadline());
        salaryMin = in.salaryMin();
        salaryMax = in.salaryMax();
        // Older app versions do not send the field: keep what is saved (MONTH for a new job).
        if (in.payPeriod() != null) {
            payPeriod = in.payPeriod();
        }
        // Same for slots: a missing list keeps them, an empty list clears them.
        if (newSlots != null) {
            slots.clear();
            newSlots.forEach(s -> slots.add(s.value()));
        }
    }

    /** Trimmed, blank entries dropped, duplicates removed ignoring case (first spelling kept). */
    private void setSkills(List<String> raw) {
        Map<String, String> unique = new LinkedHashMap<>();
        if (raw != null) {
            for (String s : raw) {
                if (s == null || s.isBlank()) continue;
                String trimmed = s.trim();
                unique.putIfAbsent(trimmed.toLowerCase(Locale.ROOT), trimmed);
            }
        }
        skills.clear();
        skills.addAll(unique.values());
    }

    /** B004 (api.md v1.2): on every save, drafts included, salaryMin must not exceed salaryMax. */
    public void requireSalaryOrder() {
        if (salaryMin != null && salaryMax != null && salaryMin > salaryMax) {
            throw new BadRequestException("Minimum salary must not exceed maximum salary",
                    Map.of("salaryMax", "Maximum salary must be at least the minimum salary"));
        }
    }

    /** A12 publish rules plus company completeness. Empty map = valid. */
    public Map<String, String> validateForPublish(Instant now, boolean companyComplete) {
        Map<String, String> errors = new LinkedHashMap<>();
        if (title == null) errors.put("title", "Title is required");
        if (description == null) errors.put("description", "Description is required");
        if (skills.isEmpty()) errors.put("skills", "At least one skill is required");
        if (city == null) errors.put("city", "City is required");
        if (employmentType == null) errors.put("employmentType", "Employment type is required");
        if (workArrangement == null) errors.put("workArrangement", "Work arrangement is required");
        if (schedule == null) errors.put("schedule", "Schedule is required");
        if (deadline == null) errors.put("deadline", "Deadline is required");
        else if (!deadline.isAfter(now)) errors.put("deadline", "Deadline must be in the future");
        if (salaryMin != null && salaryMin < 0) errors.put("salaryMin", "Salary must be 0 or more");
        if (salaryMax != null && salaryMax < 0) errors.put("salaryMax", "Salary must be 0 or more");
        if (salaryMin != null && salaryMax != null && salaryMin > salaryMax) {
            errors.put("salaryMin", "Minimum salary must not exceed maximum salary");
        }
        if (!companyComplete) errors.put("company", "Complete your company profile first");
        return errors;
    }

    /** Throws 400 naming every problem when the job may not be published. */
    public void requirePublishable(Instant now, boolean companyComplete) {
        Map<String, String> errors = validateForPublish(now, companyComplete);
        if (!errors.isEmpty()) {
            throw new BadRequestException("Cannot publish: " + String.join(", ", errors.keySet()), errors);
        }
    }

    public void publish(Instant now, boolean companyComplete) {
        requireState(JobStatus.DRAFT, "Only a draft can be published");
        requirePublishable(now, companyComplete);
        status = JobStatus.PUBLISHED;
        if (publishedAt == null) {
            publishedAt = now;
        }
    }

    public void close() {
        requireState(JobStatus.PUBLISHED, "Only a published job can be closed");
        status = JobStatus.CLOSED;
    }

    /**
     * PA4 contract v1.1: reopen only checks that the new deadline is in the future; on failure nothing
     * changes. The other publish rules still hold because PUT re-checks them on a closed job too.
     */
    public void reopen(Instant newDeadline, Instant now) {
        requireState(JobStatus.CLOSED, "Only a closed job can be reopened");
        if (newDeadline == null) {
            throw new BadRequestException("Deadline is required", Map.of("deadline", "Deadline is required"));
        }
        Instant truncated = toMinute(newDeadline);
        if (!truncated.isAfter(now)) {
            throw new BadRequestException("Deadline must be in the future",
                    Map.of("deadline", "Deadline must be in the future"));
        }
        deadline = truncated;
        status = JobStatus.PUBLISHED;
    }

    public void requireDeletable() {
        requireState(JobStatus.DRAFT, "Only a draft can be deleted; close the job instead");
    }

    /** UC18: students stop seeing the job; its publication state and deadline are left alone. */
    public void hide() {
        visibility = Visibility.HIDDEN;
    }

    /** UC18: back to what the recruiter published. */
    public void restore() {
        visibility = Visibility.VISIBLE;
    }

    /** Open = PUBLISHED, VISIBLE, active owner, deadline after now (api.md). */
    public boolean acceptsApplications(Instant now, boolean ownerActive) {
        return status == JobStatus.PUBLISHED && visibility == Visibility.VISIBLE && ownerActive
                && deadline != null && deadline.isAfter(now);
    }

    public boolean isExpired(Instant now) {
        return deadline != null && !deadline.isAfter(now);
    }

    private void requireState(JobStatus expected, String message) {
        if (status != expected) {
            throw new ConflictException(message);
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static Instant toMinute(Instant t) {
        return t == null ? null : t.truncatedTo(ChronoUnit.MINUTES);
    }

    public UUID getId() {
        return id;
    }

    public Company getCompany() {
        return company;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getRequirements() {
        return requirements;
    }

    public List<String> getSkills() {
        return Collections.unmodifiableList(skills);
    }

    public String getCity() {
        return city;
    }

    public EmploymentType getEmploymentType() {
        return employmentType;
    }

    public WorkArrangement getWorkArrangement() {
        return workArrangement;
    }

    public String getSchedule() {
        return schedule;
    }

    public Long getSalaryMin() {
        return salaryMin;
    }

    public Long getSalaryMax() {
        return salaryMax;
    }

    public PayPeriod getPayPeriod() {
        return payPeriod;
    }

    /** The working slots, Monday first. */
    public List<String> getSlots() {
        return WorkSlot.parseAll(slots).stream().map(WorkSlot::value).toList();
    }

    public Instant getDeadline() {
        return deadline;
    }

    public JobStatus getStatus() {
        return status;
    }

    public Long getVersion() {
        return version;
    }

    public Visibility getVisibility() {
        return visibility;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getPublishedAt() {
        return publishedAt;
    }
}
