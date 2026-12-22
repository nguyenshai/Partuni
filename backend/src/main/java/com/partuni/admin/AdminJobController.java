package com.partuni.admin;

import com.partuni.common.security.CurrentUser;
import com.partuni.job.domain.Visibility;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** UC18 Moderate job postings. ADMINISTRATOR only (SecurityConfig). */
@RestController
@RequestMapping("/admin/jobs")
public class AdminJobController {

    private final AdminJobService service;

    public AdminJobController(AdminJobService service) {
        this.service = service;
    }

    @GetMapping
    public List<AdminJobSummary> list(@RequestParam(required = false) String keyword,
                                      @RequestParam(required = false) Visibility visibility) {
        return service.list(keyword, visibility);
    }

    @GetMapping("/{id}")
    public AdminJobDetail get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping("/{id}/hide")
    public AdminJobDetail hide(@AuthenticationPrincipal CurrentUser admin, @PathVariable UUID id,
                               @RequestBody HideJobRequest request) {
        return service.hide(admin.accountId(), id, request);
    }

    @PostMapping("/{id}/restore")
    public AdminJobDetail restore(@AuthenticationPrincipal CurrentUser admin, @PathVariable UUID id,
                                  @RequestBody RestoreJobRequest request) {
        return service.restore(admin.accountId(), id, request);
    }
}
