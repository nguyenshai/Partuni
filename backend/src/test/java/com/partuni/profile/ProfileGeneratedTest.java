package com.partuni.profile;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.security.CurrentUser;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.invocation.Invocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.assertj.core.api.Assertions.entry;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockingDetails;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.startsWith;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the student profile package. */
class ProfileGeneratedTest {

    private static final UUID STUDENT = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");

    private static StudentProfileInput input(String name, String email, String phone, List<PortfolioLinkDto> links) {
        return new StudentProfileInput(name, email, phone, null, null, null, null, links);
    }

    private static StudentProfileInput withLinks(List<PortfolioLinkDto> links) {
        return input("An Nguyen", "an@example.com", null, links);
    }

    private static StudentProfileInput withLink(String label, String url) {
        return withLinks(List.of(new PortfolioLinkDto(label, url)));
    }

    @Nested
    class ProfileServiceTests {
        private final StudentProfileRepository profiles = mock(StudentProfileRepository.class);
        private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
        private final ProfileService service =
                new ProfileService(profiles, jdbc, Clock.fixed(NOW, ZoneOffset.UTC));

        private StudentProfile existing() {
            StudentProfile profile = new StudentProfile(STUDENT, "Old Name", "old@example.com");
            when(profiles.findById(STUDENT)).thenReturn(Optional.of(profile));
            return profile;
        }

        private Map<String, String> errorsOf(StudentProfileInput in) {
            Throwable thrown = catchThrowable(() -> service.replace(STUDENT, in));
            assertThat(thrown).isInstanceOf(BadRequestException.class);
            return ((BadRequestException) thrown).getFields();
        }

        private List<Object[]> inserts() {
            List<Object[]> result = new ArrayList<>();
            for (Invocation invocation : mockingDetails(jdbc).getInvocations()) {
                Object[] args = invocation.getArguments();
                if (invocation.getMethod().getName().equals("update") && ((String) args[0]).startsWith("insert")) {
                    result.add(args);
                }
            }
            return result;
        }

        @Test
        void ProfileService_getReturnsTheStoredProfileWithItsLinks() {
            existing();
            List<PortfolioLinkDto> links = List.of(new PortfolioLinkDto("Git", "https://github.com/an"));
            when(jdbc.query(anyString(), org.mockito.ArgumentMatchers.<RowMapper<PortfolioLinkDto>>any(),
                    eq(STUDENT))).thenReturn(links);

            StudentProfileResponse response = service.get(STUDENT);

            assertThat(response.fullName()).isEqualTo("Old Name");
            assertThat(response.contactEmail()).isEqualTo("old@example.com");
            assertThat(response.portfolioLinks()).isEqualTo(links);
            assertThat(response.complete()).isTrue();
            verify(profiles, never()).save(any(StudentProfile.class));
        }

        @Test
        void ProfileService_getCreatesAnEmptyProfileWhenNoneExists() {
            when(profiles.findById(STUDENT)).thenReturn(Optional.empty());
            when(profiles.save(any(StudentProfile.class))).thenAnswer(call -> call.getArgument(0));

            StudentProfileResponse response = service.get(STUDENT);

            ArgumentCaptor<StudentProfile> saved = ArgumentCaptor.forClass(StudentProfile.class);
            verify(profiles).save(saved.capture());
            assertThat(saved.getValue().getStudentAccountId()).isEqualTo(STUDENT);
            assertThat(response.fullName()).isNull();
            assertThat(response.contactEmail()).isNull();
            assertThat(response.portfolioLinks()).isEmpty();
            assertThat(response.complete()).isFalse();
        }

        @Test
        @SuppressWarnings("unchecked")
        void ProfileService_portfolioLinksMapsEachRowToALink() throws SQLException {
            service.portfolioLinks(STUDENT);

            ArgumentCaptor<RowMapper<PortfolioLinkDto>> mapper =
                    (ArgumentCaptor<RowMapper<PortfolioLinkDto>>) (ArgumentCaptor<?>)
                            ArgumentCaptor.forClass(RowMapper.class);
            verify(jdbc).query(startsWith("select label, url from portfolio_link"), mapper.capture(), eq(STUDENT));
            ResultSet rs = mock(ResultSet.class);
            when(rs.getString("label")).thenReturn("Site");
            when(rs.getString("url")).thenReturn("https://an.dev");

            assertThat(mapper.getValue().mapRow(rs, 0))
                    .isEqualTo(new PortfolioLinkDto("Site", "https://an.dev"));
        }

