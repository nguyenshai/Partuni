import { expect, test } from '@playwright/test';
import { account, admin, api, createAccount, createJob, password, upload } from './fixtures.mjs';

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
  await page.getByTestId('jobs.profileButton').click();
  await expect(page.getByTestId('profile.fullName')).toHaveValue(user.fullName);
  await page.getByTestId('profile.fullName').fill('Updated Web Candidate');
  await page.getByTestId('profile.saveButton').click();
  await expect.poll(async () => (await api(request, user.token)('GET', '/profile', 200)).fullName)
    .toBe('Updated Web Candidate');
});

test('UC10-U01 [F-UC10-1] Navigate from Jobs to the empty Applications screen', async ({ page, request }) => {
  await signIn(page, await createAccount(request, 'STUDENT'));
  await page.getByTestId('jobs.applicationsButton').click();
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
