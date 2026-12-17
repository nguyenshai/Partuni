package com.partuni.job.student;

import com.partuni.job.domain.JobDetail;
import com.partuni.job.domain.JobSearchCriteria;
import com.partuni.common.security.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** UC06 browse, UC07 search and filter, UC08 job details (student). */
@RestController
@RequestMapping("/jobs")
public class JobController {

    private final StudentJobService studentJobService;

    public JobController(StudentJobService studentJobService) {
        this.studentJobService = studentJobService;
    }

    @GetMapping
    public List<JobSummary> search(@RequestParam(required = false) String keyword,
                                   @RequestParam(required = false) String city,
                                   @RequestParam(required = false) Long salaryMin,
                                   @RequestParam(required = false) Long salaryMax,
                                   @RequestParam(required = false) String skills) {
        return studentJobService.search(JobSearchCriteria.of(keyword, city, salaryMin, salaryMax, skills));
    }

    @GetMapping("/{id}")
    public JobDetail detail(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return studentJobService.getForStudent(user.accountId(), id);
    }
}
