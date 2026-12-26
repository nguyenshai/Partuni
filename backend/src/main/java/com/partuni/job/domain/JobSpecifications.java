package com.partuni.job.domain;

import com.partuni.auth.Account;
import com.partuni.auth.AccountState;
import jakarta.persistence.criteria.*;
import org.springframework.data.jpa.domain.Specification;

import java.text.Normalizer;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Filter rules for GET /jobs (api.md, A14). All criteria are combined with AND. */
public final class JobSpecifications {

    /** Every accented Vietnamese letter in lower case, and at the same position in PLAIN the letter without marks. */
    private static final String ACCENTED = "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ";
    private static final String PLAIN = fold(ACCENTED);

    private JobSpecifications() {
    }

    public static Specification<JobPosting> openMatching(JobSearchCriteria c, Instant now) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            p.add(isOpen(root, query, cb, now));

            if (c.keyword() != null) {
                String pattern = "%" + escapeLike(fold(c.keyword())) + "%";
                Join<Object, Object> company = root.join("company");
                p.add(cb.or(
                        cb.like(folded(cb, root.get("title")), pattern, '\\'),
                        cb.like(folded(cb, company.get("name")), pattern, '\\'),
                        cb.like(folded(cb, root.get("description")), pattern, '\\')));
            }
            if (c.city() != null) {
                p.add(cb.equal(folded(cb, root.get("city")), fold(c.city())));
            }
            for (String skill : c.skills()) {
                Subquery<Integer> sq = query.subquery(Integer.class);
                Root<JobPosting> correlated = sq.correlate(root);
                Join<JobPosting, String> s = correlated.join("skills");
                sq.select(cb.literal(1)).where(cb.equal(cb.lower(s), skill.toLowerCase(Locale.ROOT)));
                p.add(cb.exists(sq));
            }
            addSalary(p, root, cb, c.salaryMin(), c.salaryMax(), c.payPeriod());
            addSlots(p, root, query, cb, c.slots());
            return cb.and(p.toArray(Predicate[]::new));
        };
    }

    /** Lower case without Vietnamese marks, so "Ho Chi Minh" and "Hồ Chí Minh" compare equal. */
    private static String fold(String s) {
        return Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd');
    }

    /** The same folding on the database side, with PostgreSQL's built-in translate(). */
    private static Expression<String> folded(CriteriaBuilder cb, Expression<String> column) {
        return cb.function("translate", String.class, cb.lower(column), cb.literal(ACCENTED), cb.literal(PLAIN));
    }

    /** PUBLISHED, VISIBLE, deadline after now, and the owning recruiter is ACTIVE. */
    private static Predicate isOpen(Root<JobPosting> root, CriteriaQuery<?> query, CriteriaBuilder cb, Instant now) {
        Subquery<Integer> activeOwner = query.subquery(Integer.class);
        Root<Account> account = activeOwner.from(Account.class);
        activeOwner.select(cb.literal(1)).where(
                cb.equal(account.get("id"), root.get("company").get("recruiterAccountId")),
                cb.equal(account.get("state"), AccountState.ACTIVE));
        return cb.and(
                cb.equal(root.get("status"), JobStatus.PUBLISHED),
                cb.equal(root.get("visibility"), Visibility.VISIBLE),
                cb.greaterThan(root.get("deadline"), now),
                cb.exists(activeOwner));
    }

    /**
     * Both bounds: the job's range overlaps [min, max]. Only min: the job's max (or min) is >= min.
     * Only max: the job's min (or max) is <= max. Any salary filter excludes jobs with no salary.
     * Amounts only compare within one pay period: monthly unless the caller asks for HOUR. A payPeriod
     * without a salary bound filters nothing.
     */
    private static void addSalary(List<Predicate> p, Root<JobPosting> root, CriteriaBuilder cb, Long min, Long max,
                                  PayPeriod period) {
        if (min == null && max == null) {
            return;
        }
        p.add(cb.equal(root.get("payPeriod"), period == null ? PayPeriod.MONTH : period));
        Expression<Long> jobMin = root.get("salaryMin");
        Expression<Long> jobMax = root.get("salaryMax");
        Expression<Long> jobHigh = cb.coalesce(jobMax, jobMin);
        Expression<Long> jobLow = cb.coalesce(jobMin, jobMax);
        p.add(cb.or(cb.isNotNull(jobMin), cb.isNotNull(jobMax)));
        if (min != null) {
            p.add(cb.greaterThanOrEqualTo(jobHigh, min));
        }
        if (max != null) {
            p.add(cb.lessThanOrEqualTo(jobLow, max));
        }
    }

    /**
     * With slots selected, a job matches only when it has slots and every one of them is in the selection: the
     * student can attend all of it. Jobs that give no slots never match; without a slot filter they are unaffected.
     */
    private static void addSlots(List<Predicate> p, Root<JobPosting> root, CriteriaQuery<?> query, CriteriaBuilder cb,
                                 List<WorkSlot> selected) {
        if (selected.isEmpty()) {
            return;
        }
        Subquery<Integer> hasAny = query.subquery(Integer.class);
        Join<JobPosting, String> any = hasAny.correlate(root).join("slots");
        hasAny.select(cb.literal(1));
        p.add(cb.exists(hasAny));

        Subquery<Integer> outside = query.subquery(Integer.class);
        Join<JobPosting, String> other = outside.correlate(root).join("slots");
        outside.select(cb.literal(1)).where(cb.not(other.in(selected.stream().map(WorkSlot::value).toList())));
        p.add(cb.not(cb.exists(outside)));
    }

    /** The keyword is matched literally: % and _ typed by the user are not wildcards. */
    private static String escapeLike(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
