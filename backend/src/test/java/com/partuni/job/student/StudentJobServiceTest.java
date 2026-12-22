package com.partuni.job.student;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.Role;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import com.partuni.job.domain.EmploymentType;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobApplications;
import com.partuni.job.domain.JobAvailability;
import com.partuni.job.domain.JobDetail;
import com.partuni.job.domain.JobInput;
import com.partuni.job.domain.JobPosting;
import com.partuni.job.domain.JobRepository;
import com.partuni.job.domain.JobSearchCriteria;
import com.partuni.job.domain.WorkArrangement;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Unit tests for what a student can search and read (UC06 to UC08); ported from the PA5 test of the old JobService. */
class StudentJobServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-13T00:00:00Z");
    private static final Instant FUTURE = NOW.plus(7, ChronoUnit.DAYS);

    private final JobRepository jobs = mock(JobRepository.class);
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final JobApplications applications = mock(JobApplications.class);
    private final JobAccess access = new JobAccess(jobs, accounts);
    private final StudentJobService service = new StudentJobService(jobs, access, applications,
            Clock.fixed(NOW, ZoneOffset.UTC));

    private final Account owner = Account.register("recruiter@partuni.test", "hash", Role.RECRUITER, NOW);
    private final Company company = new Company(owner.getId());
    private final JobPosting job = JobPosting.createDraft(company, NOW);
    private final UUID id = job.getId();

    @BeforeEach
    void setUp() {
        company.update("Test company", "Hiring", "Ho Chi Minh City", "company@partuni.test", null, null, "Education");
        job.apply(validInput(FUTURE));
        when(jobs.findById(id)).thenReturn(Optional.of(job));
        when(accounts.findById(owner.getId())).thenReturn(Optional.of(owner));
    }

    @Test
    void studentsCannotViewDrafts() {
        assertThatThrownBy(() -> service.getForStudent(UUID.randomUUID(), id)).isInstanceOf(NotFoundException.class);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void returnsAnExistingApplicationAndEvaluatesJobAvailability(boolean recruiterActive) {
        job.publish(NOW, true);
        if (!recruiterActive) owner.suspend();
        UUID student = UUID.randomUUID();
        UUID application = UUID.randomUUID();
        when(applications.findApplicationId(student, id)).thenReturn(Optional.of(application));
        JobDetail result = service.getForStudent(student, id);
        assertThat(result.myApplicationId()).isEqualTo(application);
        assertThat(result.acceptingApplications()).isEqualTo(recruiterActive);
        assertThat(access.availability(job, NOW)).isEqualTo(
                recruiterActive ? JobAvailability.OPEN : JobAvailability.UNAVAILABLE);
    }

    @Test
    void searchUsesDeterministicNewestFirstOrdering() {
        job.publish(NOW, true);
        Sort sorted = Sort.by(Sort.Order.desc("publishedAt"), Sort.Order.asc("id"));
        when(jobs.findAll(org.mockito.ArgumentMatchers.<Specification<JobPosting>>any(), eq(sorted)))
                .thenReturn(List.of(job));
        JobSearchCriteria none = JobSearchCriteria.of(null, null, null, null, null, null, null);
        assertThat(service.search(none, Optional.empty())).extracting(JobSummary::id).containsExactly(id);
    }

    private static JobInput validInput(Instant deadline) {
        return new JobInput("Barista", "Make coffee", null, List.of("Customer service"), "Ho Chi Minh City",
                EmploymentType.PART_TIME, WorkArrangement.ON_SITE, "Mon, Wed, Fri 07:00-11:00", deadline,
                3_000_000L, 5_000_000L, null, null);
    }
}
