package com.partuni.admin;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;

import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the hide reasons shown to the recruiter; the database rows are faked. */
class JobModerationReasonsTest {
    private final UUID hidden = UUID.randomUUID();
    private final UUID restored = UUID.randomUUID();
    private final List<String> sqls = new ArrayList<>();
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class, call -> {
        if (call.getMethod().getName().equals("query") && call.getArgument(1) instanceof RowCallbackHandler handler) {
            sqls.add(call.getArgument(0));
            handler.processRow(row(hidden, "HIDE", "Misleading content: seen twice"));
            handler.processRow(row(restored, "RESTORE", "Checked"));
        }
        return null;
    });
    private final JobModerationReasons reasons = new JobModerationReasons(jdbc);

    private static ResultSet row(UUID id, String action, String reason) throws Exception {
        ResultSet rs = mock(ResultSet.class);
        when(rs.getObject("job_id", UUID.class)).thenReturn(id);
        when(rs.getString("action")).thenReturn(action);
        when(rs.getString("reason")).thenReturn(reason);
        return rs;
    }

    @Test
    void noJobsMeansNoQuery() {
        JdbcTemplate untouched = mock(JdbcTemplate.class);
        assertThat(new JobModerationReasons(untouched).hideReasons(List.of())).isEmpty();
        verifyNoInteractions(untouched);
    }

    @Test
    void onlyJobsWhoseNewestRowIsAHideHaveAReason() {
        Map<UUID, String> found = reasons.hideReasons(List.of(hidden, restored));

        assertThat(found).containsOnlyKeys(hidden).containsEntry(hidden, "Misleading content: seen twice");
        assertThat(sqls.get(0)).contains("in (?,?)");
    }
}
