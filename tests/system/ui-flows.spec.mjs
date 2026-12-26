import { randomUUID } from 'node:crypto';
import { expect, test } from './coverage.mjs';
import {
  account, admin, api, company, createAccount, createCompany, createJob, jobData, login, password, upload,
} from './fixtures.mjs';
import { delay, failOnce, inDays, onScreen, signIn, text } from './ui-helpers.mjs';

const SERVER_ERROR = 'Server error. Please try again.';

async function student(request) {
  const user = await createAccount(request, 'STUDENT');
  return { user, call: api(request, user.token) };
}

async function adminApi(request) {
  return api(request, (await login(request, admin)).token);
}

async function publishedJob(request) {
  const owner = await createCompany(request);
  return { ...owner, job: await createJob(owner.call) };
}

async function submitted(request) {
  const owner = await publishedJob(request);
  const who = await student(request);
  const cv = await upload(who.call);
  const item = await who.call('POST', `/jobs/${owner.job.id}/applications`, 201, { data: { cvVersionId: cv.id } });
  return { owner, ...who, job: owner.job, id: item.applicationId };
}

async function openJob(page, job) {
  await page.getByTestId('jobs.keyword').fill(job.title);
  await page.getByTestId('jobs.searchButton').click();
  await page.getByTestId('jobs.item.' + job.id).click();
}

async function openCvs(page, user) {
  await signIn(page, user);
  await page.getByTestId('jobs.cvsButton').click();
}

async function openApplicant(page, item) {
  await signIn(page, item.owner.recruiter);
  await page.getByTestId('recruiterJobs.applicants.' + item.job.id).click();
  await page.getByTestId('applicants.item.' + item.id).click();
}

async function openAccount(page, email) {
  await page.getByTestId('adminUsers.search').fill(email);
  await page.getByTestId('adminUsers.searchButton').click();
  await page.getByText(email, { exact: true }).filter({ visible: true }).click();
}

async function chooseFile(page, button, name, mimeType, buffer) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId(button).click();
  await (await chooser).setFiles({ name, mimeType, buffer });
}

// ---------- Account and sign-in ----------

test('UC01-U02 [F-UC01-2] Name every missing field before an account is created', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('signIn.registerLink').click();
  await page.getByTestId('register.submitButton').click();
  await expect(text(page, 'Full name is required')).toBeVisible();
  await expect(text(page, 'Email is required')).toBeVisible();
  await expect(text(page, 'Choose Student or Recruiter')).toBeVisible();
});

test('UC01-U03 [F-UC01-3] Offer sign-in when the email is already registered', async ({ page, request }) => {
  const { user } = await student(request);
  await page.goto('/');
  await page.getByTestId('signIn.registerLink').click();
  await page.getByTestId('register.fullName').fill('Second Candidate');
  await page.getByTestId('register.email').fill(user.email);
  await page.getByTestId('register.password').fill(password);
  await page.getByTestId('register.role.STUDENT').click();
  await page.getByTestId('register.submitButton').click();
  await page.getByTestId('register.signInInsteadLink').click();
  await expect(onScreen(page, 'signIn.submitButton')).toBeVisible();
});

test('UC02-U03 [F-UC02-2] Check the sign-in form before sending it', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('signIn.submitButton').click();
  await expect(text(page, 'Email is required')).toBeVisible();
  await expect(text(page, 'Password is required')).toBeVisible();
  await page.getByTestId('signIn.email').fill('not-an-email');
  await page.getByTestId('signIn.submitButton').click();
  await expect(text(page, 'Invalid email')).toBeVisible();
});

// ---------- CV library ----------

test('UC04-U02 [F-UC04-5] Refuse a blank name and keep the CV name', async ({ page, request }) => {
  const { user, call } = await student(request);
  const cv = await upload(call);
  await openCvs(page, user);
  await page.getByTestId('cvs.renameButton.' + cv.id).click();
  await page.getByTestId('cvs.renameInput').fill('   ');
  await page.getByTestId('cvs.renameSaveButton').click();
  await expect(text(page, 'Enter a name')).toBeVisible();
  await page.getByTestId('cvs.renameCancelButton').click();
  await expect(page.getByTestId('cvs.item.' + cv.id)).toContainText('System CV');
});

test('UC04-U03 [F-UC04-5] Drop a CV from the list when it was removed elsewhere', async ({ page, request }) => {
  const { user, call } = await student(request);
  const cv = await upload(call);
  await openCvs(page, user);
  await page.getByTestId('cvs.renameButton.' + cv.id).click();
  await call('DELETE', '/cvs/' + cv.id, 204);
  await page.getByTestId('cvs.renameInput').fill('Too late');
  await page.getByTestId('cvs.renameSaveButton').click();
  await expect(page.getByTestId('cvs.item.' + cv.id)).toHaveCount(0);
});

test('UC04-U04 [F-UC04-2] Accept only a PDF of at most 10 MB from the file picker', async ({ page, request }) => {
  const { user } = await student(request);
  await openCvs(page, user);
  await chooseFile(page, 'cvs.chooseButton', 'notes.txt', 'text/plain', Buffer.from('not a CV'));
  await expect(text(page, 'Choose a PDF file')).toBeVisible();
  await chooseFile(page, 'cvs.chooseButton', 'huge.pdf', 'application/pdf', Buffer.alloc(11 * 1024 * 1024));
  await expect(text(page, 'The file is larger than 10 MB')).toBeVisible();
  await chooseFile(page, 'cvs.chooseButton', 'resume.pdf', 'application/pdf', Buffer.from('%PDF-1.4'));
  await expect(page.getByTestId('cvs.displayName')).toHaveValue('resume');
  await expect(page.getByTestId('cvs.chooseAnotherButton')).toBeVisible();
});

test('UC04-U05 [F-UC04-1] Retry the CV list after a server error', async ({ page, request }) => {
  const { user, call } = await student(request);
  const cv = await upload(call);
  await signIn(page, user);
  await expect(page.getByTestId('jobs.cvsButton')).toBeVisible();
  await failOnce(page, /^\/cvs$/);
  await page.getByTestId('jobs.cvsButton').click();
  await expect(text(page, SERVER_ERROR)).toBeVisible();
  await page.getByTestId('cvs.retryButton').click();
  await expect(page.getByTestId('cvs.item.' + cv.id)).toBeVisible();
});

