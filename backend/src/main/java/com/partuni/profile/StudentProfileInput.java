package com.partuni.profile;

import java.util.List;

/** PUT /profile body (api.md v1.2, UC03). Replaces the whole profile, portfolio links included. */
public record StudentProfileInput(String fullName, String contactEmail, String phone, String education,
                                  String skills, String experience, String availability,
                                  List<PortfolioLinkDto> portfolioLinks) {
}
