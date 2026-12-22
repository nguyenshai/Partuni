package com.partuni.company;

import com.partuni.auth.AccountRepository;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * UC11 A2/A3 and UC19. The status of a company is that of its newest request, and
 * {@code Company.verified} mirrors "the newest request is VERIFIED" so job lists need no join.
 * Decision check order: 404, 400, 409 (stale version, or not PENDING any more).
 */
@Service
public class VerificationService {

    static final int NAME_MAX = 200;
    static final int REFERENCE_MAX = 100;
    static final int NOTE_MAX = 500;

    private final VerificationRepository requests;
    private final CompanyRepository companies;
    private final AccountRepository accounts;
    private final Clock clock;

    public VerificationService(VerificationRepository requests, CompanyRepository companies,
                               AccountRepository accounts, Clock clock) {
        this.requests = requests;
        this.companies = companies;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Optional<VerificationRequest> newest(UUID companyId) {
        return requests.findFirstByCompanyIdOrderBySubmittedAtDescIdDesc(companyId);
    }

    /** UC11 A2. 400 incomplete profile or bad fields, 409 a request is pending or the company is verified. */
    @Transactional
    public VerificationResponse request(UUID recruiterId, VerificationInput in) {
        Company company = companies.findByRecruiterAccountId(recruiterId).orElse(null);
        Map<String, String> errors = new LinkedHashMap<>();
        if (company == null || !company.isComplete()) {
            errors.put("company", "Complete your company profile first");
        }
        String name = in.businessName() == null ? "" : in.businessName().trim();
        String reference = in.businessReference() == null ? "" : in.businessReference().trim();
        if (name.isEmpty()) {
            errors.put("businessName", "Required");
        } else if (name.length() > NAME_MAX) {
            errors.put("businessName", "At most 200 characters");
        }
        if (reference.isEmpty()) {
            errors.put("businessReference", "Required");
        } else if (reference.length() > REFERENCE_MAX) {
            errors.put("businessReference", "At most 100 characters");
        }
        if (!errors.isEmpty()) {
            throw new BadRequestException("Invalid data: " + String.join(", ", errors.keySet()), errors);
        }
        VerificationRequest last = newest(company.getId()).orElse(null);
        if (last != null && last.getStatus() == VerificationStatus.PENDING) {
            throw new ConflictException("A verification request is already waiting for review");
        }
        if (last != null && last.getStatus() == VerificationStatus.VERIFIED) {
            throw new ConflictException("This company is already verified");
        }
        return VerificationResponse.from(requests.saveAndFlush(
                new VerificationRequest(company.getId(), company.getName(), name, reference, clock.instant())));
    }

    /**
     * UC11 A3: called when the company name changed. A VERIFIED company loses the badge at once and a new
     * PENDING request (same business details, new name) is opened. A PENDING request takes the new name,
     * which also changes its version, so an admin deciding on the old data gets a 409.
     */
    void onRenamed(Company company) {
        VerificationRequest last = newest(company.getId()).orElse(null);
        if (last == null) {
            return;
        }
        if (last.getStatus() == VerificationStatus.VERIFIED) {
            company.markVerified(false);
            requests.saveAndFlush(new VerificationRequest(company.getId(), company.getName(), last.getBusinessName(),
                    last.getBusinessReference(), clock.instant()));
        } else if (last.getStatus() == VerificationStatus.PENDING) {
            last.renamedTo(company.getName());
            requests.saveAndFlush(last);
        }
    }

    @Transactional(readOnly = true)
    public List<VerificationSummary> list(VerificationStatus status) {
        List<VerificationRequest> found = status == null ? requests.findAllByOrderBySubmittedAtDescIdDesc()
                : requests.findByStatusOrderBySubmittedAtDescIdDesc(status);
        return found.stream().map(VerificationSummary::from).toList();
    }

    @Transactional(readOnly = true)
    public VerificationDetail get(UUID id) {
        return detail(find(id));
    }

    @Transactional
    public VerificationDetail decide(UUID adminId, UUID id, VerificationDecision in) {
        VerificationRequest request = find(id);
        Map<String, String> errors = new LinkedHashMap<>();
        if (in.decision() == null) {
            errors.put("decision", "Required");
        }
        String note = in.note() == null ? "" : in.note().trim();
        if (note.isEmpty()) {
            errors.put("note", "Required");
        } else if (note.length() > NOTE_MAX) {
            errors.put("note", "At most 500 characters");
        }
        if (in.version() == null) {
            errors.put("version", "Required");
        }
        if (!errors.isEmpty()) {
            throw new BadRequestException("Invalid data: " + String.join(", ", errors.keySet()), errors);
        }
        if (request.getVersion() == null || request.getVersion() != in.version()) {
            throw new ConflictException("This request changed since you opened it; reload and try again");
        }
        if (request.getStatus() != VerificationStatus.PENDING) {
            throw new ConflictException("This request was already decided");
        }
        VerificationStatus result = in.decision() == VerificationDecision.Decision.VERIFIED
                ? VerificationStatus.VERIFIED : VerificationStatus.REJECTED;
        request.decide(result, note, adminId, clock.instant());
        requests.saveAndFlush(request);
        Company company = companies.findById(request.getCompanyId())
                .orElseThrow(() -> new NotFoundException("Company not found"));
        company.markVerified(result == VerificationStatus.VERIFIED);
        companies.saveAndFlush(company);
        return detail(request);
    }

    private VerificationRequest find(UUID id) {
        return requests.findById(id).orElseThrow(() -> new NotFoundException("Verification request not found"));
    }

    private VerificationDetail detail(VerificationRequest r) {
        Company c = companies.findById(r.getCompanyId()).orElseThrow(() -> new NotFoundException("Company not found"));
        String reviewer = r.getReviewerAccountId() == null ? null
                : accounts.findById(r.getReviewerAccountId()).map(a -> a.getEmail()).orElse(null);
        List<VerificationDetail.HistoryEntry> history = requests.findByCompanyIdOrderBySubmittedAtDescIdDesc(c.getId())
                .stream().map(h -> new VerificationDetail.HistoryEntry(h.getId(), h.getStatus(), h.getBusinessName(),
                        h.getReviewNote(), h.getSubmittedAt(), h.getReviewedAt())).toList();
        return new VerificationDetail(r.getId(), r.getCompanyName(), r.getBusinessName(), r.getBusinessReference(),
                r.getStatus(), r.getReviewNote(), reviewer, r.getSubmittedAt(), r.getReviewedAt(), r.getVersion(),
                new VerificationDetail.CompanyInfo(c.getName(), c.getDescription(), c.getCity(), c.getContactEmail(),
                        c.getWebsite(), c.getPhone(), c.getIndustry()),
                history);
    }
}
