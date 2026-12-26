package com.partuni.job.recruiter;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.security.CurrentUser;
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
import com.partuni.job.domain.PayPeriod;
import com.partuni.job.domain.Visibility;
import com.partuni.job.domain.WorkArrangement;
import jakarta.validation.constraints.NotNull;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the recruiter job management package (UC12). */
class JobRecruiterGeneratedTest {

    private static final Instant NOW = Instant.parse("2026-06-01T10:00:00Z");
    private static final Instant FUTURE = NOW.plusSeconds(86_400);
    private static final Instant PAST = NOW.minusSeconds(86_400);
    private static final UUID RECRUITER = UUID.randomUUID();

    private static Company completeCompany() {
        Company company = new Company(RECRUITER);
        company.update("Acme", "We build things", "Hanoi", "hr@acme.example", null, null, "Software");
        return company;
    }

    private static JobInput input(String title, Instant deadline, Long salaryMin, Long salaryMax) {
        return new JobInput(title, "Description", "Requirements", List.of("Java"), "Hanoi",
                EmploymentType.values()[0], WorkArrangement.values()[0], "Weekdays", deadline,
                salaryMin, salaryMax, PayPeriod.MONTH, null);
    }

    private static JobInput validInput() {
        return input("Developer", FUTURE, 100L, 200L);
    }

    private static JobPosting draft(Company company, JobInput input) {
        JobPosting job = JobPosting.createDraft(company, NOW);
        job.apply(input);
        return job;
    }

    private static JobPosting published() {
        JobPosting job = draft(completeCompany(), validInput());
        job.publish(NOW, true);
        return job;
    }

    private static JobPosting closed() {
        JobPosting job = published();
        job.close();
        return job;
    }

    private static JobDetail sampleDetail() {
        return new JobDetail(UUID.randomUUID(), "Developer", "Acme", null, null, null, null, null, null, null,
                null, null, List.of(), null, null, null, null, List.of(), JobStatus.DRAFT, Visibility.VISIBLE,
                false, null, false);
    }

    @Nested
    class ServiceTests {
        private final JobRepository jobs = mock(JobRepository.class);
        private final JobAccess access = mock(JobAccess.class);
        private final JobApplications applications = mock(JobApplications.class);
        private final JobModerations moderations = mock(JobModerations.class);
        private final CompanyService companies = mock(CompanyService.class);
        private final RecruiterJobService service = new RecruiterJobService(jobs, access, applications,
                moderations, companies, Clock.fixed(NOW, ZoneOffset.UTC));

        private JobPosting owned(JobPosting job) {
            when(access.requireOwned(RECRUITER, job.getId())).thenReturn(job);
            return job;
        }

        @Test
        void RecruiterJobServiceListsAllJobsWithCountsAndHideReasons() {
            JobPosting visible = published();
            JobPosting hidden = published();
            hidden.hide();
            when(jobs.findOwnedBy(RECRUITER)).thenReturn(List.of(visible, hidden));
            when(applications.countByJob(List.of(visible.getId(), hidden.getId())))
                    .thenReturn(Map.of(visible.getId(), 3L));
            when(moderations.hideReasons(List.of(hidden.getId()))).thenReturn(Map.of(hidden.getId(), "Spam"));

            List<RecruiterJobSummary> result = service.listOwn(RECRUITER, null);

            assertThat(result).extracting(RecruiterJobSummary::id).containsExactly(visible.getId(), hidden.getId());
            assertThat(result).extracting(RecruiterJobSummary::applicationCount).containsExactly(3L, 0L);
            assertThat(result).extracting(RecruiterJobSummary::moderationReason).containsExactly(null, "Spam");
        }

        @Test
        void RecruiterJobServiceListsOnlyTheRequestedState() {
            JobPosting job = closed();
            when(jobs.findOwnedBy(RECRUITER, JobStatus.CLOSED)).thenReturn(List.of(job));
            when(applications.countByJob(List.of(job.getId()))).thenReturn(Map.of());
            when(moderations.hideReasons(List.of())).thenReturn(Map.of());

            List<RecruiterJobSummary> result = service.listOwn(RECRUITER, JobStatus.CLOSED);

            assertThat(result).extracting(RecruiterJobSummary::state).containsExactly(JobStatus.CLOSED);
            verify(jobs, never()).findOwnedBy(RECRUITER);
        }

