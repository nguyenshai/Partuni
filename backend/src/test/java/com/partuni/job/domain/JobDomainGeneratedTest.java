package com.partuni.job.domain;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.invocation.InvocationOnMock;
import org.mockito.stubbing.Answer;
import org.springframework.data.jpa.repository.Query;

import java.lang.reflect.AnnotatedParameterizedType;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Unit tests for the job domain: lifecycle, access rules, search criteria, filters and display values. */
class JobDomainGeneratedTest {

    private static final Instant NOW = Instant.parse("2030-01-15T10:00:00Z");
    private static final Instant LATER = NOW.plusSeconds(86_400);

    private static Company company(UUID ownerId) {
        Company company = new Company(ownerId);
        company.update("Acme", "About", "Hanoi", "hr@example.com", null, null, "IT");
        return company;
    }

    private static JobInput input(Instant deadline, Long min, Long max, PayPeriod period, List<String> slots) {
        return new JobInput("Barista", "Make coffee", "Friendly", List.of("Coffee"), "Hanoi",
                EmploymentType.PART_TIME, WorkArrangement.ON_SITE, "Weekends", deadline, min, max, period, slots);
    }

    private static JobInput blankInput() {
        return new JobInput(" ", "", null, null, "  ", null, null, "\t", null, null, null, null, null);
    }

    private static JobPosting draft(UUID ownerId) {
        JobPosting job = JobPosting.createDraft(company(ownerId), NOW);
        job.apply(input(LATER, 1000L, 2000L, PayPeriod.HOUR, List.of("SAT_MORNING")));
        return job;
    }

    private static JobPosting published(UUID ownerId) {
        JobPosting job = draft(ownerId);
        job.publish(NOW, true);
        return job;
    }

    private static JobPosting closed(UUID ownerId) {
        JobPosting job = published(ownerId);
        job.close();
        return job;
    }

