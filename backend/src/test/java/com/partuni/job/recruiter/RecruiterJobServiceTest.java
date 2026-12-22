package com.partuni.job.recruiter;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.Role;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ForbiddenException;
import com.partuni.company.Company;
import com.partuni.company.CompanyService;
import com.partuni.job.domain.EmploymentType;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobApplications;
import com.partuni.job.domain.JobDetail;
import com.partuni.job.domain.JobInput;
import com.partuni.job.domain.JobModerations;
import com.partuni.job.domain.JobPosting;
import com.partuni.job.domain.JobRepository;
import com.partuni.job.domain.JobStatus;
import com.partuni.job.domain.WorkArrangement;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests for the recruiter job lifecycle (UC12); ported from the PA5 test of the old JobService. */
class RecruiterJobServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-13T00:00:00Z");
    private static final Instant FUTURE = NOW.plus(7, ChronoUnit.DAYS);

    private final JobRepository jobs = mock(JobRepository.class);
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final JobApplications applications = mock(JobApplications.class);
    private final JobModerations moderations = mock(JobModerations.class);
    private final CompanyService companies = mock(CompanyService.class);
    private final RecruiterJobService service = new RecruiterJobService(jobs, new JobAccess(jobs, accounts),
            applications, moderations, companies, Clock.fixed(NOW, ZoneOffset.UTC));

    private final Account owner = Account.register("recruiter@partuni.test", "hash", Role.RECRUITER, NOW);
    private final Company company = new Company(owner.getId());
    private final JobPosting draft = JobPosting.createDraft(company, NOW);
    private final UUID id = draft.getId();

    @BeforeEach
    void setUp() {
        company.update("Test company", "Hiring", "Ho Chi Minh City", "company@partuni.test", null, null, "Education");
        draft.apply(validInput(FUTURE));
        when(jobs.findById(id)).thenReturn(Optional.of(draft));
        when(accounts.findById(owner.getId())).thenReturn(Optional.of(owner));
    }

    @Test
    void createRequiresAnExistingCompanyAndLeavesTheRepositoryUnchangedOnFailure() {
        assertThatThrownBy(() -> service.create(owner.getId(), validInput(FUTURE)))
                .isInstanceOf(BadRequestException.class);
        verify(jobs, never()).save(any());
    }

    @Test
    void draftCanBePublishedClosedUpdatedAndReopenedWithoutChangingFirstPublicationTime() {
        when(companies.findByRecruiter(owner.getId())).thenReturn(Optional.of(company));
        when(jobs.save(any())).thenAnswer(call -> call.getArgument(0));
        JobDetail created = service.create(owner.getId(), validInput(FUTURE));
        assertThat(created.state()).isEqualTo(JobStatus.DRAFT);

        assertThat(service.update(owner.getId(), id, validInput(FUTURE)).state()).isEqualTo(JobStatus.DRAFT);
        JobDetail published = service.publish(owner.getId(), id);
        assertThat(published.acceptingApplications()).isTrue();
        assertThat(service.update(owner.getId(), id, validInput(FUTURE)).state()).isEqualTo(JobStatus.PUBLISHED);
        assertThat(service.close(owner.getId(), id).state()).isEqualTo(JobStatus.CLOSED);
        assertThat(service.update(owner.getId(), id, validInput(NOW.minusSeconds(60))).state())
                .isEqualTo(JobStatus.CLOSED);
        assertThat(service.reopen(owner.getId(), id, FUTURE.plusSeconds(60)).postedAt()).isEqualTo(published.postedAt());
    }

    @Test
    void ownerCanReadAndDeleteADraftButAnotherRecruiterCannot() {
        assertThatThrownBy(() -> service.getOwn(UUID.randomUUID(), id)).isInstanceOf(ForbiddenException.class);
        assertThat(service.getOwn(owner.getId(), id).state()).isEqualTo(JobStatus.DRAFT);
        service.delete(owner.getId(), id);
        verify(jobs).delete(draft);
    }

    @Test
    void ownerListUsesTheApplicationCountPerJob() {
        service.publish(owner.getId(), id);
        when(jobs.findOwnedBy(owner.getId(), JobStatus.PUBLISHED)).thenReturn(List.of(draft));
        when(applications.countByJob(List.of(id))).thenReturn(Map.of(id, 2L));
        assertThat(service.listOwn(owner.getId(), JobStatus.PUBLISHED))
                .extracting(RecruiterJobSummary::applicationCount).containsExactly(2L);
    }

    private static JobInput validInput(Instant deadline) {
        return new JobInput("Barista", "Make coffee", null, List.of("Customer service"), "Ho Chi Minh City",
                EmploymentType.PART_TIME, WorkArrangement.ON_SITE, "Mon, Wed, Fri 07:00-11:00", deadline,
                3_000_000L, 5_000_000L, null, null);
    }
}