        @Test
        void ProfileService_portfolioLinksPropagatesADatabaseFailure() {
            when(jdbc.query(anyString(), org.mockito.ArgumentMatchers.<RowMapper<PortfolioLinkDto>>any(),
                    eq(STUDENT))).thenThrow(new IllegalStateException("db down"));

            assertThatThrownBy(() -> service.portfolioLinks(STUDENT))
                    .isInstanceOf(IllegalStateException.class).hasMessage("db down");
        }

        @Test
        void ProfileService_replaceTrimsAndSavesEveryField() {
            StudentProfile profile = existing();

            StudentProfileResponse response = service.replace(STUDENT, new StudentProfileInput(
                    "  An Nguyen ", " an@example.com ", "090 123-45.67", " BSc ", " Java ", " Intern ", "   ",
                    null));

            assertThat(response).isEqualTo(new StudentProfileResponse("An Nguyen", "an@example.com",
                    "0901234567", "BSc", "Java", "Intern", null, List.of(), true));
            assertThat(profile.getFullName()).isEqualTo("An Nguyen");
            assertThat(profile.getPhone()).isEqualTo("0901234567");
            assertThat(profile.getAvailability()).isNull();
            verify(profiles).saveAndFlush(profile);
            verify(jdbc).update("delete from portfolio_link where student_account_id = ?", STUDENT);
            assertThat(inserts()).isEmpty();
        }

        @Test
        void ProfileService_replaceSavesLinksInOrderAfterDeletingTheOldOnes() {
            StudentProfile profile = existing();

            StudentProfileResponse response = service.replace(STUDENT, withLinks(List.of(
                    new PortfolioLinkDto(" Git ", " https://github.com/an "),
                    new PortfolioLinkDto("Site", "HTTP://an.dev"))));

            assertThat(response.portfolioLinks()).containsExactly(
                    new PortfolioLinkDto("Git", "https://github.com/an"),
                    new PortfolioLinkDto("Site", "HTTP://an.dev"));
            InOrder order = inOrder(profiles, jdbc);
            order.verify(profiles).saveAndFlush(profile);
            order.verify(jdbc).update("delete from portfolio_link where student_account_id = ?", STUDENT);

            List<Object[]> inserts = inserts();
            assertThat(inserts).hasSize(2);
            assertThat(inserts.get(0)[2]).isEqualTo(STUDENT);
            assertThat(inserts.get(0)[3]).isEqualTo("Git");
            assertThat(inserts.get(0)[4]).isEqualTo("https://github.com/an");
            assertThat(inserts.get(0)[5]).isEqualTo(Timestamp.from(NOW));
            assertThat(inserts.get(1)[3]).isEqualTo("Site");
            assertThat(inserts.get(1)[5]).isEqualTo(Timestamp.from(NOW.plusMillis(1)));
            assertThat(inserts.get(0)[1]).isNotEqualTo(inserts.get(1)[1]);
        }

        @Test
        void ProfileService_replaceCreatesTheProfileWhenNoneExists() {
            when(profiles.findById(STUDENT)).thenReturn(Optional.empty());
            when(profiles.save(any(StudentProfile.class))).thenAnswer(call -> call.getArgument(0));

            StudentProfileResponse response = service.replace(STUDENT, withLinks(null));

            assertThat(response.fullName()).isEqualTo("An Nguyen");
            verify(profiles).save(any(StudentProfile.class));
            verify(profiles).saveAndFlush(any(StudentProfile.class));
        }

        @Test
        void ProfileService_replaceRejectsMissingRequiredFieldsAndSavesNothing() {
            assertThat(errorsOf(input("  ", null, "  ", null)))
                    .containsOnly(entry("fullName", "Required"), entry("contactEmail", "Required"));
            verifyNoInteractions(profiles, jdbc);
        }

        @Test
        void ProfileService_replaceReportsInvalidEmailAndPhone() {
            assertThat(errorsOf(input("An", "not-an-email", "12345", null)))
                    .containsOnlyKeys("contactEmail", "phone")
                    .containsEntry("contactEmail", "Invalid email");
            verifyNoInteractions(profiles, jdbc);
        }

        @Test
        void ProfileService_replaceRejectsAPhoneMadeOnlyOfSeparators() {
            // "()" is not blank, so it is validated and rejected instead of being treated as no phone.
            assertThat(errorsOf(input("An", "an@example.com", "()", null))).containsOnlyKeys("phone");
        }

        @Test
        void ProfileService_replaceAcceptsAnInternationalPhone() {
            existing();

            assertThat(service.replace(STUDENT, input("An", "an@example.com", "+84 901 234 567", null)).phone())
                    .isEqualTo("+84901234567");
        }

