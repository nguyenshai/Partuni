package com.partuni.company;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
public class CompanyService {

    private final CompanyRepository companies;

    public CompanyService(CompanyRepository companies) {
        this.companies = companies;
    }

    @Transactional(readOnly = true)
    public Optional<Company> findByRecruiter(UUID recruiterId) {
        return companies.findByRecruiterAccountId(recruiterId);
    }

    @Transactional(readOnly = true)
    public CompanyResponse get(UUID recruiterId) {
        return findByRecruiter(recruiterId).map(CompanyResponse::from).orElse(CompanyResponse.EMPTY);
    }

    /** Creates the company on the first save, then updates it (UC11 minimal, D9). */
    @Transactional
    public CompanyResponse save(UUID recruiterId, CompanyRequest r) {
        Company company = companies.findByRecruiterAccountId(recruiterId).orElseGet(() -> new Company(recruiterId));
        company.update(r.name(), r.description(), r.city(), r.contactEmail(), r.website(), r.phone());
        return CompanyResponse.from(companies.save(company));
    }
}