    private static void assertBadRequest(ThrowingCallable call, String field, String detail) {
        assertThatThrownBy(call).isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsEntry(field, detail));
    }

    @Nested
    class JobPostingTests {

        @Test
        void JobPosting_createDraftStartsAsAVisibleDraftPaidMonthly() {
            Company company = company(UUID.randomUUID());
            JobPosting job = JobPosting.createDraft(company, NOW);

            assertThat(job.getId()).isNotNull();
            assertThat(job.getCompany()).isSameAs(company);
            assertThat(job.getStatus()).isEqualTo(JobStatus.DRAFT);
            assertThat(job.getVisibility()).isEqualTo(Visibility.VISIBLE);
            assertThat(job.getCreatedAt()).isEqualTo(NOW);
            assertThat(job.getPayPeriod()).isEqualTo(PayPeriod.MONTH);
            assertThat(job.getPublishedAt()).isNull();
            assertThat(job.getVersion()).isNull();
            assertThat(job.getSkills()).isEmpty();
            assertThat(job.getSlots()).isEmpty();
        }

        @Test
        void JobPosting_applyTrimsTextCleansSkillsSortsSlotsAndCutsTheDeadlineToTheMinute() {
            JobPosting job = JobPosting.createDraft(company(UUID.randomUUID()), NOW);
            job.apply(new JobInput("  Barista ", " Desc ", " Req ", Arrays.asList(" Java ", null, "  ", "java", "SQL"),
                    " Hanoi ", EmploymentType.INTERNSHIP, WorkArrangement.HYBRID, " Nights ",
                    Instant.parse("2030-02-01T08:30:59.999Z"), 5L, 9L, PayPeriod.HOUR,
                    List.of("SUN_EVENING", "MON_MORNING", "SUN_EVENING")));

            assertThat(job.getTitle()).isEqualTo("Barista");
            assertThat(job.getDescription()).isEqualTo("Desc");
            assertThat(job.getRequirements()).isEqualTo("Req");
            assertThat(job.getSkills()).containsExactly("Java", "SQL");
            assertThat(job.getCity()).isEqualTo("Hanoi");
            assertThat(job.getEmploymentType()).isEqualTo(EmploymentType.INTERNSHIP);
            assertThat(job.getWorkArrangement()).isEqualTo(WorkArrangement.HYBRID);
            assertThat(job.getSchedule()).isEqualTo("Nights");
            assertThat(job.getDeadline()).isEqualTo(Instant.parse("2030-02-01T08:30:00Z"));
            assertThat(job.getSalaryMin()).isEqualTo(5L);
            assertThat(job.getSalaryMax()).isEqualTo(9L);
            assertThat(job.getPayPeriod()).isEqualTo(PayPeriod.HOUR);
            assertThat(job.getSlots()).containsExactly("MON_MORNING", "SUN_EVENING");
            assertThat(job.getStatus()).isEqualTo(JobStatus.DRAFT);
        }

        @Test
        void JobPosting_applyClearsBlankFieldsButKeepsPayPeriodAndSlotsWhenMissing() {
            JobPosting job = draft(UUID.randomUUID());
            job.apply(blankInput());

            assertThat(job.getTitle()).isNull();
            assertThat(job.getDescription()).isNull();
            assertThat(job.getRequirements()).isNull();
            assertThat(job.getCity()).isNull();
            assertThat(job.getSchedule()).isNull();
            assertThat(job.getDeadline()).isNull();
            assertThat(job.getSalaryMin()).isNull();
            assertThat(job.getSkills()).isEmpty();
            assertThat(job.getPayPeriod()).isEqualTo(PayPeriod.HOUR);
            assertThat(job.getSlots()).containsExactly("SAT_MORNING");
        }

        @Test
        void JobPosting_applyWithAnEmptySlotListClearsTheSlots() {
            JobPosting job = draft(UUID.randomUUID());
            job.apply(input(LATER, null, null, null, List.of()));
            assertThat(job.getSlots()).isEmpty();
        }

        @Test
        void JobPosting_applyWithAnUnknownSlotChangesNothing() {
            JobPosting job = draft(UUID.randomUUID());
            assertThatThrownBy(() -> job.apply(new JobInput("New", null, null, null, null, null, null, null, null,
                    null, null, null, List.of("NOPE")))).isInstanceOf(BadRequestException.class);
            assertThat(job.getTitle()).isEqualTo("Barista");
            assertThat(job.getSlots()).containsExactly("SAT_MORNING");
        }

        @Test
        void JobPosting_skillsCannotBeChangedThroughTheGetter() {
            JobPosting job = draft(UUID.randomUUID());
            assertThatThrownBy(() -> job.getSkills().add("x")).isInstanceOf(UnsupportedOperationException.class);
        }

        @Test
        void JobPosting_salaryOrderAllowsEqualOrMissingBoundsAndRejectsMinAboveMax() {
            JobPosting job = draft(UUID.randomUUID());
            for (Long[] pair : new Long[][]{{5L, 5L}, {null, 5L}, {5L, null}, {null, null}}) {
                job.apply(input(LATER, pair[0], pair[1], null, null));
                job.requireSalaryOrder();
                assertThat(job.getSalaryMin()).isEqualTo(pair[0]);
            }
            job.apply(input(LATER, 6L, 5L, null, null));
            assertBadRequest(job::requireSalaryOrder, "salaryMax",
                    "Maximum salary must be at least the minimum salary");
        }

        @Test
        void JobPosting_validateForPublishListsEveryMissingFieldInOrder() {
            JobPosting job = JobPosting.createDraft(company(UUID.randomUUID()), NOW);
            assertThat(job.validateForPublish(NOW, false).keySet()).containsExactly("title", "description", "skills",
                    "city", "employmentType", "workArrangement", "schedule", "deadline", "company");
        }

        @Test
        void JobPosting_validateForPublishAcceptsACompleteDraft() {
            assertThat(draft(UUID.randomUUID()).validateForPublish(NOW, true)).isEmpty();
        }

        @Test
        void JobPosting_validateForPublishRequiresADeadlineStrictlyAfterNow() {
            JobPosting job = draft(UUID.randomUUID());
            assertThat(job.validateForPublish(LATER, true))
                    .containsExactly(Map.entry("deadline", "Deadline must be in the future"));
            assertThat(job.validateForPublish(LATER.minusSeconds(1), true)).isEmpty();
        }

        @Test
        void JobPosting_validateForPublishRejectsNegativeSalaries() {
            JobPosting job = draft(UUID.randomUUID());
            job.apply(input(LATER, -2L, -1L, null, null));
            assertThat(job.validateForPublish(NOW, true)).containsOnly(
                    Map.entry("salaryMin", "Salary must be 0 or more"),
                    Map.entry("salaryMax", "Salary must be 0 or more"));
        }

        @Test
        void JobPosting_validateForPublishReportsMinAboveMaxOnSalaryMin() {
            JobPosting job = draft(UUID.randomUUID());
            job.apply(input(LATER, 6L, 5L, null, null));
            // Possible defect: requireSalaryOrder reports the same problem on salaryMax.
            assertThat(job.validateForPublish(NOW, true))
                    .containsExactly(Map.entry("salaryMin", "Minimum salary must not exceed maximum salary"));
        }

        @Test
        void JobPosting_requirePublishableNamesTheProblems() {
            JobPosting job = draft(UUID.randomUUID());
            assertThatThrownBy(() -> job.requirePublishable(NOW, false))
                    .isInstanceOf(BadRequestException.class).hasMessage("Cannot publish: company");
            assertBadRequest(() -> job.requirePublishable(NOW, false), "company",
                    "Complete your company profile first");
        }

        @Test
        void JobPosting_publishMovesADraftToPublishedAndStampsTheTime() {
            JobPosting job = published(UUID.randomUUID());
            assertThat(job.getStatus()).isEqualTo(JobStatus.PUBLISHED);
            assertThat(job.getPublishedAt()).isEqualTo(NOW);
        }

        @Test
        void JobPosting_publishFailureLeavesTheDraft() {
            JobPosting job = draft(UUID.randomUUID());
            assertThatThrownBy(() -> job.publish(NOW, false)).isInstanceOf(BadRequestException.class);
            assertThat(job.getStatus()).isEqualTo(JobStatus.DRAFT);
            assertThat(job.getPublishedAt()).isNull();
        }

        @Test
        void JobPosting_publishCloseAndDeleteRejectTheWrongState() {
            JobPosting published = published(UUID.randomUUID());
            assertThatThrownBy(() -> published.publish(NOW, true))
                    .isInstanceOf(ConflictException.class).hasMessage("Only a draft can be published");
            assertThatThrownBy(published::requireDeletable).isInstanceOf(ConflictException.class)
                    .hasMessage("Only a draft can be deleted; close the job instead");
            assertThatThrownBy(() -> draft(UUID.randomUUID()).close())
                    .isInstanceOf(ConflictException.class).hasMessage("Only a published job can be closed");
            assertThatThrownBy(() -> published.reopen(LATER, NOW))
                    .isInstanceOf(ConflictException.class).hasMessage("Only a closed job can be reopened");
        }

        @Test
        void JobPosting_aDraftIsDeletableAndAPublishedJobCanBeClosed() {
            JobPosting job = draft(UUID.randomUUID());
            job.requireDeletable();
            assertThat(job.getStatus()).isEqualTo(JobStatus.DRAFT);
            assertThat(closed(UUID.randomUUID()).getStatus()).isEqualTo(JobStatus.CLOSED);
        }

        @Test
        void JobPosting_reopenNeedsAFutureDeadlineAtMinutePrecision() {
            JobPosting job = closed(UUID.randomUUID());
            assertBadRequest(() -> job.reopen(null, NOW), "deadline", "Deadline is required");
            assertBadRequest(() -> job.reopen(NOW, NOW), "deadline", "Deadline must be in the future");
            assertBadRequest(() -> job.reopen(NOW.plusSeconds(59), NOW), "deadline", "Deadline must be in the future");
            assertThat(job.getStatus()).isEqualTo(JobStatus.CLOSED);
            assertThat(job.getDeadline()).isEqualTo(LATER);

            job.reopen(NOW.plusSeconds(90), NOW.plusSeconds(1));
            assertThat(job.getStatus()).isEqualTo(JobStatus.PUBLISHED);
            assertThat(job.getDeadline()).isEqualTo(NOW.plusSeconds(60));
            assertThat(job.getPublishedAt()).isEqualTo(NOW);
        }

        @Test
        void JobPosting_hideAndRestoreOnlyChangeVisibility() {
            JobPosting job = published(UUID.randomUUID());
            job.hide();
            assertThat(job.getVisibility()).isEqualTo(Visibility.HIDDEN);
            assertThat(job.getStatus()).isEqualTo(JobStatus.PUBLISHED);
            assertThat(job.acceptsApplications(NOW, true)).isFalse();
            job.restore();
            assertThat(job.getVisibility()).isEqualTo(Visibility.VISIBLE);
            assertThat(job.acceptsApplications(NOW, true)).isTrue();
        }

        @Test
        void JobPosting_acceptsApplicationsOnlyWhenPublishedOwnedByAnActiveAccountAndBeforeTheDeadline() {
            JobPosting job = published(UUID.randomUUID());
            assertThat(job.acceptsApplications(LATER.minusSeconds(1), true)).isTrue();
            assertThat(job.acceptsApplications(LATER, true)).isFalse();
            assertThat(job.acceptsApplications(NOW, false)).isFalse();
            assertThat(draft(UUID.randomUUID()).acceptsApplications(NOW, true)).isFalse();
            assertThat(closed(UUID.randomUUID()).acceptsApplications(NOW, true)).isFalse();
        }

        @Test
        void JobPosting_isExpiredFromTheDeadlineOnAndNeverWithoutOne() {
            JobPosting job = draft(UUID.randomUUID());
            assertThat(job.isExpired(LATER.minusSeconds(1))).isFalse();
            assertThat(job.isExpired(LATER)).isTrue();
            job.apply(blankInput());
            assertThat(job.isExpired(LATER)).isFalse();
        }
    }

    @Nested
    class JobAccessTests {

        private final JobRepository jobs = mock(JobRepository.class);
        private final AccountRepository accounts = mock(AccountRepository.class);
        private final JobAccess access = new JobAccess(jobs, accounts);

        private Account account(UUID id, boolean active) {
            Account account = mock(Account.class);
            when(account.getId()).thenReturn(id);
            when(account.isActive()).thenReturn(active);
            return account;
        }

        private void owner(UUID id, boolean active) {
            Account account = account(id, active);
            when(accounts.findById(id)).thenReturn(Optional.of(account));
        }

        private void stored(JobPosting job) {
            when(jobs.findById(job.getId())).thenReturn(Optional.of(job));
        }

        @Test
        void JobAccess_getJobReturnsAnyNonDraft() {
            JobPosting job = closed(UUID.randomUUID());
            stored(job);
            assertThat(access.getJob(job.getId())).isSameAs(job);
        }

        @Test
        void JobAccess_getJobHidesDraftsAndUnknownIds() {
            JobPosting job = draft(UUID.randomUUID());
            stored(job);
            assertThatThrownBy(() -> access.getJob(job.getId()))
                    .isInstanceOf(NotFoundException.class).hasMessage("Job not found");
            assertThatThrownBy(() -> access.getJob(UUID.randomUUID())).isInstanceOf(NotFoundException.class);
        }

        @Test
        void JobAccess_getJobAnyStateReturnsDraftsAndRejectsUnknownIds() {
            JobPosting job = draft(UUID.randomUUID());
            stored(job);
            assertThat(access.getJobAnyState(job.getId())).isSameAs(job);
            assertThatThrownBy(() -> access.getJobAnyState(UUID.randomUUID())).isInstanceOf(NotFoundException.class);
        }

        @Test
        void JobAccess_getAllAnyStateMapsJobsById() {
            JobPosting first = draft(UUID.randomUUID());
            JobPosting second = closed(UUID.randomUUID());
            List<UUID> ids = List.of(first.getId(), second.getId());
            when(jobs.findAllById(ids)).thenReturn(List.of(first, second));
            assertThat(access.getAllAnyState(ids))
                    .containsOnly(Map.entry(first.getId(), first), Map.entry(second.getId(), second));
        }

        @Test
        void JobAccess_requireOwnedChecksExistenceThenOwnership() {
            UUID ownerId = UUID.randomUUID();
            JobPosting job = draft(ownerId);
            stored(job);
            assertThat(access.requireOwned(ownerId, job.getId())).isSameAs(job);
            assertThatThrownBy(() -> access.requireOwned(UUID.randomUUID(), job.getId()))
                    .isInstanceOf(ForbiddenException.class).hasMessage("This job belongs to another recruiter");
            assertThatThrownBy(() -> access.requireOwned(ownerId, UUID.randomUUID()))
                    .isInstanceOf(NotFoundException.class);
        }

        @Test
        void JobAccess_isOwnerActiveIsFalseForSuspendedOrMissingAccounts() {
            UUID activeId = UUID.randomUUID();
            UUID suspendedId = UUID.randomUUID();
            owner(activeId, true);
            owner(suspendedId, false);
            assertThat(access.isOwnerActive(draft(activeId))).isTrue();
            assertThat(access.isOwnerActive(draft(suspendedId))).isFalse();
            assertThat(access.isOwnerActive(draft(UUID.randomUUID()))).isFalse();
        }

        @Test
        void JobAccess_isOpenCombinesTheJobAndItsOwner() {
            UUID ownerId = UUID.randomUUID();
            owner(ownerId, true);
            JobPosting job = published(ownerId);
            assertThat(access.isOpen(job, NOW)).isTrue();
            assertThat(access.isOpen(job, LATER)).isFalse();
            assertThat(access.isOpen(published(UUID.randomUUID()), NOW)).isFalse();
        }

        @Test
        void JobAccess_availabilityDistinguishesOpenClosedExpiredAndUnavailable() {
            UUID ownerId = UUID.randomUUID();
            owner(ownerId, true);
            JobPosting hiddenClosed = closed(ownerId);
            hiddenClosed.hide();

            assertThat(access.availability(published(ownerId), NOW)).isEqualTo(JobAvailability.OPEN);
            assertThat(access.availability(published(ownerId), LATER)).isEqualTo(JobAvailability.EXPIRED);
            assertThat(access.availability(closed(ownerId), NOW)).isEqualTo(JobAvailability.CLOSED);
            assertThat(access.availability(hiddenClosed, NOW)).isEqualTo(JobAvailability.UNAVAILABLE);
            assertThat(access.availability(published(UUID.randomUUID()), NOW)).isEqualTo(JobAvailability.UNAVAILABLE);
            // Possible defect: a draft that was never open is reported as EXPIRED.
            assertThat(access.availability(draft(ownerId), NOW)).isEqualTo(JobAvailability.EXPIRED);
        }

        @Test
        void JobAccess_availabilitiesResolvesEveryOwner() {
            UUID activeId = UUID.randomUUID();
            UUID suspendedId = UUID.randomUUID();
            JobPosting open = published(activeId);
            JobPosting suspended = published(suspendedId);
            JobPosting orphan = published(UUID.randomUUID());
            Set<UUID> ownerIds = List.of(open, suspended, orphan).stream()
                    .map(j -> j.getCompany().getRecruiterAccountId()).collect(Collectors.toSet());
            List<Account> found = List.of(account(activeId, true), account(suspendedId, false));
            when(accounts.findAllById(ownerIds)).thenReturn(found);

            assertThat(access.availabilities(List.of(open, suspended, orphan), NOW)).containsOnly(
                    Map.entry(open.getId(), JobAvailability.OPEN),
                    Map.entry(suspended.getId(), JobAvailability.UNAVAILABLE),
                    Map.entry(orphan.getId(), JobAvailability.UNAVAILABLE));
        }

        @Test
        void JobAccess_availabilitiesOfNothingIsEmpty() {
            assertThat(access.availabilities(List.of(), NOW)).isEmpty();
        }

        @Test
        void JobAccess_availabilitiesRejectsTheSameJobTwice() {
            JobPosting job = published(UUID.randomUUID());
            // Possible defect: a repeated posting fails instead of being merged.
            assertThatThrownBy(() -> access.availabilities(List.of(job, job), NOW))
                    .isInstanceOf(IllegalStateException.class);
        }
    }

    @Nested
    class JobDetailTests {

        @Test
        void JobDetail_fromCopiesTheJobAndComputesSalaryAndOpenness() {
            JobPosting job = published(UUID.randomUUID());
            UUID applicationId = UUID.randomUUID();
            JobDetail detail = JobDetail.from(job, NOW, true, applicationId);

            assertThat(detail).isEqualTo(new JobDetail(job.getId(), "Barista", "Acme", "Hanoi",
                    EmploymentType.PART_TIME, WorkArrangement.ON_SITE, "1.000 - 2.000 VND/gi\u1EDD", 1000L, 2000L,
                    PayPeriod.HOUR, LATER, NOW, List.of("Coffee"), "IT", "Make coffee", "Friendly", "Weekends",
                    List.of("SAT_MORNING"), JobStatus.PUBLISHED, Visibility.VISIBLE, true, applicationId, false));
        }

        @Test
        void JobDetail_fromReportsVerifiedCompanyAndInactiveOwner() {
            Company company = mock(Company.class);
            when(company.getName()).thenReturn("Verified Co");
            when(company.isVerified()).thenReturn(true);
            JobDetail detail = JobDetail.from(JobPosting.createDraft(company, NOW), NOW, false, null);

            assertThat(detail.companyName()).isEqualTo("Verified Co");
            assertThat(detail.companyVerified()).isTrue();
            assertThat(detail.acceptingApplications()).isFalse();
            assertThat(detail.salary()).isNull();
            assertThat(detail.myApplicationId()).isNull();
            assertThat(detail.skills()).isEmpty();
        }
    }

    @Nested
    class SalaryTextTests {

        @Test
        void SalaryText_isNullWithoutAnySalary() {
            assertThat(SalaryText.format(null, null, PayPeriod.HOUR)).isNull();
        }

        @Test
        void SalaryText_formatsOneSidedRanges() {
            assertThat(SalaryText.format(null, 5_000_000L, PayPeriod.MONTH))
                    .isEqualTo("\u0110\u1EBFn 5.000.000 VND/th\u00E1ng");
            assertThat(SalaryText.format(25_000L, null, PayPeriod.HOUR)).isEqualTo("T\u1EEB 25.000 VND/gi\u1EDD");
        }

        @Test
        void SalaryText_formatsEqualBoundsRangesZeroAndAMissingPeriod() {
            assertThat(SalaryText.format(1000L, 1000L, PayPeriod.MONTH)).isEqualTo("1.000 VND/th\u00E1ng");
            assertThat(SalaryText.format(0L, 999L, null)).isEqualTo("0 - 999 VND/th\u00E1ng");
        }
    }

    @Nested
    class WorkSlotTests {

        @Test
        void WorkSlot_parseReadsDayAndPeriodIgnoringOuterSpaces() {
            WorkSlot slot = WorkSlot.parse(" SAT_MORNING ");
            assertThat(slot).isEqualTo(new WorkSlot(WorkSlot.Day.SAT, WorkSlot.Period.MORNING));
            assertThat(slot.value()).isEqualTo("SAT_MORNING");
        }

        @Test
        void WorkSlot_parseRejectsMalformedValues() {
            for (String raw : Arrays.asList(null, "", "MON", "MON_", "MON_NIGHT", "XXX_MORNING", "mon_morning",
                    "MON_MORNING_X")) {
                assertThatThrownBy(() -> WorkSlot.parse(raw))
                        .isInstanceOf(BadRequestException.class).hasMessage("Unknown working slot: " + raw);
            }
        }

        @Test
        void WorkSlot_parseAllDropsBlanksAndDuplicatesAndSorts() {
            assertThat(WorkSlot.parseAll(Arrays.asList("TUE_MORNING", null, " ", "MON_EVENING", "MON_MORNING",
                    " TUE_MORNING")))
                    .extracting(WorkSlot::value).containsExactly("MON_MORNING", "MON_EVENING", "TUE_MORNING");
            assertThat(WorkSlot.parseAll(null)).isEmpty();
            assertThatThrownBy(() -> WorkSlot.parseAll(List.of("BAD"))).isInstanceOf(BadRequestException.class);
        }

        @Test
        void WorkSlot_compareToOrdersByDayThenPeriod() {
            WorkSlot monEvening = WorkSlot.parse("MON_EVENING");
            assertThat(monEvening).isLessThan(WorkSlot.parse("TUE_MORNING"))
                    .isGreaterThan(WorkSlot.parse("MON_AFTERNOON"))
                    .isEqualByComparingTo(WorkSlot.parse("MON_EVENING"));
        }
    }

    @Nested
    class JobSearchCriteriaTests {

        @Test
        void JobSearchCriteria_blankValuesMeanNoFilter() {
            JobSearchCriteria c = JobSearchCriteria.of(" ", "", null, null, " ", null, "");
            assertThat(c).isEqualTo(new JobSearchCriteria(null, null, null, null, null, List.of(), List.of()));
            assertThat(JobSearchCriteria.of(null, null, null, null, null, null, null)).isEqualTo(c);
        }

        @Test
        void JobSearchCriteria_parsesAndNormalisesEveryParameter() {
            JobSearchCriteria c = JobSearchCriteria.of(" java ", " Hanoi ", 0L, 0L, " hour ",
                    " Java, ,SQL,Java,java", "SAT_MORNING,MON_EVENING");
            assertThat(c.keyword()).isEqualTo("java");
            assertThat(c.city()).isEqualTo("Hanoi");
            assertThat(c.salaryMin()).isZero();
            assertThat(c.salaryMax()).isZero();
            assertThat(c.payPeriod()).isEqualTo(PayPeriod.HOUR);
            // Possible defect: duplicates are case-sensitive here, unlike the skills saved on a job.
            assertThat(c.skills()).containsExactly("Java", "SQL", "java");
            assertThat(c.slots()).extracting(WorkSlot::value).containsExactly("MON_EVENING", "SAT_MORNING");
        }

        @Test
        void JobSearchCriteria_rejectsBadSalaryBounds() {
            assertBadRequest(() -> JobSearchCriteria.of(null, null, -1L, null, null, null, null),
                    "salaryMin", "Must be 0 or more");
            assertBadRequest(() -> JobSearchCriteria.of(null, null, null, -1L, null, null, null),
                    "salaryMax", "Must be 0 or more");
            assertBadRequest(() -> JobSearchCriteria.of(null, null, 2L, 1L, null, null, null),
                    "salaryMin", "Must not exceed salaryMax");
        }

        @Test
        void JobSearchCriteria_rejectsUnknownPayPeriodAndSlot() {
            assertBadRequest(() -> JobSearchCriteria.of(null, null, null, null, "DAY", null, null),
                    "payPeriod", "Must be HOUR or MONTH");
            assertThatThrownBy(() -> JobSearchCriteria.of(null, null, null, null, null, null, "FOO"))
                    .isInstanceOf(BadRequestException.class);
        }
    }

    /** Fake criteria API: every call returns a mock labelled with the expression that built it. */
    private static final class Trace implements Answer<Object> {
        private final List<String> calls = new ArrayList<>();
        private final Map<Object, String> labels = new IdentityHashMap<>();

        <T> T named(Class<T> type, String label) {
            T created = mock(type, this);
            labels.put(created, label);
            return created;
        }

        @Override
        public Object answer(InvocationOnMock invocation) {
            String method = invocation.getMethod().getName();
            if (method.equals("toString")) {
                return "criteria mock";
            }
            String target = labels.get(invocation.getMock());
            String args = Arrays.stream(invocation.getArguments())
                    .map(a -> labels.containsKey(a) ? labels.get(a) : String.valueOf(a))
                    .collect(Collectors.joining(","));
            String label = ("cb".equals(target) ? "" : target + ".") + method + "(" + args + ")";
            calls.add(label);
            Class<?> type = invocation.getMethod().getReturnType();
            return type.isInterface() ? named(type, label) : null;
        }
    }

    @Nested
    class JobSpecificationsTests {

        private static final String SUB = "query.subquery(class java.lang.Integer)";
        /** where() is chained on the result of select(), so its label includes the select call. */
        private static final String SELECTED = SUB + ".select(literal(1))";

        private final Trace trace = new Trace();

        /** Start of the call that lower-cases a column and strips its Vietnamese marks. */
        private static String folded(String column) {
            return "function(translate,class java.lang.String,lower(" + column + "),";
        }

        @SuppressWarnings("unchecked")
        private Predicate run(JobSearchCriteria criteria) {
            Root<JobPosting> root = trace.named(Root.class, "root");
            CriteriaQuery<?> query = trace.named(CriteriaQuery.class, "query");
            CriteriaBuilder cb = trace.named(CriteriaBuilder.class, "cb");
            return JobSpecifications.openMatching(criteria, NOW).toPredicate(root, query, cb);
        }

        @Test
        void JobSpecifications_withoutFiltersOnlyMatchesOpenJobs() {
            Predicate result = run(JobSearchCriteria.of(null, null, null, null, "HOUR", null, null));

            assertThat(trace.labels.get(result)).isEqualTo("and(and(equal(root.get(status),PUBLISHED),"
                    + "equal(root.get(visibility),VISIBLE),greaterThan(root.get(deadline)," + NOW + "),"
                    + "exists(" + SUB + ")))");
            String account = SUB + ".from(class com.partuni.auth.Account)";
            assertThat(trace.calls).contains(SELECTED + ".where(equal(" + account + ".get(id),"
                    + "root.get(company).get(recruiterAccountId)),equal(" + account + ".get(state),ACTIVE))");
            assertThat(trace.calls).noneMatch(call -> call.contains("payPeriod") || call.contains("slots"));
        }

        @Test
        void JobSpecifications_keywordIsMatchedLiterallyInTitleCompanyAndDescription() {
            run(JobSearchCriteria.of("50%_A\\", null, null, null, null, null, null));

            String tail = ",%50\\%\\_a\\\\%,\\)";
            for (String column : new String[]{"root.get(title)", "root.join(company).get(name)",
                    "root.get(description)"}) {
                assertThat(trace.calls).anyMatch(call -> call.startsWith("like(" + folded(column))
                        && call.endsWith(tail));
            }
        }

        @Test
        void JobSpecifications_cityAndEachSkillAreComparedIgnoringCase() {
            run(JobSearchCriteria.of(null, "Ha Noi", null, null, null, "Java,SQL", null));

            String skill = SELECTED + ".where(equal(lower(" + SUB + ".correlate(root).join(skills)),";
            assertThat(trace.calls).contains(skill + "java))", skill + "sql))");
            assertThat(trace.calls).anyMatch(call -> call.startsWith("equal(" + folded("root.get(city)"))
                    && call.endsWith(",ha noi)"));
        }

        @Test
        void JobSpecifications_bothSalaryBoundsRequireAnOverlapAndDefaultToMonthly() {
            run(JobSearchCriteria.of(null, null, 100L, 200L, null, null, null));

            assertThat(trace.calls).contains(
                    "equal(root.get(payPeriod),MONTH)",
                    "or(isNotNull(root.get(salaryMin)),isNotNull(root.get(salaryMax)))",
                    "greaterThanOrEqualTo(coalesce(root.get(salaryMax),root.get(salaryMin)),100)",
                    "lessThanOrEqualTo(coalesce(root.get(salaryMin),root.get(salaryMax)),200)");
        }

        @Test
        void JobSpecifications_aSingleSalaryBoundAddsOnlyThatComparisonForTheAskedPeriod() {
            run(JobSearchCriteria.of(null, null, null, 200L, "HOUR", null, null));

            assertThat(trace.calls).contains("equal(root.get(payPeriod),HOUR)",
                    "lessThanOrEqualTo(coalesce(root.get(salaryMin),root.get(salaryMax)),200)");
            assertThat(trace.calls).noneMatch(call -> call.startsWith("greaterThanOrEqualTo"));
        }

        @Test
        void JobSpecifications_slotFilterRequiresSlotsAndNoneOutsideTheSelection() {
            Predicate result = run(JobSearchCriteria.of(null, null, null, null, null, null,
                    "SAT_EVENING,MON_MORNING"));

            assertThat(trace.calls).contains(SELECTED + ".where(not(" + SUB
                    + ".correlate(root).join(slots).in([MON_MORNING, SAT_EVENING])))");
            assertThat(trace.labels.get(result)).endsWith("exists(" + SUB + "),not(exists(" + SUB + ")))");
        }
    }

    @Nested
    class ValueTypeTests {

        @Test
        void EmploymentType_hasTheThreeTypes() {
            assertThat(EmploymentType.values()).extracting(Enum::name)
                    .containsExactly("PART_TIME", "INTERNSHIP", "FULL_TIME");
            assertThatThrownBy(() -> EmploymentType.valueOf("OTHER")).isInstanceOf(IllegalArgumentException.class);
        }

        @Test
        void JobStatus_hasTheThreeStates() {
            assertThat(JobStatus.values()).extracting(Enum::name).containsExactly("DRAFT", "PUBLISHED", "CLOSED");
        }

        @Test
        void JobAvailability_hasTheFourOutcomes() {
            assertThat(JobAvailability.values()).extracting(Enum::name)
                    .containsExactly("OPEN", "CLOSED", "EXPIRED", "UNAVAILABLE");
        }

        @Test
        void PayPeriod_isHourOrMonth() {
            assertThat(PayPeriod.values()).extracting(Enum::name).containsExactly("HOUR", "MONTH");
        }

        @Test
        void Visibility_isVisibleOrHidden() {
            assertThat(Visibility.values()).extracting(Enum::name).containsExactly("VISIBLE", "HIDDEN");
        }

        @Test
        void WorkArrangement_hasTheThreeArrangements() {
            assertThat(WorkArrangement.values()).extracting(Enum::name)
                    .containsExactly("ON_SITE", "REMOTE", "HYBRID");
        }

        @Test
        void JobInput_declaresItsSizeAndSalaryLimits() throws Exception {
            assertThat(JobInput.class.getDeclaredField("title").getAnnotation(Size.class).max()).isEqualTo(200);
            assertThat(JobInput.class.getDeclaredField("city").getAnnotation(Size.class).max()).isEqualTo(100);
            assertThat(JobInput.class.getDeclaredField("schedule").getAnnotation(Size.class).max()).isEqualTo(500);
            assertThat(JobInput.class.getDeclaredField("skills").getAnnotation(Size.class).max()).isEqualTo(30);
            assertThat(JobInput.class.getDeclaredField("slots").getAnnotation(Size.class).max()).isEqualTo(21);
            AnnotatedParameterizedType skills = (AnnotatedParameterizedType) JobInput.class
                    .getDeclaredField("skills").getAnnotatedType();
            assertThat(skills.getAnnotatedActualTypeArguments()[0].getAnnotation(Size.class).max()).isEqualTo(100);
            assertThat(JobInput.class.getDeclaredField("salaryMin").getAnnotation(PositiveOrZero.class)).isNotNull();
            assertThat(JobInput.class.getDeclaredField("salaryMax").getAnnotation(PositiveOrZero.class)).isNotNull();
        }
    }

    @Nested
    class InterfaceTests {

        @Test
        void JobApplications_declaresAnOptionalLookupAndACountMap() throws Exception {
            assertThat(JobApplications.class.getMethod("findApplicationId", UUID.class, UUID.class).getReturnType())
                    .isEqualTo(Optional.class);
            assertThat(JobApplications.class.getMethod("countByJob", java.util.Collection.class).getReturnType())
                    .isEqualTo(Map.class);
        }

        @Test
        void JobModerations_declaresAHideReasonMap() throws Exception {
            assertThat(JobModerations.class.getMethod("hideReasons", java.util.Collection.class).getReturnType())
                    .isEqualTo(Map.class);
        }

        @Test
        void JobRepository_ownedJobQueriesFilterByRecruiterNewestFirst() throws Exception {
            assertThat(JobRepository.class.getMethod("findOwnedBy", UUID.class).getAnnotation(Query.class).value())
                    .isEqualTo("select j from JobPosting j where j.company.recruiterAccountId = :recruiterId "
                            + "order by j.createdAt desc");
            assertThat(JobRepository.class.getMethod("findOwnedBy", UUID.class, JobStatus.class)
                    .getAnnotation(Query.class).value())
                    .isEqualTo("select j from JobPosting j where j.company.recruiterAccountId = :recruiterId "
                            + "and j.status = :status order by j.createdAt desc");
        }
    }
}
