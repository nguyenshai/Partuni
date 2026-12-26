import { expect, test as base, request } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import {
  account, admin, api, company, createAccount, createCompany, createJob, jobData, login, missing, password,
  lockedPdf, pendingVerification, registration, scanPdf, suspended, upload, uploadFile,
} from './fixtures.mjs';

const test = base.extend({
  env: [async ({}, use) => {
    const http = await request.newContext();
    try {
      const student = await createAccount(http, 'STUDENT');
      const recruiter = await createAccount(http, 'RECRUITER');
      const studentApi = api(http, student.token);
      const recruiterApi = api(http, recruiter.token);
      await recruiterApi('PUT', '/recruiter/company', 200, { data: company });
      const open = await createJob(recruiterApi);
      const closed = await createJob(recruiterApi, { state: 'CLOSED' });
      const draft = await createJob(recruiterApi, { state: 'DRAFT' });
      const cv = await upload(studentApi);
      await use({ http, student, recruiter, studentApi, recruiterApi, open, closed, draft, cv });
    } finally {
      await http.dispose();
    }
  }, { scope: 'worker' }],
});

function cases(uc, scenarios) {
  for (const [index, [feature, name, run]] of scenarios.entries()) {
    const id = String(index + 1).padStart(2, '0');
    test(uc + '-S' + id + ' [F-' + uc + '-' + feature + '] ' + name, async ({ env }) => run(env));
  }
}

const register = (http, data, status) => api(http)('POST', '/auth/register', status, { data });
const logIn = (http, data, status) => api(http)('POST', '/auth/login', status, { data });
const put = (call, path, data, status = 200) => call('PUT', path, status, { data });
const post = (call, path, data, status = 200) => call('POST', path, status, { data });
const get = (call, path, status = 200, params) => call('GET', path, status, { params });
const cvData = (cv, coverNote = 'System application') => ({ cvVersionId: cv.id, coverNote });
const applicationPath = job => '/jobs/' + job.id + '/applications';
const applicantPath = application => '/recruiter/applications/' + application.applicationId;
const postingPath = job => '/recruiter/jobs/' + job.id;
const applicationList = job => postingPath(job) + '/applications';
const pdf = body => expect(body.subarray(0, 5).toString()).toBe('%PDF-');

async function pending(env, applicant = env.student, job = env.open) {
  const call = api(env.http, applicant.token);
  return post(call, applicationPath(job), cvData(await upload(call)), 201);
}

cases('UC01', [
  [1, 'Register a student and initialize the profile', async ({ http }) => {
    const user = await createAccount(http, 'STUDENT');
    expect(await get(api(http, user.token), '/profile')).toMatchObject({ contactEmail: user.email, complete: true });
  }],
  [1, 'Register a recruiter without a company', async ({ http }) => {
    const user = await createAccount(http, 'RECRUITER');
    expect(await get(api(http, user.token), '/recruiter/company')).toMatchObject({ complete: false });
  }],
  [2, 'Reject invalid email', async ({ http }) => {
    expect((await register(http, { ...account(), email: 'invalid' }, 400)).fields).toHaveProperty('email');
  }],
  [2, 'Reject a seven-character password', async ({ http }) => {
    expect((await register(http, { ...account(), password: '1234567' }, 400)).fields).toHaveProperty('password');
  }],
  [3, 'Reject a case-insensitive duplicate email', async ({ http, student }) => {
    await register(http, { ...account(), email: student.email.toUpperCase() }, 409);
  }],
  [2, 'Reject public admin registration', async ({ http }) => register(http, account('ADMINISTRATOR'), 400)],
  [2, 'Refuse a password longer than it can store, on register and sign-in', async ({ http, student }) => {
    const long = 'p'.repeat(73);
    expect((await register(http, { ...account(), password: long }, 400)).fields).toHaveProperty('password');
    await logIn(http, { email: student.email, password: long }, 401);
  }],
]);

cases('UC02', [
  [1, 'Issue a token for a student', async ({ http, student }) => {
    expect(await login(http, student)).toMatchObject({ role: 'STUDENT', token: expect.any(String) });
  }],
  [1, 'Issue a token for a recruiter', async ({ http, recruiter }) => {
    expect((await login(http, recruiter)).role).toBe('RECRUITER');
  }],
  [2, 'Reject incorrect password', async ({ http, student }) => logIn(http, { email: student.email, password: 'wrong' }, 401)],
  [2, 'Reject malformed credentials', async ({ http }) => logIn(http, { email: 'invalid', password }, 400)],
  [3, 'Block suspended account with correct password', async ({ http }) => logIn(http, suspended, 403)],
  [1, 'Issue an admin token', async ({ http }) => expect((await login(http, admin)).role).toBe('ADMINISTRATOR')],
  [2, 'Refuse a request sent with the wrong method or format', async ({ http, studentApi }) => {
    await studentApi('DELETE', '/profile', 405);
    await api(http)('POST', '/auth/login', 400, { multipart: { email: 'a@partuni.test' } });
  }],
]);

cases('UC03', [
  [1, 'Read initialized profile', async ({ studentApi, student }) =>
    expect(await get(studentApi, '/profile')).toMatchObject({ fullName: student.fullName, complete: true })],
  [2, 'Persist profile, normalize phone, and save portfolio', async ({ studentApi, student }) => {
    const data = { fullName: student.fullName, contactEmail: student.email, phone: '(090) 123-4567',
      education: 'Computer Science', skills: 'Java', portfolioLinks: [{ label: 'Portfolio', url: 'https://example.org' }] };
    await put(studentApi, '/profile', data);
    expect(await get(studentApi, '/profile')).toMatchObject({ ...data, phone: '0901234567' });
  }],
  [3, 'Reject blank required fields', async ({ studentApi }) => {
    const error = await put(studentApi, '/profile', { fullName: '' }, 400);
    expect(error.fields).toEqual(expect.objectContaining({ fullName: expect.any(String), contactEmail: expect.any(String) }));
  }],
  [3, 'Reject invalid portfolio URLs', async ({ studentApi, student }) => {
    const error = await put(studentApi, '/profile', { fullName: student.fullName, contactEmail: student.email,
      portfolioLinks: [{ label: 'Site', url: 'ftp://example.org' }] }, 400);
    expect(error.fields['portfolioLinks[0].url']).toBeTruthy();
  }],
  [3, 'Reject an eleventh portfolio link', async ({ studentApi, student }) =>
    put(studentApi, '/profile', { fullName: student.fullName, contactEmail: student.email,
      portfolioLinks: Array.from({ length: 11 }, (_, i) => ({ label: 'Link ' + i, url: 'https://example.org/' + i })) }, 400)],
  [3, 'Report every profile field that breaks a rule', async ({ studentApi }) => {
    const error = await put(studentApi, '/profile', { fullName: 'x'.repeat(201), contactEmail: 'not-an-email',
      phone: '12', education: 'x'.repeat(2001) }, 400);
    expect(Object.keys(error.fields)).toEqual(expect.arrayContaining(['fullName', 'contactEmail', 'phone', 'education']));
    await studentApi('PUT', '/profile', 400);
  }],
  [3, 'Report each broken portfolio link', async ({ studentApi, student }) => {
    const urls = ['mailto:a@partuni.test', 'relative/path', 'http:///no-host', 'bad url',
      'https://example.org/' + 'x'.repeat(2050)];
    const portfolioLinks = [null, { label: ' ', url: ' ' }, { label: 'x'.repeat(101), url: 'https://example.org' },
      ...urls.map(url => ({ label: 'Link', url }))];
    const error = await put(studentApi, '/profile',
      { fullName: student.fullName, contactEmail: student.email, portfolioLinks }, 400);
    expect(Object.keys(error.fields)).toEqual(expect.arrayContaining([0, 1].flatMap(i =>
      [`portfolioLinks[${i}].label`, `portfolioLinks[${i}].url`]).concat('portfolioLinks[2].label',
      urls.map((_, i) => `portfolioLinks[${i + 3}].url`))));
  }],
  [2, 'Save a profile with blank optional fields and both link schemes', async ({ http }) => {
    const user = await createAccount(http, 'STUDENT');
    const saved = await put(api(http, user.token), '/profile', { fullName: user.fullName, contactEmail: user.email,
      phone: '  ', skills: ' ', portfolioLinks: [{ label: 'A', url: 'http://example.org' },
        { label: 'B', url: 'HTTPS://example.org' }] });
    expect(saved).toMatchObject({ complete: true, portfolioLinks: [{ label: 'A' }, { label: 'B' }] });
  }],
]);

