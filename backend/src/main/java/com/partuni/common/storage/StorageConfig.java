package com.partuni.common.storage;

import com.cloudinary.Cloudinary;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Cloudinary when CLOUDINARY_URL is set (Render), otherwise in-memory storage (tests, local runs). */
@Configuration
public class StorageConfig {

    private static final Logger log = LoggerFactory.getLogger(StorageConfig.class);

    @Bean
    CVStorage cvStorage(@Value("${CLOUDINARY_URL:}") String cloudinaryUrl) {
        if (cloudinaryUrl == null || cloudinaryUrl.isBlank()) {
            log.warn("CLOUDINARY_URL is not set: CV files are kept in memory and lost on restart");
            return new InMemoryCVStorage();
        }
        return new CloudinaryCVStorage(new Cloudinary(cloudinaryUrl));
    }
}