        @Test
        void ProfileService_replaceAcceptsValuesAtTheMaximumLengths() {
            existing();
            String text = "t".repeat(2000);
            String url = "https://example.com/" + "a".repeat(2028);

            StudentProfileResponse response = service.replace(STUDENT, new StudentProfileInput(
                    "n".repeat(200), "an@example.com", null, text, text, text, text,
                    Collections.nCopies(10, new PortfolioLinkDto("l".repeat(100), url))));

            assertThat(response.fullName()).hasSize(200);
            assertThat(response.education()).hasSize(2000);
            assertThat(response.portfolioLinks()).hasSize(10);
            assertThat(response.portfolioLinks().get(0).url()).hasSize(2048);
        }

        @Test
        void ProfileService_replaceRejectsValuesOneOverTheMaximumLengths() {
            String text = "t".repeat(2001);
            String url = "https://example.com/" + "a".repeat(2029);

            Map<String, String> errors = errorsOf(new StudentProfileInput(
                    "n".repeat(201), "an@example.com", null, text, text, text, text,
                    List.of(new PortfolioLinkDto("l".repeat(101), url))));

            assertThat(errors).containsOnlyKeys("fullName", "education", "skills", "experience", "availability",
                    "portfolioLinks[0].label", "portfolioLinks[0].url");
            assertThat(errors).containsEntry("fullName", "At most 200 characters")
                    .containsEntry("skills", "At most 2000 characters")
                    .containsEntry("portfolioLinks[0].label", "At most 100 characters");
            verifyNoInteractions(profiles, jdbc);
        }

        @Test
        void ProfileService_replaceRejectsElevenLinksAndDoesNotValidateTheEleventh() {
            List<PortfolioLinkDto> links =
                    new ArrayList<>(Collections.nCopies(10, new PortfolioLinkDto("a", "https://a.com")));
            links.add(new PortfolioLinkDto(null, null));

            // Links past the limit get no field errors of their own.
            assertThat(errorsOf(withLinks(links))).containsOnly(entry("portfolioLinks", "At most 10 links"));
            verifyNoInteractions(profiles, jdbc);
        }

        @Test
        void ProfileService_replaceRequiresLabelAndUrlForNullOrBlankLinks() {
            assertThat(errorsOf(withLinks(Arrays.asList(null, new PortfolioLinkDto(" ", " ")))))
                    .containsOnlyKeys("portfolioLinks[0].label", "portfolioLinks[0].url",
                            "portfolioLinks[1].label", "portfolioLinks[1].url");
        }

        @Test
        void ProfileService_replaceRejectsUrlsThatAreNotHttpLinksWithAHost() {
            for (String url : List.of("ftp://example.com", "javascript:alert(1)", "example.com",
                    "http:///path", "https://exa mple.com")) {
                assertThat(errorsOf(withLink("Site", url))).as(url).containsOnlyKeys("portfolioLinks[0].url");
            }
        }

        @Test
        void ProfileService_replaceRejectsAHostWithAnUnderscore() {
            // Possible defect: java.net.URI returns no host here, so a link that browsers may open is refused.
            assertThat(errorsOf(withLink("Site", "https://my_site.example.com")))
                    .containsOnlyKeys("portfolioLinks[0].url");
        }

        @Test
        void ProfileService_toResponseIsIncompleteWithoutANameOrAValidEmail() {
            assertThat(ProfileService.toResponse(new StudentProfile(STUDENT, null, "a@b.com"), List.of())
                    .complete()).isFalse();
            assertThat(ProfileService.toResponse(new StudentProfile(STUDENT, "  ", "a@b.com"), List.of())
                    .complete()).isFalse();
            assertThat(ProfileService.toResponse(new StudentProfile(STUDENT, "An", null), List.of())
                    .complete()).isFalse();
            assertThat(ProfileService.toResponse(new StudentProfile(STUDENT, "An", "bad"), List.of())
                    .complete()).isFalse();
            assertThat(ProfileService.toResponse(new StudentProfile(STUDENT, "An", "a@b.com"), List.of())
                    .complete()).isTrue();
        }
    }

    @Nested
    class ProfileControllerTests {
        private final ProfileService service = mock(ProfileService.class);
        private final ProfileController controller = new ProfileController(service);
        private final CurrentUser user = new CurrentUser(STUDENT, null);
        private final StudentProfileResponse response =
                new StudentProfileResponse("An", "a@b.com", null, null, null, null, null, List.of(), true);

        @Test
        void ProfileController_getReturnsTheCallersProfile() {
            when(service.get(STUDENT)).thenReturn(response);

            assertThat(controller.get(user)).isSameAs(response);
        }

        @Test
        void ProfileController_replacePassesTheBodyToTheService() {
            StudentProfileInput body = withLinks(List.of());
            when(service.replace(STUDENT, body)).thenReturn(response);

            assertThat(controller.replace(user, body)).isSameAs(response);
        }

