package com.partuni.common.storage;

import com.cloudinary.Cloudinary;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

/**
 * Cloudinary when CLOUDINARY_URL is set. Without it, tests and local runs use in-memory storage,
 * but the prod profile refuses to start: CV files must never silently disappear on Render.
 */
@Configuration
public class StorageConfig {

    private static final Logger log = LoggerFactory.getLogger(StorageConfig.class);

    @Bean
    CVStorage cvStorage(@Value("${CLOUDINARY_URL:}") String cloudinaryUrl, Environment environment) {
        if (cloudinaryUrl != null && !cloudinaryUrl.isBlank()) {
            return new CloudinaryCVStorage(new Cloudinary(cloudinaryUrl));
        }
        if (environment.acceptsProfiles(Profiles.of("prod"))) {
            throw new IllegalStateException("CLOUDINARY_URL must be set in the prod profile (CV storage)");
        }
        log.warn("CLOUDINARY_URL is not set: CV files are kept in memory and lost on restart");
        return new InMemoryCVStorage();
    }
}