cases('UC04', [
  [1, 'Upload a PDF and list it', async ({ studentApi }) => {
    const cv = await upload(studentApi);
    expect(await get(studentApi, '/cvs')).toContainEqual(expect.objectContaining({ id: cv.id, displayName: 'System CV' }));
  }],
  [2, 'Reject invalid PDF content', async ({ studentApi }) => expect((await upload(studentApi, false)).fields.file).toBeTruthy()],
  [3, 'Download the original PDF bytes', async ({ studentApi, cv }) => pdf(await get(studentApi, '/cvs/' + cv.id + '/download'))],
  [4, 'Archive a CV and remove it from the library', async ({ studentApi }) => {
    const cv = await upload(studentApi);
    await studentApi('DELETE', '/cvs/' + cv.id, 204);
    expect((await get(studentApi, '/cvs')).map(item => item.id)).not.toContain(cv.id);
    await get(studentApi, '/cvs/' + cv.id + '/download', 404);
  }],
  [3, 'Keep CV downloads private to their owner', async ({ http, cv }) => {
    const other = await createAccount(http, 'STUDENT');
    await get(api(http, other.token), '/cvs/' + cv.id + '/download', 404);
  }],
  [5, 'Rename a CV while an earlier application keeps the submitted name', async env => {
    const call = api(env.http, (await createAccount(env.http, 'STUDENT')).token);
    const cv = await upload(call);
    const item = await post(call, applicationPath(env.open), cvData(cv), 201);
    await call('PATCH', '/cvs/' + cv.id, 200, { data: { displayName: 'CV An 2026 (English)' } });
    expect(await get(call, '/cvs')).toEqual([expect.objectContaining({ id: cv.id, displayName: 'CV An 2026 (English)' })]);
    expect((await get(call, '/applications/' + item.applicationId)).cvDisplayName).toBe('System CV');
    expect((await get(env.recruiterApi, applicantPath(item))).cv.displayName).toBe('System CV');
  }],
  [2, 'Reject a password-protected PDF', async ({ studentApi }) =>
    expect((await uploadFile(studentApi, lockedPdf(), 400)).fields.file).toBe('The PDF is password-protected')],
  [5, 'Refuse a blank, missing or over-long CV name', async ({ studentApi, cv }) => {
    for (const data of [{ displayName: '  ' }, {}, { displayName: 'x'.repeat(256) }]) {
      expect((await studentApi('PATCH', '/cvs/' + cv.id, 400, { data })).fields).toHaveProperty('displayName');
    }
    expect((await uploadFile(studentApi, scanPdf(), 400, 'x'.repeat(256))).fields).toHaveProperty('displayName');
  }],
  [1, 'Name an upload after its file when no name is given', async ({ http }) => {
    const call = api(http, (await createAccount(http, 'STUDENT')).token);
    const send = name => call('POST', '/cvs', 201,
      { multipart: { file: { name, mimeType: 'application/pdf', buffer: scanPdf() } } });
    expect((await send('My resume.PDF')).displayName).toBe('My resume');
    expect((await send('.pdf')).displayName).toBe('CV');
    expect((await send('portrait')).displayName).toBe('portrait');
    expect((await send('\u{1F600}' + 'a'.repeat(250) + '.pdf')).displayName.length).toBeLessThanOrEqual(255);
  }],
]);

cases('UC06', [
  [1, 'Find an open job by case-insensitive title', async ({ studentApi, open }) =>
    expect(await get(studentApi, '/jobs', 200, { keyword: open.title.toUpperCase() })).toContainEqual(expect.objectContaining({ id: open.id }))],
  [1, 'Find an open job by company name', async ({ studentApi, open }) =>
    expect((await get(studentApi, '/jobs', 200, { keyword: company.name })).map(job => job.id)).toContain(open.id)],
  [1, 'Find an open job by description', async ({ studentApi, open }) =>
    expect((await get(studentApi, '/jobs', 200, { keyword: 'coverage orchestration' })).map(job => job.id)).toContain(open.id)],
  [2, 'Return an empty search result', async ({ studentApi }) =>
    expect(await get(studentApi, '/jobs', 200, { keyword: missing })).toEqual([])],
  [3, 'Exclude closed and draft postings from the feed', async ({ studentApi, open, closed, draft }) => {
    const ids = (await get(studentApi, '/jobs')).map(job => job.id);
    expect(ids).toContain(open.id);
    expect(ids).not.toContain(closed.id);
    expect(ids).not.toContain(draft.id);
  }],
  [4, 'Load the next page with the same keyword and filter, newest first', async env => {
    const word = 'helper' + randomUUID().slice(0, 8);
    const jobs = [];
    for (let i = 0; i < 25; i++) {
      jobs.push(await createJob(env.recruiterApi, { data: jobData(word + ' ' + i) }));
    }
    const search = { keyword: word, city: company.city };
    const first = await get(env.studentApi, '/jobs', 200, { ...search, page: 0, size: 20 });
    const second = await get(env.studentApi, '/jobs', 200, { ...search, page: 1, size: 20 });
    expect([first.length, second.length]).toEqual([20, 5]);
    expect([...first, ...second].map(job => job.id)).toEqual(jobs.map(job => job.id).reverse());
  }],
]);

