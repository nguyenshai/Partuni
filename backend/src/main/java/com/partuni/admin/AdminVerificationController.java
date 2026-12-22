package com.partuni.admin;

import com.partuni.common.security.CurrentUser;
import com.partuni.company.VerificationDecision;
import com.partuni.company.VerificationDetail;
import com.partuni.company.VerificationService;
import com.partuni.company.VerificationStatus;
import com.partuni.company.VerificationSummary;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** UC19 Verify company account. ADMINISTRATOR only (SecurityConfig). */
@RestController
@RequestMapping("/admin/verifications")
public class AdminVerificationController {

    private final VerificationService service;

    public AdminVerificationController(VerificationService service) {
        this.service = service;
    }

    @GetMapping
    public List<VerificationSummary> list(@RequestParam(required = false) VerificationStatus status) {
        return service.list(status);
    }

    @GetMapping("/{id}")
    public VerificationDetail get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping("/{id}/decision")
    public VerificationDetail decide(@AuthenticationPrincipal CurrentUser admin, @PathVariable UUID id,
                                     @RequestBody VerificationDecision request) {
        return service.decide(admin.accountId(), id, request);
    }
}
