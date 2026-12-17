package com.partuni.job.domain;

import com.partuni.job.domain.JobInput;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.company.Company;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JobPostingTest {

    private static final Instant NOW = Instant.parse("2026-11-24T10:00:00Z");
    private static final Instant NEXT_WEEK = NOW.plus(Duration.ofDays(7));

    private Company company;
    private JobPosting job;

    @BeforeEach
    void setUp() {
        company = new Company(UUID.randomUUID());
        company.update("Highlands", "Coffee", "Ho Chi Minh City", "hr@highlands.test", null, null, null);
        job = JobPosting.createDraft(company, NOW);
        job.apply(validInput(NEXT_WEEK));
    }

    static JobInput validInput(Instant deadline) {
        return new JobInput("Barista", "Make coffee", null, List.of("Customer service"), "Ho Chi Minh City",
                EmploymentType.PART_TIME, WorkArrangement.ON_SITE, "Mon, Wed, Fri 07:00-11:00", deadline,
                3_000_000L, 5_000_000L);
    }

    @Test
    void newDraftIsDraftAndVisible() {
        JobPosting draft = JobPosting.createDraft(company, NOW);
        assertThat(draft.getStatus()).isEqualTo(JobStatus.DRAFT);
        assertThat(draft.getVisibility()).isEqualTo(Visibility.VISIBLE);
        assertThat(draft.getPublishedAt()).isNull();
    }

    @Test
    void publishFromDraftSetsPublishedAt() {
        job.publish(NOW, true);
        assertThat(job.getStatus()).isEqualTo(JobStatus.PUBLISHED);
        assertThat(job.getPublishedAt()).isEqualTo(NOW);
    }

    @Test
    void publishKeepsVisibility() {
        job.hide();
        job.publish(NOW, true);
        assertThat(job.getVisibility()).isEqualTo(Visibility.HIDDEN);
    }

    @Test
    void publishFromPublishedOrClosedIsConflict() {
        job.publish(NOW, true);
        assertThatThrownBy(() -> job.publish(NOW, true)).isInstanceOf(ConflictException.class);
        job.close();
        assertThatThrownBy(() -> job.publish(NOW, true)).isInstanceOf(ConflictException.class);
    }

    @Test
    void closeOnlyFromPublished() {
        assertThatThrownBy(() -> job.close()).isInstanceOf(ConflictException.class);
        job.publish(NOW, true);
        job.close();
        assertThat(job.getStatus()).isEqualTo(JobStatus.CLOSED);
        assertThatThrownBy(() -> job.close()).isInstanceOf(ConflictException.class);
    }

    @Test
    void reopenOnlyFromClosedAndKeepsPublishedAt() {
        assertThatThrownBy(() -> job.reopen(NEXT_WEEK, NOW)).isInstanceOf(ConflictException.class);
        job.publish(NOW, true);
        assertThatThrownBy(() -> job.reopen(NEXT_WEEK, NOW)).isInstanceOf(ConflictException.class);
        job.close();

        Instant later = NOW.plus(Duration.ofDays(2));
        job.reopen(later.plus(Duration.ofDays(10)), later);

        assertThat(job.getStatus()).isEqualTo(JobStatus.PUBLISHED);
        assertThat(job.getPublishedAt()).isEqualTo(NOW);
        assertThat(job.getDeadline()).isEqualTo(later.plus(Duration.ofDays(10)));
    }

    @Test
    void reopenWithPastDeadlineIs400AndKeepsOldDeadline() {
        job.publish(NOW, true);
        job.close();
        assertThatThrownBy(() -> job.reopen(NOW.minusSeconds(60), NOW))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> job.reopen(null, NOW)).isInstanceOf(BadRequestException.class);
        assertThat(job.getStatus()).isEqualTo(JobStatus.CLOSED);
        assertThat(job.getDeadline()).isEqualTo(NEXT_WEEK);
    }

    @Test
    void deadlineEqualToNowIsRejected() {
        job.apply(validInput(NOW));
        assertThat(job.validateForPublish(NOW, true)).containsKey("deadline");
    }

    @Test
    void eachRequiredFieldIsReported() {
        JobPosting empty = JobPosting.createDraft(company, NOW);
        assertThat(empty.validateForPublish(NOW, true)).containsOnlyKeys(
                "title", "description", "skills", "city", "employmentType", "workArrangement", "schedule", "deadline");
    }

    @Test
    void incompleteCompanyIsReported() {
        assertThat(job.validateForPublish(NOW, false)).containsOnlyKeys("company");
        assertThatThrownBy(() -> job.publish(NOW, false)).isInstanceOf(BadRequestException.class);
        assertThat(job.getStatus()).isEqualTo(JobStatus.DRAFT);
    }

    @Test
    void salaryRules() {
        job.apply(withSalary(5_000_000L, 3_000_000L));
        assertThat(job.validateForPublish(NOW, true)).containsKey("salaryMin");
        job.apply(withSalary(null, null));
        assertThat(job.validateForPublish(NOW, true)).isEmpty();
        job.apply(withSalary(4_000_000L, null));
        assertThat(job.validateForPublish(NOW, true)).isEmpty();
        job.apply(withSalary(4_000_000L, 4_000_000L));
        assertThat(job.validateForPublish(NOW, true)).isEmpty();
    }

    private static JobInput withSalary(Long min, Long max) {
        JobInput v = validInput(NEXT_WEEK);
        return new JobInput(v.title(), v.description(), v.requirements(), v.skills(), v.city(), v.employmentType(),
                v.workArrangement(), v.schedule(), v.deadline(), min, max);
    }

    @Test
    void skillsAreTrimmedAndDeduplicatedIgnoringCase() {
        JobInput v = validInput(NEXT_WEEK);
        job.apply(new JobInput(v.title(), v.description(), v.requirements(), List.of(" Java", "java", "SQL ", " ", "JAVA"),
                v.city(), v.employmentType(), v.workArrangement(), v.schedule(), v.deadline(), null, null));
        assertThat(job.getSkills()).containsExactly("Java", "SQL");
    }

    @Test
    void deadlineIsTruncatedToTheMinute() {
        job.apply(validInput(Instant.parse("2026-12-01T16:59:42.123Z")));
        assertThat(job.getDeadline()).isEqualTo(Instant.parse("2026-12-01T16:59:00Z"));
    }

    @Test
    void acceptsApplicationsOnlyWhenOpen() {
        assertThat(job.acceptsApplications(NOW, true)).isFalse();
        job.publish(NOW, true);
        assertThat(job.acceptsApplications(NOW, true)).isTrue();
        assertThat(job.acceptsApplications(NOW, false)).isFalse();
        assertThat(job.acceptsApplications(NEXT_WEEK, true)).isFalse();
        assertThat(job.isExpired(NEXT_WEEK)).isTrue();
        job.hide();
        assertThat(job.acceptsApplications(NOW, true)).isFalse();
    }
}
