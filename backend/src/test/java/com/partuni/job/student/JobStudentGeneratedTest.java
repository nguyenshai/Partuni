package com.partuni.job.student;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.security.CurrentUser;
import com.partuni.company.Company;
import com.partuni.job.domain.EmploymentType;
import com.partuni.job.domain.JobAccess;
import com.partuni.job.domain.JobApplications;
import com.partuni.job.domain.JobDetail;
import com.partuni.job.domain.JobPosting;
import com.partuni.job.domain.JobRepository;
import com.partuni.job.domain.JobSearchCriteria;
import com.partuni.job.domain.JobSpecifications;
import com.partuni.job.domain.JobStatus;
import com.partuni.job.domain.PayPeriod;
import com.partuni.job.domain.Visibility;
import com.partuni.job.domain.WorkArrangement;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.MockedStatic;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for browsing, searching and reading jobs as a student. */
class JobStudentGeneratedTest {

    private static final Instant NOW = Instant.parse("2026-03-01T10:00:00Z");
    private static final Instant DEADLINE = Instant.parse("2026-04-01T10:00:00Z");
    private static final Instant PUBLISHED = Instant.parse("2026-02-01T10:00:00Z");

    private static JobPosting job(UUID id) {
        Company company = mock(Company.class);
        when(company.getName()).thenReturn("Acme");
        when(company.getIndustry()).thenReturn("Software");
        when(company.isVerified()).thenReturn(true);

        JobPosting job = mock(JobPosting.class);
        when(job.getId()).thenReturn(id);
        when(job.getCompany()).thenReturn(company);
        when(job.getTitle()).thenReturn("Java Intern");
        when(job.getCity()).thenReturn("Hanoi");
        when(job.getEmploymentType()).thenReturn(EmploymentType.INTERNSHIP);
        when(job.getWorkArrangement()).thenReturn(WorkArrangement.HYBRID);
        when(job.getSalaryMin()).thenReturn(1_000_000L);
        when(job.getSalaryMax()).thenReturn(2_000_000L);
        when(job.getPayPeriod()).thenReturn(PayPeriod.MONTH);
        when(job.getDeadline()).thenReturn(DEADLINE);
        when(job.getPublishedAt()).thenReturn(PUBLISHED);
        when(job.getSkills()).thenReturn(List.of("Java", "SQL"));
        when(job.getDescription()).thenReturn("Build things");
        when(job.getRequirements()).thenReturn("Know Java");
        when(job.getSchedule()).thenReturn("Weekdays");
        when(job.getSlots()).thenReturn(List.of());
        when(job.getStatus()).thenReturn(JobStatus.PUBLISHED);
        when(job.getVisibility()).thenReturn(Visibility.VISIBLE);
        return job;
    }

    @Nested
    class JobSummaryTests {

        @Test
        void jobSummaryMapsEveryFieldOfThePosting() {
            UUID id = UUID.randomUUID();

            JobSummary summary = JobSummary.from(job(id));

            assertThat(summary).isEqualTo(new JobSummary(id, "Java Intern", "Acme", "Hanoi",
                    EmploymentType.INTERNSHIP, WorkArrangement.HYBRID,
                    "1.000.000 - 2.000.000 VND/th\u00e1ng", 1_000_000L, 2_000_000L, PayPeriod.MONTH,
                    DEADLINE, PUBLISHED, List.of("Java", "SQL"), true));
        }

        @Test
        void jobSummaryHasNoSalaryTextWhenBothBoundsAreMissing() {
            JobPosting job = job(UUID.randomUUID());
            when(job.getSalaryMin()).thenReturn(null);
            when(job.getSalaryMax()).thenReturn(null);

            JobSummary summary = JobSummary.from(job);

            assertThat(summary.salary()).isNull();
            assertThat(summary.salaryMin()).isNull();
            assertThat(summary.salaryMax()).isNull();
        }

        @Test
        void jobSummaryFormatsAnHourlyMinimumOnly() {
            JobPosting job = job(UUID.randomUUID());
            when(job.getSalaryMin()).thenReturn(25_000L);
            when(job.getSalaryMax()).thenReturn(null);
            when(job.getPayPeriod()).thenReturn(PayPeriod.HOUR);

            assertThat(JobSummary.from(job).salary()).isEqualTo("T\u1eeb 25.000 VND/gi\u1edd");
        }

        @Test
        void jobSummaryFormatsAMaximumOnly() {
            JobPosting job = job(UUID.randomUUID());
            when(job.getSalaryMin()).thenReturn(null);

            assertThat(JobSummary.from(job).salary()).isEqualTo("\u0110\u1ebfn 2.000.000 VND/th\u00e1ng");
        }