cases('UC07', [
  [1, 'Filter by exact city ignoring case', async ({ studentApi, open }) =>
    expect((await get(studentApi, '/jobs', 200, { city: company.city.toUpperCase() })).map(j => j.id)).toContain(open.id)],
  [2, 'Require all skill tags', async ({ studentApi, open }) => {
    expect((await get(studentApi, '/jobs', 200, { skills: 'automation,SQL' })).map(j => j.id)).toContain(open.id);
    expect((await get(studentApi, '/jobs', 200, { skills: 'automation,unknown-skill' })).map(j => j.id)).not.toContain(open.id);
  }],
  [3, 'Include salary range that overlaps exactly at a boundary', async ({ studentApi, open }) =>
    expect((await get(studentApi, '/jobs', 200, { salaryMin: 6000000, salaryMax: 6000000 })).map(j => j.id)).toContain(open.id)],
  [4, 'Reject inverted salary bounds', async ({ studentApi }) =>
    get(studentApi, '/jobs', 400, { salaryMin: 2, salaryMax: 1 })],
  [5, 'Combine criteria using AND', async ({ studentApi, open }) =>
    expect(await get(studentApi, '/jobs', 200, { keyword: open.title, city: 'Nonexistent Test City' })).toEqual([])],
  [6, 'Filter by working day and time slots, then by hourly salary', async env => {
    const word = 'shift' + randomUUID().slice(0, 8);
    const make = async (name, slots, payPeriod, salaryMin, salaryMax) => (await createJob(env.recruiterApi,
      { data: { ...jobData(word + ' ' + name), slots, payPeriod, salaryMin, salaryMax } })).id;
    const saturday = await make('saturday', ['SAT_MORNING'], 'HOUR', 30000, 40000);
    const weekend = await make('weekend', ['SAT_MORNING', 'SUN_MORNING'], 'HOUR', 35000, 45000);
    const monthly = await make('monthly', ['SUN_MORNING'], 'MONTH', 30000, 40000);
    await make('afternoon', ['SAT_AFTERNOON'], 'HOUR', 30000, 40000);
    await make('monday', ['SAT_MORNING', 'MON_EVENING'], 'HOUR', 30000, 40000);
    await make('unlisted', [], 'HOUR', 30000, 40000);
    const found = async params => (await get(env.studentApi, '/jobs', 200, { keyword: word, ...params }))
      .map(job => job.id).sort();
    const slots = 'SAT_MORNING,SUN_MORNING';
    expect(await found({ slots })).toEqual([saturday, weekend, monthly].sort());
    expect(await found({ slots, payPeriod: 'HOUR', salaryMin: 30000, salaryMax: 45000 }))
      .toEqual([saturday, weekend].sort());
  }],
  [4, 'Refuse negative salaries, an unknown pay period and an unknown slot', async ({ studentApi }) => {
    for (const params of [{ salaryMin: -1 }, { salaryMax: -1 }, { payPeriod: 'WEEK' }, { slots: 'NEVER' },
      { slots: 'XXX_MORNING' }]) {
      await get(studentApi, '/jobs', 400, params);
    }
    await get(studentApi, '/jobs', 200, { keyword: ' ', city: ' ', skills: ' , ', payPeriod: ' ',
      salaryMin: 5, salaryMax: 5 });
  }],
]);

cases('UC08', [
  [1, 'Show published job requirements and company details', async ({ studentApi, open }) =>
    expect(await get(studentApi, '/jobs/' + open.id)).toMatchObject({ companyIndustry: company.industry, requirements: open.requirements, acceptingApplications: true })],
  [2, 'Disable applications to closed jobs', async ({ studentApi, closed }) =>
    expect(await get(studentApi, '/jobs/' + closed.id)).toMatchObject({ state: 'CLOSED', acceptingApplications: false })],
  [3, 'Return not found for a draft', async ({ studentApi, draft }) => get(studentApi, '/jobs/' + draft.id, 404)],
  [3, 'Return not found for an unknown job', async ({ studentApi }) => get(studentApi, '/jobs/' + missing, 404)],
  [4, 'Link to an existing application in job details', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const submitted = await pending(env, user);
    expect((await get(api(env.http, user.token), '/jobs/' + env.open.id)).myApplicationId).toBe(submitted.applicationId);
  }],
]);

cases('UC09', [
  [1, 'Submit an owned CV and cover note', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const submitted = await pending(env, user);
    expect(submitted).toMatchObject({ status: 'PENDING', jobId: env.open.id });
    expect(await get(api(env.http, user.token), '/applications/' + submitted.applicationId))
      .toMatchObject({ coverNote: 'System application', submittedProfile: { contactEmail: user.email } });
  }],
  [2, 'Return the existing application on resubmission', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const call = api(env.http, user.token);
    const cv = await upload(call);
    const first = await post(call, applicationPath(env.open), cvData(cv), 201);
    expect((await post(call, applicationPath(env.open), cvData(cv))).applicationId).toBe(first.applicationId);
  }],
  [3, 'Refuse an application to a closed job', async ({ studentApi, closed, cv }) =>
    post(studentApi, applicationPath(closed), cvData(cv), 409)],
  [4, 'Refuse a CV belonging to someone else', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    await post(api(env.http, user.token), applicationPath(env.open), cvData(env.cv), 404);
  }],
  [4, 'Reject a cover note over 1000 characters', async ({ studentApi, open, cv }) =>
    post(studentApi, applicationPath(open), cvData(cv, 'x'.repeat(1001)), 400)],
  [4, 'Reject an archived CV when applying', async ({ studentApi, open }) => {
    const cv = await upload(studentApi);
    await studentApi('DELETE', '/cvs/' + cv.id, 204);
    await post(studentApi, applicationPath(open), cvData(cv), 400);
  }],
  [4, 'Refuse an application without a chosen CV', async ({ studentApi, open }) =>
    expect((await post(studentApi, applicationPath(open), { coverNote: 'No CV' }, 400)).fields).toHaveProperty('cvVersionId')],
  [3, 'Refuse an application to a hidden job', async env => {
    const { job, adminApi, version } = await moderated(env);
    await hide(adminApi, job, version);
    await post(env.studentApi, applicationPath(job), cvData(env.cv), 409);
  }],
  [3, 'Refuse an application after the deadline has passed', async env => {
    // Deadlines are cut to the minute, so publish a posting that ends soon and wait for it.
    test.setTimeout(150_000);
    const soon = new Date(Date.now() + 75_000).toISOString();
    const job = await createJob(env.recruiterApi, { data: { ...jobData(), deadline: soon } });
    await new Promise(done => setTimeout(done, Math.max(0, Date.parse(job.deadline) - Date.now() + 2000)));
    await post(env.studentApi, applicationPath(job), cvData(env.cv), 409);
  }],
  [4, 'Refuse an application with no body', async ({ studentApi, open }) =>
    studentApi('POST', applicationPath(open), 400)],
]);

