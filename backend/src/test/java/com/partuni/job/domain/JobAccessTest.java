package com.partuni.job.domain;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.Role;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Unit tests for the questions both sides ask about a job: is it visible, is it open, why not. */
class JobAccessTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");
    private static final Instant DEADLINE = NOW.plusSeconds(86_400);

    private final JobRepository jobs = mock(JobRepository.class);
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final JobAccess access = new JobAccess(jobs, accounts);

    private final Account owner = Account.register("owner@partuni.test", "hash", Role.RECRUITER, NOW);
    private final Company company = new Company(owner.getId());
    private JobPosting job;

    @BeforeEach
    void setUp() {
        company.update("Highlands", "Coffee", "Ho Chi Minh City", "hr@highlands.test", null, null, null);
        job = JobPosting.createDraft(company, NOW);
        job.apply(new JobInput("Barista", "Make coffee", null, List.of("Service"), "Ho Chi Minh City",
                EmploymentType.PART_TIME, WorkArrangement.ON_SITE, "Mon 07:00-11:00", DEADLINE,
                3_000_000L, 5_000_000L, null, null));
        when(jobs.findById(job.getId())).thenReturn(Optional.of(job));
        when(accounts.findById(owner.getId())).thenReturn(Optional.of(owner));
    }

    @Test
    void studentsSeeEveryStateExceptDraftsButAnyStateLookupShowsDrafts() {
        assertThatThrownBy(() -> access.getJob(job.getId())).isInstanceOf(NotFoundException.class);
        assertThat(access.getJobAnyState(job.getId())).isSameAs(job);

        job.publish(NOW, true);
        assertThat(access.getJob(job.getId())).isSameAs(job);
        assertThatThrownBy(() -> access.getJobAnyState(UUID.randomUUID())).isInstanceOf(NotFoundException.class);
    }

    @Test
    void manyJobsAreLoadedByIdInAnyState() {
        when(jobs.findAllById(List.of(job.getId()))).thenReturn(List.of(job));
        assertThat(access.getAllAnyState(List.of(job.getId()))).containsOnlyKeys(job.getId());
    }

    @Test
    void aPublishedJobOfAnActiveOwnerBeforeItsDeadlineIsOpen() {
        job.publish(NOW, true);
        assertThat(access.isOpen(job, NOW)).isTrue();
        assertThat(access.availability(job, NOW)).isEqualTo(JobAvailability.OPEN);
    }

    @Test
    void afterTheDeadlineAClosedJobAndAHiddenJobEachExplainThemselves() {
        job.publish(NOW, true);
        assertThat(access.availability(job, DEADLINE.plusSeconds(1))).isEqualTo(JobAvailability.EXPIRED);

        job.hide();
        assertThat(access.availability(job, NOW)).isEqualTo(JobAvailability.UNAVAILABLE);
        job.restore();

        job.close();
        assertThat(access.isOpen(job, NOW)).isFalse();
        assertThat(access.availability(job, NOW)).isEqualTo(JobAvailability.CLOSED);
    }

    @Test
    void aSuspendedOwnerMakesTheJobUnavailable() {
        job.publish(NOW, true);
        owner.suspend();
        assertThat(access.isOwnerActive(job)).isFalse();
        assertThat(access.availability(job, NOW)).isEqualTo(JobAvailability.UNAVAILABLE);

        when(accounts.findById(owner.getId())).thenReturn(Optional.empty());
        assertThat(access.isOwnerActive(job)).isFalse();
    }

    @Test
    void availabilitiesReadAllOwnersWithOneQuery() {
        job.publish(NOW, true);
        when(accounts.findAllById(java.util.Set.of(owner.getId()))).thenReturn(List.of(owner));

        Map<UUID, JobAvailability> result = access.availabilities(List.of(job), NOW);

        assertThat(result).containsEntry(job.getId(), JobAvailability.OPEN);
    }
}
