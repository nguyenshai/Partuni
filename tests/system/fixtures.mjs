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

/** A PDF that declares password protection, so the server cannot open it without one. */
export function lockedPdf() {
  const key = '0'.repeat(64);
  const body = '%PDF-1.4\n';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [] /Count 0 >>',
    `<< /Filter /Standard /V 1 /R 2 /O <${key}> /U <${key}> /P -4 >>`,
  ];
  let pdf = body;
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const id = '0'.repeat(32);
  return Buffer.from(pdf + `xref\n0 4\n0000000000 65535 f \n` +
    offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('') +
    `trailer\n<< /Size 4 /Root 1 0 R /Encrypt 3 0 R /ID [<${id}> <${id}>] >>\nstartxref\n${pdf.length}\n%%EOF\n`);
}

/** A valid PDF with one raw RGB picture per page, the shape of a scanned paper CV (UC05). */
export function scanPdf(colors = ['\xff\x00\x00', '\x00\x00\xff']) {
  const kids = colors.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${kids}] /Count ${colors.length} >>`];
  const stream = (dictionary, data) => `<< ${dictionary}/Length ${data.length} >>\nstream\n${data}\nendstream`;
  colors.forEach((color, i) => {
    const page = 3 + i * 3;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${page + 1} 0 R /Resources << /XObject << /P ${page + 2} 0 R >> >> >>`,
      stream('', 'q 595 0 0 842 0 0 cm /P Do Q'),
      stream('/Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 ', color),
    );
  });
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  // latin1 keeps one byte per character, so the offsets above stay correct.
  return Buffer.from(pdf + `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
    offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('') +
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`, 'latin1');
}

export function uploadFile(call, buffer, status, displayName = 'Scanned CV') {
  return call('POST', '/cvs', status, {
    multipart: { displayName, file: { name: `${displayName}.pdf`, mimeType: 'application/pdf', buffer } },
  });
}

export async function createCompany(request, name = `System Company ${randomUUID()}`) {
  const recruiter = await createAccount(request, 'RECRUITER');
  const call = api(request, recruiter.token);
  await call('PUT', '/recruiter/company', 200, { data: { ...company, name } });
  return { recruiter, call, name };
}

export const registration = { businessName: 'System Engineering Co., Ltd.', businessReference: '0312345678' };

export async function pendingVerification(request) {
  const owner = await createCompany(request);
  await owner.call('POST', '/recruiter/company/verification', 201, { data: registration });
  const adminApi = api(request, (await login(request, admin)).token);
  const rows = await adminApi('GET', '/admin/verifications?status=PENDING', 200);
  const { id } = rows.find(row => row.companyName === owner.name);
  return { ...owner, adminApi, id };
}
