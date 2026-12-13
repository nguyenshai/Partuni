package com.partuni.job;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.Role;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import com.partuni.company.CompanyService;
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
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class JobServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-13T00:00:00Z");
    private static final Instant FUTURE = NOW.plus(7, ChronoUnit.DAYS);
    private final JobRepository jobs = mock(JobRepository.class);
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final CompanyService companies = mock(CompanyService.class);
    private final JobService service = new JobService(jobs, companies, accounts, Clock.fixed(NOW, ZoneOffset.UTC));
    private final Account owner = Account.register("recruiter@partuni.test", "hash", Role.RECRUITER, NOW);
    private final Company company = new Company(owner.getId());
    private final JobPosting draft = JobPosting.createDraft(company, NOW);
    private final UUID id = draft.getId();

    @BeforeEach
    void setUp() {
        company.update("Test company", "Hiring", "Ho Chi Minh City", "company@partuni.test", null, null, "Education");
        draft.apply(JobPostingTest.validInput(FUTURE));
        when(jobs.findById(id)).thenReturn(Optional.of(draft));
        when(accounts.findById(owner.getId())).thenReturn(Optional.of(owner));
    }

    @Test
    void createRequiresAnExistingCompanyAndLeavesTheRepositoryUnchangedOnFailure() {
        assertThatThrownBy(() -> service.create(owner.getId(), JobPostingTest.validInput(FUTURE)))
                .isInstanceOf(BadRequestException.class);
        verify(jobs, never()).save(any());
    }

    @Test
    void draftCanBePublishedClosedUpdatedAndReopenedWithoutChangingFirstPublicationTime() {
        when(companies.findByRecruiter(owner.getId())).thenReturn(Optional.of(company));
        when(jobs.save(any())).thenAnswer(call -> call.getArgument(0));
        JobDetail created = service.create(owner.getId(), JobPostingTest.validInput(FUTURE));
        assertThat(created.state()).isEqualTo(JobStatus.DRAFT);

        assertThat(service.update(owner.getId(), id, JobPostingTest.validInput(FUTURE)).state()).isEqualTo(JobStatus.DRAFT);
        JobDetail published = service.publish(owner.getId(), id);
        assertThat(published.acceptingApplications()).isTrue();
        assertThat(service.update(owner.getId(), id, JobPostingTest.validInput(FUTURE)).state()).isEqualTo(JobStatus.PUBLISHED);
        assertThat(service.close(owner.getId(), id).state()).isEqualTo(JobStatus.CLOSED);
        assertThat(service.update(owner.getId(), id, JobPostingTest.validInput(NOW.minusSeconds(60))).state())
                .isEqualTo(JobStatus.CLOSED);
        assertThat(service.reopen(owner.getId(), id, FUTURE.plusSeconds(60)).postedAt()).isEqualTo(published.postedAt());
    }

    @Test
    void studentsCannotViewDraftsButTheOwnerCanReadAndDeleteThem() {
        assertThatThrownBy(() -> service.getForStudent(UUID.randomUUID(), id)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.getOwn(UUID.randomUUID(), id)).isInstanceOf(ForbiddenException.class);
        assertThat(service.getOwn(owner.getId(), id).state()).isEqualTo(JobStatus.DRAFT);
        service.delete(owner.getId(), id);
        verify(jobs).delete(draft);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void returnsAnExistingApplicationAndEvaluatesJobAvailability(boolean recruiterActive) {
        service.publish(owner.getId(), id);
        if (!recruiterActive) owner.suspend();
        UUID student = UUID.randomUUID();
        UUID application = UUID.randomUUID();
        when(jobs.findApplicationId(student, id)).thenReturn(Optional.of(application));
        JobDetail result = service.getForStudent(student, id);
        assertThat(result.myApplicationId()).isEqualTo(application);
        assertThat(result.acceptingApplications()).isEqualTo(recruiterActive);
        assertThat(service.availability(draft, NOW)).isEqualTo(
                recruiterActive ? JobAvailability.OPEN : JobAvailability.UNAVAILABLE);
    }

    @Test
    void ownerListUsesTheApplicationCountAndSearchUsesDeterministicOrdering() {
        service.publish(owner.getId(), id);
        when(jobs.findOwnedBy(owner.getId(), JobStatus.PUBLISHED)).thenReturn(List.of(draft));
        when(jobs.countApplications(List.of(id))).thenReturn(Collections.singletonList(new Object[]{ id, 2L }));
        assertThat(service.listOwn(owner.getId(), JobStatus.PUBLISHED)).extracting(RecruiterJobSummary::applicationCount)
                .containsExactly(2L);

        Sort sorted = Sort.by(Sort.Order.desc("publishedAt"), Sort.Order.asc("id"));
        when(jobs.findAll(org.mockito.ArgumentMatchers.<Specification<JobPosting>>any(), eq(sorted))).thenReturn(List.of(draft));
        assertThat(service.search(null)).extracting(JobSummary::id).containsExactly(id);
    }
}
