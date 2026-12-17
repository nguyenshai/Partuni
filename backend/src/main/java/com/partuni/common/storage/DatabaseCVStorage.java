package com.partuni.common.storage;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** D5: the PDF bytes live in cv_file_content (bytea) in the same PostgreSQL database as the metadata. */
@Component
public class DatabaseCVStorage implements CVStorage {

    private final JdbcTemplate jdbc;

    public DatabaseCVStorage(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void store(UUID cvVersionId, byte[] pdf) {
        jdbc.update("insert into cv_file_content (cv_version_id, content) values (?, ?)", cvVersionId, pdf);
    }

    @Override
    public Optional<byte[]> load(UUID cvVersionId) {
        List<byte[]> rows = jdbc.query("select content from cv_file_content where cv_version_id = ?",
                (rs, i) -> rs.getBytes(1), cvVersionId);
        return rows.stream().findFirst();
    }
}
