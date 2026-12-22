package com.partuni.admin;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import com.partuni.job.domain.JobPosting;
import com.partuni.job.domain.JobRepository;
import com.partuni.job.domain.JobStatus;
import com.partuni.job.domain.SalaryText;
import com.partuni.job.domain.Visibility;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * UC18 hide and restore job postings. The new visibility and its audit row are saved in one
 * transaction (BR12). Check order: 404 (unknown job or draft), 400 (bad body), 409 (stale
 * version, or already in that state). A job changed by someone else between read and write fails
 * on the optimistic lock and is also 409.
 */
@Service
public class AdminJobService {

    static final int NOTE_MAX = 500;
    static final int REASON_MAX = 500;

    private static final RowMapper<AdminJobSummary> SUMMARY = (rs, n) -> new AdminJobSummary(
            rs.getObject("job_id", UUID.class), rs.getString("title"), rs.getString("company_name"),
            rs.getString("city"), JobStatus.valueOf(rs.getString("publication_state")),
            Visibility.valueOf(rs.getString("visibility")),
            rs.getTimestamp("published_at") == null ? null : rs.getTimestamp("published_at").toInstant(),
            rs.getTimestamp("deadline_at") == null ? null : rs.getTimestamp("deadline_at").toInstant());

    private final JobRepository jobs;
    private final JobModerationRepository moderations;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    public AdminJobService(JobRepository jobs, JobModerationRepository moderations, JdbcTemplate jdbc, Clock clock) {
        this.jobs = jobs;
        this.moderations = moderations;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** Published and closed jobs, newest posted first; keyword matches title or company name. Drafts are not listed. */
    @Transactional(readOnly = true)
    public List<AdminJobSummary> list(String keyword, Visibility visibility) {
        StringBuilder sql = new StringBuilder("select j.job_id, j.title, c.name as company_name, j.city, "
                + "j.publication_state, j.visibility, j.published_at, j.deadline_at from job_posting j "
                + "join company c on c.company_id = j.company_id where j.publication_state <> 'DRAFT' ");
        List<Object> args = new ArrayList<>();
        if (keyword != null && !keyword.isBlank()) {
            String like = "%" + keyword.trim().toLowerCase(Locale.ROOT)
                    .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
            sql.append("and (lower(coalesce(j.title, '')) like ? or lower(c.name) like ?) ");
            args.add(like);
            args.add(like);
        }
        if (visibility != null) {
            sql.append("and j.visibility = ? ");
            args.add(visibility.name());
        }
        sql.append("order by j.published_at desc nulls last, j.job_id");
        return jdbc.query(sql.toString(), SUMMARY, args.toArray());
    }

    @Transactional(readOnly = true)
    public AdminJobDetail get(UUID jobId) {
        return detail(find(jobId));
    }

    @Transactional
    public AdminJobDetail hide(UUID adminId, UUID jobId, HideJobRequest request) {
        JobPosting job = find(jobId);
        Map<String, String> errors = new java.util.LinkedHashMap<>();
        if (request.category() == null) {
            errors.put("category", "Required");
        }
        if (request.version() == null) {
            errors.put("version", "Required");
        }
        String note = request.note() == null ? "" : request.note().trim();
        if (note.length() > NOTE_MAX) {
            errors.put("note", "At most 500 characters");
        }
        if (!errors.isEmpty()) {
            throw new BadRequestException("Invalid data: " + String.join(", ", errors.keySet()), errors);
        }
        requireCurrent(job, request.version());
        if (job.getVisibility() == Visibility.HIDDEN) {
            throw new ConflictException("This job is already hidden");
        }
        job.hide();
        String reason = note.isEmpty() ? request.category().label() : request.category().label() + ": " + note;
        return save(job, new JobModeration(jobId, adminId, JobModeration.Action.HIDE, reason, clock.instant()));
    }

    @Transactional
    public AdminJobDetail restore(UUID adminId, UUID jobId, RestoreJobRequest request) {
        JobPosting job = find(jobId);
        Map<String, String> errors = new java.util.LinkedHashMap<>();
        String reason = request.reason() == null ? "" : request.reason().trim();
        if (reason.isEmpty()) {
            errors.put("reason", "Required");
        } else if (reason.length() > REASON_MAX) {
            errors.put("reason", "At most 500 characters");
        }
        if (request.version() == null) {
            errors.put("version", "Required");
        }
        if (!errors.isEmpty()) {
            throw new BadRequestException("Invalid data: " + String.join(", ", errors.keySet()), errors);
        }
        requireCurrent(job, request.version());
        if (job.getVisibility() == Visibility.VISIBLE) {
            throw new ConflictException("This job is already visible");
        }
        job.restore();
        return save(job, new JobModeration(jobId, adminId, JobModeration.Action.RESTORE, reason, clock.instant()));
    }

    private AdminJobDetail save(JobPosting job, JobModeration row) {
        jobs.saveAndFlush(job);
        moderations.saveAndFlush(row);
        return detail(job);
    }

    private JobPosting find(UUID jobId) {
        return jobs.findById(jobId).filter(j -> j.getStatus() != JobStatus.DRAFT)
                .orElseThrow(() -> new NotFoundException("Job not found"));
    }

    private static void requireCurrent(JobPosting job, long version) {
        if (job.getVersion() == null || job.getVersion() != version) {
            throw new ConflictException("This job changed since you opened it; reload and try again");
        }
    }

    private AdminJobDetail detail(JobPosting job) {
        List<AdminJobDetail.HistoryEntry> history = jdbc.query(
                "select m.action, m.reason, ad.email as admin_email, m.changed_at from job_moderation m "
                        + "join account ad on ad.account_id = m.admin_account_id where m.job_id = ? "
                        + "order by m.changed_at desc, m.moderation_id",
                (rs, n) -> new AdminJobDetail.HistoryEntry(JobModeration.Action.valueOf(rs.getString("action")),
                        rs.getString("reason"), rs.getString("admin_email"), rs.getTimestamp("changed_at").toInstant()),
                job.getId());
        return new AdminJobDetail(job.getId(), job.getTitle(), job.getCompany().getName(), job.getCity(),
                job.getDescription(), job.getRequirements(), job.getSchedule(),
                SalaryText.format(job.getSalaryMin(), job.getSalaryMax(), job.getPayPeriod()), job.getStatus(),
                job.getVisibility(), job.getPublishedAt(), job.getDeadline(), job.getVersion(), history);
    }
}