cases('UC10', [
  [1, 'Display an empty application list for a new student', async ({ http }) => {
    const user = await createAccount(http, 'STUDENT');
    expect(await get(api(http, user.token), '/applications')).toEqual([]);
  }],
  [1, 'Filter my applications by decision status', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const item = await pending(env, user);
    const call = api(env.http, user.token);
    expect(await get(call, '/applications', 200, { status: 'PENDING' })).toContainEqual(expect.objectContaining(item));
    expect(await get(call, '/applications', 200, { status: 'ACCEPTED' })).toEqual([]);
  }],
  [2, 'Show status history, availability and decision message', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const item = await pending(env, user);
    await post(env.recruiterApi, applicantPath(item) + '/decision', { decision: 'ACCEPTED', message: 'Next round' });
    const details = await get(api(env.http, user.token), '/applications/' + item.applicationId);
    expect(details).toMatchObject({ jobAvailability: 'OPEN', status: 'ACCEPTED',
      history: [{ status: 'PENDING' }, { status: 'ACCEPTED', message: 'Next round' }] });
  }],
  [3, 'Download a submitted CV even after archiving the library copy', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const call = api(env.http, user.token);
    const cv = await upload(call);
    const item = await post(call, applicationPath(env.open), cvData(cv), 201);
    await call('DELETE', '/cvs/' + cv.id, 204);
    pdf(await get(call, '/applications/' + item.applicationId + '/cv'));
  }],
  [4, 'Hide another student application', async env => {
    const other = await createAccount(env.http, 'STUDENT');
    const item = await pending(env, other);
    await get(env.studentApi, '/applications/' + item.applicationId, 404);
  }],
]);

cases('UC11', [
  [1, 'Read an unconfigured company', async ({ http }) => {
    const user = await createAccount(http, 'RECRUITER');
    expect(await get(api(http, user.token), '/recruiter/company')).toMatchObject({ complete: false, name: null });
  }],
  [2, 'Create and reload a complete company profile', async ({ http }) => {
    const user = await createAccount(http, 'RECRUITER');
    const call = api(http, user.token);
    await put(call, '/recruiter/company', company);
    expect(await get(call, '/recruiter/company')).toMatchObject({ ...company, complete: true, phone: '0901234567' });
  }],
  [2, 'Update the company industry', async ({ http }) => {
    const user = await createAccount(http, 'RECRUITER');
    const call = api(http, user.token);
    await put(call, '/recruiter/company', company);
    await put(call, '/recruiter/company', { ...company, industry: 'Education' });
    expect((await get(call, '/recruiter/company')).industry).toBe('Education');
  }],
  [3, 'Reject a malformed contact email', async ({ recruiterApi }) =>
    expect((await put(recruiterApi, '/recruiter/company', { ...company, contactEmail: 'invalid' }, 400)).fields.contactEmail).toBeTruthy()],
  [3, 'Reject a malformed phone number', async ({ recruiterApi }) =>
    expect((await put(recruiterApi, '/recruiter/company', { ...company, phone: '123' }, 400)).fields.phone).toBeTruthy()],
]);

cases('UC12', [
  [1, 'Create and update a draft', async ({ recruiterApi }) => {
    const draft = await createJob(recruiterApi, { state: 'DRAFT', data: { title: 'Draft only' } });
    expect(await put(recruiterApi, postingPath(draft), { title: 'Updated draft' }))
      .toMatchObject({ title: 'Updated draft', state: 'DRAFT' });
  }],
  [2, 'Reject invalid salary bounds even on a draft', async ({ recruiterApi }) =>
    expect((await post(recruiterApi, '/recruiter/jobs', { salaryMin: 100, salaryMax: 99 }, 400)).fields.salaryMax).toBeTruthy()],
  [2, 'Reject publication of an incomplete draft', async ({ recruiterApi }) => {
    const draft = await createJob(recruiterApi, { state: 'DRAFT', data: { title: 'Incomplete' } });
    expect((await post(recruiterApi, postingPath(draft) + '/publish', undefined, 400)).fields.description).toBeTruthy();
  }],
  [3, 'Publish a complete draft and list it', async ({ recruiterApi }) => {
    const job = await createJob(recruiterApi);
    expect(await get(recruiterApi, '/recruiter/jobs', 200, { state: 'PUBLISHED' }))
      .toContainEqual(expect.objectContaining({ id: job.id, state: 'PUBLISHED' }));
  }],
  [4, 'Close then reopen without changing the first publication time', async ({ recruiterApi }) => {
    const job = await createJob(recruiterApi);
    expect((await post(recruiterApi, postingPath(job) + '/close')).state).toBe('CLOSED');
    expect(await post(recruiterApi, postingPath(job) + '/reopen', { deadline: jobData().deadline }))
      .toMatchObject({ state: 'PUBLISHED', postedAt: job.postedAt });
  }],
  [5, 'Delete a draft and reject deletion of a published job', async ({ recruiterApi, open }) => {
    const draft = await createJob(recruiterApi, { state: 'DRAFT' });
    await recruiterApi('DELETE', postingPath(draft), 204);
    await get(recruiterApi, postingPath(draft), 404);
    await recruiterApi('DELETE', postingPath(open), 409);
  }],
  [6, 'Block editing another recruiter posting', async ({ http, open }) => {
    const other = await createAccount(http, 'RECRUITER');
    await put(api(http, other.token), postingPath(open), jobData(), 403);
  }],
  [2, 'Keep a published posting unchanged when an edit breaks the publish rules', async ({ recruiterApi }) => {
    const job = await createJob(recruiterApi);
    const error = await put(recruiterApi, postingPath(job), { ...jobData(job.title), description: '' }, 400);
    expect(error.fields).toHaveProperty('description');
    expect(await get(recruiterApi, postingPath(job))).toMatchObject({ state: 'PUBLISHED', description: job.description });
  }],
  [2, 'Name every missing field when an empty or expired draft is published', async ({ recruiterApi }) => {
    const empty = await createJob(recruiterApi, { state: 'DRAFT', data: { skills: [' ', 'SQL', 'sql'] } });
    expect(empty.skills).toEqual(['SQL']);
    const error = await post(recruiterApi, postingPath(empty) + '/publish', undefined, 400);
    expect(Object.keys(error.fields)).toEqual(expect.arrayContaining(['title', 'description', 'city',
      'employmentType', 'workArrangement', 'schedule', 'deadline']));
    const late = await createJob(recruiterApi,
      { state: 'DRAFT', data: { ...jobData(), deadline: new Date(Date.now() - 86400000).toISOString() } });
    expect((await post(recruiterApi, postingPath(late) + '/publish', undefined, 400)).fields).toHaveProperty('deadline');
  }],
  [4, 'Require a future deadline to reopen and a complete posting to edit', async ({ recruiterApi }) => {
    const job = await createJob(recruiterApi, { state: 'CLOSED' });
    const past = new Date(Date.now() - 86400000).toISOString();
    for (const data of [{}, { deadline: past }]) await post(recruiterApi, postingPath(job) + '/reopen', data, 400);
    await post(recruiterApi, postingPath(job) + '/close', undefined, 409);
    await put(recruiterApi, postingPath(job), { ...jobData(job.title), description: '' }, 400);
    await put(recruiterApi, postingPath(job), { ...jobData(job.title), deadline: past });
  }],
]);

