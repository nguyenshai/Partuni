package com.partuni.admin;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.AccountState;
import com.partuni.auth.Role;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.security.CurrentUser;
import com.partuni.company.Company;
import com.partuni.company.VerificationDecision;
import com.partuni.company.VerificationDetail;
import com.partuni.company.VerificationService;
import com.partuni.company.VerificationStatus;
import com.partuni.company.VerificationSummary;
import com.partuni.job.domain.JobPosting;
import com.partuni.job.domain.JobRepository;
import com.partuni.job.domain.JobStatus;
import com.partuni.job.domain.PayPeriod;
import com.partuni.job.domain.Visibility;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.RowMapper;

import java.lang.reflect.ParameterizedType;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Function;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.RETURNS_DEFAULTS;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the administrator feature: users, job moderation and company verification. */
class AdminGeneratedTest {

    private static final Instant NOW = Instant.parse("2026-03-01T10:00:00Z");
    private static final Instant EARLIER = Instant.parse("2026-02-01T08:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final UUID ADMIN_ID = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    private static final UUID JOB_ID = UUID.fromString("00000000-0000-0000-0000-00000000000b");

    private record Call(String sql, Object mapper, List<Object> args) {
    }

    private static JdbcTemplate jdbcReturning(List<Call> calls, Function<String, List<?>> rows) {
        return mock(JdbcTemplate.class, invocation -> {
            if (!invocation.getMethod().getName().equals("query")) {
                return RETURNS_DEFAULTS.answer(invocation);
            }
            Object[] all = invocation.getArguments();
            String sql = (String) all[0];
            calls.add(new Call(sql, all[1], Arrays.asList(Arrays.copyOfRange(all, 2, all.length))));
            return rows.apply(sql);
        });
    }

    private static Object mapRow(Call call, ResultSet rs) throws SQLException {
        return ((RowMapper<?>) call.mapper()).mapRow(rs, 0);
    }

    @Nested
    class AccountStateChangeTests {
        @Test
        void AccountStateChange_constructorKeepsEveryValueAndGeneratesAnId() {
            UUID accountId = UUID.randomUUID();

            AccountStateChange change = new AccountStateChange(accountId, ADMIN_ID, AccountState.ACTIVE,
                    AccountState.SUSPENDED, "spam", NOW);

            assertThat(change)
                    .extracting("accountId", "adminAccountId", "stateFrom", "stateTo", "reason", "changedAt")
                    .containsExactly(accountId, ADMIN_ID, AccountState.ACTIVE, AccountState.SUSPENDED, "spam", NOW);
            assertThat(change).extracting("id").isNotNull();
        }

        @Test
        void AccountStateChange_eachRowGetsItsOwnId() {
            AccountStateChange first = new AccountStateChange(JOB_ID, ADMIN_ID, AccountState.ACTIVE,
                    AccountState.SUSPENDED, "a", NOW);
            AccountStateChange second = new AccountStateChange(JOB_ID, ADMIN_ID, AccountState.ACTIVE,
                    AccountState.SUSPENDED, "a", NOW);

            assertThat(first).extracting("id").isNotEqualTo(
                    org.springframework.test.util.ReflectionTestUtils.getField(second, "id"));
        }

        @Test
        void AccountStateChange_jpaConstructorLeavesFieldsEmpty() {
            assertThat(new AccountStateChange())
                    .extracting("id", "accountId", "reason", "changedAt")
                    .containsOnlyNulls();
        }
    }

    @Nested
    class JobModerationTests {
        @Test
        void JobModeration_constructorKeepsEveryValueAndGeneratesAnId() {
            JobModeration row = new JobModeration(JOB_ID, ADMIN_ID, JobModeration.Action.HIDE, "fraud", NOW);

            assertThat(row).extracting("jobId", "adminAccountId", "action", "reason", "changedAt")
                    .containsExactly(JOB_ID, ADMIN_ID, JobModeration.Action.HIDE, "fraud", NOW);
            assertThat(row).extracting("id").isNotNull();
        }

        @Test
        void JobModeration_jpaConstructorLeavesFieldsEmpty() {
            assertThat(new JobModeration()).extracting("id", "jobId", "action", "reason").containsOnlyNulls();
        }

        @Test
        void JobModeration_actionsAreHideAndRestoreOnly() {
            assertThat(JobModeration.Action.values())
                    .containsExactly(JobModeration.Action.HIDE, JobModeration.Action.RESTORE);
            assertThatThrownBy(() -> JobModeration.Action.valueOf("DELETE"))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Nested
    class RepositoryTests {
        @Test
        void AccountStateChangeRepository_isAJpaRepositoryOfAccountStateChangeByUuid() {
            ParameterizedType type =
                    (ParameterizedType) AccountStateChangeRepository.class.getGenericInterfaces()[0];

            assertThat(type.getRawType()).isEqualTo(JpaRepository.class);
            assertThat(type.getActualTypeArguments()).containsExactly(AccountStateChange.class, UUID.class);
        }

        @Test
        void JobModerationRepository_isAJpaRepositoryOfJobModerationByUuid() {
            ParameterizedType type = (ParameterizedType) JobModerationRepository.class.getGenericInterfaces()[0];

            assertThat(type.getRawType()).isEqualTo(JpaRepository.class);
            assertThat(type.getActualTypeArguments()).containsExactly(JobModeration.class, UUID.class);
        }
    }

    @Nested
    class RecordTests {
        @Test
        void HideJobRequest_keepsItsValuesIncludingNulls() {
            HideJobRequest request = new HideJobRequest(HideJobRequest.Category.FRAUD, "note", 3L);

            assertThat(request.category()).isEqualTo(HideJobRequest.Category.FRAUD);
            assertThat(request.note()).isEqualTo("note");
            assertThat(request.version()).isEqualTo(3L);
            assertThat(new HideJobRequest(null, null, null).version()).isNull();
        }

        @Test
        void HideJobRequest_everyCategoryHasItsLabel() {
            assertThat(HideJobRequest.Category.values()).extracting(HideJobRequest.Category::label)
                    .containsExactly("Misleading content", "Prohibited content", "Suspected fraud");
        }

        @Test
        void RestoreJobRequest_keepsItsValues() {
            RestoreJobRequest request = new RestoreJobRequest("fixed", 0L);

            assertThat(request.reason()).isEqualTo("fixed");
            assertThat(request.version()).isZero();
        }

        @Test
        void StateChangeRequest_reasonIsOptional() {
            assertThat(new StateChangeRequest("why").reason()).isEqualTo("why");
            assertThat(new StateChangeRequest(null).reason()).isNull();
        }

        @Test
        void AdminJobSummary_equalValuesMakeEqualRows() {
            AdminJobSummary row = new AdminJobSummary(JOB_ID, "Dev", "Acme", "Hue", JobStatus.CLOSED,
                    Visibility.HIDDEN, null, null);

            assertThat(row).isEqualTo(new AdminJobSummary(JOB_ID, "Dev", "Acme", "Hue", JobStatus.CLOSED,
                    Visibility.HIDDEN, null, null));
            assertThat(row.postedAt()).isNull();
        }

        @Test
        void AdminJobDetail_keepsVersionAndHistory() {
            AdminJobDetail.HistoryEntry entry = new AdminJobDetail.HistoryEntry(JobModeration.Action.HIDE, "r",
                    "admin@example.com", NOW);
            AdminJobDetail detail = new AdminJobDetail(JOB_ID, "Dev", "Acme", "Hue", "d", "r", "s", null,
                    JobStatus.PUBLISHED, Visibility.HIDDEN, EARLIER, NOW, 7L, List.of(entry));

            assertThat(detail.version()).isEqualTo(7L);
            assertThat(detail.salary()).isNull();
            assertThat(detail.history()).containsExactly(entry);
        }

        @Test
        void UserSummary_displayNameMayBeNull() {
            UserSummary row = new UserSummary(ADMIN_ID, "a@example.com", Role.ADMINISTRATOR, AccountState.ACTIVE,
                    null, NOW);

            assertThat(row.displayName()).isNull();
            assertThat(row.role()).isEqualTo(Role.ADMINISTRATOR);
        }

        @Test
        void UserDetail_keepsItsStateHistory() {
            UserDetail.StateChangeEntry entry = new UserDetail.StateChangeEntry(AccountState.ACTIVE,
                    AccountState.SUSPENDED, "r", "admin@example.com", NOW);
            UserDetail detail = new UserDetail(JOB_ID, "s@example.com", Role.STUDENT, AccountState.SUSPENDED,
                    "Sam", EARLIER, List.of(entry));

            assertThat(detail.stateHistory()).containsExactly(entry);
            assertThat(detail.state()).isEqualTo(AccountState.SUSPENDED);
        }
    }

    @Nested
    class AdminJobControllerTests {
        private final AdminJobService service = mock(AdminJobService.class);
        private final AdminJobController controller = new AdminJobController(service);
        private final CurrentUser admin = new CurrentUser(ADMIN_ID, Role.ADMINISTRATOR);
        private final AdminJobDetail detail = new AdminJobDetail(JOB_ID, "Dev", "Acme", "Hue", null, null, null,
                null, JobStatus.PUBLISHED, Visibility.VISIBLE, null, null, 1L, List.of());

        @Test
        void AdminJobController_listPassesTheFiltersThrough() {
            AdminJobSummary row = new AdminJobSummary(JOB_ID, "Dev", "Acme", "Hue", JobStatus.PUBLISHED,
                    Visibility.VISIBLE, NOW, NOW);
            when(service.list("dev", Visibility.VISIBLE)).thenReturn(List.of(row));

            assertThat(controller.list("dev", Visibility.VISIBLE)).containsExactly(row);
        }

        @Test
        void AdminJobController_getReturnsTheServiceDetail() {
            when(service.get(JOB_ID)).thenReturn(detail);

            assertThat(controller.get(JOB_ID)).isSameAs(detail);
        }

        @Test
        void AdminJobController_getPropagatesNotFound() {
            when(service.get(JOB_ID)).thenThrow(new NotFoundException("Job not found"));

            assertThatThrownBy(() -> controller.get(JOB_ID)).isInstanceOf(NotFoundException.class);
        }

        @Test
        void AdminJobController_hideUsesTheCallersAccountId() {
            HideJobRequest request = new HideJobRequest(HideJobRequest.Category.FRAUD, null, 1L);
            when(service.hide(ADMIN_ID, JOB_ID, request)).thenReturn(detail);

            assertThat(controller.hide(admin, JOB_ID, request)).isSameAs(detail);
        }

        @Test
        void AdminJobController_restoreUsesTheCallersAccountId() {
            RestoreJobRequest request = new RestoreJobRequest("ok", 1L);
            when(service.restore(ADMIN_ID, JOB_ID, request)).thenReturn(detail);

            assertThat(controller.restore(admin, JOB_ID, request)).isSameAs(detail);
        }
    }

    @Nested
    class AdminJobServiceTests {
        private final JobRepository jobs = mock(JobRepository.class);
        private final JobModerationRepository moderations = mock(JobModerationRepository.class);
        private final List<Call> calls = new ArrayList<>();
        private final JdbcTemplate jdbc = jdbcReturning(calls, sql -> List.of());
        private final AdminJobService service = new AdminJobService(jobs, moderations, jdbc, CLOCK);

        private JobPosting job(JobStatus status, Visibility visibility, Long version) {
            Company company = mock(Company.class);
            when(company.getName()).thenReturn("Acme");
            JobPosting job = mock(JobPosting.class);
            AtomicReference<Visibility> current = new AtomicReference<>(visibility);
            when(job.getId()).thenReturn(JOB_ID);
            when(job.getCompany()).thenReturn(company);
            when(job.getTitle()).thenReturn("Dev");
            when(job.getCity()).thenReturn("Hue");
            when(job.getDescription()).thenReturn("desc");
            when(job.getRequirements()).thenReturn("reqs");
            when(job.getSchedule()).thenReturn("evenings");
            when(job.getSalaryMin()).thenReturn(1_000_000L);
            when(job.getSalaryMax()).thenReturn(2_000_000L);
            when(job.getPayPeriod()).thenReturn(PayPeriod.MONTH);
            when(job.getStatus()).thenReturn(status);
            when(job.getVisibility()).thenAnswer(i -> current.get());
            when(job.getPublishedAt()).thenReturn(EARLIER);
            when(job.getDeadline()).thenReturn(NOW);
            when(job.getVersion()).thenReturn(version);
            doAnswer(i -> {
                current.set(Visibility.HIDDEN);
                return null;
            }).when(job).hide();
            doAnswer(i -> {
                current.set(Visibility.VISIBLE);
                return null;
            }).when(job).restore();
            when(jobs.findById(JOB_ID)).thenReturn(Optional.of(job));
            return job;
        }

        private JobModeration savedRow() {
            ArgumentCaptor<JobModeration> row = ArgumentCaptor.forClass(JobModeration.class);
            verify(moderations).saveAndFlush(row.capture());
            return row.getValue();
        }

        @Test
        void AdminJobService_listWithoutFiltersExcludesDraftsAndOrdersNewestFirst() {
            assertThat(service.list(null, null)).isEmpty();

            assertThat(calls).hasSize(1);
            assertThat(calls.get(0).sql()).contains("publication_state <> 'DRAFT'")
                    .endsWith("order by j.published_at desc nulls last, j.job_id")
                    .doesNotContain("like ?", "j.visibility = ?");
            assertThat(calls.get(0).args()).isEmpty();
        }

        @Test
        void AdminJobService_listIgnoresABlankKeyword() {
            service.list("   ", null);

            assertThat(calls.get(0).sql()).doesNotContain("like ?");
            assertThat(calls.get(0).args()).isEmpty();
        }

        @Test
        void AdminJobService_listTrimsLowercasesAndEscapesTheKeyword() {
            service.list("  A%b_C\\d ", Visibility.HIDDEN);

            String like = "%a\\%b\\_c\\\\d%";
            assertThat(calls.get(0).sql()).contains("lower(c.name) like ?", "and j.visibility = ?");
            assertThat(calls.get(0).args()).containsExactly(like, like, "HIDDEN");
        }

        @Test
        void AdminJobService_listRowMapperReadsEveryColumn() throws Exception {
            service.list(null, null);
            ResultSet rs = mock(ResultSet.class);
            when(rs.getObject("job_id", UUID.class)).thenReturn(JOB_ID);
            when(rs.getString("title")).thenReturn("Dev");
            when(rs.getString("company_name")).thenReturn("Acme");
            when(rs.getString("city")).thenReturn("Hue");
            when(rs.getString("publication_state")).thenReturn("PUBLISHED");
            when(rs.getString("visibility")).thenReturn("VISIBLE");
            when(rs.getTimestamp("published_at")).thenReturn(Timestamp.from(EARLIER));
            when(rs.getTimestamp("deadline_at")).thenReturn(Timestamp.from(NOW));

            assertThat(mapRow(calls.get(0), rs)).isEqualTo(new AdminJobSummary(JOB_ID, "Dev", "Acme", "Hue",
                    JobStatus.PUBLISHED, Visibility.VISIBLE, EARLIER, NOW));
        }

        @Test
        void AdminJobService_listRowMapperAcceptsMissingDates() throws Exception {
            service.list(null, null);
            ResultSet rs = mock(ResultSet.class);
            when(rs.getString("publication_state")).thenReturn("CLOSED");
            when(rs.getString("visibility")).thenReturn("HIDDEN");

            AdminJobSummary row = (AdminJobSummary) mapRow(calls.get(0), rs);

            assertThat(row.postedAt()).isNull();
            assertThat(row.deadline()).isNull();
        }

        @Test
        void AdminJobService_getBuildsTheDetailWithFormattedSalary() {
            job(JobStatus.PUBLISHED, Visibility.VISIBLE, 4L);

            AdminJobDetail detail = service.get(JOB_ID);

            assertThat(detail).isEqualTo(new AdminJobDetail(JOB_ID, "Dev", "Acme", "Hue", "desc", "reqs",
                    "evenings", "1.000.000 - 2.000.000 VND/th\u00e1ng", JobStatus.PUBLISHED, Visibility.VISIBLE,
                    EARLIER, NOW, 4L, List.of()));
            assertThat(calls.get(0).args()).containsExactly(JOB_ID);
        }

        @Test
        void AdminJobService_getHistoryRowMapperReadsEveryColumn() throws Exception {
            job(JobStatus.CLOSED, Visibility.HIDDEN, 1L);
            service.get(JOB_ID);
            ResultSet rs = mock(ResultSet.class);
            when(rs.getString("action")).thenReturn("RESTORE");
            when(rs.getString("reason")).thenReturn("fixed");
            when(rs.getString("admin_email")).thenReturn("admin@example.com");
            when(rs.getTimestamp("changed_at")).thenReturn(Timestamp.from(NOW));

            assertThat(mapRow(calls.get(0), rs)).isEqualTo(new AdminJobDetail.HistoryEntry(
                    JobModeration.Action.RESTORE, "fixed", "admin@example.com", NOW));
        }

        @Test
        void AdminJobService_getThrowsNotFoundForAnUnknownJob() {
            when(jobs.findById(JOB_ID)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.get(JOB_ID)).isInstanceOf(NotFoundException.class)
                    .hasMessage("Job not found");
        }

        @Test
        void AdminJobService_getHidesDraftsAsNotFound() {
            job(JobStatus.DRAFT, Visibility.VISIBLE, 1L);

            assertThatThrownBy(() -> service.get(JOB_ID)).isInstanceOf(NotFoundException.class);
            assertThat(calls).isEmpty();
        }

        @Test
        void AdminJobService_getFailsOnAJobWithoutAVersion() {
            job(JobStatus.PUBLISHED, Visibility.VISIBLE, null);

            // Possible defect: the null version is unboxed into the record's long. Saved jobs always have one.
            assertThatThrownBy(() -> service.get(JOB_ID)).isInstanceOf(NullPointerException.class);
        }

        @Test
        void AdminJobService_hideSavesTheJobThenTheAuditRow() {
            JobPosting job = job(JobStatus.PUBLISHED, Visibility.VISIBLE, 2L);

            AdminJobDetail detail = service.hide(ADMIN_ID, JOB_ID,
                    new HideJobRequest(HideJobRequest.Category.FRAUD, "  asks for money  ", 2L));

            assertThat(detail.visibility()).isEqualTo(Visibility.HIDDEN);
            InOrder order = inOrder(job, jobs, moderations);
            order.verify(job).hide();
            order.verify(jobs).saveAndFlush(job);
            order.verify(moderations).saveAndFlush(any(JobModeration.class));
            assertThat(savedRow()).extracting("jobId", "adminAccountId", "action", "reason", "changedAt")
                    .containsExactly(JOB_ID, ADMIN_ID, JobModeration.Action.HIDE,
                            "Suspected fraud: asks for money", NOW);
        }

        @Test
        void AdminJobService_hideWithoutANoteSavesOnlyTheCategoryLabel() {
            job(JobStatus.CLOSED, Visibility.VISIBLE, 0L);

            service.hide(ADMIN_ID, JOB_ID, new HideJobRequest(HideJobRequest.Category.MISLEADING, null, 0L));

            assertThat(savedRow()).extracting("reason").isEqualTo("Misleading content");
        }

        @Test
        void AdminJobService_hideAcceptsANoteOf500CharactersAfterTrimming() {
            job(JobStatus.PUBLISHED, Visibility.VISIBLE, 1L);
            String note = "x".repeat(500);

            service.hide(ADMIN_ID, JOB_ID,
                    new HideJobRequest(HideJobRequest.Category.PROHIBITED, " " + note + " ", 1L));

            assertThat(savedRow()).extracting("reason").isEqualTo("Prohibited content: " + note);
        }

        @Test
        void AdminJobService_hideRejectsANoteOf501Characters() {
            job(JobStatus.PUBLISHED, Visibility.VISIBLE, 1L);
            HideJobRequest request = new HideJobRequest(HideJobRequest.Category.FRAUD, "x".repeat(501), 1L);

            assertThatThrownBy(() -> service.hide(ADMIN_ID, JOB_ID, request))
                    .isInstanceOfSatisfying(BadRequestException.class, e -> assertThat(e.getFields())
                            .containsOnlyKeys("note"));
            verifyNoInteractions(moderations);
        }

        @Test
        void AdminJobService_hideNamesEveryMissingField() {
            job(JobStatus.PUBLISHED, Visibility.HIDDEN, 1L);

            // The 400 wins over the 409 "already hidden".
            assertThatThrownBy(() -> service.hide(ADMIN_ID, JOB_ID, new HideJobRequest(null, null, null)))
                    .isInstanceOfSatisfying(BadRequestException.class, e -> assertThat(e.getFields())
                            .containsOnlyKeys("category", "version"))
                    .hasMessage("Invalid data: category, version");
        }

        @Test
        void AdminJobService_hideRejectsAStaleVersion() {
            JobPosting job = job(JobStatus.PUBLISHED, Visibility.VISIBLE, 3L);
            HideJobRequest request = new HideJobRequest(HideJobRequest.Category.FRAUD, null, 2L);

            assertThatThrownBy(() -> service.hide(ADMIN_ID, JOB_ID, request))
                    .isInstanceOf(ConflictException.class).hasMessageContaining("changed since you opened it");
            verify(job, never()).hide();
            verifyNoInteractions(moderations);
        }

        @Test
        void AdminJobService_hideTreatsAMissingJobVersionAsStale() {
            job(JobStatus.PUBLISHED, Visibility.VISIBLE, null);
            HideJobRequest request = new HideJobRequest(HideJobRequest.Category.FRAUD, null, 0L);

            assertThatThrownBy(() -> service.hide(ADMIN_ID, JOB_ID, request))
                    .isInstanceOf(ConflictException.class);
        }

        @Test
        void AdminJobService_hideRejectsAnAlreadyHiddenJob() {
            job(JobStatus.PUBLISHED, Visibility.HIDDEN, 1L);
            HideJobRequest request = new HideJobRequest(HideJobRequest.Category.FRAUD, null, 1L);

            assertThatThrownBy(() -> service.hide(ADMIN_ID, JOB_ID, request))
                    .isInstanceOf(ConflictException.class).hasMessage("This job is already hidden");
            verifyNoInteractions(moderations);
        }

        @Test
        void AdminJobService_hideChecksNotFoundBeforeTheBody() {
            job(JobStatus.DRAFT, Visibility.VISIBLE, 1L);

            assertThatThrownBy(() -> service.hide(ADMIN_ID, JOB_ID, new HideJobRequest(null, null, null)))
                    .isInstanceOf(NotFoundException.class);
        }

        @Test
        void AdminJobService_hideDoesNotWriteTheAuditRowWhenSavingTheJobFails() {
            JobPosting job = job(JobStatus.PUBLISHED, Visibility.VISIBLE, 1L);
            IllegalStateException failure = new IllegalStateException("lock");
            when(jobs.saveAndFlush(job)).thenThrow(failure);
            HideJobRequest request = new HideJobRequest(HideJobRequest.Category.FRAUD, null, 1L);

            assertThatThrownBy(() -> service.hide(ADMIN_ID, JOB_ID, request)).isSameAs(failure);
            verifyNoInteractions(moderations);
        }

        @Test
        void AdminJobService_restoreMakesTheJobVisibleAndSavesTheTrimmedReason() {
            JobPosting job = job(JobStatus.PUBLISHED, Visibility.HIDDEN, 5L);

            AdminJobDetail detail = service.restore(ADMIN_ID, JOB_ID, new RestoreJobRequest("  fixed ", 5L));

            assertThat(detail.visibility()).isEqualTo(Visibility.VISIBLE);
            verify(jobs).saveAndFlush(job);
            assertThat(savedRow()).extracting("action", "reason", "changedAt")
                    .containsExactly(JobModeration.Action.RESTORE, "fixed", NOW);
        }

        @Test
        void AdminJobService_restoreAcceptsAReasonOf500Characters() {
            job(JobStatus.PUBLISHED, Visibility.HIDDEN, 1L);

            service.restore(ADMIN_ID, JOB_ID, new RestoreJobRequest("y".repeat(500), 1L));

            assertThat(savedRow()).extracting("reason").isEqualTo("y".repeat(500));
        }

        @Test
        void AdminJobService_restoreRejectsAReasonOf501Characters() {
            job(JobStatus.PUBLISHED, Visibility.HIDDEN, 1L);
            RestoreJobRequest request = new RestoreJobRequest("y".repeat(501), 1L);

            assertThatThrownBy(() -> service.restore(ADMIN_ID, JOB_ID, request))
                    .isInstanceOfSatisfying(BadRequestException.class, e -> assertThat(e.getFields())
                            .containsOnlyKeys("reason"));
        }

        @Test
        void AdminJobService_restoreRequiresAReasonAndAVersion() {
            job(JobStatus.PUBLISHED, Visibility.HIDDEN, 1L);

            for (String reason : new String[]{null, "   "}) {
                assertThatThrownBy(() -> service.restore(ADMIN_ID, JOB_ID, new RestoreJobRequest(reason, null)))
                        .isInstanceOfSatisfying(BadRequestException.class, e -> assertThat(e.getFields())
                                .containsOnlyKeys("reason", "version"));
            }
        }

        @Test
        void AdminJobService_restoreRejectsAStaleVersion() {
            job(JobStatus.PUBLISHED, Visibility.HIDDEN, 2L);

            assertThatThrownBy(() -> service.restore(ADMIN_ID, JOB_ID, new RestoreJobRequest("ok", 1L)))
                    .isInstanceOf(ConflictException.class);
            verifyNoInteractions(moderations);
        }

        @Test
        void AdminJobService_restoreRejectsAnAlreadyVisibleJob() {
            job(JobStatus.PUBLISHED, Visibility.VISIBLE, 1L);

            assertThatThrownBy(() -> service.restore(ADMIN_ID, JOB_ID, new RestoreJobRequest("ok", 1L)))
                    .isInstanceOf(ConflictException.class).hasMessage("This job is already visible");
        }

        @Test
        void AdminJobService_restoreThrowsNotFoundForAnUnknownJob() {
            when(jobs.findById(JOB_ID)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.restore(ADMIN_ID, JOB_ID, new RestoreJobRequest("ok", 1L)))
                    .isInstanceOf(NotFoundException.class);
        }
    }

    @Nested
    class AdminUserControllerTests {
        private final AdminUserService service = mock(AdminUserService.class);
        private final AdminUserController controller = new AdminUserController(service);
        private final CurrentUser admin = new CurrentUser(ADMIN_ID, Role.ADMINISTRATOR);
        private final UUID userId = UUID.randomUUID();
        private final UserDetail detail = new UserDetail(userId, "s@example.com", Role.STUDENT,
                AccountState.ACTIVE, "Sam", NOW, List.of());

        @Test
        void AdminUserController_listPassesTheFiltersThrough() {
            UserSummary row = new UserSummary(userId, "s@example.com", Role.STUDENT, AccountState.ACTIVE, "Sam", NOW);
            when(service.list("sam", Role.STUDENT, AccountState.ACTIVE)).thenReturn(List.of(row));

            assertThat(controller.list("sam", Role.STUDENT, AccountState.ACTIVE)).containsExactly(row);
        }

        @Test
        void AdminUserController_getReturnsTheServiceDetail() {
            when(service.get(userId)).thenReturn(detail);

            assertThat(controller.get(userId)).isSameAs(detail);
        }

        @Test
        void AdminUserController_suspendPassesTheReason() {
            when(service.suspend(ADMIN_ID, userId, "spam")).thenReturn(detail);

            assertThat(controller.suspend(admin, userId, new StateChangeRequest("spam"))).isSameAs(detail);
        }

        @Test
        void AdminUserController_suspendWithoutABodyPassesANullReason() {
            when(service.suspend(ADMIN_ID, userId, null)).thenReturn(detail);

            assertThat(controller.suspend(admin, userId, null)).isSameAs(detail);
        }

        @Test
        void AdminUserController_reactivatePassesTheReason() {
            when(service.reactivate(ADMIN_ID, userId, "appeal")).thenReturn(detail);

            assertThat(controller.reactivate(admin, userId, new StateChangeRequest("appeal"))).isSameAs(detail);
        }

        @Test
        void AdminUserController_reactivateWithoutABodyPassesANullReason() {
            when(service.reactivate(ADMIN_ID, userId, null)).thenReturn(detail);

            assertThat(controller.reactivate(admin, userId, null)).isSameAs(detail);
        }
    }

    @Nested
    class AdminUserServiceTests {
        private final AccountRepository accounts = mock(AccountRepository.class);
        private final AccountStateChangeRepository changes = mock(AccountStateChangeRepository.class);
        private final Account account = Account.register("s@example.com", "hash", Role.STUDENT, EARLIER);
        private final UUID userId = account.getId();
        private final UserSummary summary = new UserSummary(userId, "s@example.com", Role.STUDENT,
                AccountState.ACTIVE, "Sam", EARLIER);
        private final List<Call> calls = new ArrayList<>();
        private final JdbcTemplate jdbc = jdbcReturning(calls,
                sql -> sql.contains("account_state_change") ? List.of() : List.of(summary));
        private final AdminUserService service = new AdminUserService(accounts, changes, jdbc, CLOCK);

        private void found() {
            when(accounts.findById(userId)).thenReturn(Optional.of(account));
        }

        private AccountStateChange savedChange() {
            ArgumentCaptor<AccountStateChange> change = ArgumentCaptor.forClass(AccountStateChange.class);
            verify(changes).save(change.capture());
            return change.getValue();
        }

        @Test
        void AdminUserService_listWithoutFiltersPassesNoArguments() {
            assertThat(service.list(null, null, null)).containsExactly(summary);

            assertThat(calls.get(0).sql()).endsWith("where 1 = 1 order by a.created_at desc, a.account_id");
            assertThat(calls.get(0).args()).isEmpty();
        }

        @Test
        void AdminUserService_listIgnoresABlankQuery() {
            service.list("  ", null, null);

            assertThat(calls.get(0).sql()).doesNotContain("like ?");
            assertThat(calls.get(0).args()).isEmpty();
        }

        @Test
        void AdminUserService_listAppliesEveryFilterInOrderAndEscapesTheQuery() {
            service.list(" S_a%M\\ ", Role.RECRUITER, AccountState.SUSPENDED);

            String like = "%s\\_a\\%m\\\\%";
            assertThat(calls.get(0).sql()).contains("lower(a.email) like ?", "and a.role = ?",
                    "and a.account_state = ?");
            assertThat(calls.get(0).args()).containsExactly(like, like, "RECRUITER", "SUSPENDED");
        }

        @Test
        void AdminUserService_summaryRowMapperReadsEveryColumn() throws Exception {
            service.list(null, null, null);
            ResultSet rs = mock(ResultSet.class);
            when(rs.getObject("account_id", UUID.class)).thenReturn(userId);
            when(rs.getString("email")).thenReturn("s@example.com");
            when(rs.getString("role")).thenReturn("STUDENT");
            when(rs.getString("account_state")).thenReturn("ACTIVE");
            when(rs.getString("display_name")).thenReturn("Sam");
            when(rs.getTimestamp("created_at")).thenReturn(Timestamp.from(EARLIER));

            assertThat(mapRow(calls.get(0), rs)).isEqualTo(summary);
        }

        @Test
        void AdminUserService_getReturnsTheSummaryWithItsHistory() {
            UserDetail detail = service.get(userId);

            assertThat(detail).isEqualTo(new UserDetail(userId, "s@example.com", Role.STUDENT, AccountState.ACTIVE,
                    "Sam", EARLIER, List.of()));
            assertThat(calls).hasSize(2);
            assertThat(calls.get(0).args()).containsExactly(userId);
            assertThat(calls.get(1).args()).containsExactly(userId);
        }

        @Test
        void AdminUserService_historyRowMapperReadsEveryColumn() throws Exception {
            service.get(userId);
            ResultSet rs = mock(ResultSet.class);
            when(rs.getString("state_from")).thenReturn("ACTIVE");
            when(rs.getString("state_to")).thenReturn("SUSPENDED");
            when(rs.getString("reason")).thenReturn("spam");
            when(rs.getString("admin_email")).thenReturn("admin@example.com");
            when(rs.getTimestamp("changed_at")).thenReturn(Timestamp.from(NOW));

            assertThat(mapRow(calls.get(1), rs)).isEqualTo(new UserDetail.StateChangeEntry(AccountState.ACTIVE,
                    AccountState.SUSPENDED, "spam", "admin@example.com", NOW));
        }

        @Test
        void AdminUserService_getThrowsNotFoundWhenNoRowMatches() {
            AdminUserService empty = new AdminUserService(accounts, changes,
                    jdbcReturning(new ArrayList<>(), sql -> List.of()), CLOCK);

            assertThatThrownBy(() -> empty.get(userId)).isInstanceOf(NotFoundException.class)
                    .hasMessage("User not found");
        }

        @Test
        void AdminUserService_suspendSavesTheStateAndTheTrimmedReason() {
            found();

            UserDetail detail = service.suspend(ADMIN_ID, userId, "  spam  ");

            assertThat(account.getState()).isEqualTo(AccountState.SUSPENDED);
            assertThat(detail.accountId()).isEqualTo(userId);
            InOrder order = inOrder(accounts, changes);
            order.verify(accounts).saveAndFlush(account);
            order.verify(changes).save(any(AccountStateChange.class));
            order.verify(changes).flush();
            assertThat(savedChange())
                    .extracting("accountId", "adminAccountId", "stateFrom", "stateTo", "reason", "changedAt")
                    .containsExactly(userId, ADMIN_ID, AccountState.ACTIVE, AccountState.SUSPENDED, "spam", NOW);
        }

        @Test
        void AdminUserService_suspendUsesTheDefaultReasonForABlankOne() {
            found();

            service.suspend(ADMIN_ID, userId, "   ");

            assertThat(savedChange()).extracting("reason").isEqualTo("Violated app policy");
        }

        @Test
        void AdminUserService_suspendAcceptsAReasonOf500Characters() {
            found();

            service.suspend(ADMIN_ID, userId, " " + "r".repeat(500) + " ");

            assertThat(savedChange()).extracting("reason").isEqualTo("r".repeat(500));
        }

        @Test
        void AdminUserService_suspendRejectsAReasonOf501Characters() {
            found();

            assertThatThrownBy(() -> service.suspend(ADMIN_ID, userId, "r".repeat(501)))
                    .isInstanceOfSatisfying(BadRequestException.class, e -> assertThat(e.getFields())
                            .containsEntry("reason", "At most 500 characters"));
            assertThat(account.getState()).isEqualTo(AccountState.ACTIVE);
            verifyNoInteractions(changes);
        }

        @Test
        void AdminUserService_suspendRejectsTheAdminsOwnAccount() {
            found();

            assertThatThrownBy(() -> service.suspend(userId, userId, null))
                    .isInstanceOf(BadRequestException.class).hasMessage("You cannot suspend your own account");
            assertThat(account.getState()).isEqualTo(AccountState.ACTIVE);
            verifyNoInteractions(changes);
        }

        @Test
        void AdminUserService_suspendRejectsAnAlreadySuspendedAccount() {
            found();
            account.suspend();

            assertThatThrownBy(() -> service.suspend(ADMIN_ID, userId, null))
                    .isInstanceOf(ConflictException.class).hasMessage("This account is already suspended");
            verify(accounts, never()).saveAndFlush(any(Account.class));
            verifyNoInteractions(changes);
        }

        @Test
        void AdminUserService_suspendThrowsNotFoundForAnUnknownAccount() {
            when(accounts.findById(userId)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.suspend(ADMIN_ID, userId, "r".repeat(501)))
                    .isInstanceOf(NotFoundException.class);
            verifyNoInteractions(changes);
        }

        @Test
        void AdminUserService_reactivateSavesTheStateWithTheDefaultReason() {
            found();
            account.suspend();

            service.reactivate(ADMIN_ID, userId, null);

            assertThat(account.getState()).isEqualTo(AccountState.ACTIVE);
            verify(accounts).saveAndFlush(account);
            verify(changes).flush();
            assertThat(savedChange()).extracting("stateFrom", "stateTo", "reason", "changedAt")
                    .containsExactly(AccountState.SUSPENDED, AccountState.ACTIVE,
                            "Reactivated by an administrator", NOW);
        }

        @Test
        void AdminUserService_reactivateRejectsAnActiveAccount() {
            found();

            assertThatThrownBy(() -> service.reactivate(ADMIN_ID, userId, "ok"))
                    .isInstanceOf(ConflictException.class).hasMessage("This account is already active");
            verifyNoInteractions(changes);
        }

        @Test
        void AdminUserService_reactivateChecksTheReasonLengthBeforeTheState() {
            found();

            assertThatThrownBy(() -> service.reactivate(ADMIN_ID, userId, "r".repeat(501)))
                    .isInstanceOf(BadRequestException.class);
            verifyNoInteractions(changes);
        }

        @Test
        void AdminUserService_reactivateThrowsNotFoundForAnUnknownAccount() {
            when(accounts.findById(userId)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.reactivate(ADMIN_ID, userId, null))
                    .isInstanceOf(NotFoundException.class);
        }
    }

    @Nested
    class AdminVerificationControllerTests {
        private final VerificationService service = mock(VerificationService.class);
        private final AdminVerificationController controller = new AdminVerificationController(service);
        private final UUID requestId = UUID.randomUUID();
        private final VerificationDetail detail = new VerificationDetail(requestId, "Acme", "Acme Ltd", "123",
                VerificationStatus.PENDING, null, null, NOW, null, 0L, null, List.of());

        @Test
        void AdminVerificationController_listPassesTheStatusThrough() {
            VerificationSummary row = new VerificationSummary(requestId, "Acme", "Acme Ltd",
                    VerificationStatus.PENDING, NOW);
            when(service.list(VerificationStatus.PENDING)).thenReturn(List.of(row));

            assertThat(controller.list(VerificationStatus.PENDING)).containsExactly(row);
        }

        @Test
        void AdminVerificationController_getReturnsTheServiceDetail() {
            when(service.get(requestId)).thenReturn(detail);

            assertThat(controller.get(requestId)).isSameAs(detail);
        }

        @Test
        void AdminVerificationController_decideUsesTheCallersAccountId() {
            VerificationDecision decision = new VerificationDecision(VerificationDecision.Decision.VERIFIED, "ok", 0L);
            when(service.decide(ADMIN_ID, requestId, decision)).thenReturn(detail);

            assertThat(controller.decide(new CurrentUser(ADMIN_ID, Role.ADMINISTRATOR), requestId, decision))
                    .isSameAs(detail);
        }

        @Test
        void AdminVerificationController_decidePropagatesConflicts() {
            VerificationDecision decision = new VerificationDecision(VerificationDecision.Decision.REJECTED, "no", 0L);
            when(service.decide(ADMIN_ID, requestId, decision)).thenThrow(new ConflictException("decided"));

            assertThatThrownBy(() -> controller.decide(new CurrentUser(ADMIN_ID, Role.ADMINISTRATOR), requestId,
                    decision)).isInstanceOf(ConflictException.class);
        }
    }

    @Nested
    class JobModerationReasonsTests {
        private final List<Call> calls = new ArrayList<>();

        private JdbcTemplate jdbcWithRows(ResultSet... rows) {
            return mock(JdbcTemplate.class, invocation -> {
                if (!invocation.getMethod().getName().equals("query")) {
                    return RETURNS_DEFAULTS.answer(invocation);
                }
                Object[] all = invocation.getArguments();
                calls.add(new Call((String) all[0], all[1], Arrays.asList(Arrays.copyOfRange(all, 2, all.length))));
                for (ResultSet rs : rows) {
                    ((RowCallbackHandler) all[1]).processRow(rs);
                }
                return null;
            });
        }

        private ResultSet row(UUID jobId, String action, String reason) throws SQLException {
            ResultSet rs = mock(ResultSet.class);
            when(rs.getObject("job_id", UUID.class)).thenReturn(jobId);
            when(rs.getString("action")).thenReturn(action);
            when(rs.getString("reason")).thenReturn(reason);
            return rs;
        }

        @Test
        void JobModerationReasons_emptyInputDoesNotQueryTheDatabase() {
            JdbcTemplate jdbc = mock(JdbcTemplate.class);

            assertThat(new JobModerationReasons(jdbc).hideReasons(List.of())).isEmpty();
            verifyNoInteractions(jdbc);
        }

        @Test
        void JobModerationReasons_onlyJobsWhoseNewestRowIsAHideAreReturned() throws Exception {
            UUID hidden = UUID.randomUUID();
            UUID restored = UUID.randomUUID();
            JdbcTemplate jdbc = jdbcWithRows(row(hidden, "HIDE", "fraud"), row(restored, "RESTORE", "fixed"));

            Map<UUID, String> reasons = new JobModerationReasons(jdbc).hideReasons(List.of(hidden, restored));

            assertThat(reasons).containsExactly(Map.entry(hidden, "fraud"));
            assertThat(calls.get(0).sql()).contains("job_id in (?,?)", "changed_at desc");
            assertThat(calls.get(0).args()).containsExactly(hidden, restored);
        }

        @Test
        void JobModerationReasons_aSingleJobWithoutARecordIsAbsent() {
            JobModerationReasons reasons = new JobModerationReasons(jdbcWithRows());

            assertThat(reasons.hideReasons(List.of(JOB_ID))).isEmpty();
            assertThat(calls.get(0).sql()).contains("job_id in (?)");
        }

        @Test
        void JobModerationReasons_aNullCollectionIsNotAccepted() {
            JobModerationReasons reasons = new JobModerationReasons(mock(JdbcTemplate.class));

            assertThatThrownBy(() -> reasons.hideReasons(null)).isInstanceOf(NullPointerException.class);
        }
    }
}
