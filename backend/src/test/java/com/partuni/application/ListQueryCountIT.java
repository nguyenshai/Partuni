package com.partuni.application;

import com.partuni.support.FlowIT;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Lists must not query the database once per row (rewrite design §5). */
@TestPropertySource(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
class ListQueryCountIT extends FlowIT {

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    /** Statements Hibernate prepares while answering one GET that returns {@code rows} items. */
    private long statements(String path, User user, int rows) throws Exception {
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.clear();
        mvc.perform(get(path).header("Authorization", user.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(rows));
        return statistics.getPrepareStatementCount();
    }

    @Test
    void studentApplicationListUsesTheSameQueriesForOneAndFourRows() throws Exception {
        User student = newUser("Le Van An", "STUDENT");
        applyTo(student, publishedJob(recruiterWithCompany("One Co"), "First"));
        long one = statements("/applications", student, 1);
        for (String company : new String[] {"Two Co", "Three Co", "Four Co"}) {
            applyTo(student, publishedJob(recruiterWithCompany(company), company));
        }

        assertThat(statements("/applications", student, 4)).isEqualTo(one);
    }

    @Test
    void applicantListUsesTheSameQueriesForOneAndFourRows() throws Exception {
        User recruiter = recruiterWithCompany("Count Co");
        String job = publishedJob(recruiter, "Barista");
        applyTo(newUser("Student One", "STUDENT"), job);
        String path = "/recruiter/jobs/" + job + "/applications";
        long one = statements(path, recruiter, 1);
        for (int i = 2; i <= 4; i++) {
            applyTo(newUser("Student " + i, "STUDENT"), job);
        }

        assertThat(statements(path, recruiter, 4)).isEqualTo(one);
    }
}