cases('UC13', [
  [1, 'List an applicant by submission snapshot name', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const item = await pending(env, user);
    expect(await get(env.recruiterApi, applicationList(env.open))).toContainEqual(expect.objectContaining({
      applicationId: item.applicationId, applicantName: user.fullName }));
  }],
  [1, 'List zero applicants for a closed posting with no submissions', async ({ recruiterApi, closed }) =>
    expect(await get(recruiterApi, applicationList(closed))).toEqual([])],
  [2, 'Filter applicants by rejected status', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const item = await pending(env, user);
    await post(env.recruiterApi, applicantPath(item) + '/decision', { decision: 'REJECTED' });
    const rows = await get(env.recruiterApi, applicationList(env.open), 200, { status: 'REJECTED' });
    expect(rows.map(row => row.applicationId)).toContain(item.applicationId);
    expect(rows.every(row => row.status === 'REJECTED')).toBe(true);
  }],
  [2, 'Reject an invalid application status filter', async ({ recruiterApi, open }) =>
    get(recruiterApi, applicationList(open), 400, { status: 'INVALID' })],
  [3, 'Restrict list access to the posting owner', async ({ http, open }) => {
    const other = await createAccount(http, 'RECRUITER');
    await get(api(http, other.token), applicationList(open), 403);
  }],
  [4, 'Load more applications with the Pending filter kept', async env => {
    test.setTimeout(150_000);
    const job = await createJob(env.recruiterApi);
    const waiting = [];
    for (let i = 0; i < 25; i++) {
      waiting.push((await pending(env, await createAccount(env.http, 'STUDENT'), job)).applicationId);
    }
    const accepted = await pending(env, await createAccount(env.http, 'STUDENT'), job);
    await post(env.recruiterApi, applicantPath(accepted) + '/decision', { decision: 'ACCEPTED' });
    const page = number => get(env.recruiterApi, applicationList(job), 200, { status: 'PENDING', page: number, size: 20 });
    const rows = [...await page(0), ...await page(1)];
    expect([(await page(0)).length, (await page(1)).length]).toEqual([20, 5]);
    expect(rows.map(row => row.applicationId)).toEqual(waiting.reverse());
    expect(rows.every(row => row.status === 'PENDING')).toBe(true);
  }],
  [4, 'Refuse a page or size outside the limits', async ({ recruiterApi, open }) => {
    for (const params of [{ page: -1 }, { size: 0 }, { size: 1000 }]) {
      await get(recruiterApi, applicationList(open), 400, params);
    }
    await get(recruiterApi, applicationList(open), 200, { size: 5 });
    await get(recruiterApi, applicationList(open), 200, { page: 0 });
  }],
]);

cases('UC14', [
  [1, 'Review the submitted profile without changing status', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const item = await pending(env, user);
    expect(await get(env.recruiterApi, applicantPath(item)))
      .toMatchObject({ status: 'PENDING', submittedProfile: { contactEmail: user.email }, coverNote: 'System application' });
  }],
  [1, 'Preserve the submitted name after a profile update', async env => {
    const user = await createAccount(env.http, 'STUDENT');
    const item = await pending(env, user);
    await put(api(env.http, user.token), '/profile', { fullName: 'New Candidate Name', contactEmail: user.email });
    expect((await get(env.recruiterApi, applicantPath(item))).submittedProfile.fullName).toBe(user.fullName);
  }],
  [2, 'Download the applicant PDF', async env => {
    const item = await pending(env, await createAccount(env.http, 'STUDENT'));
    pdf(await get(env.recruiterApi, applicantPath(item) + '/cv'));
  }],
  [3, 'Return not found for an unknown application', async ({ recruiterApi }) =>
    get(recruiterApi, '/recruiter/applications/' + missing, 404)],
  [3, 'Hide the application details and PDF from another recruiter', async env => {
    const item = await pending(env, await createAccount(env.http, 'STUDENT'));
    const other = await createAccount(env.http, 'RECRUITER');
    const call = api(env.http, other.token);
    await get(call, applicantPath(item), 404);
    await get(call, applicantPath(item) + '/cv', 404);
  }],
]);

cases('UC15', [
  [1, 'Accept a pending candidate and persist the history entry', async env => {
    const item = await pending(env, await createAccount(env.http, 'STUDENT'));
    await post(env.recruiterApi, applicantPath(item) + '/decision', { decision: 'ACCEPTED', message: 'Welcome' });
    expect(await get(env.recruiterApi, applicantPath(item))).toMatchObject({
      status: 'ACCEPTED', history: [{ status: 'PENDING' }, { status: 'ACCEPTED', message: 'Welcome' }],
    });
  }],
  [1, 'Reject a pending candidate without a message', async env => {
    const item = await pending(env, await createAccount(env.http, 'STUDENT'));
    expect((await post(env.recruiterApi, applicantPath(item) + '/decision', { decision: 'REJECTED' })).status).toBe('REJECTED');
  }],
  [2, 'Reject an unsupported decision', async env => {
    const item = await pending(env, await createAccount(env.http, 'STUDENT'));
    await post(env.recruiterApi, applicantPath(item) + '/decision', { decision: 'PENDING' }, 400);
  }],
  [2, 'Reject a decision message over 500 characters', async env => {
    const item = await pending(env, await createAccount(env.http, 'STUDENT'));
    await post(env.recruiterApi, applicantPath(item) + '/decision', { decision: 'ACCEPTED', message: 'x'.repeat(501) }, 400);
  }],
  [3, 'Refuse a second decision on an already decided application', async env => {
    const item = await pending(env, await createAccount(env.http, 'STUDENT'));
    const path = applicantPath(item) + '/decision';
    await post(env.recruiterApi, path, { decision: 'ACCEPTED' });
    await post(env.recruiterApi, path, { decision: 'REJECTED' }, 409);
  }],
  [2, 'Refuse a decision with no body', async env => {
    const item = await pending(env, await createAccount(env.http, 'STUDENT'));
    await env.recruiterApi('POST', applicantPath(item) + '/decision', 400);
  }],
]);

