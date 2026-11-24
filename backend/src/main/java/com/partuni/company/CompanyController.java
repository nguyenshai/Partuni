package com.partuni.company;

import com.partuni.common.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/recruiter/company")
public class CompanyController {

    private final CompanyService companyService;

    public CompanyController(CompanyService companyService) {
        this.companyService = companyService;
    }

    @GetMapping
    public CompanyResponse get(@AuthenticationPrincipal CurrentUser user) {
        return companyService.get(user.accountId());
    }

    @PutMapping
    public CompanyResponse put(@AuthenticationPrincipal CurrentUser user, @Valid @RequestBody CompanyRequest request) {
        return companyService.save(user.accountId(), request);
    }
}
