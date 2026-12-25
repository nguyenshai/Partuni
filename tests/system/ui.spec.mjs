import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import {
  account, admin, api, company, createAccount, createCompany, createJob, jobData, login, password,
  pendingVerification, registration, upload,
} from './fixtures.mjs';

const recruiter = { email: 'recruiter@partuni.test', password: 'PartUniRecruiter!2026' };
const jobId = '4d0818b5-24e0-5689-aff2-54a3da406f28';
const candidateId = '00000000-0000-4000-8000-000000000503';

async function signIn(page, user) {
  await page.goto('/');
  await page.getByTestId('signIn.email').fill(user.email);
  await page.getByTestId('signIn.password').fill(user.password);
  await page.getByTestId('signIn.submitButton').click();
}

async function openCandidate(page) {
  await signIn(page, recruiter);
  await page.getByTestId('recruiterJobs.applicants.' + jobId).click();
  await page.getByTestId('applicants.item.' + candidateId).click();
  await expect(page.getByTestId('applicant.history')).toBeVisible();
}

async function captureExternalLinks(page) {
  await page.addInitScript(() => {
    const original = window.open;
    window.partUniContactLinks = [];
    window.open = (url, ...options) => {
      if (/^(mailto|tel):/.test(String(url))) {
        window.partUniContactLinks.push(String(url));
        return null;
      }
      return original.call(window, url, ...options);
    };
  });
}

test('UC01-U01 [F-UC01-1] Register a student in Expo Web and sign in', async ({ page }) => {
  const user = account();
  await page.goto('/');
  await page.getByTestId('signIn.registerLink').click();
  await page.getByTestId('register.fullName').fill(user.fullName);
  await page.getByTestId('register.email').fill(user.email);
  await page.getByTestId('register.password').fill(password);
  await page.getByTestId('register.role.STUDENT').click();
  await page.getByTestId('register.submitButton').click();
  await expect(page.getByText('Account created. You can sign in now.')).toBeVisible();
  await expect(page.getByTestId('signIn.email').filter({ visible: true })).toHaveValue(user.email);
  await page.getByTestId('signIn.password').filter({ visible: true }).fill(user.password);
  await page.getByTestId('signIn.submitButton').filter({ visible: true }).click();
  await expect(page.getByTestId('jobs.searchButton')).toBeVisible();
});

test('UC03-U01 [F-UC03-2] Update profile in Expo Web and verify it through the API', async ({ page, request }) => {
  const user = await createAccount(request, 'STUDENT');
  await signIn(page, user);
  await page.getByTestId('tabs.profile').click();
  await expect(page.getByTestId('profile.fullName')).toHaveValue(user.fullName);
  await page.getByTestId('profile.fullName').fill('Updated Web Candidate');
  await page.getByTestId('profile.saveButton').click();
  await expect.poll(async () => (await api(request, user.token)('GET', '/profile', 200)).fullName)
    .toBe('Updated Web Candidate');
});

test('UC10-U01 [F-UC10-1] Navigate from Jobs to the empty Applications screen', async ({ page, request }) => {
  await signIn(page, await createAccount(request, 'STUDENT'));
  await page.getByTestId('tabs.applications').click();
  await expect(page.getByTestId('applications.empty')).toBeVisible();
});

