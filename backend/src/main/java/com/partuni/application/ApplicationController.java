package com.partuni.application;

import com.partuni.common.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    /** 201 for a new application, 200 with the existing one on a retry (A16 step 3). */
    @PostMapping("/jobs/{jobId}/applications")
    public ResponseEntity<ApplicationResponse> apply(@AuthenticationPrincipal CurrentUser user,
                                                     @PathVariable UUID jobId,
                                                     @RequestBody ApplyRequest request) {
        ApplyResult result = applicationService.apply(user.accountId(), jobId, request);
        return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK).body(result.application());
    }

    @GetMapping("/applications/{id}")
    public ApplicationSummary get(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return applicationService.getOwn(user.accountId(), id);
    }
}
