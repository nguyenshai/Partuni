import { expect, test as base, request } from '@playwright/test';
import { account, admin, api, company, createAccount, createJob, jobData, login, missing, password, suspended, upload } from './fixtures.mjs';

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
]);
