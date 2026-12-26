// Shared by the UI spec files.
export const recruiter = { email: 'recruiter@partuni.test', password: 'PartUniRecruiter!2026' };

export async function signIn(page, user) {
  await page.goto('/');
  await page.getByTestId('signIn.email').fill(user.email);
  await page.getByTestId('signIn.password').fill(user.password);
  await page.getByTestId('signIn.submitButton').click();
}

export const inDays = days => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

// Expo Router keeps earlier screens in the DOM, so look only at the one on top.
export const onScreen = (page, id) => page.getByTestId(id).filter({ visible: true });
export const text = (page, value) => page.getByText(value).filter({ visible: true }).first();

const apiBase = new URL(process.env.PARTUNI_API_URL ?? 'http://127.0.0.1:18080').origin;

const toApi = path => url => url.origin === apiBase && url.pathname.match(path) !== null;

// Failures the real backend cannot produce on demand: the next matching request gets this status.
export function failOnce(page, path, method = 'GET', status = 500) {
  let failed = false;
  return page.route(toApi(path), route => {
    if (failed || route.request().method() !== method) return route.fallback();
    failed = true;
    return route.fulfill({ status, headers: { 'access-control-allow-origin': '*' } });
  });
}

// Holds matching requests back, then lets the real backend answer.
export function delay(page, path, milliseconds) {
  return page.route(toApi(path), async route => {
    await new Promise(resolve => setTimeout(resolve, milliseconds));
    await route.fallback();
  });
}