        @Test
        void jobSummaryFormatsEqualZeroBoundsAsOneAmount() {
            JobPosting job = job(UUID.randomUUID());
            when(job.getSalaryMin()).thenReturn(0L);
            when(job.getSalaryMax()).thenReturn(0L);

            assertThat(JobSummary.from(job).salary()).isEqualTo("0 VND/th\u00e1ng");
        }

        @Test
        void jobSummaryKeepsAnUnmodifiableCopyOfTheSkills() {
            JobPosting job = job(UUID.randomUUID());
            List<String> skills = new ArrayList<>(List.of("Java"));
            when(job.getSkills()).thenReturn(skills);

            JobSummary summary = JobSummary.from(job);
            skills.add("SQL");

            assertThat(summary.skills()).containsExactly("Java");
            assertThatThrownBy(() -> summary.skills().add("Go"))
                    .isInstanceOf(UnsupportedOperationException.class);
        }

        @Test
        void jobSummaryFailsForAPostingWithoutACompany() {
            JobPosting job = job(UUID.randomUUID());
            when(job.getCompany()).thenReturn(null);

            assertThatThrownBy(() -> JobSummary.from(job)).isInstanceOf(NullPointerException.class);
        }
    }

    @Nested
    class StudentJobServiceTests {

        private final JobRepository jobs = mock(JobRepository.class);
        private final JobAccess access = mock(JobAccess.class);
        private final JobApplications applications = mock(JobApplications.class);
        private final StudentJobService service =
                new StudentJobService(jobs, access, applications, Clock.fixed(NOW, ZoneOffset.UTC));

        private final JobSearchCriteria criteria =
                new JobSearchCriteria(null, null, null, null, null, List.of(), List.of());
        private final Sort newestFirst = Sort.by(Sort.Order.desc("publishedAt"), Sort.Order.asc("id"));
        private final UUID studentId = UUID.randomUUID();
        private final UUID jobId = UUID.randomUUID();

        private MockedStatic<JobSpecifications> specifications;
        private Specification<JobPosting> open;

        @BeforeEach
        @SuppressWarnings("unchecked")
        void stubSpecification() {
            open = mock(Specification.class);
            specifications = mockStatic(JobSpecifications.class);
            specifications.when(() -> JobSpecifications.openMatching(criteria, NOW)).thenReturn(open);
        }

        @AfterEach
        void closeStaticMock() {
            specifications.close();
        }

        @Test
        void studentJobServiceSearchWithoutAPageReturnsAllMatchesInRepositoryOrder() {
            UUID firstId = UUID.randomUUID();
            UUID secondId = UUID.randomUUID();
            JobPosting first = job(firstId);
            JobPosting second = job(secondId);
            when(jobs.findAll(open, newestFirst)).thenReturn(List.of(first, second));

            List<JobSummary> result = service.search(criteria, Optional.empty());

            assertThat(result).extracting(JobSummary::id).containsExactly(firstId, secondId);
            verify(jobs).findAll(open, newestFirst);
        }

        @Test
        void studentJobServiceSearchWithAPageKeepsPageAndSizeButForcesNewestFirst() {
            UUID id = UUID.randomUUID();
            JobPosting found = job(id);
            Pageable expected = PageRequest.of(2, 5, newestFirst);
            when(jobs.findAll(open, expected)).thenReturn(new PageImpl<>(List.of(found)));

            List<JobSummary> result =
                    service.search(criteria, Optional.of(PageRequest.of(2, 5, Sort.by("title"))));

            assertThat(result).extracting(JobSummary::id).containsExactly(id);
            verify(jobs).findAll(open, expected);
        }

        @Test
        void studentJobServiceSearchReturnsAnEmptyListWhenNothingMatches() {
            when(jobs.findAll(open, newestFirst)).thenReturn(List.of());

            assertThat(service.search(criteria, Optional.empty())).isEmpty();
        }

        @Test
        void studentJobServiceSearchPropagatesRepositoryFailures() {
            when(jobs.findAll(ArgumentMatchers.<Specification<JobPosting>>any(), any(Sort.class)))
                    .thenThrow(new IllegalStateException("db down"));

            assertThatThrownBy(() -> service.search(criteria, Optional.empty()))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage("db down");
        }