cases('UC17', [
  [1, 'Combine admin search, role and state filters', async ({ http }) => {
    const call = api(http, (await login(http, admin)).token);
    expect(await get(call, '/admin/users', 200, { query: suspended.email.toUpperCase(), role: 'STUDENT', state: 'SUSPENDED' }))
      .toEqual([expect.objectContaining({ email: suspended.email, state: 'SUSPENDED' })]);
  }],
  [2, 'Read state history on the user detail', async ({ http }) => {
    const call = api(http, (await login(http, admin)).token);
    const [user] = await get(call, '/admin/users', 200, { query: suspended.email });
    const details = await get(call, '/admin/users/' + user.accountId);
    expect(details.stateHistory).toContainEqual(expect.objectContaining({ toState: 'SUSPENDED' }));
    expect(details).not.toHaveProperty('passwordHash');
  }],
  [3, 'Suspend a user and invalidate their previous token', async ({ http }) => {
    const signed = await login(http, admin);
    const user = await createAccount(http, 'STUDENT');
    const details = await post(api(http, signed.token), '/admin/users/' + user.userId + '/suspend', {});
    expect(details).toMatchObject({ state: 'SUSPENDED', stateHistory: [{ toState: 'SUSPENDED', reason: 'Violated app policy' }] });
    await get(api(http, user.token), '/profile', 401);
    await logIn(http, { email: user.email, password: user.password }, 403);
  }],
  [4, 'Reactivate a suspended user and allow login', async ({ http }) => {
    const signed = await login(http, admin);
    const user = await createAccount(http, 'STUDENT');
    const call = api(http, signed.token);
    const path = '/admin/users/' + user.userId;
    await post(call, path + '/suspend', { reason: 'Test only' });
    expect((await post(call, path + '/reactivate', {})).state).toBe('ACTIVE');
    expect((await login(http, user)).userId).toBe(user.userId);
  }],
  [5, 'Refuse self-suspension and access by a student', async ({ http, studentApi }) => {
    const signed = await login(http, admin);
    await post(api(http, signed.token), '/admin/users/' + signed.userId + '/suspend', {}, 400);
    await get(studentApi, '/admin/users', 403);
  }],
  [3, 'Hide open jobs from a suspended recruiter and keep prior applications', async env => {
    const recruiter = await createAccount(env.http, 'RECRUITER');
    const call = api(env.http, recruiter.token);
    await put(call, '/recruiter/company', company);
    const job = await createJob(call);
    const student = await createAccount(env.http, 'STUDENT');
    const submitted = await pending(env, student, job);
    const adminApi = api(env.http, (await login(env.http, admin)).token);
    await post(adminApi, '/admin/users/' + recruiter.userId + '/suspend', {});
    expect(await get(api(env.http, student.token), '/jobs', 200, { keyword: job.title })).toEqual([]);
    expect((await get(api(env.http, student.token), '/applications/' + submitted.applicationId)).jobAvailability).toBe('UNAVAILABLE');
  }],
  [3, 'Refuse to suspend an account that is already suspended', async ({ http }) => {
    const call = api(http, (await login(http, admin)).token);
    const path = '/admin/users/' + (await createAccount(http, 'STUDENT')).userId;
    await post(call, path + '/suspend', {});
    await post(call, path + '/suspend', {}, 409);
    expect((await get(call, path)).stateHistory).toHaveLength(1);
  }],
  [4, 'Refuse to reactivate an account that is already active', async ({ http }) => {
    const call = api(http, (await login(http, admin)).token);
    const path = '/admin/users/' + (await createAccount(http, 'STUDENT')).userId;
    await post(call, path + '/reactivate', {}, 409);
    expect((await get(call, path)).stateHistory).toHaveLength(0);
  }],
  [3, 'Reject a suspension reason over 500 characters', async ({ http }) => {
    const call = api(http, (await login(http, admin)).token);
    const path = '/admin/users/' + (await createAccount(http, 'STUDENT')).userId;
    expect((await post(call, path + '/suspend', { reason: 'x'.repeat(501) }, 400)).fields).toHaveProperty('reason');
    expect((await get(call, path)).state).toBe('ACTIVE');
  }],
  [3, 'Suspend and reactivate without sending a reason', async ({ http }) => {
    const call = api(http, (await login(http, admin)).token);
    const path = '/admin/users/' + (await createAccount(http, 'STUDENT')).userId;
    await call('POST', path + '/suspend', 200);
    await call('POST', path + '/reactivate', 200);
    await get(call, '/admin/users', 200, { query: ' ' });
    await get(call, '/admin/users', 200, { query: 'nobody-' + randomUUID() });
  }],
]);

// UC05 runs on the device up to the PDF; the server side of it is the normal CV upload (step 6).
const newStudent = async env => api(env.http, (await createAccount(env.http, 'STUDENT')).token);

cases('UC05', [
  [3, 'Accept a multi-page picture PDF and return the same bytes', async env => {
    const call = await newStudent(env);
    const scan = scanPdf();
    const cv = await uploadFile(call, scan, 201);
    expect(await get(call, '/cvs')).toEqual([expect.objectContaining({ id: cv.id, displayName: 'Scanned CV' })]);
    expect((await get(call, '/cvs/' + cv.id + '/download')).equals(scan)).toBe(true);
  }],
  [4, 'Reject a scan over 10 MB and keep no CV', async env => {
    const call = await newStudent(env);
    const large = Buffer.concat([scanPdf(), Buffer.alloc(10 * 1024 * 1024, 0x20)]);
    expect((await uploadFile(call, large, 400)).fields.file).toBeTruthy();
    expect(await get(call, '/cvs')).toEqual([]);
  }],
  [4, 'Reject a captured picture that was not turned into a PDF', async env => {
    const call = await newStudent(env);
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
    expect((await uploadFile(call, jpeg, 400)).fields.file).toBeTruthy();
    expect(await get(call, '/cvs')).toEqual([]);
  }],
  [3, 'Retry after a rejected upload and create exactly one CV', async env => {
    const call = await newStudent(env);
    await uploadFile(call, scanPdf().subarray(0, 40), 400);
    const cv = await uploadFile(call, scanPdf(), 201);
    expect((await get(call, '/cvs')).map(item => item.id)).toEqual([cv.id]);
  }],
  [5, 'Refuse a scan upload from a recruiter or a signed-out caller', async env => {
    await uploadFile(env.recruiterApi, scanPdf(), 403);
    await uploadFile(api(env.http), scanPdf(), 401);
  }],
]);

const adminOf = async env => api(env.http, (await login(env.http, admin)).token);
const moderationPath = job => '/admin/jobs/' + job.id;
const feed = async (call, job) => (await get(call, '/jobs', 200, { keyword: job.title })).map(item => item.id);

async function moderated(env) {
  const job = await createJob(env.recruiterApi);
  const adminApi = await adminOf(env);
  const { version } = await get(adminApi, moderationPath(job));
  return { job, adminApi, version };
}

const hide = (adminApi, job, version, status = 200, body = { category: 'FRAUD', note: 'Asks for a deposit' }) =>
  post(adminApi, moderationPath(job) + '/hide', { ...body, version }, status);

