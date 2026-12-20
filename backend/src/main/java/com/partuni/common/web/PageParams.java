package com.partuni.common.web;

import com.partuni.common.error.BadRequestException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.Map;
import java.util.Optional;

/** Optional `page` (0-based) and `size` query params. With neither, the caller returns the full list. */
public final class PageParams {

    private static final int DEFAULT_SIZE = 20;
    private static final int MAX_SIZE = 50;

    private PageParams() {
    }

    public static Optional<Pageable> of(Integer page, Integer size) {
        if (page == null && size == null) {
            return Optional.empty();
        }
        int p = page == null ? 0 : page;
        int s = size == null ? DEFAULT_SIZE : size;
        if (p < 0) {
            throw new BadRequestException("Page must be 0 or more", Map.of("page", "Must be 0 or more"));
        }
        if (s < 1 || s > MAX_SIZE) {
            throw new BadRequestException("Page size must be between 1 and " + MAX_SIZE,
                    Map.of("size", "Must be between 1 and " + MAX_SIZE));
        }
        return Optional.of(PageRequest.of(p, s));
    }
}
