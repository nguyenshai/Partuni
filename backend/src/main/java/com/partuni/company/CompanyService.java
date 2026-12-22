package com.partuni.company;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Optional;
import java.util.UUID;

@Service
public class CompanyService {

    private final CompanyRepository companies;
    private final VerificationService verifications;
    private final TransactionTemplate tx;

    public CompanyService(CompanyRepository companies, VerificationService verifications,
                          PlatformTransactionManager txManager) {
        this.companies = companies;
        this.verifications = verifications;
        this.tx = new TransactionTemplate(txManager);
    }

    @Transactional(readOnly = true)
    public Optional<Company> findByRecruiter(UUID recruiterId) {
        return companies.findByRecruiterAccountId(recruiterId);
    }

    @Transactional(readOnly = true)
    public CompanyResponse get(UUID recruiterId) {
        return findByRecruiter(recruiterId)
                .map(c -> CompanyResponse.from(c, verifications.newest(c.getId()).orElse(null)))
                .orElse(CompanyResponse.EMPTY);
    }

    /**
     * Creates the company on the first save, then updates it (UC11 minimal, D9). Two concurrent
     * first saves (double tap, retry) race on UNIQUE(recruiter_account_id): the loser's transaction
     * rolls back and the save is repeated as an update of the winner's row.
     */
    public CompanyResponse save(UUID recruiterId, CompanyRequest r) {
        try {
            return tx.execute(status -> saveInTransaction(recruiterId, r));
        } catch (DataIntegrityViolationException e) {
            return tx.execute(status -> saveInTransaction(recruiterId, r));
        }
    }

    private CompanyResponse saveInTransaction(UUID recruiterId, CompanyRequest r) {
        Company company = companies.findByRecruiterAccountId(recruiterId).orElseGet(() -> new Company(recruiterId));
        String oldName = company.getName();
        company.update(r.name(), r.description(), r.city(), r.contactEmail(), r.website(), r.phone(), r.industry());
        if (oldName != null && !oldName.equals(company.getName())) {
            // UC11 A3: a new name removes the badge and opens a new review.
            verifications.onRenamed(company);
        }
        Company saved = companies.saveAndFlush(company);
        return CompanyResponse.from(saved, verifications.newest(saved.getId()).orElse(null));
    }
}
