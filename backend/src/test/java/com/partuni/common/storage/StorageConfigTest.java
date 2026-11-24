package com.partuni.common.storage;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class StorageConfigTest {

    @Test
    void prodWithoutCloudinaryUrlRefusesToStart() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");

        assertThatThrownBy(() -> new StorageConfig().cvStorage("", env))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("CLOUDINARY_URL");
    }

    @Test
    void nonProdWithoutCloudinaryUrlUsesMemory() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("local");

        assertThat(new StorageConfig().cvStorage("", env)).isInstanceOf(InMemoryCVStorage.class);
    }

    @Test
    void cloudinaryUrlSelectsCloudinary() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");

        assertThat(new StorageConfig().cvStorage("cloudinary://key:secret@demo", env))
                .isInstanceOf(CloudinaryCVStorage.class);
    }
}
