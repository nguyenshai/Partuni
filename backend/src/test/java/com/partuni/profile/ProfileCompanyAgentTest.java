package com.partuni.profile;

import com.partuni.common.error.BadRequestException;
import com.partuni.company.CompanyRepository;
import com.partuni.company.CompanyRequest;
import com.partuni.company.CompanyService;
import com.partuni.company.VerificationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Clock;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ProfileCompanyAgentTest {
    private final UUID owner = UUID.randomUUID();
    private final StudentProfileRepository profiles = mock(StudentProfileRepository.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final ProfileService service = new ProfileService(profiles, jdbc, Clock.systemUTC());

    @ParameterizedTest
    @ValueSource(ints = {1, 199, 200})
    void generateValidNameBoundaryCases(int length) {
        when(profiles.findById(owner)).thenReturn(Optional.of(new StudentProfile(owner, null, null)));
        String name = "X".repeat(length);
        var result = service.replace(owner, new StudentProfileInput(name, "user@partuni.test", "(090) 123-4567",
                null, null, null, null, List.of(new PortfolioLinkDto(" Work ", " https://example.org "))));
        assertThat(result.fullName()).isEqualTo(name);
        assertThat(result.phone()).isEqualTo("0901234567");
        assertThat(result.portfolioLinks()).containsExactly(new PortfolioLinkDto("Work", "https://example.org"));
        assertThat(result.complete()).isTrue();
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 201})
    void generateInvalidNameBoundaryCases(int length) {
        assertThatThrownBy(() -> service.replace(owner, new StudentProfileInput("X".repeat(length),
                "user@partuni.test", null, null, null, null, null, List.of())))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("fullName");
        verifyNoInteractions(profiles, jdbc);
    }

    @Test
    void firstCompanySaveNormalizesPhoneAndReturnsCompleteProfile() {
        CompanyRepository companies = mock(CompanyRepository.class);
        CompanyService company = new CompanyService(companies, mock(VerificationService.class),
                mock(PlatformTransactionManager.class));
        assertThat(company.get(owner).complete()).isFalse();
        when(companies.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
        var saved = company.save(owner, new CompanyRequest("PartUni Test", "Recruitment", "HCMC",
                "a@partuni.test", null, "(090) 123-4567", "Education"));
        assertThat(saved.complete()).isTrue();
        assertThat(saved.phone()).isEqualTo("0901234567");
    }
}
