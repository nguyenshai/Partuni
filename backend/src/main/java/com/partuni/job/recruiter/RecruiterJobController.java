package com.partuni.job.recruiter;

import com.partuni.job.domain.JobInput;
import com.partuni.job.domain.JobStatus;
import com.partuni.job.domain.JobDetail;
import com.partuni.common.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** UC12 Manage job postings (api.md "Recruiter: job postings"). */
@RestController
@RequestMapping("/recruiter/jobs")
public class RecruiterJobController {

    private final RecruiterJobService recruiterJobService;

    public RecruiterJobController(RecruiterJobService recruiterJobService) {
        this.recruiterJobService = recruiterJobService;
    }

    @GetMapping
    public List<RecruiterJobSummary> list(@AuthenticationPrincipal CurrentUser user,
                                          @RequestParam(required = false) JobStatus state) {
        return recruiterJobService.listOwn(user.accountId(), state);
    }

    @GetMapping("/{id}")
    public JobDetail get(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return recruiterJobService.getOwn(user.accountId(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public JobDetail create(@AuthenticationPrincipal CurrentUser user, @Valid @RequestBody JobInput input) {
        return recruiterJobService.create(user.accountId(), input);
    }

    @PutMapping("/{id}")
    public JobDetail update(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id,
                            @Valid @RequestBody JobInput input) {
        return recruiterJobService.update(user.accountId(), id, input);
    }

    @PostMapping("/{id}/publish")
    public JobDetail publish(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return recruiterJobService.publish(user.accountId(), id);
    }

    @PostMapping("/{id}/close")
    public JobDetail close(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return recruiterJobService.close(user.accountId(), id);
    }

    @PostMapping("/{id}/reopen")
    public JobDetail reopen(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id,
                            @Valid @RequestBody ReopenRequest request) {
        return recruiterJobService.reopen(user.accountId(), id, request.deadline());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        recruiterJobService.delete(user.accountId(), id);
    }
}
