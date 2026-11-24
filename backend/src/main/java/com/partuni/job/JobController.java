package com.partuni.job;

import com.partuni.common.security.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** UC06 browse, UC07 search and filter, UC08 job details (student). */
@RestController
@RequestMapping("/jobs")
public class JobController {

    private final JobService jobService;

    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    @GetMapping
    public List<JobSummary> search(@RequestParam(required = false) String keyword,
                                   @RequestParam(required = false) String city,
                                   @RequestParam(required = false) Long salaryMin,
                                   @RequestParam(required = false) Long salaryMax,
                                   @RequestParam(required = false) String skills) {
        return jobService.search(JobSearchCriteria.of(keyword, city, salaryMin, salaryMax, skills));
    }

    @GetMapping("/{id}")
    public JobDetail detail(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return jobService.getForStudent(user.accountId(), id);
    }
}
