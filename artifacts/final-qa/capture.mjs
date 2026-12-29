import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1');
const origin = 'http://127.0.0.1:4173';
const labels = JSON.parse(await fs.readFile(path.join(root, '../../frontend/src/locales/ar.json'), 'utf8'));
const englishLabels = JSON.parse(await fs.readFile(path.join(root, '../../frontend/src/locales/en.json'), 'utf8'));
const label = (key) => key.split('.').reduce((value, part) => value?.[part], key === 'common.switchToArabic' ? englishLabels : labels);
const target = await (await fetch('http://127.0.0.1:19222/json/new?about:blank', { method: 'PUT' })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));
let sequence = 0;
const pending = new Map();
let errors = [];
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(message.error);
    else request.resolve(message.result);
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
});
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
  return result.result.value;
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function navigate(url) {
  await send('Page.navigate', { url });
  for (let i = 0; i < 60; i++) {
    await pause(200);
    try {
      if (await evaluate("document.readyState === 'complete' && !!document.querySelector('#root')?.children.length && location.href === " + JSON.stringify(url))) break;
    } catch {}
  }
  await pause(1300);
}
await send('Page.enable');
await send('Runtime.enable');
await navigate(origin + '/');
const groups = {
  public: [
    ['landing', '/'], ['listings', '/opportunities'], ['training-detail', '/opportunities/1'],
    ['course-detail-reviews', '/opportunities/2'], ['provider-profile', '/companies/1'],
    ['login', '/login'], ['register', '/register'], ['email-verification', '/verify-email', 'unverified'],
  ],
  seeker: [
    ['dashboard', '/seeker/dashboard'], ['onboarding', '/seeker/onboarding'],
    ['profile', '/seeker/profile'], ['study-plan', '/seeker/courses'],
    ['training', '/seeker/trainings'], ['courses', '/seeker/course-offerings'],
    ['explore', '/seeker/explore'], ['training-detail-match', '/seeker/opportunities/1'],
    ['course-detail', '/seeker/opportunities/2'], ['provider-profile', '/seeker/companies/1'],
    ['saved', '/seeker/saved-opportunities'], ['applications', '/seeker/applications'],
    ['notifications', '/seeker/notifications'], ['settings-billing', '/seeker/settings'],
  ],
  provider: [
    ['course-dashboard', '/company/dashboard', 'company'], ['training-dashboard', '/company/dashboard', 'training'],
    ['profile', '/company/profile', 'company'], ['onboarding', '/company/onboarding', 'company'],
    ['opportunities', '/company/jobs', 'company'], ['applicants', '/company/applicants', 'training'],
    ['applicant-details', '/company/applicants/1', 'training'], ['course-reviews', '/company/jobs/2/reviews', 'company'],
    ['course-analytics', '/company/analytics', 'company'], ['training-analytics', '/company/analytics', 'training'],
    ['notifications', '/company/notifications', 'company'], ['settings-billing', '/company/settings', 'company'],
  ],
  admin: [
    ['overview', '/admin/overview'], ['accounts', '/admin/users'], ['student-details', '/admin/seekers/1'],
    ['providers', '/admin/companies'], ['training-providers', '/admin/training-providers'],
    ['course-providers', '/admin/course-providers'], ['provider-verification', '/admin/companies/1'],
    ['opportunities', '/admin/jobs'], ['opportunity-details', '/admin/jobs/2'],
    ['review-moderation', '/admin/jobs/reviews'], ['payments', '/admin/payments'],
    ['settings', '/admin/settings'], ['notifications', '/admin/notifications'],
  ],
};
const records = [];
async function clickLabel(key, attribute = false) {
  const value = label(key);
  if (!value) throw Error('Missing label ' + key);
  const clicked = await evaluate(`(() => {
    const value = ${JSON.stringify(value)};
    const buttons = [...document.querySelectorAll('button')];
    const button = buttons.find((item) => item.getClientRects().length && (${attribute} ? item.getAttribute('aria-label') === value : item.textContent.trim() === value));
    if (!button || button.disabled) return false;
    button.scrollIntoView({block:'center', behavior:'instant'}); button.click(); return true;
  })()`);
  if (!clicked) throw Error('Button unavailable: ' + key);
  await pause(700);
}
async function capture(group, name, route, role, language, width, height, actions = []) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  // Set only fictional local session values. The fixture server supplies /me.
  await evaluate(`localStorage.setItem('careerhub_language', ${JSON.stringify(language)}); ${role ? "localStorage.setItem('careerhub_token'," + JSON.stringify('qa-' + role) + ");localStorage.setItem('careerhub_role'," + JSON.stringify(role === 'training' ? 'company' : role === 'unverified' ? 'seeker' : role) + ")" : "localStorage.removeItem('careerhub_token');localStorage.removeItem('careerhub_role')"}`);
  errors = [];
  await navigate(origin + route);
  if (route === '/') {
    const pageHeight = await evaluate('document.documentElement.scrollHeight');
    for (let y = 0; y < pageHeight; y += 650) {
      await evaluate('window.scrollTo({top:' + y + ',behavior:"instant"})');
      await pause(220);
    }
    await pause(900);
    await evaluate('window.scrollTo({top:0,behavior:"instant"})');
    await pause(600);
  }
  for (const action of actions) await clickLabel(action[0], action[1]);
  if (name === 'review-editor') {
    await evaluate("document.querySelector('textarea')?.scrollIntoView({block:'center',behavior:'instant'})");
    await pause(500);
  }
  if (name === 'pagination') {
    await evaluate("document.querySelector('nav[aria-label] button[aria-current=page]')?.scrollIntoView({block:'center',behavior:'instant'})");
    await pause(500);
  }
  if (name === 'applicants-selected') {
    await evaluate("(() => { const select = document.querySelector('#applicants-job'); select.value = select.options[1].value; select.dispatchEvent(new Event('change', {bubbles:true})); })()");
    await pause(900);
  }
  const info = await evaluate(`({url:location.pathname, dir:document.documentElement.dir, title:document.querySelector('h1,h2')?.textContent?.slice(0,100), width:document.documentElement.scrollWidth, viewport:innerWidth, height:document.documentElement.scrollHeight, text:document.body.innerText.slice(0,200)})`);
  const metrics = await send('Page.getLayoutMetrics');
  const size = metrics.cssContentSize;
  const shot = actions.length || size.height <= height
    ? await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    : await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(Math.ceil(size.height), 12000), scale: 1 } });
  const dir = path.join(root, group);
  await fs.mkdir(dir, { recursive: true });
  const file = `${name}.png`;
  await fs.writeFile(path.join(dir, file), Buffer.from(shot.data, 'base64'));
  records.push({ group, file: group + '/' + file, route, role, language, viewport: [width, height], ...info, errors: [...errors] });
  console.log(group + '/' + file, info.url, info.title, info.width > width ? 'OVERFLOW ' + info.width : '', errors.length ? 'ERROR ' + errors.length : '');
}
const refresh = process.argv.includes('--refresh');
const extras = process.argv.includes('--extras');
const finalPass = process.argv.includes('--final');
const normal = !process.argv.includes('--contexts') && !process.argv.includes('--repair') && !refresh && !extras && !finalPass;
if (normal) for (const [group, entries] of Object.entries(groups)) {
  for (const [name, route, explicitRole] of entries) {
    const role = explicitRole || (group === 'seeker' ? 'seeker' : group === 'admin' ? 'admin' : null);
    await capture(group, name, route, role, 'ar', 1440, 900);
  }
}
if (normal) for (const [group, name, route, role] of [
  ['public', 'landing-en', '/', null], ['seeker', 'dashboard-en', '/seeker/dashboard', 'seeker'],
  ['provider', 'analytics-en', '/company/analytics', 'company'], ['admin', 'overview-en', '/admin/overview', 'admin'],
]) await capture(group, name, route, role, 'en', 1440, 900);
if (normal) for (const [group, name, route, role] of [
  ['public', 'landing-mobile', '/', null], ['seeker', 'dashboard-mobile', '/seeker/dashboard', 'seeker'],
  ['seeker', 'course-mobile', '/seeker/opportunities/2', 'seeker'], ['provider', 'jobs-mobile', '/company/jobs', 'company'],
  ['admin', 'accounts-mobile', '/admin/users', 'admin'],
]) await capture(group, name, route, role, 'ar', 375, 812);
if (process.argv.includes('--contexts')) {
  for (const [group, name, route, role, actions] of [
    ['seeker', 'interview-simulator', '/seeker/opportunities/1', 'seeker', [['interviewPrep.open']]],
    ['seeker', 'review-editor', '/seeker/opportunities/2', 'seeker', [['reviews.write']]],
    ['seeker', 'profile-editor', '/seeker/profile', 'seeker', [['profileView.editProfile']]],
    ['seeker', 'billing-dialog', '/seeker/dashboard', 'seeker', [['billing.title']]],
    ['provider', 'create-opportunity', '/company/jobs', 'company', [['provider.create']]],
    ['provider', 'create-training', '/company/jobs', 'training', [['provider.create']]],
    ['provider', 'edit-opportunity', '/company/jobs', 'company', [['common.actions', true], ['common.edit']]],
    ['provider', 'interview-scheduling', '/company/applicants/1', 'training', [['companyApplicants.decision']]],
    ['provider', 'billing-dialog', '/company/dashboard', 'company', [['billing.title']]],
    ['admin', 'notification-dropdown', '/admin/overview', 'admin', [['notifications.title', true]]],
  ]) {
    try { await capture(group, name, route, role, 'ar', 1440, 900, actions); }
    catch (error) { console.log('CONTEXT FAILED', name, error.message); }
  }
  await capture('provider', 'freshness-before', '/company/profile', 'company', 'ar', 1440, 900);
  await fetch('http://127.0.0.1:18080/qa/revision', { method: 'POST' });
  await evaluate("document.querySelector('a[href=\"/company/dashboard\"]').click()");
  await pause(1500);
  const fresh = await evaluate("({path:location.pathname, updated:document.body.innerText.includes('أكاديمية المدار المحدثة')})");
  console.log('PROFILE FRESHNESS', fresh);
  await fs.writeFile(path.join(root, 'freshness.json'), JSON.stringify(fresh, null, 2));
  await fetch('http://127.0.0.1:18080/qa/revision', { method: 'POST' });
  for (const [mode, name, route, width, height] of [
    ['empty', 'listings-empty', '/opportunities', 1440, 900],
    ['loading', 'listings-loading', '/opportunities', 1440, 900],
    ['long', 'long-text-mobile', '/opportunities/1', 375, 812],
  ]) {
    await fetch('http://127.0.0.1:18080/qa/mode/' + mode, { method: 'POST' });
    await capture('public', name, route, null, 'ar', width, height);
  }
  await fetch('http://127.0.0.1:18080/qa/mode/normal', { method: 'POST' });
}
if (process.argv.includes('--repair')) {
  for (const [group, name, route, role, width, height] of [
    ['public', 'course-detail-reviews', '/opportunities/2', null, 1440, 900],
    ['seeker', 'training-detail-match', '/seeker/opportunities/1', 'seeker', 1440, 900],
    ['seeker', 'course-detail', '/seeker/opportunities/2', 'seeker', 1440, 900],
    ['seeker', 'course-mobile', '/seeker/opportunities/2', 'seeker', 375, 812],
    ['provider', 'course-reviews', '/company/jobs/2/reviews', 'company', 1440, 900],
    ['admin', 'review-moderation', '/admin/jobs/reviews', 'admin', 1440, 900],
  ]) await capture(group, name, route, role, 'ar', width, height);
}
if (refresh) {
  const previous = JSON.parse(await fs.readFile(path.join(root, 'capture-log.json'), 'utf8'));
  for (const item of previous.filter((entry) => entry.height <= 900 && entry.viewport === 1440)) {
    await capture(item.group, path.basename(item.file, '.png'), item.route, item.role, item.language, 1440, 900);
  }
  await capture('seeker', 'study-plan', '/seeker/courses', 'seeker', 'ar', 1440, 900);
  await capture('seeker', 'review-editor', '/seeker/opportunities/2', 'seeker', 'ar', 1440, 900, [['reviews.write']]);
  await capture('seeker', 'interview-simulator', '/seeker/opportunities/1', 'seeker', 'ar', 1440, 900, [['interviewPrep.open']]);
  await capture('seeker', 'billing-dialog', '/seeker/dashboard', 'seeker', 'ar', 1440, 900, [['billing.title']]);
  await capture('provider', 'billing-dialog', '/company/dashboard', 'company', 'ar', 1440, 900, [['billing.title']]);
}
if (extras) {
  await capture('seeker', 'study-plan', '/seeker/courses', 'seeker', 'ar', 1440, 900);
  await capture('admin', 'accounts', '/admin/users', 'admin', 'ar', 1440, 900);
  await capture('provider', 'actions-dropdown', '/company/jobs', 'company', 'ar', 1440, 900, [['common.actions', true]]);
  await capture('seeker', 'mobile-navigation', '/seeker/dashboard', 'seeker', 'ar', 375, 812, [['common.openNavigation', true]]);
  await fetch('http://127.0.0.1:18080/qa/mode/pages', { method: 'POST' });
  try {
    await capture('public', 'pagination', '/opportunities', null, 'ar', 1440, 900, [['common.pagination.next', true]]);
  } finally {
    await fetch('http://127.0.0.1:18080/qa/mode/normal', { method: 'POST' });
  }
  await capture('public', 'language-switch', '/login', null, 'ar', 1440, 900, [['common.switchToEnglish', true]]);
  records[records.length - 1].language = 'en';
  const switched = await evaluate("({language:document.documentElement.lang, direction:document.documentElement.dir})");
  await clickLabel('common.switchToArabic', true);
  const returned = await evaluate("({language:document.documentElement.lang, direction:document.documentElement.dir})");
  await fs.writeFile(path.join(root, 'language-check.json'), JSON.stringify({ switched, returned }, null, 2));
  for (const mode of ['empty', 'loading']) {
    await fetch('http://127.0.0.1:18080/qa/mode/' + mode, { method: 'POST' });
    await capture('public', 'listings-' + mode, '/opportunities', null, 'ar', 1440, 900);
  }
  await fetch('http://127.0.0.1:18080/qa/mode/normal', { method: 'POST' });
}
if (finalPass) {
  await capture('public', 'course-detail-reviews', '/opportunities/2', null, 'ar', 1440, 900);
  await capture('seeker', 'course-mobile', '/seeker/opportunities/2', 'seeker', 'ar', 375, 812);
  await capture('admin', 'provider-verification', '/admin/companies/1', 'admin', 'ar', 1440, 900);
  await capture('provider', 'applicants-selected', '/company/applicants', 'training', 'ar', 1440, 900);
  await capture('seeker', 'interview-questions', '/seeker/opportunities/1', 'seeker', 'ar', 1440, 900, [['interviewPrep.open'], ['interviewPrep.start']]);
}
await fs.writeFile(path.join(root, finalPass ? 'final-log.json' : extras ? 'extra-log.json' : refresh ? 'refresh-log.json' : process.argv.includes('--contexts') ? 'context-log.json' : process.argv.includes('--repair') ? 'repair-log.json' : 'capture-log.json'), JSON.stringify(records, null, 2));
socket.close();
