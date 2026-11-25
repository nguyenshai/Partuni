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
    private final TransactionTemplate tx;

    public CompanyService(CompanyRepository companies, PlatformTransactionManager txManager) {
        this.companies = companies;
        this.tx = new TransactionTemplate(txManager);
    }

    @Transactional(readOnly = true)
    public Optional<Company> findByRecruiter(UUID recruiterId) {
        return companies.findByRecruiterAccountId(recruiterId);
    }

    @Transactional(readOnly = true)
    public CompanyResponse get(UUID recruiterId) {
        return findByRecruiter(recruiterId).map(CompanyResponse::from).orElse(CompanyResponse.EMPTY);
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
        company.update(r.name(), r.description(), r.city(), r.contactEmail(), r.website(), r.phone(), r.industry());
        return CompanyResponse.from(companies.saveAndFlush(company));
    }
}
