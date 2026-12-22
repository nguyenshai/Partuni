package com.partuni.admin;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.company.Company;
import com.partuni.job.domain.EmploymentType;
import com.partuni.job.domain.JobInput;
import com.partuni.job.domain.JobPosting;
import com.partuni.job.domain.JobRepository;
import com.partuni.job.domain.Visibility;
import com.partuni.job.domain.WorkArrangement;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;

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
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests for hiding and restoring job postings (UC18); the database access is mocked. */
class AdminJobServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");

    private final JobRepository jobs = mock(JobRepository.class);
    private final JobModerationRepository moderations = mock(JobModerationRepository.class);
    private final List<String> sqls = new ArrayList<>();
    private final List<Object[]> argLists = new ArrayList<>();
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class, call -> {
        if (call.getMethod().getName().equals("query")) {
            sqls.add(call.getArgument(0));
            Object[] args = call.getArguments();
            argLists.add(java.util.Arrays.copyOfRange(args, 2, args.length));
            return List.of();
        }
        return null;
    });
    private final AdminJobService service = new AdminJobService(jobs, moderations, jdbc,
            Clock.fixed(NOW, ZoneOffset.UTC));

    private final UUID adminId = UUID.randomUUID();
    private JobPosting job;

    @BeforeEach
    void setUp() {
        Company company = new Company(UUID.randomUUID());
        company.update("Highlands", "Coffee", "Ho Chi Minh City", "hr@highlands.test", null, null, null);
        job = JobPosting.createDraft(company, NOW);
        job.apply(new JobInput("Barista", "Make coffee", null, List.of("Service"), "Ho Chi Minh City",
                EmploymentType.PART_TIME, WorkArrangement.ON_SITE, "Mon 07:00-11:00", NOW.plusSeconds(86_400),
                3_000_000L, 5_000_000L, null, null));
        job.publish(NOW, true);
        ReflectionTestUtils.setField(job, "version", 4L);
        when(jobs.findById(job.getId())).thenReturn(Optional.of(job));
    }

    @Test
    void listAddsAKeywordAndVisibilityFilterAndEscapesWildcards() {
        service.list("  50%_Off ", Visibility.HIDDEN);

        assertThat(sqls.get(0)).contains("lower(c.name) like ?").contains("j.visibility = ?");
        assertThat(argLists.get(0)).containsExactly("%50\\%\\_off%", "%50\\%\\_off%", "HIDDEN");
    }

    @Test
    void listWithoutFiltersHasNoExtraConditions() {
        service.list(" ", null);
        assertThat(sqls.get(0)).doesNotContain("like ?").doesNotContain("j.visibility = ?");
    }

    @Test
    void getHidesDraftsAndUnknownJobs() {
        assertThatThrownBy(() -> service.get(UUID.randomUUID())).isInstanceOf(NotFoundException.class);
        JobPosting draft = JobPosting.createDraft(new Company(UUID.randomUUID()), NOW);
        when(jobs.findById(draft.getId())).thenReturn(Optional.of(draft));
        assertThatThrownBy(() -> service.get(draft.getId())).isInstanceOf(NotFoundException.class);
    }

    @Test
    void hideSavesTheNewVisibilityAndAnAuditRowWithTheReason() {
        AdminJobDetail detail = service.hide(adminId, job.getId(),
                new HideJobRequest(HideJobRequest.Category.FRAUD, " seen twice ", 4L));

        assertThat(detail.visibility()).isEqualTo(Visibility.HIDDEN);
        verify(jobs).saveAndFlush(job);
        verify(moderations).saveAndFlush(any(JobModeration.class));
    }

    @Test
    void hideWithoutANoteUsesTheCategoryLabelAlone() {
        service.hide(adminId, job.getId(), new HideJobRequest(HideJobRequest.Category.MISLEADING, null, 4L));
        verify(moderations).saveAndFlush(any(JobModeration.class));
    }

    @Test
    void hideChecksTheBodyThenTheVersionThenTheCurrentState() {
        assertThatThrownBy(() -> service.hide(adminId, job.getId(), new HideJobRequest(null, "x".repeat(501), null)))
                .isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                        .containsKeys("category", "version", "note"));
        assertThatThrownBy(() -> service.hide(adminId, job.getId(),
                new HideJobRequest(HideJobRequest.Category.FRAUD, null, 3L)))
                .isInstanceOf(ConflictException.class).hasMessageContaining("changed");

        job.hide();
        assertThatThrownBy(() -> service.hide(adminId, job.getId(),
                new HideJobRequest(HideJobRequest.Category.FRAUD, null, 4L)))
                .isInstanceOf(ConflictException.class).hasMessageContaining("already hidden");
        verify(moderations, never()).saveAndFlush(any());
    }

    @Test
    void restoreMakesAHiddenJobVisibleAgain() {
        job.hide();
        AdminJobDetail detail = service.restore(adminId, job.getId(), new RestoreJobRequest(" Checked ", 4L));
        assertThat(detail.visibility()).isEqualTo(Visibility.VISIBLE);
        verify(moderations).saveAndFlush(any(JobModeration.class));
    }

    @Test
    void restoreNeedsAReasonAndAVersionAndAHiddenJob() {
        assertThatThrownBy(() -> service.restore(adminId, job.getId(), new RestoreJobRequest(" ", null)))
                .isInstanceOf(BadRequestException.class)
                .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKeys("reason", "version"));
        assertThatThrownBy(() -> service.restore(adminId, job.getId(), new RestoreJobRequest("r".repeat(501), 4L)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.restore(adminId, job.getId(), new RestoreJobRequest("ok", 4L)))
                .isInstanceOf(ConflictException.class).hasMessageContaining("already visible");
    }
}
