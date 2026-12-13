import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';

const base = new URL(process.env.PARTUNI_API_URL ?? 'http://127.0.0.1:18080');
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
  throw new Error('Use a local, disposable PartUni database for the system suite.');
}

export const password = 'PartUniSystem!2026';
export const admin = { email: 'admin@partuni.test', password: 'PartUniAdmin!2026' };
export const suspended = { email: 'suspended@partuni.test', password: 'PartUniStudent!2026' };
export const missing = '00000000-0000-4000-8000-000000000001';

export function account(role = 'STUDENT') {
  return { email: `system-${randomUUID()}@partuni.test`, fullName: 'System Candidate', role, password };
}

export function api(request, token) {
  return async (method, path, status, options = {}) => {
    const res = await request.fetch(new URL(path, base).href, {
      ...options, method, headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    expect(res.status(), `${method} ${path}`).toBe(status);
    if ((res.headers()['content-type'] ?? '').startsWith('application/json')) return res.json();
    return res.body();
  };
}

export async function login(request, { email, password }) {
  return api(request)('POST', '/auth/login', 200, { data: { email, password } });
}

export async function createAccount(request, role) {
  const data = account(role);
  await api(request)('POST', '/auth/register', 201, { data });
  return { ...data, ...await login(request, data) };
}

export const company = {
  name: 'System Engineering', city: 'System City', description: 'Browser and API test fixtures',
  contactEmail: 'company@partuni.test', phone: '090 123 4567', industry: 'Technology',
};

export function jobData(title = `System opening ${randomUUID()}`) {
  return {
    title, description: 'System coverage orchestration', requirements: 'Attention to detail',
    skills: ['Automation', 'SQL'], city: company.city, employmentType: 'PART_TIME',
    workArrangement: 'REMOTE', schedule: 'Weekends', salaryMin: 4000000, salaryMax: 6000000,
    deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
  };
}

export async function createJob(call, { data = jobData(), state = 'PUBLISHED' } = {}) {
  const draft = await call('POST', '/recruiter/jobs', 201, { data });
  const path = `/recruiter/jobs/${draft.id}`;
  if (state === 'DRAFT') return draft;
  const published = await call('POST', `${path}/publish`, 200);
  if (state === 'CLOSED') return call('POST', `${path}/close`, 200);
  return published;
}

export function upload(call, valid = true) {
  return call('POST', '/cvs', valid ? 201 : 400, {
    multipart: {
      displayName: 'System CV',
      file: { name: 'cv.pdf', mimeType: 'application/pdf', buffer: valid ? minimalPdf() : Buffer.from('Invalid PDF') },
    },
  });
}

function minimalPdf() {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  return Buffer.from(pdf + `xref\n0 4\n0000000000 65535 f \n` +
    offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('') +
    `trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`);
}
