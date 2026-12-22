package com.partuni.company;

import com.partuni.common.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/recruiter/company")
public class CompanyController {

    private final CompanyService companyService;
    private final VerificationService verificationService;

    public CompanyController(CompanyService companyService, VerificationService verificationService) {
        this.companyService = companyService;
        this.verificationService = verificationService;
    }

    @GetMapping
    public CompanyResponse get(@AuthenticationPrincipal CurrentUser user) {
        return companyService.get(user.accountId());
    }

    @PutMapping
    public CompanyResponse put(@AuthenticationPrincipal CurrentUser user, @Valid @RequestBody CompanyRequest request) {
        return companyService.save(user.accountId(), request);
    }

    /** UC11 A2: ask an administrator to verify the company. 409 if a request is pending or the company is verified. */
    @PostMapping("/verification")
    @ResponseStatus(HttpStatus.CREATED)
    public VerificationResponse requestVerification(@AuthenticationPrincipal CurrentUser user,
                                                    @RequestBody VerificationInput input) {
        return verificationService.request(user.accountId(), input);
    }
}