        @Test
        void RecruiterJobServiceListsNothingForARecruiterWithoutJobs() {
            when(jobs.findOwnedBy(RECRUITER)).thenReturn(List.of());
            when(applications.countByJob(List.of())).thenReturn(Map.of());
            when(moderations.hideReasons(List.of())).thenReturn(Map.of());

            assertThat(service.listOwn(RECRUITER, null)).isEmpty();
        }

        @Test
        void RecruiterJobServiceReturnsTheOwnedJobDetail() {
            JobPosting job = owned(published());

            JobDetail detail = service.getOwn(RECRUITER, job.getId());

            assertThat(detail.id()).isEqualTo(job.getId());
            assertThat(detail.companyName()).isEqualTo("Acme");
            assertThat(detail.acceptingApplications()).isTrue();
            assertThat(detail.myApplicationId()).isNull();
        }

        @Test
        void RecruiterJobServiceGetPropagatesNotFound() {
            UUID id = UUID.randomUUID();
            when(access.requireOwned(RECRUITER, id)).thenThrow(new NotFoundException("Job not found"));

            assertThatThrownBy(() -> service.getOwn(RECRUITER, id)).isInstanceOf(NotFoundException.class);
        }

        @Test
        void RecruiterJobServiceCreatesAndSavesADraft() {
            when(companies.findByRecruiter(RECRUITER)).thenReturn(Optional.of(completeCompany()));
            when(jobs.save(any(JobPosting.class))).thenAnswer(call -> call.getArgument(0));

            JobDetail detail = service.create(RECRUITER, input("  Developer  ", FUTURE.plusSeconds(59), 100L, 100L));

            assertThat(detail.title()).isEqualTo("Developer");
            assertThat(detail.state()).isEqualTo(JobStatus.DRAFT);
            assertThat(detail.visibility()).isEqualTo(Visibility.VISIBLE);
            assertThat(detail.deadline()).isEqualTo(FUTURE);
            assertThat(detail.salaryMin()).isEqualTo(100L);
            assertThat(detail.salaryMax()).isEqualTo(100L);
            assertThat(detail.acceptingApplications()).isFalse();
            verify(jobs).save(any(JobPosting.class));
        }

        @Test
        void RecruiterJobServiceCreateRequiresACompanyProfile() {
            when(companies.findByRecruiter(RECRUITER)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.create(RECRUITER, validInput()))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Save your company profile before creating a job")
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("company"));
            verify(jobs, never()).save(any(JobPosting.class));
        }