        @Test
        void ProfileController_replaceTurnsAMissingBodyIntoAnEmptyInput() {
            StudentProfileInput empty = new StudentProfileInput(null, null, null, null, null, null, null, null);
            when(service.replace(STUDENT, empty)).thenReturn(response);

            assertThat(controller.replace(user, null)).isSameAs(response);
            verify(service).replace(STUDENT, empty);
        }

        @Test
        void ProfileController_replaceLetsValidationErrorsThrough() {
            BadRequestException failure = new BadRequestException("Invalid data");
            StudentProfileInput body = withLinks(null);
            when(service.replace(STUDENT, body)).thenThrow(failure);

            assertThatThrownBy(() -> controller.replace(user, body)).isSameAs(failure);
        }

        @Test
        void ProfileController_getFailsWithoutAnAuthenticatedUser() {
            assertThatThrownBy(() -> controller.get(null)).isInstanceOf(NullPointerException.class);
            verifyNoInteractions(service);
        }
    }

    @Nested
    class StudentProfileTests {
        @Test
        void StudentProfile_constructorSetsOnlyTheIdNameAndEmail() {
            StudentProfile profile = new StudentProfile(STUDENT, "An", "a@b.com");

            assertThat(profile.getStudentAccountId()).isEqualTo(STUDENT);
            assertThat(profile.getFullName()).isEqualTo("An");
            assertThat(profile.getContactEmail()).isEqualTo("a@b.com");
            assertThat(profile.getPhone()).isNull();
            assertThat(profile.getEducation()).isNull();
            assertThat(profile.getSkills()).isNull();
            assertThat(profile.getExperience()).isNull();
            assertThat(profile.getAvailability()).isNull();
        }

        @Test
        void StudentProfile_noArgumentConstructorLeavesTheProfileEmpty() {
            StudentProfile profile = new StudentProfile();

            assertThat(profile.getStudentAccountId()).isNull();
            assertThat(profile.getFullName()).isNull();
        }

        @Test
        void StudentProfile_settersChangeTheNameAndEmailWithoutValidation() {
            StudentProfile profile = new StudentProfile(STUDENT, "An", "a@b.com");

            profile.setFullName("");
            profile.setContactEmail("bad");

            assertThat(profile.getFullName()).isEmpty();
            assertThat(profile.getContactEmail()).isEqualTo("bad");
        }

        @Test
        void StudentProfile_replaceOverwritesEveryFieldIncludingWithNull() {
            StudentProfile profile = new StudentProfile(STUDENT, "An", "a@b.com");

            profile.replace("B", "b@c.com", "0901234567", "edu", "skills", "exp", "now");

            assertThat(profile.getFullName()).isEqualTo("B");
            assertThat(profile.getContactEmail()).isEqualTo("b@c.com");
            assertThat(profile.getPhone()).isEqualTo("0901234567");
            assertThat(profile.getEducation()).isEqualTo("edu");
            assertThat(profile.getSkills()).isEqualTo("skills");
            assertThat(profile.getExperience()).isEqualTo("exp");
            assertThat(profile.getAvailability()).isEqualTo("now");

            profile.replace(null, null, null, null, null, null, null);

            assertThat(profile.getStudentAccountId()).isEqualTo(STUDENT);
            assertThat(profile.getFullName()).isNull();
            assertThat(profile.getPhone()).isNull();
            assertThat(profile.getAvailability()).isNull();
        }
    }

    @Nested
    class DataTypeTests {
        @Test
        void PortfolioLinkDto_keepsItsValuesAndAllowsNull() {
            PortfolioLinkDto link = new PortfolioLinkDto("Git", null);

            assertThat(link.label()).isEqualTo("Git");
            assertThat(link.url()).isNull();
        }

        @Test
        void StudentProfileInput_keepsItsValuesAndAllowsNullLinks() {
            StudentProfileInput in = input("An", "a@b.com", "0901234567", null);

            assertThat(in.fullName()).isEqualTo("An");
            assertThat(in.contactEmail()).isEqualTo("a@b.com");
            assertThat(in.phone()).isEqualTo("0901234567");
            assertThat(in.portfolioLinks()).isNull();
        }

        @Test
        void StudentProfileResponse_comparesByValue() {
            StudentProfileResponse first =
                    new StudentProfileResponse("An", null, null, null, null, null, null, List.of(), false);

            assertThat(first).isEqualTo(
                    new StudentProfileResponse("An", null, null, null, null, null, null, List.of(), false));
            assertThat(first).isNotEqualTo(
                    new StudentProfileResponse("An", null, null, null, null, null, null, List.of(), true));
        }

        @Test
        void StudentProfileRepository_isAJpaRepository() {
            assertThat(JpaRepository.class).isAssignableFrom(StudentProfileRepository.class);
        }
    }
}
