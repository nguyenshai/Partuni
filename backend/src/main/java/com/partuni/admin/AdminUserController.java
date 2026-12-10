package com.partuni.admin;

import com.partuni.auth.AccountState;
import com.partuni.auth.Role;
import com.partuni.common.security.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** UC17 Manage users (api.md v1.2). ADMINISTRATOR only (SecurityConfig). */
@RestController
@RequestMapping("/admin/users")
public class AdminUserController {

    private final AdminUserService service;

    public AdminUserController(AdminUserService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserSummary> list(@RequestParam(required = false) String query,
                                  @RequestParam(required = false) Role role,
                                  @RequestParam(required = false) AccountState state) {
        return service.list(query, role, state);
    }

    @GetMapping("/{id}")
    public UserDetail get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping("/{id}/suspend")
    public UserDetail suspend(@AuthenticationPrincipal CurrentUser admin, @PathVariable UUID id,
                              @RequestBody(required = false) StateChangeRequest request) {
        return service.suspend(admin.accountId(), id, request == null ? null : request.reason());
    }

    @PostMapping("/{id}/reactivate")
    public UserDetail reactivate(@AuthenticationPrincipal CurrentUser admin, @PathVariable UUID id,
                                 @RequestBody(required = false) StateChangeRequest request) {
        return service.reactivate(admin.accountId(), id, request == null ? null : request.reason());
    }
}