        @Test
        void RecruiterJobServiceCreateRejectsAMinimumSalaryAboveTheMaximum() {
            when(companies.findByRecruiter(RECRUITER)).thenReturn(Optional.of(completeCompany()));

            assertThatThrownBy(() -> service.create(RECRUITER, input("Developer", FUTURE, 201L, 200L)))
                    .isInstanceOf(BadRequestException.class)
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("salaryMax"));
            verify(jobs, never()).save(any(JobPosting.class));
        }

        @Test
        void RecruiterJobServiceUpdatesADraftThatIsIncomplete() {
            JobPosting job = owned(draft(completeCompany(), validInput()));

            JobDetail detail = service.update(RECRUITER, job.getId(), input(" ", PAST, null, null));

            assertThat(detail.title()).isNull();
            assertThat(detail.deadline()).isEqualTo(PAST);
            assertThat(detail.state()).isEqualTo(JobStatus.DRAFT);
        }

        @Test
        void RecruiterJobServiceUpdatesAPublishedJobThatStaysPublishable() {
            JobPosting job = owned(published());

            JobDetail detail = service.update(RECRUITER, job.getId(), input("Senior", FUTURE, 1L, 2L));

            assertThat(detail.title()).isEqualTo("Senior");
            assertThat(detail.state()).isEqualTo(JobStatus.PUBLISHED);
        }

        @Test
        void RecruiterJobServiceUpdateRejectsADeadlineOfNowOnAPublishedJob() {
            JobPosting job = owned(published());

            assertThatThrownBy(() -> service.update(RECRUITER, job.getId(), input("Senior", NOW, 1L, 2L)))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Cannot publish: deadline");
            // The entity is changed before validation; only the transaction rollback protects stored data.
            assertThat(job.getTitle()).isEqualTo("Senior");
        }

        @Test
        void RecruiterJobServiceUpdateRejectsAPublishedJobOfAnIncompleteCompany() {
            JobPosting job = owned(published());
            job.getCompany().update("Acme", " ", "Hanoi", "hr@acme.example", null, null, null);

            assertThatThrownBy(() -> service.update(RECRUITER, job.getId(), validInput()))
                    .isInstanceOf(BadRequestException.class)
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsOnlyKeys("company"));
        }

        @Test
        void RecruiterJobServiceUpdateLetsAClosedJobKeepAPastDeadline() {
            JobPosting job = owned(closed());

            JobDetail detail = service.update(RECRUITER, job.getId(), input("Developer", PAST, 1L, 2L));

            assertThat(detail.deadline()).isEqualTo(PAST);
            assertThat(detail.state()).isEqualTo(JobStatus.CLOSED);
        }

        @Test
        void RecruiterJobServiceUpdateLetsAClosedJobDropItsDeadline() {
            // Possible defect: every "deadline" error is ignored, so a missing deadline is accepted too.
            JobPosting job = owned(closed());

            JobDetail detail = service.update(RECRUITER, job.getId(), input("Developer", null, 1L, 2L));

            assertThat(detail.deadline()).isNull();
        }

        @Test
        void RecruiterJobServiceUpdateStillValidatesOtherFieldsOfAClosedJob() {
            JobPosting job = owned(closed());

            assertThatThrownBy(() -> service.update(RECRUITER, job.getId(), input(null, PAST, 1L, 2L)))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Invalid data: title")
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsOnlyKeys("title"));
        }

        @Test
        void RecruiterJobServiceUpdateRejectsWrongSalaryOrder() {
            JobPosting job = owned(draft(completeCompany(), validInput()));

            assertThatThrownBy(() -> service.update(RECRUITER, job.getId(), input("Developer", FUTURE, 3L, 2L)))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Minimum salary must not exceed maximum salary");
        }

        @Test
        void RecruiterJobServiceUpdatePropagatesForbidden() {
            UUID id = UUID.randomUUID();
            when(access.requireOwned(RECRUITER, id)).thenThrow(new ForbiddenException("Not yours"));

            assertThatThrownBy(() -> service.update(RECRUITER, id, validInput()))
                    .isInstanceOf(ForbiddenException.class);
        }

        @Test
        void RecruiterJobServicePublishesADraft() {
            JobPosting job = owned(draft(completeCompany(), validInput()));

            JobDetail detail = service.publish(RECRUITER, job.getId());

            assertThat(detail.state()).isEqualTo(JobStatus.PUBLISHED);
            assertThat(detail.postedAt()).isEqualTo(NOW);
        }

        @Test
        void RecruiterJobServicePublishRejectsAnIncompleteCompany() {
            JobPosting job = owned(draft(new Company(RECRUITER), validInput()));

            assertThatThrownBy(() -> service.publish(RECRUITER, job.getId()))
                    .isInstanceOf(BadRequestException.class)
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsOnlyKeys("company"));
            assertThat(job.getStatus()).isEqualTo(JobStatus.DRAFT);
        }

        @Test
        void RecruiterJobServicePublishRejectsAPublishedJob() {
            JobPosting job = owned(published());

            assertThatThrownBy(() -> service.publish(RECRUITER, job.getId())).isInstanceOf(ConflictException.class);
        }

        @Test
        void RecruiterJobServiceClosesAPublishedJob() {
            JobPosting job = owned(published());

            JobDetail detail = service.close(RECRUITER, job.getId());

            assertThat(detail.state()).isEqualTo(JobStatus.CLOSED);
            assertThat(detail.acceptingApplications()).isFalse();
        }

        @Test
        void RecruiterJobServiceCloseRejectsADraft() {
            JobPosting job = owned(draft(completeCompany(), validInput()));

            assertThatThrownBy(() -> service.close(RECRUITER, job.getId())).isInstanceOf(ConflictException.class);
        }

        @Test
        void RecruiterJobServiceReopensWithADeadlineOneMinuteAhead() {
            JobPosting job = owned(closed());

            JobDetail detail = service.reopen(RECRUITER, job.getId(), NOW.plusSeconds(60));

            assertThat(detail.state()).isEqualTo(JobStatus.PUBLISHED);
            assertThat(detail.deadline()).isEqualTo(NOW.plusSeconds(60));
        }

        @Test
        void RecruiterJobServiceReopenRejectsADeadlineWithinTheCurrentMinute() {
            JobPosting job = owned(closed());

            assertThatThrownBy(() -> service.reopen(RECRUITER, job.getId(), NOW.plusSeconds(59)))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Deadline must be in the future");
            assertThat(job.getStatus()).isEqualTo(JobStatus.CLOSED);
            assertThat(job.getDeadline()).isEqualTo(FUTURE);
        }

        @Test
        void RecruiterJobServiceReopenRejectsAMissingDeadline() {
            JobPosting job = owned(closed());

            assertThatThrownBy(() -> service.reopen(RECRUITER, job.getId(), null))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Deadline is required");
        }

        @Test
        void RecruiterJobServiceReopenRejectsAPublishedJob() {
            JobPosting job = owned(published());

            assertThatThrownBy(() -> service.reopen(RECRUITER, job.getId(), FUTURE))
                    .isInstanceOf(ConflictException.class);
        }

        @Test
        void RecruiterJobServiceDeletesADraft() {
            JobPosting job = owned(draft(completeCompany(), validInput()));

            service.delete(RECRUITER, job.getId());

            verify(jobs).delete(job);
            assertThat(job.getStatus()).isEqualTo(JobStatus.DRAFT);
        }

        @Test
        void RecruiterJobServiceDeleteRejectsAPublishedJob() {
            JobPosting job = owned(published());

            assertThatThrownBy(() -> service.delete(RECRUITER, job.getId())).isInstanceOf(ConflictException.class);
            verify(jobs, never()).delete(any(JobPosting.class));
        }

        @Test
        void RecruiterJobServiceDeletePropagatesNotFound() {
            UUID id = UUID.randomUUID();
            when(access.requireOwned(RECRUITER, id)).thenThrow(new NotFoundException("Job not found"));

            assertThatThrownBy(() -> service.delete(RECRUITER, id)).isInstanceOf(NotFoundException.class);
            verifyNoInteractions(jobs);
        }
    }

    @Nested
    class ControllerTests {
        private final RecruiterJobService service = mock(RecruiterJobService.class);
        private final RecruiterJobController controller = new RecruiterJobController(service);
        private final CurrentUser user = new CurrentUser(RECRUITER, null);
        private final UUID jobId = UUID.randomUUID();
        private final JobDetail detail = sampleDetail();

        @Test
        void RecruiterJobControllerListsForTheSignedInAccount() {
            List<RecruiterJobSummary> summaries = List.of();
            when(service.listOwn(RECRUITER, JobStatus.DRAFT)).thenReturn(summaries);

            assertThat(controller.list(user, JobStatus.DRAFT)).isSameAs(summaries);
        }

        @Test
        void RecruiterJobControllerGetReturnsTheServiceResult() {
            when(service.getOwn(RECRUITER, jobId)).thenReturn(detail);

            assertThat(controller.get(user, jobId)).isSameAs(detail);
        }

        @Test
        void RecruiterJobControllerCreateReturnsTheServiceResult() {
            JobInput input = validInput();
            when(service.create(RECRUITER, input)).thenReturn(detail);

            assertThat(controller.create(user, input)).isSameAs(detail);
        }

        @Test
        void RecruiterJobControllerUpdateReturnsTheServiceResult() {
            JobInput input = validInput();
            when(service.update(RECRUITER, jobId, input)).thenReturn(detail);

            assertThat(controller.update(user, jobId, input)).isSameAs(detail);
        }

        @Test
        void RecruiterJobControllerPublishReturnsTheServiceResult() {
            when(service.publish(RECRUITER, jobId)).thenReturn(detail);

            assertThat(controller.publish(user, jobId)).isSameAs(detail);
        }

        @Test
        void RecruiterJobControllerCloseReturnsTheServiceResult() {
            when(service.close(RECRUITER, jobId)).thenReturn(detail);

            assertThat(controller.close(user, jobId)).isSameAs(detail);
        }

        @Test
        void RecruiterJobControllerReopenPassesTheRequestedDeadline() {
            when(service.reopen(RECRUITER, jobId, FUTURE)).thenReturn(detail);

            assertThat(controller.reopen(user, jobId, new ReopenRequest(FUTURE))).isSameAs(detail);
        }

        @Test
        void RecruiterJobControllerDeleteCallsTheService() {
            controller.delete(user, jobId);

            assertThat(user.accountId()).isEqualTo(RECRUITER);
            verify(service).delete(RECRUITER, jobId);
        }

        @Test
        void RecruiterJobControllerDeletePropagatesServiceErrors() {
            doThrow(new ConflictException("Only a draft can be deleted")).when(service).delete(RECRUITER, jobId);

            assertThatThrownBy(() -> controller.delete(user, jobId)).isInstanceOf(ConflictException.class);
        }

        @Test
        void RecruiterJobControllerDeclaresCreatedAndNoContentStatuses() throws NoSuchMethodException {
            assertThat(RecruiterJobController.class.getMethod("create", CurrentUser.class, JobInput.class)
                    .getAnnotation(ResponseStatus.class).value()).isEqualTo(HttpStatus.CREATED);
            assertThat(RecruiterJobController.class.getMethod("delete", CurrentUser.class, UUID.class)
                    .getAnnotation(ResponseStatus.class).value()).isEqualTo(HttpStatus.NO_CONTENT);
        }
    }

    @Nested
    class SummaryTests {
        @Test
        void RecruiterJobSummaryCopiesTheJobFields() {
            JobPosting job = published();

            RecruiterJobSummary summary = RecruiterJobSummary.from(job, NOW, 7L, "Reason");

            assertThat(summary).isEqualTo(new RecruiterJobSummary(job.getId(), "Developer", JobStatus.PUBLISHED,
                    Visibility.VISIBLE, FUTURE, false, 7L, "Reason"));
        }

        @Test
        void RecruiterJobSummaryIsExpiredAtTheDeadlineButNotBefore() {
            JobPosting job = published();

            assertThat(RecruiterJobSummary.from(job, FUTURE.minusNanos(1), 0L, null).expired()).isFalse();
            assertThat(RecruiterJobSummary.from(job, FUTURE, 0L, null).expired()).isTrue();
        }

        @Test
        void RecruiterJobSummaryWithoutADeadlineIsNotExpired() {
            JobPosting job = JobPosting.createDraft(completeCompany(), NOW);

            RecruiterJobSummary summary = RecruiterJobSummary.from(job, NOW, 0L, null);

            assertThat(summary.expired()).isFalse();
            assertThat(summary.deadline()).isNull();
            assertThat(summary.title()).isNull();
        }
    }

    @Nested
    class ReopenRequestTests {
        @Test
        void ReopenRequestKeepsTheDeadline() {
            assertThat(new ReopenRequest(FUTURE).deadline()).isEqualTo(FUTURE);
        }

        @Test
        void ReopenRequestMarksTheDeadlineAsRequired() throws NoSuchFieldException {
            NotNull rule = ReopenRequest.class.getDeclaredField("deadline").getAnnotation(NotNull.class);

            assertThat(rule).isNotNull();
            assertThat(rule.message()).isEqualTo("Deadline is required");
        }
    }
}
