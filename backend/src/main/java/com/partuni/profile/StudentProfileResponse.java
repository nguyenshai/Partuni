package com.partuni.profile;

import java.util.List;

/** GET/PUT /profile response: the input fields plus {@code complete} (BR05). */
public record StudentProfileResponse(String fullName, String contactEmail, String phone, String education,
                                     String skills, String experience, String availability,
                                     List<PortfolioLinkDto> portfolioLinks, boolean complete) {
}