        @Test
        void studentJobServiceReturnsAnOpenJobTheStudentHasNotAppliedTo() {
            JobPosting job = job(jobId);
            when(access.getJob(jobId)).thenReturn(job);
            when(access.isOwnerActive(job)).thenReturn(true);
            when(job.acceptsApplications(NOW, true)).thenReturn(true);
            when(applications.findApplicationId(studentId, jobId)).thenReturn(Optional.empty());

            JobDetail detail = service.getForStudent(studentId, jobId);

            assertThat(detail.id()).isEqualTo(jobId);
            assertThat(detail.companyName()).isEqualTo("Acme");
            assertThat(detail.companyIndustry()).isEqualTo("Software");
            assertThat(detail.acceptingApplications()).isTrue();
            assertThat(detail.myApplicationId()).isNull();
        }

        @Test
        void studentJobServiceReturnsAClosedJobWithApplyDisabled() {
            JobPosting job = job(jobId);
            when(job.getStatus()).thenReturn(JobStatus.CLOSED);
            when(access.getJob(jobId)).thenReturn(job);
            when(access.isOwnerActive(job)).thenReturn(true);
            when(job.acceptsApplications(NOW, true)).thenReturn(false);
            when(applications.findApplicationId(studentId, jobId)).thenReturn(Optional.empty());

            JobDetail detail = service.getForStudent(studentId, jobId);

            assertThat(detail.state()).isEqualTo(JobStatus.CLOSED);
            assertThat(detail.acceptingApplications()).isFalse();
        }

        @Test
        void studentJobServicePassesAnInactiveOwnerToTheAvailabilityCheck() {
            JobPosting job = job(jobId);
            when(access.getJob(jobId)).thenReturn(job);
            when(access.isOwnerActive(job)).thenReturn(false);
            when(applications.findApplicationId(studentId, jobId)).thenReturn(Optional.empty());

            JobDetail detail = service.getForStudent(studentId, jobId);

            assertThat(detail.acceptingApplications()).isFalse();
            verify(job).acceptsApplications(NOW, false);
        }

        @Test
        void studentJobServiceHidesAHiddenJobFromAStudentWhoDidNotApply() {
            JobPosting job = job(jobId);
            when(job.getVisibility()).thenReturn(Visibility.HIDDEN);
            when(access.getJob(jobId)).thenReturn(job);
            when(applications.findApplicationId(studentId, jobId)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.getForStudent(studentId, jobId))
                    .isInstanceOf(NotFoundException.class)
                    .hasMessage("Job not found");
        }

        @Test
        void studentJobServiceShowsAHiddenJobToAStudentWhoApplied() {
            UUID applicationId = UUID.randomUUID();
            JobPosting job = job(jobId);
            when(job.getVisibility()).thenReturn(Visibility.HIDDEN);
            when(access.getJob(jobId)).thenReturn(job);
            when(applications.findApplicationId(studentId, jobId)).thenReturn(Optional.of(applicationId));

            JobDetail detail = service.getForStudent(studentId, jobId);

            assertThat(detail.visibility()).isEqualTo(Visibility.HIDDEN);
            assertThat(detail.myApplicationId()).isEqualTo(applicationId);
        }

        @Test
        void studentJobServiceDoesNotLookUpApplicationsForAMissingOrDraftJob() {
            when(access.getJob(jobId)).thenThrow(new NotFoundException("Job not found"));

            assertThatThrownBy(() -> service.getForStudent(studentId, jobId))
                    .isInstanceOf(NotFoundException.class)
                    .hasMessage("Job not found");
            verifyNoInteractions(applications);
        }
    }

    @Nested
    class JobControllerTests {

        private final StudentJobService service = mock(StudentJobService.class);
        private final JobController controller = new JobController(service);

        @SuppressWarnings("unchecked")
        private ArgumentCaptor<Optional<Pageable>> pageCaptor() {
            return ArgumentCaptor.forClass(Optional.class);
        }

        @Test
        void jobControllerSearchWithoutParametersAsksForTheFullUnfilteredList() {
            ArgumentCaptor<JobSearchCriteria> criteria = ArgumentCaptor.forClass(JobSearchCriteria.class);
            ArgumentCaptor<Optional<Pageable>> page = pageCaptor();

            controller.search(null, null, null, null, null, null, null, null, null);

            verify(service).search(criteria.capture(), page.capture());
            assertThat(criteria.getValue().keyword()).isNull();
            assertThat(criteria.getValue().city()).isNull();
            assertThat(criteria.getValue().salaryMin()).isNull();
            assertThat(criteria.getValue().salaryMax()).isNull();
            assertThat(criteria.getValue().payPeriod()).isNull();
            assertThat(criteria.getValue().skills()).isEmpty();
            assertThat(criteria.getValue().slots()).isEmpty();
            assertThat(page.getValue()).isEmpty();
        }

