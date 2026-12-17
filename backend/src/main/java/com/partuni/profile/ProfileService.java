package com.partuni.profile;

import com.partuni.common.Emails;
import com.partuni.common.Phones;
import com.partuni.common.error.BadRequestException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * UC03 Manage student profile. A save replaces every field and the whole list of portfolio links;
 * nothing is saved if any field is invalid. Earlier applications keep their snapshots (BR06).
 */
@Service
public class ProfileService {

    static final int NAME_MAX = 200;
    static final int TEXT_MAX = 2000;
    static final int LINKS_MAX = 10;
    static final int LABEL_MAX = 100;
    static final int URL_MAX = 2048;

    private final StudentProfileRepository profiles;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    public ProfileService(StudentProfileRepository profiles, JdbcTemplate jdbc, Clock clock) {
        this.profiles = profiles;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional
    public StudentProfileResponse get(UUID studentId) {
        return toResponse(profileOf(studentId), links(studentId));
    }

    @Transactional
    public StudentProfileResponse replace(UUID studentId, StudentProfileInput in) {
        Map<String, String> errors = new LinkedHashMap<>();

        String fullName = trimToNull(in.fullName());
        if (fullName == null) {
            errors.put("fullName", "Required");
        } else if (fullName.length() > NAME_MAX) {
            errors.put("fullName", "At most 200 characters");
        }

        String contactEmail = trimToNull(in.contactEmail());
        if (contactEmail == null) {
            errors.put("contactEmail", "Required");
        } else if (!Emails.isValid(contactEmail)) {
            errors.put("contactEmail", "Invalid email");
        }

        String phone = Phones.normalize(in.phone());
        if (phone != null && !Phones.isValid(phone)) {
            errors.put("phone", Phones.MESSAGE);
        }

        String education = text("education", in.education(), errors);
        String skills = text("skills", in.skills(), errors);
        String experience = text("experience", in.experience(), errors);
        String availability = text("availability", in.availability(), errors);

        List<PortfolioLinkDto> links = in.portfolioLinks() == null ? List.of() : in.portfolioLinks();
        if (links.size() > LINKS_MAX) {
            errors.put("portfolioLinks", "At most 10 links");
        }
        List<PortfolioLinkDto> cleaned = new java.util.ArrayList<>();
        for (int i = 0; i < links.size() && i < LINKS_MAX; i++) {
            PortfolioLinkDto link = links.get(i);
            String label = link == null ? null : trimToNull(link.label());
            String url = link == null ? null : trimToNull(link.url());
            if (label == null) {
                errors.put("portfolioLinks[" + i + "].label", "Required");
            } else if (label.length() > LABEL_MAX) {
                errors.put("portfolioLinks[" + i + "].label", "At most 100 characters");
            }
            if (url == null) {
                errors.put("portfolioLinks[" + i + "].url", "Required");
            } else if (url.length() > URL_MAX || !isHttpUrl(url)) {
                errors.put("portfolioLinks[" + i + "].url", "Must be an http or https link (at most 2048 characters)");
            }
            cleaned.add(new PortfolioLinkDto(label, url));
        }

        if (!errors.isEmpty()) {
            throw new BadRequestException("Invalid data: " + String.join(", ", errors.keySet()), errors);
        }

        StudentProfile profile = profileOf(studentId);
        profile.replace(fullName, contactEmail, phone, education, skills, experience, availability);
        profiles.saveAndFlush(profile);

        jdbc.update("delete from portfolio_link where student_account_id = ?", studentId);
        Instant now = clock.instant();
        for (int i = 0; i < cleaned.size(); i++) {
            // Each link gets a distinct created_at so the saved order is kept on read.
            jdbc.update("insert into portfolio_link (portfolio_link_id, student_account_id, label, url, created_at) "
                            + "values (?, ?, ?, ?, ?)", UUID.randomUUID(), studentId, cleaned.get(i).label(),
                    cleaned.get(i).url(), java.sql.Timestamp.from(now.plusMillis(i)));
        }
        return toResponse(profile, cleaned);
    }

    /** The student's links in the order they were saved; applications copy them into their snapshot. */
    @Transactional(readOnly = true)
    public List<PortfolioLinkDto> portfolioLinks(UUID studentId) {
        return links(studentId);
    }

    /** Every student has a profile (D8); one is created if an older account lacks it. */
    private StudentProfile profileOf(UUID studentId) {
        return profiles.findById(studentId).orElseGet(() -> profiles.save(new StudentProfile(studentId, null, null)));
    }

    private List<PortfolioLinkDto> links(UUID studentId) {
        return jdbc.query("select label, url from portfolio_link where student_account_id = ? "
                        + "order by created_at, portfolio_link_id",
                (rs, n) -> new PortfolioLinkDto(rs.getString("label"), rs.getString("url")), studentId);
    }

    static StudentProfileResponse toResponse(StudentProfile p, List<PortfolioLinkDto> links) {
        boolean complete = p.getFullName() != null && !p.getFullName().isBlank() && Emails.isValid(p.getContactEmail());
        return new StudentProfileResponse(p.getFullName(), p.getContactEmail(), p.getPhone(), p.getEducation(),
                p.getSkills(), p.getExperience(), p.getAvailability(), links, complete);
    }

    private static String text(String field, String value, Map<String, String> errors) {
        String v = trimToNull(value);
        if (v != null && v.length() > TEXT_MAX) {
            errors.put(field, "At most 2000 characters");
        }
        return v;
    }

    private static String trimToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static boolean isHttpUrl(String url) {
        try {
            URI uri = new URI(url);
            String scheme = uri.getScheme();
            return scheme != null && (scheme.toLowerCase(Locale.ROOT).equals("http")
                    || scheme.toLowerCase(Locale.ROOT).equals("https")) && uri.getHost() != null;
        } catch (Exception e) {
            return false;
        }
    }
}
