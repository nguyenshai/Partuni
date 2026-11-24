package com.partuni.auth;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.UnauthorizedException;
import com.partuni.profile.StudentProfile;
import com.partuni.profile.StudentProfileRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.Map;

@Service
public class AuthService {

    /** BCrypt only reads the first 72 bytes; longer input is refused rather than silently truncated. */
    private static final int BCRYPT_MAX_BYTES = 72;

    private final AccountRepository accounts;
    private final StudentProfileRepository profiles;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final Clock clock;

    public AuthService(AccountRepository accounts, StudentProfileRepository profiles,
                       PasswordEncoder passwordEncoder, JwtService jwtService, Clock clock) {
        this.accounts = accounts;
        this.profiles = profiles;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.clock = clock;
    }

    /** UC01. A STUDENT also gets a profile from fullName and email (D8, A10). */
    @Transactional
    public void register(RegisterRequest request) {
        if (request.role() == Role.ADMINISTRATOR) {
            throw new BadRequestException("Invalid data", Map.of("role", "Must be STUDENT or RECRUITER"));
        }
        if (request.password().getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            throw new BadRequestException("Invalid data", Map.of("password", "Password is too long"));
        }
        if (accounts.existsByEmail(request.email())) {
            throw new ConflictException("An account with this email already exists");
        }
        Account account = Account.register(request.email(), passwordEncoder.encode(request.password()),
                request.role(), clock.instant());
        try {
            accounts.saveAndFlush(account);
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("An account with this email already exists");
        }
        if (account.getRole() == Role.STUDENT) {
            profiles.save(new StudentProfile(account.getId(), request.fullName(), request.email()));
        }
    }

    /** UC02. Credentials are checked before the account state, so a suspension is never revealed to a wrong password. */
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        Account account = accounts.findByEmail(request.email())
                .filter(a -> request.password().getBytes(StandardCharsets.UTF_8).length <= BCRYPT_MAX_BYTES)
                .filter(a -> passwordEncoder.matches(request.password(), a.getPasswordHash()))
                .orElseThrow(() -> new UnauthorizedException("Wrong email or password"));
        if (!account.isActive()) {
            throw new ForbiddenException("This account is suspended");
        }
        return new LoginResponse(jwtService.issue(account), account.getRole(), account.getId());
    }
}