// ---------- Administration of accounts ----------

test('UC17-U02 [F-UC17-3] Suspend an account with a reason and show it in the history', async ({ page, request }) => {
  const { user } = await student(request);
  await signIn(page, admin);
  await openAccount(page, user.email);
  await page.getByTestId('adminUser.suspendButton').click();
  await page.getByTestId('adminUser.cancelButton').click();
  await page.getByTestId('adminUser.suspendButton').click();
  await page.getByTestId('adminUser.reason').fill('Repeated spam');
  await page.getByTestId('adminUser.confirmButton').click();
  await expect(text(page, 'Account suspended.')).toBeVisible();
  await expect(page.getByTestId('adminUser.history')).toContainText('Repeated spam');
  await api(request)('POST', '/auth/login', 403, { data: user });
});

test('UC17-U03 [F-UC17-4] Reactivate a suspended account so it can sign in again', async ({ page, request }) => {
  const { user } = await student(request);
  await (await adminApi(request))('POST', `/admin/users/${user.userId}/suspend`, 200, { data: {} });
  await signIn(page, admin);
  await openAccount(page, user.email);
  await page.getByTestId('adminUser.reactivateButton').click();
  await page.getByTestId('adminUser.confirmButton').click();
  await expect(text(page, 'Account reactivated.')).toBeVisible();
  await login(request, user);
});

test('UC17-U04 [F-UC17-3] Show the real state when another administrator acted first', async ({ page, request }) => {
  const { user } = await student(request);
  await signIn(page, admin);
  await openAccount(page, user.email);
  await page.getByTestId('adminUser.suspendButton').click();
  await (await adminApi(request))('POST', `/admin/users/${user.userId}/suspend`, 200, { data: {} });
  await page.getByTestId('adminUser.confirmButton').click();
  await expect(page.getByTestId('adminUser.reactivateButton')).toBeVisible();
});

test('UC17-U05 [F-UC17-5] Offer no way to suspend your own account', async ({ page }) => {
  await signIn(page, admin);
  await openAccount(page, admin.email);
  await expect(page.getByTestId('adminUser.ownAccount')).toBeVisible();
  await expect(page.getByTestId('adminUser.suspendButton')).toHaveCount(0);
});

test('UC17-U06 [F-UC17-3] Sign a suspended user out at their next request', async ({ page, request }) => {
  const { user } = await student(request);
  await signIn(page, user);
  await expect(page.getByTestId('jobs.searchButton')).toBeVisible();
  await (await adminApi(request))('POST', `/admin/users/${user.userId}/suspend`, 200, { data: {} });
  await page.getByTestId('tabs.applications').click();
  await expect(onScreen(page, 'signIn.submitButton')).toBeVisible();
});

test('UC17-U07 [F-UC17-1] Filter accounts by role and state and recover from a server error', async ({ page }) => {
  await signIn(page, admin);
  await page.getByTestId('adminUsers.roleFilter.RECRUITER').click();
  await page.getByTestId('adminUsers.stateFilter.SUSPENDED').click();
  await page.getByTestId('adminUsers.search').fill(randomUUID());
  await page.getByTestId('adminUsers.searchButton').click();
  await expect(page.getByTestId('adminUsers.empty')).toBeVisible();
  await failOnce(page, /^\/admin\/users$/);
  await page.getByTestId('adminUsers.searchButton').click();
  await page.getByTestId('adminUsers.retryButton').click();
  await expect(page.getByTestId('adminUsers.empty')).toBeVisible();
});

test('UC18-U08 [F-UC18-1] Retry the moderation and verification lists after a server error', async ({ page }) => {
  await signIn(page, admin);
  await failOnce(page, /^\/admin\/jobs$/);
  await page.getByTestId('adminUsers.jobsButton').click();
  await page.getByTestId('adminJobs.retryButton').click();
  await page.getByTestId('adminJobs.search').fill(randomUUID());
  await page.getByTestId('adminJobs.searchButton').click();
  await expect(page.getByTestId('adminJobs.empty')).toBeVisible();
  await page.goBack();
  await failOnce(page, /^\/admin\/verifications$/);
  await page.getByTestId('adminUsers.verificationsButton').click();
  await page.getByTestId('adminVerifications.retryButton').click();
  await expect(onScreen(page, 'adminVerifications.statusFilter.PENDING')).toBeVisible();
});

// ---------- Job editor ----------

test('UC12-U03 [F-UC12-2] Point out bad formats and missing publication fields', async ({ page, request }) => {
  const { recruiter } = await createCompany(request);
  await signIn(page, recruiter);
  await page.getByTestId('recruiterJobs.createButton').click();
  await page.getByTestId('jobEditor.publishButton').click();
  await expect(text(page, 'Fill in the highlighted fields to publish')).toBeVisible();
  await page.getByTestId('jobEditor.deadline').fill('next week');
  await page.getByTestId('jobEditor.salaryMin').fill('a lot');
  await page.getByTestId('jobEditor.salaryMax').fill('more');
  await page.getByTestId('jobEditor.saveDraftButton').click();
  await expect(text(page, 'Use the format YYYY-MM-DD')).toBeVisible();
  await page.getByTestId('jobEditor.deadline').fill(inDays(10));
  await page.getByTestId('jobEditor.salaryMin').fill('9000000');
  await page.getByTestId('jobEditor.salaryMax').fill('1000000');
  await page.getByTestId('jobEditor.saveDraftButton').click();
  await expect(text(page, 'Minimum salary must not exceed maximum salary')).toBeVisible();
});