cases('UC18', [
  [1, 'Find a published posting and open it with an empty history', async env => {
    const { job, adminApi } = await moderated(env);
    expect(await get(adminApi, '/admin/jobs', 200, { keyword: job.title.toUpperCase(), visibility: 'VISIBLE' }))
      .toEqual([expect.objectContaining({ id: job.id, visibility: 'VISIBLE' })]);
    expect(await get(adminApi, moderationPath(job))).toMatchObject({ title: job.title, history: [] });
  }],
  [2, 'Hide a posting with a reason, remove it from students and tell the owner', async env => {
    const { job, adminApi, version } = await moderated(env);
    expect(await hide(adminApi, job, version)).toMatchObject({
      visibility: 'HIDDEN', state: 'PUBLISHED',
      history: [{ action: 'HIDE', reason: 'Suspected fraud: Asks for a deposit', adminEmail: admin.email }],
    });
    expect(await feed(env.studentApi, job)).toEqual([]);
    await get(env.studentApi, '/jobs/' + job.id, 404);
    await post(env.studentApi, applicationPath(job), cvData(env.cv), 409);
    expect(await get(env.recruiterApi, '/recruiter/jobs'))
      .toContainEqual(expect.objectContaining({ id: job.id, moderationReason: 'Suspected fraud: Asks for a deposit' }));
  }],
  [3, 'Keep the existing application and its status when a posting is hidden', async env => {
    const { job, adminApi, version } = await moderated(env);
    const user = await createAccount(env.http, 'STUDENT');
    const item = await pending(env, user, job);
    await hide(adminApi, job, version);
    const call = api(env.http, user.token);
    expect(await get(call, '/applications/' + item.applicationId))
      .toMatchObject({ status: 'PENDING', jobAvailability: 'UNAVAILABLE' });
    expect((await get(call, '/jobs/' + job.id)).acceptingApplications).toBe(false);
  }],
  [4, 'Restore a hidden posting with a reason and keep both history entries', async env => {
    const { job, adminApi, version } = await moderated(env);
    const hidden = await hide(adminApi, job, version);
    const restored = await post(adminApi, moderationPath(job) + '/restore', { reason: 'Appeal accepted', version: hidden.version });
    expect(restored).toMatchObject({ visibility: 'VISIBLE',
      history: [{ action: 'RESTORE', reason: 'Appeal accepted' }, { action: 'HIDE' }] });
    expect(await feed(env.studentApi, job)).toEqual([job.id]);
  }],
  [4, 'Restore visibility without reopening a closed posting', async env => {
    const { job, adminApi, version } = await moderated(env);
    await hide(adminApi, job, version);
    await post(env.recruiterApi, postingPath(job) + '/close');
    const closed = await get(adminApi, moderationPath(job));
    const restored = await post(adminApi, moderationPath(job) + '/restore', { reason: 'Reviewed', version: closed.version });
    expect(restored).toMatchObject({ visibility: 'VISIBLE', state: 'CLOSED' });
    expect(await feed(env.studentApi, job)).toEqual([]);
  }],
  [5, 'Require a reason to hide and to restore', async env => {
    const { job, adminApi, version } = await moderated(env);
    expect((await hide(adminApi, job, version, 400, {})).fields.category).toBeTruthy();
    expect((await get(adminApi, moderationPath(job))).visibility).toBe('VISIBLE');
    const hidden = await hide(adminApi, job, version);
    expect((await post(adminApi, moderationPath(job) + '/restore', { reason: '  ', version: hidden.version }, 400))
      .fields.reason).toBeTruthy();
    expect((await get(adminApi, moderationPath(job))).visibility).toBe('HIDDEN');
  }],
  [6, 'Refuse a decision on a posting the recruiter changed during review', async env => {
    const { job, adminApi, version } = await moderated(env);
    await put(env.recruiterApi, postingPath(job), { ...jobData(job.title), description: 'Changed during review' });
    await hide(adminApi, job, version, 409);
    expect(await get(adminApi, moderationPath(job))).toMatchObject({ visibility: 'VISIBLE', history: [] });
  }],
  [7, 'Refuse moderation by a student, a recruiter or a signed-out caller', async env => {
    const { job, adminApi, version } = await moderated(env);
    for (const [call, status] of [[env.studentApi, 403], [env.recruiterApi, 403], [api(env.http), 401]]) {
      await get(call, '/admin/jobs', status);
      await hide(call, job, version, status);
    }
    expect((await get(adminApi, moderationPath(job))).visibility).toBe('VISIBLE');
  }],
  [4, 'Restore published, closed and expired postings without reopening or extending them', async env => {
    // Deadlines are cut to the minute, so an expired posting is made by publishing one that ends soon and waiting.
    test.setTimeout(150_000);
    const adminApi = await adminOf(env);
    const word = 'restore' + randomUUID().slice(0, 8);
    const soon = new Date(Date.now() + 75_000).toISOString();
    const expired = await createJob(env.recruiterApi, { data: { ...jobData(word + ' expired'), deadline: soon } });
    const open = await createJob(env.recruiterApi, { data: jobData(word + ' open') });
    const closed = await createJob(env.recruiterApi, { data: jobData(word + ' closed'), state: 'CLOSED' });
    const all = [open, closed, expired];
    for (const job of all) await hide(adminApi, job, (await get(adminApi, moderationPath(job))).version);
    await new Promise(done => setTimeout(done, Math.max(0, Date.parse(expired.deadline) - Date.now() + 2000)));
    for (const job of all) {
      const { version } = await get(adminApi, moderationPath(job));
      const restored = await post(adminApi, moderationPath(job) + '/restore', { reason: 'Report checked, not fraud', version });
      expect(restored.visibility).toBe('VISIBLE');
      expect(restored.history[0]).toMatchObject({ action: 'RESTORE', reason: 'Report checked, not fraud', adminEmail: admin.email });
      expect(Date.parse(restored.history[0].changedAt)).not.toBeNaN();
    }
    expect((await get(env.studentApi, '/jobs', 200, { keyword: word })).map(job => job.id)).toEqual([open.id]);
    expect((await get(adminApi, moderationPath(closed))).state).toBe('CLOSED');
    expect((await get(env.recruiterApi, '/recruiter/jobs'))
      .find(job => job.id === expired.id)).toMatchObject({ expired: true, deadline: expired.deadline });
  }],
  [3, 'Let the recruiter edit a hidden posting that stays hidden with unchanged applications', async env => {
    const { job, adminApi, version } = await moderated(env);
    const first = await pending(env, await createAccount(env.http, 'STUDENT'), job);
    const second = await pending(env, await createAccount(env.http, 'STUDENT'), job);
    await post(env.recruiterApi, applicantPath(second) + '/decision', { decision: 'ACCEPTED' });
    await hide(adminApi, job, version);
    const statuses = async () => (await get(env.recruiterApi, applicationList(job))).map(row => [row.applicationId, row.status]);
    const before = [[second.applicationId, 'ACCEPTED'], [first.applicationId, 'PENDING']];
    expect(await statuses()).toEqual(before);
    expect(await put(env.recruiterApi, postingPath(job), { ...jobData(job.title), description: 'Edited while hidden' }))
      .toMatchObject({ description: 'Edited while hidden', state: 'PUBLISHED' });
    expect((await get(adminApi, moderationPath(job))).visibility).toBe('HIDDEN');
    expect(await feed(env.studentApi, job)).toEqual([]);
    expect(await statuses()).toEqual(before);
  }],
  [5, 'Refuse an incomplete or over-long moderation decision', async env => {
    const { job, adminApi, version } = await moderated(env);
    const path = moderationPath(job);
    expect(Object.keys((await post(adminApi, path + '/hide', {}, 400)).fields))
      .toEqual(expect.arrayContaining(['category', 'version']));
    await hide(adminApi, job, version, 400, { category: 'FRAUD', note: 'x'.repeat(501) });
    for (const data of [{}, { reason: 'x'.repeat(501), version }]) await post(adminApi, path + '/restore', data, 400);
    await post(adminApi, path + '/restore', { reason: 'Already visible', version }, 409);
    await hide(adminApi, job, version);
    await hide(adminApi, job, (await get(adminApi, path)).version, 409);
  }],
  [1, 'List every posting by visibility and hide drafts from moderation', async env => {
    const adminApi = await adminOf(env);
    await get(adminApi, '/admin/jobs', 200, { keyword: ' ' });
    await get(adminApi, '/admin/jobs', 200, { visibility: 'HIDDEN' });
    await get(adminApi, moderationPath(env.draft), 404);
  }],
]);