        @Test
        void jobControllerSearchNormalisesTheFiltersAndPassesThePage() {
            ArgumentCaptor<JobSearchCriteria> criteria = ArgumentCaptor.forClass(JobSearchCriteria.class);
            ArgumentCaptor<Optional<Pageable>> page = pageCaptor();

            controller.search("  java ", " Hanoi ", 0L, 100L, " hour ", " Java, ,SQL,Java ", null, 1, 10);

            verify(service).search(criteria.capture(), page.capture());
            assertThat(criteria.getValue().keyword()).isEqualTo("java");
            assertThat(criteria.getValue().city()).isEqualTo("Hanoi");
            assertThat(criteria.getValue().salaryMin()).isZero();
            assertThat(criteria.getValue().salaryMax()).isEqualTo(100L);
            assertThat(criteria.getValue().payPeriod()).isEqualTo(PayPeriod.HOUR);
            assertThat(criteria.getValue().skills()).containsExactly("Java", "SQL");
            assertThat(page.getValue()).contains(PageRequest.of(1, 10));
        }

        @Test
        void jobControllerSearchReturnsWhatTheServiceFinds() {
            JobSummary summary = JobSummary.from(job(UUID.randomUUID()));
            when(service.search(any(), any())).thenReturn(List.of(summary));

            assertThat(controller.search(" ", " ", 5L, 5L, " ", "", null, null, null))
                    .containsExactly(summary);
        }

        @Test
        void jobControllerSearchAcceptsTheSmallestAndLargestPageSize() {
            ArgumentCaptor<Optional<Pageable>> page = pageCaptor();

            controller.search(null, null, null, null, null, null, null, 0, 1);
            controller.search(null, null, null, null, null, null, null, null, 50);

            verify(service, org.mockito.Mockito.times(2)).search(any(), page.capture());
            assertThat(page.getAllValues()).containsExactly(
                    Optional.of(PageRequest.of(0, 1)), Optional.of(PageRequest.of(0, 50)));
        }

        @Test
        void jobControllerSearchRejectsPageAndSizeOutOfRange() {
            assertBadRequest(() -> controller.search(null, null, null, null, null, null, null, -1, 10), "page");
            assertBadRequest(() -> controller.search(null, null, null, null, null, null, null, 0, 0), "size");
            assertBadRequest(() -> controller.search(null, null, null, null, null, null, null, 0, 51), "size");
            verifyNoInteractions(service);
        }

        @Test
        void jobControllerSearchRejectsInvalidSalaryFilters() {
            assertBadRequest(() -> controller.search(null, null, -1L, null, null, null, null, null, null),
                    "salaryMin");
            assertBadRequest(() -> controller.search(null, null, null, -1L, null, null, null, null, null),
                    "salaryMax");
            assertBadRequest(() -> controller.search(null, null, 11L, 10L, null, null, null, null, null),
                    "salaryMin");
            verifyNoInteractions(service);
        }

        @Test
        void jobControllerSearchRejectsAnUnknownPayPeriod() {
            assertBadRequest(() -> controller.search(null, null, null, null, "WEEK", null, null, null, null),
                    "payPeriod");
            verifyNoInteractions(service);
        }

        @Test
        void jobControllerDetailReadsTheJobForTheSignedInAccount() {
            UUID accountId = UUID.randomUUID();
            UUID jobId = UUID.randomUUID();
            JobDetail expected = JobDetail.from(job(jobId), NOW, true, null);
            when(service.getForStudent(accountId, jobId)).thenReturn(expected);

            assertThat(controller.detail(new CurrentUser(accountId, null), jobId)).isSameAs(expected);
        }

        @Test
        void jobControllerDetailPropagatesNotFound() {
            UUID accountId = UUID.randomUUID();
            UUID jobId = UUID.randomUUID();
            when(service.getForStudent(accountId, jobId)).thenThrow(new NotFoundException("Job not found"));

            assertThatThrownBy(() -> controller.detail(new CurrentUser(accountId, null), jobId))
                    .isInstanceOf(NotFoundException.class)
                    .hasMessage("Job not found");
        }

        @Test
        void jobControllerDetailFailsWithoutAPrincipal() {
            // The method has no null guard of its own; it relies on security to supply the user.
            assertThatThrownBy(() -> controller.detail(null, UUID.randomUUID()))
                    .isInstanceOf(NullPointerException.class);
            verifyNoInteractions(service);
        }

        private void assertBadRequest(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, String field) {
            assertThatThrownBy(call).isInstanceOf(BadRequestException.class)
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey(field));
        }
    }
}