test('UC12-U04 [F-UC12-1] Edit a draft after its first load failed', async ({ page, request }) => {
  const { recruiter, call } = await createCompany(request);
  const job = await createJob(call, { state: 'DRAFT' });
  await signIn(page, recruiter);
  await expect(page.getByTestId('recruiterJobs.item.' + job.id)).toBeVisible();
  await failOnce(page, /^\/recruiter\/jobs\/[^/]+$/);
  await page.getByTestId('recruiterJobs.item.' + job.id).click();
  await page.getByTestId('jobEditor.retryButton').click();
  await page.getByTestId('jobEditor.slots.SAT_MORNING').click();
  await page.getByTestId('jobEditor.payPeriod.HOUR').click();
  await page.getByTestId('jobEditor.saveDraftButton').click();
  await expect(text(page, 'Draft saved.')).toBeVisible();
  expect(await call('GET', '/recruiter/jobs/' + job.id, 200)).toMatchObject({ slots: ['SAT_MORNING'], payPeriod: 'HOUR' });
});

test('UC12-U05 [F-UC12-4] Keep a posting closed when the new deadline is not usable', async ({ page, request }) => {
  const { recruiter, call } = await createCompany(request);
  const job = await createJob(call, { state: 'CLOSED' });
  await signIn(page, recruiter);
  await page.getByTestId('recruiterJobs.item.' + job.id).click();
  await page.getByTestId('jobEditor.reopenDeadline').fill('soon');
  await page.getByTestId('jobEditor.reopenButton').click();
  await expect(text(page, 'Enter the new deadline as YYYY-MM-DD')).toBeVisible();
  await page.getByTestId('jobEditor.reopenDeadline').fill('2020-01-01');
  const refused = page.waitForResponse(response => response.url().endsWith('/reopen'));
  await page.getByTestId('jobEditor.reopenButton').click();
  expect((await refused).status()).toBe(400);
  expect((await call('GET', '/recruiter/jobs/' + job.id, 200)).state).toBe('CLOSED');
});

test('UC12-U06 [F-UC12-3] Keep the draft and point to the company profile when it is missing', async ({ page, request }) => {
  const owner = await createAccount(request, 'RECRUITER');
  const data = jobData();
  await signIn(page, owner);
  await page.getByTestId('recruiterJobs.createButton').click();
  await page.getByTestId('jobEditor.title').fill(data.title);
  await page.getByTestId('jobEditor.description').fill(data.description);
  await page.getByTestId('jobEditor.skills').fill('SQL');
  await page.getByTestId('jobEditor.city').fill(data.city);
  await page.getByTestId('jobEditor.employmentType.PART_TIME').click();
  await page.getByTestId('jobEditor.workArrangement.REMOTE').click();
  await page.getByTestId('jobEditor.schedule').fill(data.schedule);
  await page.getByTestId('jobEditor.deadline').fill(inDays(10));
  await page.getByTestId('jobEditor.publishButton').click();
  await page.getByTestId('jobEditor.companyButton').click();
  await expect(onScreen(page, 'company.name')).toBeVisible();
});

test('UC11-U02 [F-UC11-3] Refuse a company profile with unusable contact details', async ({ page, request }) => {
  const { recruiter, call, name } = await createCompany(request);
  await signIn(page, recruiter);
  await page.getByTestId('tabs.company').click();
  await page.getByTestId('company.contactEmail').fill('nobody');
  await page.getByTestId('company.phone').fill('12');
  await page.getByTestId('company.name').fill('');
  await page.getByTestId('company.saveButton').click();
  await expect(text(page, /email/i)).toBeVisible();
  expect((await call('GET', '/recruiter/company', 200)).name).toBe(name);
});

// ---------- Reviewing applicants ----------

test('UC15-U03 [F-UC15-3] Show the earlier decision when the application was already decided', async ({ page, request }) => {
  const item = await submitted(request);
  await openApplicant(page, item);
  await page.getByTestId('applicant.updateStatusButton').click();
  await page.getByTestId('applicant.acceptButton').click();
  await page.getByTestId('applicant.continueButton').click();
  await item.owner.call('POST', `/recruiter/applications/${item.id}/decision`, 200, { data: { decision: 'REJECTED' } });
  await page.getByTestId('applicant.confirmButton').click();
  await expect(page.getByTestId('applicant.updateStatusButton')).toHaveCount(0);
  await expect(text(page, 'Rejected')).toBeVisible();
});

test('UC15-U04 [F-UC15-2] Go back through the decision steps without deciding', async ({ page, request }) => {
  const item = await submitted(request);
  await openApplicant(page, item);
  await page.getByTestId('applicant.updateStatusButton').click();
  await page.getByTestId('applicant.rejectButton').click();
  await page.getByTestId('applicant.continueButton').click();
  await expect(text(page, 'Confirm rejection')).toBeVisible();
  await page.getByTestId('applicant.backButton').click();
  await page.getByTestId('applicant.cancelButton').click();
  await expect(page.getByTestId('applicant.updateStatusButton')).toBeVisible();
  expect((await item.call('GET', '/applications/' + item.id, 200)).status).toBe('PENDING');
});

