package com.partuni.common;

import com.partuni.admin.AdminJobController;
import com.partuni.admin.AdminJobService;
import com.partuni.admin.AdminUserController;
import com.partuni.admin.AdminUserService;
import com.partuni.admin.AdminVerificationController;
import com.partuni.application.recruiter.RecruiterApplicationController;
import com.partuni.application.recruiter.RecruiterApplicationService;
import com.partuni.application.student.ApplicationController;
import com.partuni.application.student.ApplicationService;
import com.partuni.auth.AuthController;
import com.partuni.auth.AuthService;
import com.partuni.auth.Role;
import com.partuni.common.security.CurrentUser;
import com.partuni.common.storage.DatabaseCVStorage;
import com.partuni.company.CompanyController;
import com.partuni.company.CompanyService;
import com.partuni.company.VerificationService;
import com.partuni.cv.CVController;
import com.partuni.cv.CVFile;
import com.partuni.cv.CVService;
import com.partuni.cv.RenameRequest;
import com.partuni.health.HealthController;
import com.partuni.job.recruiter.RecruiterJobController;
import com.partuni.job.recruiter.RecruiterJobService;
import com.partuni.job.student.JobController;
import com.partuni.job.student.StudentJobService;
import com.partuni.profile.ProfileController;
import com.partuni.profile.ProfileService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.mock.web.MockMultipartFile;

import java.sql.ResultSet;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests of the web layer: each controller passes the signed-in user and the input on to its service. */
class ControllerDelegationTest {
    private final UUID me = UUID.randomUUID();
    private final UUID id = UUID.randomUUID();
    private final CurrentUser user = new CurrentUser(me, Role.STUDENT);
    private final CVFile pdf = new CVFile("an.pdf", new byte[]{1, 2});

    private void assertAttachment(ResponseEntity<byte[]> response) {
        assertThat(response.getBody()).containsExactly(1, 2);
        assertThat(response.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION)).contains("attachment", "an.pdf");
    }

    @Test
    void cvRoutesPassTheOwner() throws Exception {
        CVService service = mock(CVService.class);
        CVController controller = new CVController(service);
        when(service.download(me, id)).thenReturn(pdf);

        controller.list(user);
        controller.upload(user, new MockMultipartFile("file", "an.pdf", "application/pdf", new byte[]{1}), "CV");
        controller.rename(user, id, new RenameRequest("New"));
        controller.delete(user, id);
        assertAttachment(controller.download(user, id));

        verify(service).list(me);
        verify(service).upload(eq(me), any(), eq("an.pdf"), eq("CV"));
        verify(service).rename(me, id, "New");
        verify(service).archive(me, id);
    }

    @Test
    void jobPostingRoutesPassTheRecruiter() {
        RecruiterJobService service = mock(RecruiterJobService.class);
        RecruiterJobController controller = new RecruiterJobController(service);

        controller.list(user, null);
        controller.get(user, id);
        controller.create(user, null);
        controller.update(user, id, null);
        controller.publish(user, id);
        controller.close(user, id);
        controller.delete(user, id);

        verify(service).listOwn(me, null);
        verify(service).getOwn(me, id);
        verify(service).create(me, null);
        verify(service).update(me, id, null);
        verify(service).publish(me, id);
        verify(service).close(me, id);
        verify(service).delete(me, id);
    }

    @Test
    void studentJobRoutes() {
        StudentJobService service = mock(StudentJobService.class);
        JobController controller = new JobController(service);

        controller.search("tea", null, null, null, null, null, null, 0, 20);
        controller.detail(user, id);

        verify(service).search(any(), any());
        verify(service).getForStudent(me, id);
    }

    @Test
    void adminRoutesPassTheAdministrator() {
        AdminUserService users = mock(AdminUserService.class);
        AdminJobService jobs = mock(AdminJobService.class);
        VerificationService verifications = mock(VerificationService.class);
        AdminUserController userController = new AdminUserController(users);
        AdminJobController jobController = new AdminJobController(jobs);
        AdminVerificationController verificationController = new AdminVerificationController(verifications);

        userController.list(null, null, null);
        userController.get(id);
        userController.suspend(user, id, null);
        userController.reactivate(user, id, null);
        jobController.list(null, null);
        jobController.get(id);
        jobController.hide(user, id, null);
        jobController.restore(user, id, null);
        verificationController.list(null);
        verificationController.get(id);
        verificationController.decide(user, id, null);

        verify(users).suspend(me, id, null);
        verify(users).reactivate(me, id, null);
        verify(jobs).hide(me, id, null);
        verify(jobs).restore(me, id, null);
        verify(verifications).decide(me, id, null);
    }

    @Test
    void companyProfileAndSignInRoutes() {
        CompanyService companies = mock(CompanyService.class);
        VerificationService verifications = mock(VerificationService.class);
        ProfileService profiles = mock(ProfileService.class);
        AuthService auth = mock(AuthService.class);
        CompanyController company = new CompanyController(companies, verifications);
        ProfileController profile = new ProfileController(profiles);
        AuthController signIn = new AuthController(auth);

        company.get(user);
        company.put(user, null);
        company.requestVerification(user, null);
        profile.get(user);
        profile.replace(user, null);
        signIn.register(null);
        signIn.login(null);

        verify(companies).get(me);
        verify(companies).save(me, null);
        verify(verifications).request(me, null);
        verify(profiles).get(me);
        verify(profiles).replace(eq(me), any());
        verify(auth).register(null);
        verify(auth).login(null);
        assertThat(new HealthController().health()).containsEntry("status", "ok");
    }

    @Test
    void applicationRoutes() {
        ApplicationService students = mock(ApplicationService.class);
        RecruiterApplicationService recruiters = mock(RecruiterApplicationService.class);
        ApplicationController student = new ApplicationController(students);
        RecruiterApplicationController recruiter = new RecruiterApplicationController(recruiters);
        when(students.submittedCv(me, id)).thenReturn(pdf);
        when(recruiters.submittedCv(me, id)).thenReturn(pdf);

        student.list(user, null);
        student.get(user, id);
        assertAttachment(student.cv(user, id));
        recruiter.list(user, id, null, null, null);
        recruiter.get(user, id);
        assertAttachment(recruiter.cv(user, id));
        recruiter.decide(user, id, null);

        verify(students).listOwn(me, null);
        verify(students).getOwn(me, id);
        verify(recruiters).listForJob(eq(me), eq(id), isNull(), any());
        verify(recruiters).get(me, id);
        verify(recruiters).decide(me, id, null);
    }

    @Test
    @SuppressWarnings("unchecked")
    void cvBytesAreStoredAndReadBack() throws Exception {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        DatabaseCVStorage storage = new DatabaseCVStorage(jdbc);
        ResultSet row = mock(ResultSet.class);
        when(row.getBytes(1)).thenReturn(new byte[]{7});
        when(jdbc.query(anyString(), any(RowMapper.class), eq(id)))
                .thenAnswer(call -> List.of(((RowMapper<byte[]>) call.getArgument(1)).mapRow(row, 0)));

        storage.store(id, new byte[]{7});

        verify(jdbc).update(anyString(), eq(id), any(byte[].class));
        assertThat(storage.load(id)).hasValueSatisfying(bytes -> assertThat(bytes).containsExactly(7));
    }
}
