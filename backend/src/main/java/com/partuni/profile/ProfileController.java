package com.partuni.profile;

import com.partuni.common.security.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** UC03 Manage student profile (api.md v1.2). */
@RestController
@RequestMapping("/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public StudentProfileResponse get(@AuthenticationPrincipal CurrentUser user) {
        return profileService.get(user.accountId());
    }

    @PutMapping
    public StudentProfileResponse replace(@AuthenticationPrincipal CurrentUser user,
                                          @RequestBody(required = false) StudentProfileInput input) {
        StudentProfileInput body = input == null
                ? new StudentProfileInput(null, null, null, null, null, null, null, null) : input;
        return profileService.replace(user.accountId(), body);
    }
}