test('UC14-U02 [F-UC14-1] Retry the applicant list and details after server errors', async ({ page, request }) => {
  const item = await submitted(request);
  await signIn(page, item.owner.recruiter);
  await expect(page.getByTestId('recruiterJobs.applicants.' + item.job.id)).toBeVisible();
  await failOnce(page, /\/applications$/);
  await page.getByTestId('recruiterJobs.applicants.' + item.job.id).click();
  await page.getByTestId('applicants.retryButton').click();
  await expect(page.getByTestId('applicants.item.' + item.id)).toBeVisible();
  await failOnce(page, /^\/recruiter\/applications\//);
  await page.getByTestId('applicants.item.' + item.id).click();
  await page.getByTestId('applicant.retryButton').click();
  await expect(page.getByTestId('applicant.history')).toBeVisible();
});

// ---------- Student profile ----------

test('UC03-U02 [F-UC03-3] Point out bad profile values and unfinished links', async ({ page, request }) => {
  const { user, call } = await student(request);
  await signIn(page, user);
  await page.getByTestId('tabs.profile').click();
  await page.getByTestId('profile.fullName').fill('');
  await page.getByTestId('profile.contactEmail').fill('nobody');
  await page.getByTestId('profile.phone').fill('12');
  await page.getByTestId('profile.addLink').click();
  await page.getByTestId('profile.linkUrl.0').fill('github.com/someone');
  await page.getByTestId('profile.saveButton').click();
  await expect(text(page, 'Full name is required')).toBeVisible();
  await expect(text(page, 'Label is required')).toBeVisible();
  await expect(text(page, 'Enter an http:// or https:// link')).toBeVisible();
  await page.getByTestId('profile.removeLink.0').click();
  await expect(page.getByTestId('profile.linkUrl.0')).toHaveCount(0);
  expect((await call('GET', '/profile', 200)).fullName).toBe(user.fullName);
});

test('UC03-U03 [F-UC03-2] Keep the typed profile when saving fails, then save it', async ({ page, request }) => {
  const { user, call } = await student(request);
  await signIn(page, user);
  await expect(page.getByTestId('tabs.profile')).toBeVisible();
  await failOnce(page, /^\/profile$/);
  await page.getByTestId('tabs.profile').click();
  await page.getByTestId('profile.retryButton').click();
  await page.getByTestId('profile.education').fill('HCMUS');
  await page.getByTestId('profile.addLink').click();
  await page.getByTestId('profile.linkLabel.0').fill('GitHub');
  await page.getByTestId('profile.linkUrl.0').fill('https://example.test/someone');
  await failOnce(page, /^\/profile$/, 'PUT');
  await page.getByTestId('profile.saveButton').click();
  await expect(text(page, SERVER_ERROR)).toBeVisible();
  await expect(page.getByTestId('profile.education')).toHaveValue('HCMUS');
  await page.getByTestId('profile.saveButton').click();
  await expect(text(page, 'Profile saved.')).toBeVisible();
  expect((await call('GET', '/profile', 200)).portfolioLinks).toHaveLength(1);
});

// ---------- Applying ----------

test('UC09-U02 [F-UC09-4] Ask for a CV, and again when the chosen one was removed', async ({ page, request }) => {
  const { job } = await publishedJob(request);
  const { user, call } = await student(request);
  const cv = await upload(call);
  await signIn(page, user);
  await openJob(page, job);
  await page.getByTestId('jobDetail.applyButton').click();
  await page.getByTestId('apply.reviewButton').click();
  await expect(text(page, 'Choose one PDF CV')).toBeVisible();
  await page.getByTestId('apply.cv.' + cv.id).click();
  await page.getByTestId('apply.reviewButton').click();
  await page.getByTestId('apply.editButton').click();
  await page.getByTestId('apply.reviewButton').click();
  await call('DELETE', '/cvs/' + cv.id, 204);
  await page.getByTestId('apply.confirmButton').click();
  await expect(page.getByTestId('apply.goToCvsButton')).toBeVisible();
});

test('UC09-U03 [F-UC09-3] Stop an application when the posting closes during review', async ({ page, request }) => {
  const owner = await publishedJob(request);
  const { user, call } = await student(request);
  const cv = await upload(call);
  await signIn(page, user);
  await openJob(page, owner.job);
  await page.getByTestId('jobDetail.applyButton').click();
  await page.getByTestId('apply.cv.' + cv.id).click();
  await page.getByTestId('apply.reviewButton').click();
  await owner.call('POST', `/recruiter/jobs/${owner.job.id}/close`, 200);
  await page.getByTestId('apply.confirmButton').click();
  await page.getByTestId('apply.backButton').click();
  expect(await call('GET', '/applications', 200)).toHaveLength(0);
});

test('UC09-U04 [F-UC09-2] Open the existing application when one was sent elsewhere', async ({ page, request }) => {
  const { job } = await publishedJob(request);
  const { user, call } = await student(request);
  const cv = await upload(call);
  await signIn(page, user);
  await openJob(page, job);
  await page.getByTestId('jobDetail.applyButton').click();
  await page.getByTestId('apply.cv.' + cv.id).click();
  await page.getByTestId('apply.reviewButton').click();
  await call('POST', `/jobs/${job.id}/applications`, 201, { data: { cvVersionId: cv.id } });
  await page.getByTestId('apply.confirmButton').click();
  await expect(text(page, 'You had already applied to this job.')).toBeVisible();
});

test('UC10-U02 [F-UC10-1] Filter applications and recover from a server error', async ({ page, request }) => {
  const item = await submitted(request);
  await signIn(page, item.user);
  await expect(page.getByTestId('tabs.applications')).toBeVisible();
  await failOnce(page, /^\/applications$/);
  await page.getByTestId('tabs.applications').click();
  await page.getByTestId('applications.retryButton').click();
  await expect(page.getByTestId('applications.item.' + item.id)).toBeVisible();
  await page.getByTestId('applications.statusFilter.ACCEPTED').click();
  await expect(text(page, 'No accepted applications.')).toBeVisible();
  await page.getByTestId('applications.browseJobsButton').click();
  await expect(onScreen(page, 'jobs.searchButton')).toBeVisible();
});

test('UC10-U03 [F-UC10-2] Keep an application readable after its posting closes', async ({ page, request }) => {
  const item = await submitted(request);
  await item.owner.call('POST', `/recruiter/jobs/${item.job.id}/close`, 200);
  await signIn(page, item.user);
  await page.getByTestId('tabs.applications').click();
  await failOnce(page, /^\/applications\/[^/]+$/);
  await page.getByTestId('applications.item.' + item.id).click();
  await page.getByTestId('application.retryButton').click();
  await expect(text(page, 'your application is kept')).toBeVisible();
  await page.getByTestId('application.viewJobButton').click();
  await expect(text(page, 'Closed')).toBeVisible();
  await expect(onScreen(page, 'jobDetail.viewApplicationButton')).toBeVisible();
  await expect(onScreen(page, 'jobDetail.applyButton')).toHaveCount(0);
});

// ---------- Search when the server misbehaves ----------

test('UC06-U02 [F-UC06-1] Report a lost connection and a server error, then search again', async ({ page, request, context }) => {
  const { job } = await publishedJob(request);
  const { user } = await student(request);
  await signIn(page, user);
  await page.getByTestId('jobs.keyword').fill(job.title);
  await context.setOffline(true);
  await page.getByTestId('jobs.searchButton').click();
  await expect(text(page, /Cannot reach the server/)).toBeVisible();
  await context.setOffline(false);
  await failOnce(page, /^\/jobs$/);
  await page.getByTestId('jobs.retryButton').click();
  await expect(text(page, SERVER_ERROR)).toBeVisible();
  await page.getByTestId('jobs.retryButton').click();
  await expect(page.getByTestId('jobs.item.' + job.id)).toBeVisible();
});

test('UC06-U03 [F-UC06-1] Say the server is waking up while an answer is slow', async ({ page, request }) => {
  const { user } = await student(request);
  await delay(page, /^\/jobs$/, 7000);
  await signIn(page, user);
  await expect(page.getByTestId('server-waking-banner')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId('server-waking-banner')).toHaveCount(0, { timeout: 10_000 });
});

// ---------- Filters, uploads, verification and navigation ----------

test('UC07-U02 [F-UC07-4] Refuse salary bounds that make no sense', async ({ page, request }) => {
  const { user } = await student(request);
  await signIn(page, user);
  await page.getByTestId('jobs.filtersToggle').click();
  await page.getByTestId('jobs.salaryMin').fill('a lot');
  await page.getByTestId('jobs.salaryMax').fill('more');
  await page.getByTestId('jobs.applyFiltersButton').click();
  await expect(text(page, 'Enter a whole number of VND')).toBeVisible();
  await page.getByTestId('jobs.salaryMin').fill('9000000');
  await page.getByTestId('jobs.salaryMax').fill('1000000');
  await page.getByTestId('jobs.applyFiltersButton').click();
  await expect(text(page, 'Maximum must be greater than or equal to minimum')).toBeVisible();
});

test('UC07-U03 [F-UC07-5] Combine city, skills and hourly salary, then clear them all', async ({ page, request }) => {
  const { job } = await publishedJob(request);
  const { user } = await student(request);
  await signIn(page, user);
  await page.getByTestId('jobs.keyword').fill(job.title);
  await page.getByTestId('jobs.filtersToggle').click();
  await page.getByTestId('jobs.city').fill('Nowhere');
  await page.getByTestId('jobs.skills').fill('Automation');
  await page.getByTestId('jobs.filterPayPeriod.HOUR').click();
  await page.getByTestId('jobs.salaryMin').fill('1000');
  await page.getByTestId('jobs.salaryMax').fill('2000');
  await page.getByTestId('jobs.filterSlots.SAT_MORNING').click();
  await page.getByTestId('jobs.applyFiltersButton').click();
  await expect(text(page, 'City: Nowhere')).toBeVisible();
  await expect(page.getByTestId('jobs.item.' + job.id)).toHaveCount(0);
  await page.getByTestId('jobs.filtersToggle').click();
  await page.getByTestId('jobs.clearFiltersButton').click();
  await expect(page.getByTestId('jobs.item.' + job.id)).toBeVisible();
});

test('UC08-U02 [F-UC08-1] Retry job details after a server error', async ({ page, request }) => {
  const { job } = await publishedJob(request);
  const { user } = await student(request);
  await signIn(page, user);
  await failOnce(page, /^\/jobs\/[^/]+$/);
  await openJob(page, job);
  await page.getByTestId('jobDetail.retryButton').click();
  await expect(onScreen(page, 'jobDetail.applyButton')).toBeEnabled();
});

test('UC04-U06 [F-UC04-1] Keep the chosen file when the upload fails', async ({ page, request }) => {
  const { user, call } = await student(request);
  await openCvs(page, user);
  await chooseFile(page, 'cvs.chooseButton', 'resume.pdf', 'application/pdf', Buffer.from('%PDF-1.4'));
  await failOnce(page, /^\/cvs$/, 'POST');
  await page.getByTestId('cvs.uploadButton').click();
  await expect(text(page, SERVER_ERROR)).toBeVisible();
  await expect(page.getByTestId('cvs.displayName')).toHaveValue('resume');
  expect(await call('GET', '/cvs', 200)).toEqual([]);
});

test('UC09-U05 [F-UC09-4] Go to the CV library from an application without a CV', async ({ page, request }) => {
  const { job } = await publishedJob(request);
  const { user } = await student(request);
  await signIn(page, user);
  await openJob(page, job);
  await page.getByTestId('jobDetail.applyButton').click();
  await page.getByTestId('apply.goToCvsButton').click();
  await expect(onScreen(page, 'cvs.chooseButton')).toBeVisible();
});

test('UC09-U06 [F-UC09-1] Return to the job search after applying', async ({ page, request }) => {
  const { job } = await publishedJob(request);
  const { user, call } = await student(request);
  const cv = await upload(call);
  await signIn(page, user);
  await openJob(page, job);
  await page.getByTestId('jobDetail.applyButton').click();
  await page.getByTestId('apply.manageCvsButton').click();
  await page.goBack();
  await page.getByTestId('apply.cv.' + cv.id).click();
  await page.getByTestId('apply.reviewButton').click();
  await page.getByTestId('apply.confirmButton').click();
  await page.getByTestId('apply.backToExploreButton').click();
  await expect(onScreen(page, 'jobs.searchButton')).toBeVisible();
});

test('UC19-U08 [F-UC19-2] Keep the verification form open when it cannot be sent', async ({ page, request }) => {
  const { recruiter, call } = await createCompany(request);
  await signIn(page, recruiter);
  await page.getByTestId('tabs.company').click();
  await page.getByTestId('company.requestVerificationButton').click();
  await page.getByTestId('company.businessName').fill('');
  await page.getByTestId('company.submitVerificationButton').click();
  await expect(page.getByTestId('company.businessName')).toBeVisible();
  await page.getByTestId('company.businessName').fill('System Engineering Co., Ltd.');
  await page.getByTestId('company.businessReference').fill('0312345678');
  await failOnce(page, /verification$/, 'POST');
  await page.getByTestId('company.submitVerificationButton').click();
  await expect(text(page, SERVER_ERROR)).toBeVisible();
  await page.getByTestId('company.cancelVerificationButton').click();
  await expect(page.getByTestId('company.requestVerificationButton')).toBeVisible();
  expect((await call('GET', '/recruiter/company', 200)).verificationStatus ?? null).toBeNull();
});

test('UC11-U03 [F-UC11-2] Report a company profile that could not be saved', async ({ page, request }) => {
  const { recruiter, call } = await createCompany(request);
  await signIn(page, recruiter);
  await expect(page.getByTestId('tabs.company')).toBeVisible();
  await failOnce(page, /^\/recruiter\/company$/);
  await page.getByTestId('tabs.company').click();
  await page.getByTestId('company.retryButton').click();
  await page.getByTestId('company.industry').fill('Education');
  await failOnce(page, /^\/recruiter\/company$/, 'PUT');
  await page.getByTestId('company.saveButton').click();
  await expect(text(page, SERVER_ERROR)).toBeVisible();
  expect((await call('GET', '/recruiter/company', 200)).industry).toBe(company.industry);
});

test('UC12-U07 [F-UC12-3] Keep one draft when publishing fails, then publish it', async ({ page, request }) => {
  const { recruiter, call } = await createCompany(request);
  const job = await createJob(call, { state: 'DRAFT' });
  await signIn(page, recruiter);
  await page.getByTestId('recruiterJobs.item.' + job.id).click();
  await failOnce(page, /\/publish$/, 'POST');
  await page.getByTestId('jobEditor.publishButton').click();
  await expect(text(page, SERVER_ERROR)).toBeVisible();
  await page.getByTestId('jobEditor.publishButton').click();
  await expect(text(page, 'Job published. Students can now see it.')).toBeVisible();
  await failOnce(page, /^\/recruiter\/jobs\/[^/]+$/, 'PUT');
  await page.getByTestId('jobEditor.saveButton').click();
  await expect(text(page, SERVER_ERROR)).toBeVisible();
  expect(await call('GET', '/recruiter/jobs', 200)).toHaveLength(1);
});

// ---------- Postings that are no longer open ----------

test('UC08-U03 [F-UC08-2] Disable Apply when the posting closes before it is opened', async ({ page, request }) => {
  const owner = await publishedJob(request);
  const { user } = await student(request);
  await signIn(page, user);
  await page.getByTestId('jobs.keyword').fill(owner.job.title);
  await page.getByTestId('jobs.searchButton').click();
  await expect(page.getByTestId('jobs.item.' + owner.job.id)).toBeVisible();
  await owner.call('POST', `/recruiter/jobs/${owner.job.id}/close`, 200);
  await page.getByTestId('jobs.item.' + owner.job.id).click();
  await expect(text(page, 'This job is closed and no longer accepts applications.')).toBeVisible();
  await expect(onScreen(page, 'jobDetail.applyButton')).toBeDisabled();
});

test('UC08-U04 [F-UC08-2] Mark an expired posting for the student and the recruiter', async ({ page, request, browser }) => {
  test.setTimeout(200_000);
  const owner = await createCompany(request);
  // Deadlines are cut to the minute, so publish a posting that ends soon and wait for it.
  const soon = new Date(Date.now() + 75_000).toISOString();
  const job = await createJob(owner.call, { data: { ...jobData(), deadline: soon } });
  const { user } = await student(request);
  await signIn(page, user);
  await page.getByTestId('jobs.keyword').fill(job.title);
  await page.getByTestId('jobs.searchButton').click();
  await expect(page.getByTestId('jobs.item.' + job.id)).toBeVisible();
  await page.waitForTimeout(Math.max(0, Date.parse(job.deadline) - Date.now() + 2000));
  await page.getByTestId('jobs.item.' + job.id).click();
  await expect(text(page, 'The application deadline has passed.')).toBeVisible();
  const context = await browser.newContext();
  try {
    const recruiter = await context.newPage();
    await signIn(recruiter, owner.recruiter);
    await recruiter.getByTestId('recruiterJobs.item.' + job.id).click();
    await expect(text(recruiter, 'Expired')).toBeVisible();
  } finally {
    await context.close();
  }
});

test('UC10-U04 [F-UC10-2] Show a hidden posting as unavailable to its applicant', async ({ page, request }) => {
  const item = await submitted(request);
  const adminCall = await adminApi(request);
  const { version } = await adminCall('GET', '/admin/jobs/' + item.job.id, 200);
  await adminCall('POST', `/admin/jobs/${item.job.id}/hide`, 200, { data: { category: 'FRAUD', version } });
  await signIn(page, item.user);
  await page.getByTestId('tabs.applications').click();
  await page.getByTestId('applications.item.' + item.id).click();
  await page.getByTestId('application.viewJobButton').click();
  await expect(text(page, 'Unavailable')).toBeVisible();
});

// ---------- Records that only have the required fields ----------

const bare = { name: 'Bare Company', city: 'System City', description: 'Required fields only', contactEmail: 'bare@partuni.test' };

async function bareCompany(request) {
  const recruiter = await createAccount(request, 'RECRUITER');
  const call = api(request, recruiter.token);
  const name = `${bare.name} ${randomUUID()}`;
  await call('PUT', '/recruiter/company', 200, { data: { ...bare, name } });
  const { requirements, salaryMin, salaryMax, ...data } = jobData();
  return { recruiter, call, name, job: await createJob(call, { data }) };
}

test('UC08-U05 [F-UC08-1] Read a posting without optional details', async ({ page, request }) => {
  const { job } = await bareCompany(request);
  const { user } = await student(request);
  await signIn(page, user);
  await openJob(page, job);
  await expect(text(page, 'Not specified')).toBeVisible();
  await expect(onScreen(page, 'jobDetail.applyButton')).toBeEnabled();
});

test('UC18-U09 [F-UC18-1] Review a posting without optional details', async ({ page, request }) => {
  const { job } = await bareCompany(request);
  await signIn(page, admin);
  await page.getByTestId('adminUsers.jobsButton').click();
  await page.getByTestId('adminJobs.search').fill(job.title);
  await page.getByTestId('adminJobs.searchButton').click();
  await page.getByTestId('adminJobs.item.' + job.id).click();
  await expect(onScreen(page, 'adminJob.hideButton')).toBeVisible();
});

test('UC18-U10 [F-UC18-5] Require a reason before restoring a hidden posting', async ({ page, request }) => {
  const { job } = await publishedJob(request);
  const adminCall = await adminApi(request);
  const { version } = await adminCall('GET', '/admin/jobs/' + job.id, 200);
  await adminCall('POST', `/admin/jobs/${job.id}/hide`, 200, { data: { category: 'FRAUD', version } });
  await signIn(page, admin);
  await page.getByTestId('adminUsers.jobsButton').click();
  await page.getByTestId('adminJobs.visibilityFilter.HIDDEN').click();
  await page.getByTestId('adminJobs.item.' + job.id).click();
  await page.getByTestId('adminJob.restoreButton').click();
  await page.getByTestId('adminJob.confirmButton').click();
  await expect(text(page, 'Give a reason for restoring this job')).toBeVisible();
  expect((await adminCall('GET', '/admin/jobs/' + job.id, 200)).visibility).toBe('HIDDEN');
});

test('UC19-U09 [F-UC19-3] Verify a company that gave only the required fields', async ({ page, request }) => {
  const owner = await bareCompany(request);
  await owner.call('POST', '/recruiter/company/verification', 201,
    { data: { businessName: 'Bare Company Ltd.', businessReference: '0312345678' } });
  const adminCall = await adminApi(request);
  const { id } = (await adminCall('GET', '/admin/verifications?status=PENDING', 200)).find(row => row.companyName === owner.name);
  await signIn(page, admin);
  await page.getByTestId('adminUsers.verificationsButton').click();
  await page.getByTestId('adminVerifications.item.' + id).click();
  await page.getByTestId('adminVerification.verifyButton').click();
  await page.getByTestId('adminVerification.note').fill('Matches the register');
  await page.getByTestId('adminVerification.confirmButton').click();
  await expect(text(page, 'Company verified.')).toBeVisible();
  await page.goBack();
  await page.getByTestId('adminVerifications.statusFilter.VERIFIED').click();
  await expect(page.getByTestId('adminVerifications.item.' + id)).toBeVisible();
  await page.getByTestId('adminVerifications.statusFilter.ALL').click();
  await expect(page.getByTestId('adminVerifications.item.' + id)).toBeVisible();
});

test('UC19-U10 [F-UC19-3] Show the verified state to the recruiter', async ({ page, request }) => {
  const owner = await bareCompany(request);
  await owner.call('POST', '/recruiter/company/verification', 201,
    { data: { businessName: 'Bare Company Ltd.', businessReference: '0312345678' } });
  const adminCall = await adminApi(request);
  const { id } = (await adminCall('GET', '/admin/verifications?status=PENDING', 200)).find(row => row.companyName === owner.name);
  const { version } = await adminCall('GET', '/admin/verifications/' + id, 200);
  await adminCall('POST', `/admin/verifications/${id}/decision`, 200, { data: { decision: 'VERIFIED', note: 'Matches the register', version } });
  await signIn(page, owner.recruiter);
  await page.getByTestId('tabs.company').click();
  await expect(text(page, 'Changing the company name removes the badge')).toBeVisible();
});

test('UC19-U11 [F-UC19-6] Show the earlier decision when a request was already decided', async ({ page, request }) => {
  const owner = await bareCompany(request);
  await owner.call('POST', '/recruiter/company/verification', 201,
    { data: { businessName: 'Bare Company Ltd.', businessReference: '0312345678' } });
  const adminCall = await adminApi(request);
  const { id } = (await adminCall('GET', '/admin/verifications?status=PENDING', 200)).find(row => row.companyName === owner.name);
  const { version } = await adminCall('GET', '/admin/verifications/' + id, 200);
  await signIn(page, admin);
  await page.getByTestId('adminUsers.verificationsButton').click();
  await page.getByTestId('adminVerifications.item.' + id).click();
  await page.getByTestId('adminVerification.verifyButton').click();
  await adminCall('POST', `/admin/verifications/${id}/decision`, 200,
    { data: { decision: 'REJECTED', note: 'Not found', version } });
  await page.getByTestId('adminVerification.note').fill('Matches the register');
  await page.getByTestId('adminVerification.confirmButton').click();
  await expect(text(page, 'This request changed since you opened it.')).toBeVisible();
  await expect(onScreen(page, 'adminVerification.verifyButton')).toHaveCount(0);
});

test('UC12-U08 [F-UC12-1] Open a draft that has nothing filled in', async ({ page, request }) => {
  const { recruiter, call } = await createCompany(request);
  const draft = await call('POST', '/recruiter/jobs', 201, { data: {} });
  await signIn(page, recruiter);
  await expect(text(page, 'Untitled draft')).toBeVisible();
  await page.getByTestId('recruiterJobs.item.' + draft.id).click();
  await expect(page.getByTestId('jobEditor.title')).toHaveValue('');
});

test('UC12-U09 [F-UC12-1] Warn that a draft may exist when the connection drops while saving', async ({ page, request, context }) => {
  const { recruiter } = await createCompany(request);
  await signIn(page, recruiter);
  await page.getByTestId('recruiterJobs.createButton').click();
  await page.getByTestId('jobEditor.title').fill('Offline draft');
  await page.getByTestId('jobEditor.slots.SAT_MORNING').click();
  await page.getByTestId('jobEditor.slots.SAT_MORNING').click();
  await context.setOffline(true);
  await page.getByTestId('jobEditor.saveDraftButton').click();
  await expect(text(page, 'The draft may already have been saved.')).toBeVisible();
});

// ---------- Messages for each kind of server answer ----------

test('UC06-U04 [F-UC06-1] Explain each kind of error answer that carries no message', async ({ page, request }) => {
  const { user } = await student(request);
  await signIn(page, user);
  await expect(page.getByTestId('jobs.searchButton')).toBeVisible();
  const answers = [
    [400, 'Invalid data.'], [403, 'You are not allowed to do this.'], [404, 'Not found.'],
    [409, 'This action is not allowed right now.'], [418, 'Request failed (418).'],
    [502, 'The server is unavailable. Try again.'], [503, 'The server is unavailable. Try again.'],
    [504, 'The server is unavailable. Try again.'],
  ];
  for (const [status, message] of answers) {
    await failOnce(page, /^\/jobs$/, 'GET', status);
    await page.getByTestId('jobs.searchButton').click();
    await expect(text(page, message)).toBeVisible();
  }
});

test('UC13-U02 [F-UC13-3] Offer no retry when the applicant list is forbidden', async ({ page, request }) => {
  const item = await submitted(request);
  await signIn(page, item.owner.recruiter);
  await expect(page.getByTestId('recruiterJobs.applicants.' + item.job.id)).toBeVisible();
  await failOnce(page, /\/applications$/, 'GET', 403);
  await page.getByTestId('recruiterJobs.applicants.' + item.job.id).click();
  await expect(text(page, 'You are not allowed to do this.')).toBeVisible();
  await expect(page.getByTestId('applicants.retryButton')).toHaveCount(0);
});

test('UC13-U03 [F-UC13-2] Say why a filtered or new applicant list is empty', async ({ page, request }) => {
  const item = await submitted(request);
  const empty = await createJob(item.owner.call);
  await signIn(page, item.owner.recruiter);
  await page.getByTestId('recruiterJobs.applicants.' + empty.id).click();
  await expect(text(page, 'No one has applied to this job yet.')).toBeVisible();
  await page.getByTestId('applicants.statusFilter.REJECTED').click();
  await expect(text(page, 'No applications with this status.')).toBeVisible();
});

test('UC15-U05 [F-UC15-2] Return to the choice when the decision is refused as invalid', async ({ page, request }) => {
  const item = await submitted(request);
  await openApplicant(page, item);
  await page.getByTestId('applicant.updateStatusButton').click();
  await page.getByTestId('applicant.acceptButton').click();
  await page.getByTestId('applicant.continueButton').click();
  await failOnce(page, /\/decision$/, 'POST', 400);
  await page.getByTestId('applicant.confirmButton').click();
  await expect(page.getByTestId('applicant.continueButton')).toBeVisible();
  await expect(text(page, 'Invalid data.')).toBeVisible();
});

test('UC17-U08 [F-UC17-3] Keep the suspension sheet open when the reason is refused', async ({ page, request }) => {
  const { user } = await student(request);
  await signIn(page, admin);
  await openAccount(page, user.email);
  await page.getByTestId('adminUser.suspendButton').click();
  await failOnce(page, /\/suspend$/, 'POST', 400);
  await page.getByTestId('adminUser.confirmButton').click();
  await expect(page.getByTestId('adminUser.confirmButton')).toBeVisible();
  await login(request, user);
});

// ---------- Form limits and small controls ----------

test('UC03-U04 [F-UC03-3] Enforce the length limits of the profile', async ({ page, request }) => {
  const { user, call } = await student(request);
  await signIn(page, user);
  await page.getByTestId('tabs.profile').click();
  await page.getByTestId('profile.fullName').fill('a'.repeat(201));
  await page.getByTestId('profile.education').fill('a'.repeat(2001));
  await page.getByTestId('profile.addLink').click();
  await page.getByTestId('profile.linkLabel.0').fill('a'.repeat(101));
  await page.getByTestId('profile.linkUrl.0').fill('https://example.test/' + 'a'.repeat(2048));
  await page.getByTestId('profile.saveButton').click();
  await expect(text(page, 'At most 200 characters')).toBeVisible();
  await page.getByTestId('profile.fullName').fill(user.fullName);
  await page.getByTestId('profile.education').fill('HCMUS');
  await page.getByTestId('profile.removeLink.0').click();
  await page.getByTestId('profile.phone').fill('090 123 4567');
  await page.getByTestId('profile.saveButton').click();
  await expect(text(page, 'Profile saved.')).toBeVisible();
  expect((await call('GET', '/profile', 200)).phone).toBeTruthy();
});

test('UC11-U04 [F-UC11-3] Require every mandatory company field', async ({ page, request }) => {
  const { recruiter, call } = await createCompany(request);
  await signIn(page, recruiter);
  await page.getByTestId('tabs.company').click();
  await page.getByTestId('company.description').fill('');
  await page.getByTestId('company.city').fill('');
  await page.getByTestId('company.contactEmail').fill('');
  await page.getByTestId('company.saveButton').click();
  await expect(text(page, 'Description is required')).toBeVisible();
  await expect(text(page, 'Contact email is required')).toBeVisible();
  await page.getByTestId('company.description').fill(company.description);
  await page.getByTestId('company.city').fill(company.city);
  await page.getByTestId('company.contactEmail').fill(company.contactEmail);
  await page.getByTestId('company.phone').fill('');
  await page.getByTestId('company.saveButton').click();
  await expect(text(page, 'Company profile saved.')).toBeVisible();
  expect((await call('GET', '/recruiter/company', 200)).phone).toBeNull();
});

test('UC01-U04 [F-UC01-2] Check the email and password of a new recruiter', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('signIn.registerLink').click();
  await page.getByTestId('register.role.RECRUITER').click();
  await expect(text(page, 'Create an account to post jobs and hire students.')).toBeVisible();
  await page.getByTestId('register.fullName').fill('New Recruiter');
  await page.getByTestId('register.email').fill('nobody');
  await page.getByTestId('register.password').fill('short');
  await page.getByTestId('register.submitButton').click();
  await expect(text(page, 'Invalid email')).toBeVisible();
  await expect(text(page, 'Password must be 8 to 72 characters')).toBeVisible();
});

test('UC02-U04 [F-UC02-1] Show and hide the password before signing in', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('signIn.password').fill(password);
  await page.getByTestId('signIn.password.toggle').click();
  await expect(page.getByTestId('signIn.password')).not.toHaveAttribute('type', 'password');
  await page.getByTestId('signIn.password.toggle').click();
  await expect(page.getByTestId('signIn.password')).toHaveAttribute('type', 'password');
});

test('UC02-U05 [F-UC02-1] Send a visitor without a session back to sign-in', async ({ page }) => {
  for (const path of ['/users', '/applicants', '/cvs']) {
    await page.goto(path);
    await expect(onScreen(page, 'signIn.submitButton')).toBeVisible();
  }
});

test('UC04-U07 [F-UC04-1] Show the size of the chosen file before uploading', async ({ page, request }) => {
  const { user } = await student(request);
  await openCvs(page, user);
  await chooseFile(page, 'cvs.chooseButton', 'scan.pdf', 'application/pdf', Buffer.alloc(2 * 1024 * 1024));
  await expect(text(page, '2.0 MB')).toBeVisible();
});