const verificationPath = id => '/admin/verifications/' + id;
const requestPath = '/recruiter/company/verification';

async function decide(review, decision, note = 'Checked against the register', status = 200) {
  const { version } = await get(review.adminApi, verificationPath(review.id));
  return post(review.adminApi, verificationPath(review.id) + '/decision', { decision, note, version }, status);
}

cases('UC19', [
  [1, 'Create a pending request with the business identity', async ({ http }) => {
    const owner = await createCompany(http);
    expect(await post(owner.call, requestPath, registration, 201)).toMatchObject({ status: 'PENDING', ...registration });
    expect(await get(owner.call, '/recruiter/company')).toMatchObject({ verificationStatus: 'PENDING' });
  }],
  [2, 'Reject a request with an incomplete profile and blank identity', async ({ http }) => {
    const user = await createAccount(http, 'RECRUITER');
    const error = await post(api(http, user.token), requestPath, { businessName: '', businessReference: '' }, 400);
    expect(Object.keys(error.fields)).toEqual(expect.arrayContaining(['company', 'businessName', 'businessReference']));
  }],
  [2, 'Refuse a second request while one is pending', async ({ http }) => {
    const owner = await createCompany(http);
    await post(owner.call, requestPath, registration, 201);
    await post(owner.call, requestPath, registration, 409);
  }],
  [3, 'Verify a company and show the badge on its jobs', async env => {
    const review = await pendingVerification(env.http);
    const job = await createJob(review.call);
    expect((await get(env.studentApi, '/jobs/' + job.id)).companyVerified).toBe(false);
    expect(await decide(review, 'VERIFIED')).toMatchObject({
      status: 'VERIFIED', reviewerEmail: admin.email, reviewNote: 'Checked against the register' });
    expect((await get(env.studentApi, '/jobs/' + job.id)).companyVerified).toBe(true);
    expect(await get(env.studentApi, '/jobs', 200, { keyword: job.title }))
      .toEqual([expect.objectContaining({ id: job.id, companyVerified: true })]);
  }],
  [4, 'Reject with a reason, then accept a resubmission and keep the history', async env => {
    const review = await pendingVerification(env.http);
    await decide(review, 'REJECTED', 'Registration number not found');
    expect(await get(review.call, '/recruiter/company'))
      .toMatchObject({ verificationStatus: 'REJECTED', verificationNote: 'Registration number not found' });
    const again = await post(review.call, requestPath, registration, 201);
    expect((await get(review.adminApi, verificationPath(again.id))).history.map(item => item.status))
      .toEqual(['PENDING', 'REJECTED']);
  }],
  [5, 'Require a review note and refuse a second decision', async env => {
    const review = await pendingVerification(env.http);
    expect((await decide(review, 'VERIFIED', ' ', 400)).fields.note).toBeTruthy();
    expect((await get(review.adminApi, verificationPath(review.id))).status).toBe('PENDING');
    await decide(review, 'VERIFIED');
    await decide(review, 'REJECTED', 'Too late', 409);
  }],
  [6, 'Refuse a decision on a request changed by a company rename', async env => {
    const review = await pendingVerification(env.http);
    const { version } = await get(review.adminApi, verificationPath(review.id));
    await put(review.call, '/recruiter/company', { ...company, name: review.name + ' Renamed' });
    await post(review.adminApi, verificationPath(review.id) + '/decision', { decision: 'VERIFIED', note: 'Old data', version }, 409);
    expect((await get(review.adminApi, verificationPath(review.id))).status).toBe('PENDING');
  }],
  [7, 'Remove the badge and open a new review when a verified company is renamed', async env => {
    const review = await pendingVerification(env.http);
    const job = await createJob(review.call);
    await decide(review, 'VERIFIED');
    await put(review.call, '/recruiter/company', { ...company, name: review.name + ' Renamed' });
    expect(await get(review.call, '/recruiter/company')).toMatchObject({ verificationStatus: 'PENDING' });
    expect((await get(env.studentApi, '/jobs/' + job.id)).companyVerified).toBe(false);
  }],
  [8, 'Refuse review by anyone but an administrator', async env => {
    const review = await pendingVerification(env.http);
    for (const [call, status] of [[env.studentApi, 403], [review.call, 403], [api(env.http), 401]]) {
      await get(call, '/admin/verifications', status);
      await post(call, verificationPath(review.id) + '/decision', { decision: 'VERIFIED', note: 'Self', version: 0 }, status);
    }
    await post(env.studentApi, requestPath, registration, 403);
    expect((await get(review.adminApi, verificationPath(review.id))).status).toBe('PENDING');
  }],
  [4, 'Let a rejected company publish a complete posting without a badge', async env => {
    const review = await pendingVerification(env.http);
    const decided = await decide(review, 'REJECTED', 'Reference number does not match');
    expect(decided).toMatchObject({ status: 'REJECTED', reviewerEmail: admin.email,
      reviewNote: 'Reference number does not match', reviewedAt: expect.any(String) });
    const job = await createJob(review.call);
    expect(job.state).toBe('PUBLISHED');
    expect(await get(env.studentApi, '/jobs/' + job.id)).toMatchObject({ companyVerified: false, acceptingApplications: true });
  }],
  [2, 'Refuse an over-long business name or reference', async ({ http }) => {
    const owner = await createCompany(http);
    const error = await post(owner.call, requestPath,
      { businessName: 'x'.repeat(201), businessReference: 'x'.repeat(101) }, 400);
    expect(Object.keys(error.fields)).toEqual(expect.arrayContaining(['businessName', 'businessReference']));
    await post(owner.call, requestPath, {}, 400);
  }],
  [5, 'Require a decision, a version and a short note, and refuse a verified company', async ({ http }) => {
    const review = await pendingVerification(http);
    const path = verificationPath(review.id);
    expect(Object.keys((await post(review.adminApi, path + '/decision', {}, 400)).fields))
      .toEqual(expect.arrayContaining(['decision', 'note', 'version']));
    const { version } = await get(review.adminApi, path);
    await post(review.adminApi, path + '/decision', { decision: 'VERIFIED', note: 'x'.repeat(501), version }, 400);
    await post(review.adminApi, path + '/decision', { decision: 'VERIFIED', note: 'Checked', version });
    await post(review.call, requestPath, registration, 409);
    await get(review.adminApi, '/admin/verifications');
  }],
]);
