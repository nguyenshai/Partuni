package com.partuni.job.student;

import com.partuni.common.web.PageParams;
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
                                   @RequestParam(required = false) String payPeriod,
                                   @RequestParam(required = false) String skills,
                                   @RequestParam(required = false) String slots,
                                   @RequestParam(required = false) Integer page,
                                   @RequestParam(required = false) Integer size) {
        return studentJobService.search(JobSearchCriteria.of(keyword, city, salaryMin, salaryMax, payPeriod, skills, slots),
                PageParams.of(page, size));
    }

    @GetMapping("/{id}")
    public JobDetail detail(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id) {
        return studentJobService.getForStudent(user.accountId(), id);
    }
}
