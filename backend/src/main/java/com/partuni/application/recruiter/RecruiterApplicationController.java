package com.partuni.application.recruiter;

import com.partuni.common.web.PageParams;
import com.partuni.application.domain.Pdf;
import com.partuni.application.domain.ApplicationStatus;
import com.partuni.common.security.CurrentUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** UC13–UC15 for the recruiter who owns the job (api.md v1.2). */
@RestController
@RequestMapping("/recruiter")
public class RecruiterApplicationController {

    private final RecruiterApplicationService service;

    public RecruiterApplicationController(RecruiterApplicationService service) {
        this.service = service;
    }

    @GetMapping("/jobs/{jobId}/applications")
    public List<ApplicantSummary> list(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID jobId,
                                       @RequestParam(required = false) ApplicationStatus status,
                                       @RequestParam(required = false) Integer page,
                                       @RequestParam(required = false) Integer size) {
        return service.listForJob(user.accountId(), jobId, status, PageParams.of(page, size));
    }

    @GetMapping("/applications/{id}")
    public RecruiterApplicationDetail get(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return service.get(user.accountId(), id);
    }

    @GetMapping("/applications/{id}/cv")
    public ResponseEntity<byte[]> cv(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return Pdf.attachment(service.submittedCv(user.accountId(), id));
    }

    @PostMapping("/applications/{id}/decision")
    public RecruiterApplicationDetail decide(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id,
                                             @RequestBody(required = false) DecisionRequest request) {
        return service.decide(user.accountId(), id, request);
    }
}
