package com.partuni.architecture;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** Guards the folder rules of the rewrite design (§5) by reading the sources. */
class ArchitectureTest {

    private static final Path MAIN = Path.of("src/main/java/com/partuni");

    /** Files under {@code folder} whose text matches {@code regex}. */
    private static List<String> matching(String folder, String regex) throws IOException {
        Pattern pattern = Pattern.compile(regex);
        try (Stream<Path> files = Files.walk(MAIN.resolve(folder))) {
            List<Path> java = files.filter(p -> p.toString().endsWith(".java")).toList();
            assertThat(java).as("sources under " + folder).isNotEmpty();
            return java.stream().filter(p -> pattern.matcher(read(p)).find())
                    .map(p -> MAIN.relativize(p).toString().replace('\\', '/')).toList();
        }
    }

    private static String read(Path p) {
        try {
            return Files.readString(p);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void studentAndRecruiterSidesDoNotImportEachOther() throws IOException {
        for (String feature : List.of("job", "application")) {
            assertThat(matching(feature + "/student", "import com\\.partuni\\.\\w+\\.recruiter\\.")).isEmpty();
            assertThat(matching(feature + "/recruiter", "import com\\.partuni\\.\\w+\\.student\\.")).isEmpty();
        }
    }

    @Test
    void jobDoesNotReadTheApplicationFeature() throws IOException {
        assertThat(matching("job", "(?i)\\bfrom application\\b|import com\\.partuni\\.application\\.")).isEmpty();
    }

    @Test
    void onlyTheProfileFeatureReadsPortfolioLinks() throws IOException {
        assertThat(matching("", "\\bportfolio_link\\b")).allMatch(f -> f.startsWith("profile/"));
    }
}
