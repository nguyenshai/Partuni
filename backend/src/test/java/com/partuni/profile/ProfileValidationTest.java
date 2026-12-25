package com.partuni.profile;

import com.partuni.common.error.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import java.sql.ResultSet;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests for reading and checking a student profile (UC03); the database access is mocked. */
class ProfileValidationTest {
    private final UUID student = UUID.randomUUID();
    private final StudentProfileRepository profiles = mock(StudentProfileRepository.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final ProfileService service = new ProfileService(profiles, jdbc,
            Clock.fixed(Instant.parse("2026-12-22T00:00:00Z"), ZoneOffset.UTC));

    private static StudentProfileInput input(String name, String email, String phone, String text,
                                             List<PortfolioLinkDto> links) {
        return new StudentProfileInput(name, email, phone, text, text, text, text, links);
    }

    private void assertRejected(StudentProfileInput input, String... fields) {
        assertThatThrownBy(() -> service.replace(student, input))
                .isInstanceOfSatisfying(BadRequestException.class,
                        e -> assertThat(e.getMessage()).contains(fields));
    }

    @Test
    void rejectsMissingAndMalformedValues() {
        assertRejected(input(" ", null, "123", null, null), "fullName", "contactEmail", "phone");
        assertRejected(input("x".repeat(201), "bad", null, "y".repeat(2001), null),
                "fullName", "contactEmail", "education", "skills", "experience", "availability");
    }

    @Test
    void rejectsBadPortfolioLinks() {
        assertRejected(input("An", "a@b.com", null, null, Arrays.asList(
                        null,
                        new PortfolioLinkDto("x".repeat(101), "ftp://host"),
                        new PortfolioLinkDto("ok", "not a url"),
                        new PortfolioLinkDto("ok", "http:opaque"),
                        new PortfolioLinkDto("ok", "https://a.com/" + "p".repeat(2048)))),
                "portfolioLinks[0].label", "portfolioLinks[0].url", "portfolioLinks[1].label",
                "portfolioLinks[1].url", "portfolioLinks[2].url", "portfolioLinks[3].url", "portfolioLinks[4].url");
        assertRejected(input("An", "a@b.com", null, null,
                Collections.nCopies(11, new PortfolioLinkDto("a", "https://a.com"))), "portfolioLinks");
    }

    @Test
    void savesTheProfileAndEveryLink() {
        when(profiles.findById(student)).thenReturn(Optional.of(new StudentProfile(student, null, null)));

        StudentProfileResponse saved = service.replace(student, input(" An ", "a@b.com", "0901 234 567", " ",
                List.of(new PortfolioLinkDto("Git", "https://a.com"), new PortfolioLinkDto("Web", "http://b.com"))));

        assertThat(saved.complete()).isTrue();
        assertThat(saved.fullName()).isEqualTo("An");
        verify(jdbc, times(2)).update(contains("insert into portfolio_link"), any(), eq(student), any(), any(), any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void createsAnEmptyProfileOnFirstReadAndListsLinks() throws Exception {
        when(profiles.findById(student)).thenReturn(Optional.empty());
        when(profiles.save(any())).thenAnswer(call -> call.getArgument(0));
        ResultSet row = mock(ResultSet.class);
        when(row.getString("label")).thenReturn("Git");
        when(row.getString("url")).thenReturn("https://a.com");
        when(jdbc.query(anyString(), any(RowMapper.class), eq(student)))
                .thenAnswer(call -> List.of(((RowMapper<PortfolioLinkDto>) call.getArgument(1)).mapRow(row, 0)));

        assertThat(service.get(student).complete()).isFalse();
        assertThat(service.portfolioLinks(student)).containsExactly(new PortfolioLinkDto("Git", "https://a.com"));
    }
}