test('UC14-U01 [F-UC14-1] Open a submitted candidate profile as the recruiter', async ({ page }) => {
  await openCandidate(page);
  await expect(page.getByText('Nguyễn Minh Khoa', { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText('As sent with the application')).toBeVisible();
});

test('UC16-U01 [F-UC16-1] Show email and call actions for a candidate with both contacts', async ({ page }) => {
  await openCandidate(page);
  await expect(page.getByTestId('applicant.emailButton')).toBeVisible();
  await expect(page.getByTestId('applicant.callButton')).toBeVisible();
});

test('UC16-U02 [F-UC16-1] Open email with the submitted address and job title', async ({ page }) => {
  await captureExternalLinks(page);
  await openCandidate(page);
  await page.getByTestId('applicant.emailButton').click();
  await expect.poll(() => page.evaluate(() => window.partUniContactLinks)).toEqual([
    'mailto:student2@partuni.test?subject=Software%20Engineer%20Intern',
  ]);
});

test('UC16-U03 [F-UC16-2] Open the phone handler for the submitted phone number', async ({ page }) => {
  const session = await page.context().newCDPSession(page);
  await session.send('Page.enable');
  const navigations = [];
  session.on('Page.frameRequestedNavigation', event => navigations.push(event.url));
  await openCandidate(page);
  await page.getByTestId('applicant.callButton').click();
  await expect.poll(() => navigations).toContain('tel:0900000002');
});

test('UC16-U04 [F-UC16-2] Hide the call action for a real submission with only email', async ({ page, request }) => {
  const user = await createAccount(request, 'STUDENT');
  const recruiterLogin = await api(request)('POST', '/auth/login', 200, { data: recruiter });
  const recruiterApi = api(request, recruiterLogin.token);
  const job = await createJob(recruiterApi);
  const studentApi = api(request, user.token);
  const cv = await upload(studentApi);
  const item = await studentApi('POST', '/jobs/' + job.id + '/applications', 201, { data: { cvVersionId: cv.id } });
  await signIn(page, recruiter);
  await page.getByTestId('recruiterJobs.applicants.' + job.id).click();
  await page.getByTestId('applicants.item.' + item.applicationId).click();
  await expect(page.getByTestId('applicant.emailButton')).toBeVisible();
  await expect(page.getByTestId('applicant.callButton')).toHaveCount(0);
});

test('UC16-U05 [F-UC16-3] Show the empty-contact fallback for a legacy snapshot', async ({ page }) => {
  // Current applications require a contact email. Change only the contact fields of this one real response.
  await page.route('**/recruiter/applications/' + candidateId, async route => {
    const response = await route.fetch();
    const json = await response.json();
    json.submittedProfile.contactEmail = null;
    json.submittedProfile.phone = null;
    await route.fulfill({ response, json });
  });
  await openCandidate(page);
  await expect(page.getByTestId('applicant.noContact')).toBeVisible();
  await expect(page.getByTestId('applicant.emailButton')).toHaveCount(0);
  await expect(page.getByTestId('applicant.callButton')).toHaveCount(0);
});

test('UC17-U01 [F-UC17-1] Find a suspended seed account in the admin UI', async ({ page }) => {
  await signIn(page, admin);
  await page.getByTestId('adminUsers.search').fill('suspended@partuni.test');
  await page.getByTestId('adminUsers.searchButton').click();
  await expect(page.getByTestId('adminUsers.item.00000000-0000-4000-8000-000000000003')).toBeVisible();
});

// UC05 on Expo Web: the camera call opens a file chooser, so a test picture stands in for each photo.
// Building the PDF needs the Android print engine and is not covered here (see UC05-U06).
async function openScan(page, request) {
  const user = await createAccount(request, 'STUDENT');
  await signIn(page, user);
  await page.getByTestId('jobs.cvsButton').click();
  await page.getByTestId('cvs.scanButton').click();
  await expect(page.getByTestId('scanCv.captureButton')).toBeVisible();
  return api(request, user.token);
}

function picture(page, color) {
  return page.evaluate(fill => {
    const canvas = document.createElement('canvas');
    canvas.width = 60;
    canvas.height = 80;
    const context = canvas.getContext('2d');
    context.fillStyle = fill;
    context.fillRect(0, 0, 60, 80);
    return canvas.toDataURL('image/jpeg');
  }, color);
}

async function capture(page, color, button = 'scanCv.captureButton') {
  const url = await picture(page, color);
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId(button).click();
  await (await chooser).setFiles({ name: 'page.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(url.split(',')[1], 'base64') });
  return url;
}

const shown = (page, index) => page.getByTestId('scanCv.page.' + index).locator('img');

test('UC05-U01 [F-UC05-1] Capture a page and preview it before uploading', async ({ page, request }) => {
  await openScan(page, request);
  await expect(page.getByTestId('scanCv.uploadButton')).toHaveCount(0);
  const first = await capture(page, 'red');
  await expect(shown(page, 0)).toHaveAttribute('src', first);
  await expect(page.getByText('Page 1 of 1')).toBeVisible();
  await expect(page.getByTestId('scanCv.displayName')).toBeVisible();
  await expect(page.getByTestId('scanCv.uploadButton')).toBeVisible();
});

test('UC05-U02 [F-UC05-2] Reorder two captured pages', async ({ page, request }) => {
  await openScan(page, request);
  const first = await capture(page, 'red');
  const second = await capture(page, 'blue');
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.getByTestId('scanCv.moveUp.1').click();
  await expect(shown(page, 0)).toHaveAttribute('src', second);
  await expect(shown(page, 1)).toHaveAttribute('src', first);
  await page.getByTestId('scanCv.moveDown.0').click();
  await expect(shown(page, 0)).toHaveAttribute('src', first);
});

test('UC05-U03 [F-UC05-2] Retake one page without changing the others', async ({ page, request }) => {
  await openScan(page, request);
  const first = await capture(page, 'red');
  await capture(page, 'blue');
  const again = await capture(page, 'green', 'scanCv.retake.1');
  await expect(shown(page, 1)).toHaveAttribute('src', again);
  await expect(shown(page, 0)).toHaveAttribute('src', first);
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
});

test('UC05-U04 [F-UC05-2] Require at least one page after removing', async ({ page, request }) => {
  const call = await openScan(page, request);
  await capture(page, 'red');
  await page.getByTestId('scanCv.remove.0').click();
  await expect(page.getByTestId('scanCv.page.0')).toHaveCount(0);
  await expect(page.getByTestId('scanCv.uploadButton')).toHaveCount(0);
  expect(await call('GET', '/cvs', 200)).toEqual([]);
});

test('UC05-U05 [F-UC05-1] Discard the captured pages when the student leaves', async ({ page, request }) => {
  const call = await openScan(page, request);
  await capture(page, 'red');
  await page.goBack();
  await page.getByTestId('cvs.scanButton').click();
  await expect(page.getByTestId('scanCv.captureButton')).toBeVisible();
  await expect(page.getByTestId('scanCv.page.0')).toHaveCount(0);
  expect(await call('GET', '/cvs', 200)).toEqual([]);
});

test('UC05-U06 [F-UC05-4] Keep the pages and upload nothing when the PDF cannot be built', async ({ page, request }) => {
  // Expo Web has no print-to-file: expo-print only calls window.print(), which is a real failed PDF build.
  await page.addInitScript(() => {
    window.partUniPrints = 0;
    window.print = () => { window.partUniPrints += 1; };
  });
  const uploads = [];
  page.on('request', sent => { if (sent.method() === 'POST' && sent.url().endsWith('/cvs')) uploads.push(sent.url()); });
  const call = await openScan(page, request);
  const first = await capture(page, 'red');
  await page.getByTestId('scanCv.uploadButton').click();
  await expect.poll(() => page.evaluate(() => window.partUniPrints)).toBe(1);
  await expect(page.getByText("Cannot destructure property 'uri'")).toBeVisible();
  await expect(shown(page, 0)).toHaveAttribute('src', first);
  await expect(page.getByTestId('scanCv.uploadButton')).toBeEnabled();
  expect(uploads).toEqual([]);
  expect(await call('GET', '/cvs', 200)).toEqual([]);
});

async function postedJob(request) {
  const owner = await createCompany(request);
  const job = await createJob(owner.call);
  const adminApi = api(request, (await login(request, admin)).token);
  return { ...owner, job, adminApi, read: () => adminApi('GET', '/admin/jobs/' + job.id, 200) };
}

async function openModeration(page, job) {
  await signIn(page, admin);
  await page.getByTestId('adminUsers.jobsButton').click();
  await page.getByTestId('adminJobs.search').fill(job.title);
  await page.getByTestId('adminJobs.searchButton').click();
  await page.getByTestId('adminJobs.item.' + job.id).click();
  await expect(page.getByTestId('adminJob.history')).toBeVisible();
}

test('UC18-U01 [F-UC18-2] Hide a posting from the administrator screens', async ({ page, request }) => {
  const { job, read } = await postedJob(request);
  await openModeration(page, job);
  await page.getByTestId('adminJob.hideButton').click();
  await page.getByTestId('adminJob.category.MISLEADING').click();
  await page.getByTestId('adminJob.note').fill('Wrong salary');
  await page.getByTestId('adminJob.confirmButton').click();
  await expect(page.getByText('Job hidden from students.')).toBeVisible();
  await expect(page.getByTestId('adminJob.restoreButton')).toBeVisible();
  expect(await read()).toMatchObject({ visibility: 'HIDDEN', history: [{ reason: 'Misleading content: Wrong salary' }] });
});

test('UC18-U02 [F-UC18-4] Restore a hidden posting from the administrator screens', async ({ page, request }) => {
  const { job, adminApi, read } = await postedJob(request);
  await adminApi('POST', '/admin/jobs/' + job.id + '/hide', 200, { data: { category: 'FRAUD', version: (await read()).version } });
  await openModeration(page, job);
  await page.getByTestId('adminJob.restoreButton').click();
  await page.getByTestId('adminJob.reason').fill('Appeal accepted');
  await page.getByTestId('adminJob.confirmButton').click();
  await expect(page.getByText('Job restored.')).toBeVisible();
  expect((await read()).visibility).toBe('VISIBLE');
});

test('UC18-U03 [F-UC18-5] Ask for a reason and allow cancelling without a change', async ({ page, request }) => {
  const { job, read } = await postedJob(request);
  await openModeration(page, job);
  await page.getByTestId('adminJob.hideButton').click();
  await page.getByTestId('adminJob.confirmButton').click();
  await expect(page.getByText('Choose a reason category')).toBeVisible();
  await page.getByTestId('adminJob.cancelButton').click();
  await expect(page.getByTestId('adminJob.confirmButton')).toHaveCount(0);
  expect(await read()).toMatchObject({ visibility: 'VISIBLE', history: [] });
});

test('UC18-U04 [F-UC18-6] Reload a posting that changed during review', async ({ page, request }) => {
  const { job, call, read } = await postedJob(request);
  await openModeration(page, job);
  await call('PUT', '/recruiter/jobs/' + job.id, 200, { data: { ...jobData(job.title), description: 'Changed during review' } });
  await page.getByTestId('adminJob.hideButton').click();
  await page.getByTestId('adminJob.category.FRAUD').click();
  await page.getByTestId('adminJob.confirmButton').click();
  await expect(page.getByText('This job changed since you opened it. Review it again before deciding.')).toBeVisible();
  await expect(page.getByText('Changed during review')).toBeVisible();
  expect((await read()).visibility).toBe('VISIBLE');
});

test('UC18-U05 [F-UC18-2] Show the moderation reason to the owner', async ({ page, request }) => {
  const { job, recruiter, adminApi, read } = await postedJob(request);
  await adminApi('POST', '/admin/jobs/' + job.id + '/hide', 200, { data: { category: 'PROHIBITED', version: (await read()).version } });
  await signIn(page, recruiter);
  await expect(page.getByTestId('recruiterJobs.reason.' + job.id)).toContainText('Prohibited content');
});

async function openVerification(page, review) {
  await signIn(page, admin);
  await page.getByTestId('adminUsers.verificationsButton').click();
  await page.getByTestId('adminVerifications.item.' + review.id).click();
  await expect(page.getByTestId('adminVerification.profile')).toBeVisible();
}

test('UC19-U01 [F-UC19-1] Request verification from the company profile', async ({ page, request }) => {
  const owner = await createCompany(request);
  await signIn(page, owner.recruiter);
  await page.getByTestId('tabs.company').click();
  await page.getByTestId('company.requestVerificationButton').click();
  await page.getByTestId('company.businessName').fill(registration.businessName);
  await page.getByTestId('company.businessReference').fill(registration.businessReference);
  await page.getByTestId('company.submitVerificationButton').click();
  await expect(page.getByTestId('company.verificationPending')).toBeVisible();
  await expect(page.getByTestId('company.requestVerificationButton')).toHaveCount(0);
  expect((await owner.call('GET', '/recruiter/company', 200)).verificationStatus).toBe('PENDING');
});

test('UC19-U02 [F-UC19-3] Verify a company and show the badge to a student', async ({ page, request, browser }) => {
  const review = await pendingVerification(request);
  const job = await createJob(review.call);
  await openVerification(page, review);
  await page.getByTestId('adminVerification.verifyButton').click();
  await page.getByTestId('adminVerification.note').fill('Matches the register');
  await page.getByTestId('adminVerification.confirmButton').click();
  await expect(page.getByText('Company verified.')).toBeVisible();
  const context = await browser.newContext();
  try {
    const student = await context.newPage();
    await signIn(student, await createAccount(request, 'STUDENT'));
    await student.getByTestId('jobs.keyword').fill(job.title);
    await student.getByTestId('jobs.searchButton').click();
    await expect(student.getByTestId('jobs.item.' + job.id)).toContainText('Verified company');
  } finally {
    await context.close();
  }
});

test('UC19-U03 [F-UC19-4] Reject a request and show the note to the recruiter', async ({ page, request, browser }) => {
  const review = await pendingVerification(request);
  await openVerification(page, review);
  await page.getByTestId('adminVerification.rejectButton').click();
  await page.getByTestId('adminVerification.note').fill('Registration number not found');
  await page.getByTestId('adminVerification.confirmButton').click();
  await expect(page.getByText('Request rejected.')).toBeVisible();
  const context = await browser.newContext();
  try {
    const owner = await context.newPage();
    await signIn(owner, review.recruiter);
    await owner.getByTestId('tabs.company').click();
    await expect(owner.getByTestId('company.verificationNote')).toContainText('Registration number not found');
    await expect(owner.getByTestId('company.requestVerificationButton')).toBeVisible();
  } finally {
    await context.close();
  }
});

test('UC19-U04 [F-UC19-5] Keep the request pending when the review note is blank', async ({ page, request }) => {
  const review = await pendingVerification(request);
  await openVerification(page, review);
  await page.getByTestId('adminVerification.verifyButton').click();
  await page.getByTestId('adminVerification.confirmButton').click();
  await expect(page.getByText('Write a short review note')).toBeVisible();
  expect((await review.adminApi('GET', '/admin/verifications/' + review.id, 200)).status).toBe('PENDING');
});

test('UC04-U01 [F-UC04-5] Rename a CV in My CVs; the earlier application keeps its name', async ({ page, request }) => {
  const user = await createAccount(request, 'STUDENT');
  const call = api(request, user.token);
  const cv = await upload(call);
  const job = await createJob((await createCompany(request)).call);
  const item = await call('POST', '/jobs/' + job.id + '/applications', 201, { data: { cvVersionId: cv.id } });
  await signIn(page, user);
  await page.getByTestId('jobs.cvsButton').click();
  await page.getByTestId('cvs.renameButton.' + cv.id).click();
  await page.getByTestId('cvs.renameInput').fill('CV An 2026 (English)');
  await page.getByTestId('cvs.renameSaveButton').click();
  await expect(page.getByTestId('cvs.item.' + cv.id)).toContainText('CV An 2026 (English)');
  expect((await call('GET', '/applications/' + item.applicationId, 200)).cvDisplayName).toBe('System CV');
});

const rowIds = (page, prefix) => page.locator(`[data-testid^="${prefix}"]`)
  .evaluateAll((rows, start) => rows.map(row => row.dataset.testid.slice(start)), prefix.length);

test('UC06-U01 [F-UC06-4] Load the next page of search results', async ({ page, request }) => {
  const owner = await createCompany(request);
  const word = 'helper' + randomUUID().slice(0, 8);
  const newest = [];
  for (let i = 0; i < 25; i++) newest.unshift((await createJob(owner.call, { data: jobData(word + ' ' + i) })).id);
  await signIn(page, await createAccount(request, 'STUDENT'));
  await page.getByTestId('jobs.filtersToggle').click();
  await page.getByTestId('jobs.city').fill(company.city);
  await page.getByTestId('jobs.applyFiltersButton').click();
  await page.getByTestId('jobs.keyword').fill(word);
  await page.getByTestId('jobs.searchButton').click();
  await expect.poll(() => rowIds(page, 'jobs.item.')).toEqual(newest.slice(0, 20));
  await page.getByTestId('jobs.loadMoreButton').click();
  await expect.poll(() => rowIds(page, 'jobs.item.')).toEqual(newest);
  await expect(page.getByTestId('jobs.keyword')).toHaveValue(word);
  await expect(page.getByText('City: ' + company.city, { exact: true })).toBeVisible();
  await expect(page.getByTestId('jobs.loadMoreButton')).toHaveCount(0);
});

test('UC07-U01 [F-UC07-6] Choose working slots and an hourly salary range in the filter sheet', async ({ page, request }) => {
  const owner = await createCompany(request);
  const word = 'shift' + randomUUID().slice(0, 8);
  const make = async (name, slots, payPeriod) => (await createJob(owner.call,
    { data: { ...jobData(word + ' ' + name), slots, payPeriod, salaryMin: 30000, salaryMax: 40000 } })).id;
  const hourly = await make('hourly', ['SAT_MORNING', 'SUN_MORNING'], 'HOUR');
  const monthly = await make('monthly', ['SAT_MORNING'], 'MONTH');
  await make('afternoon', ['SAT_AFTERNOON'], 'HOUR');
  await signIn(page, await createAccount(request, 'STUDENT'));
  await page.getByTestId('jobs.keyword').fill(word);
  await page.getByTestId('jobs.filtersToggle').click();
  await page.getByTestId('jobs.filterSlots.SAT_MORNING').click();
  await page.getByTestId('jobs.filterSlots.SUN_MORNING').click();
  await page.getByTestId('jobs.applyFiltersButton').click();
  await expect.poll(() => rowIds(page, 'jobs.item.')).toEqual([monthly, hourly]);
  await page.getByTestId('jobs.filtersToggle').click();
  await page.getByTestId('jobs.filterPayPeriod.HOUR').click();
  await page.getByTestId('jobs.salaryMin').fill('30000');
  await page.getByTestId('jobs.salaryMax').fill('45000');
  await page.getByTestId('jobs.applyFiltersButton').click();
  await expect.poll(() => rowIds(page, 'jobs.item.')).toEqual([hourly]);
});

test('UC13-U01 [F-UC13-4] Load more applicants while Pending stays selected', async ({ page, request }) => {
  test.setTimeout(150_000);
  const owner = await createCompany(request);
  const job = await createJob(owner.call);
  const apply = async () => {
    const call = api(request, (await createAccount(request, 'STUDENT')).token);
    const cv = await upload(call);
    return (await call('POST', '/jobs/' + job.id + '/applications', 201, { data: { cvVersionId: cv.id } })).applicationId;
  };
  const accepted = await apply();
  await owner.call('POST', '/recruiter/applications/' + accepted + '/decision', 200, { data: { decision: 'ACCEPTED' } });
  const newest = [];
  for (let i = 0; i < 25; i++) newest.unshift(await apply());
  await signIn(page, owner.recruiter);
  await page.getByTestId('recruiterJobs.applicants.' + job.id).click();
  await page.getByTestId('applicants.statusFilter.PENDING').click();
  await expect.poll(() => rowIds(page, 'applicants.item.')).toEqual(newest.slice(0, 20));
  await page.getByTestId('applicants.loadMoreButton').click();
  await expect.poll(() => rowIds(page, 'applicants.item.')).toEqual(newest);
  await expect(page.getByText(job.title).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByTestId('applicants.loadMoreButton')).toHaveCount(0);
});

test('UC18-U06 [F-UC18-8] Report a hide that fails offline and change nothing', async ({ page, request, context }) => {
  const { job, read } = await postedJob(request);
  await openModeration(page, job);
  await page.getByTestId('adminJob.hideButton').click();
  await page.getByTestId('adminJob.category.FRAUD').click();
  await context.setOffline(true);
  await page.getByTestId('adminJob.confirmButton').click();
  await expect(page.getByText(/Cannot reach the server/)).toBeVisible();
  await context.setOffline(false);
  expect(await read()).toMatchObject({ visibility: 'VISIBLE', history: [] });
  await page.goBack();
  await page.getByTestId('adminJobs.item.' + job.id).click();
  await expect(page.getByTestId('adminJob.hideButton').filter({ visible: true })).toBeVisible();
  await expect(page.getByText('No moderation yet.').filter({ visible: true })).toBeVisible();
});

test('UC18-U07 [F-UC18-3] Edit a hidden posting as its recruiter', async ({ page, request }) => {
  const { job, recruiter, call, adminApi, read } = await postedJob(request);
  const applicants = [];
  for (let i = 0; i < 2; i++) {
    const student = api(request, (await createAccount(request, 'STUDENT')).token);
    const cv = await upload(student);
    applicants.push((await student('POST', '/jobs/' + job.id + '/applications', 201, { data: { cvVersionId: cv.id } })).applicationId);
  }
  await call('POST', '/recruiter/applications/' + applicants[1] + '/decision', 200, { data: { decision: 'ACCEPTED' } });
  await adminApi('POST', '/admin/jobs/' + job.id + '/hide', 200, { data: { category: 'FRAUD', version: (await read()).version } });
  await signIn(page, recruiter);
  await page.getByTestId('recruiterJobs.applicants.' + job.id).click();
  await expect(page.getByTestId('applicants.item.' + applicants[0])).toContainText('Pending');
  await expect(page.getByTestId('applicants.item.' + applicants[1])).toContainText('Accepted');
  await page.goBack();
  await page.getByTestId('recruiterJobs.item.' + job.id).click();
  await page.getByTestId('jobEditor.description').fill('Edited while hidden');
  const saved = page.waitForResponse(response => response.request().method() === 'PUT' && response.url().endsWith(job.id));
  await page.getByTestId('jobEditor.saveButton').click();
  expect((await saved).status()).toBe(200);
  expect(await read()).toMatchObject({ visibility: 'HIDDEN', description: 'Edited while hidden' });
  const rows = await call('GET', '/recruiter/jobs/' + job.id + '/applications', 200);
  expect(rows.map(row => row.status)).toEqual(['ACCEPTED', 'PENDING']);
});

test('UC19-U05 [F-UC19-4] After a rejection show no badge and publish from the editor', async ({ page, request, browser }) => {
  const review = await pendingVerification(request);
  const { version } = await review.adminApi('GET', '/admin/verifications/' + review.id, 200);
  await review.adminApi('POST', '/admin/verifications/' + review.id + '/decision', 200,
    { data: { decision: 'REJECTED', note: 'Reference number does not match', version } });
  const draft = await createJob(review.call, { state: 'DRAFT' });
  await signIn(page, review.recruiter);
  await page.getByTestId('recruiterJobs.item.' + draft.id).click();
  await page.getByTestId('jobEditor.publishButton').click();
  await expect.poll(async () => (await review.call('GET', '/recruiter/jobs/' + draft.id, 200)).state).toBe('PUBLISHED');
  const context = await browser.newContext();
  try {
    const student = await context.newPage();
    await signIn(student, await createAccount(request, 'STUDENT'));
    await student.getByTestId('jobs.keyword').fill(draft.title);
    await student.getByTestId('jobs.searchButton').click();
    await expect(student.getByTestId('jobs.item.' + draft.id)).toContainText(review.name);
    await expect(student.getByTestId('jobs.item.' + draft.id)).not.toContainText('Verified company');
    await student.getByTestId('jobs.item.' + draft.id).click();
    await expect(student.getByText('Requirements', { exact: false }).filter({ visible: true }).first()).toBeVisible();
    await expect(student.getByText('Verified company')).toHaveCount(0);
  } finally {
    await context.close();
  }
});

async function expectStillPending(page, request, review, job) {
  await page.goBack();
  const row = page.getByTestId('adminVerifications.item.' + review.id);
  await expect(row).toContainText('Verification pending');
  await row.click();
  await expect(page.getByTestId('adminVerification.verifyButton').filter({ visible: true })).toBeVisible();
  expect((await review.adminApi('GET', '/admin/verifications/' + review.id, 200)).status).toBe('PENDING');
  const student = api(request, (await createAccount(request, 'STUDENT')).token);
  expect((await student('GET', '/jobs/' + job.id, 200)).companyVerified).toBe(false);
}

test('UC19-U06 [F-UC19-5] Leave a request undecided for more review', async ({ page, request }) => {
  const review = await pendingVerification(request);
  const job = await createJob(review.call);
  await openVerification(page, review);
  await page.getByTestId('adminVerification.verifyButton').click();
  await page.getByTestId('adminVerification.cancelButton').click();
  await expect(page.getByTestId('adminVerification.confirmButton')).toHaveCount(0);
  await expectStillPending(page, request, review, job);
});

test('UC19-U07 [F-UC19-9] Report a verification that fails offline and keep it pending', async ({ page, request, context }) => {
  const review = await pendingVerification(request);
  const job = await createJob(review.call);
  await openVerification(page, review);
  await page.getByTestId('adminVerification.verifyButton').click();
  await page.getByTestId('adminVerification.note').fill('Matches the business register');
  await context.setOffline(true);
  await page.getByTestId('adminVerification.confirmButton').click();
  await expect(page.getByText(/Cannot reach the server/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByTestId('adminVerification.confirmButton')).toHaveCount(0);
  await expectStillPending(page, request, review, job);
});
