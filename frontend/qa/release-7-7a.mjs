// Run from frontend after npm run build. Playwright is supplied by the local QA environment.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const server = await preview({ preview: { host: '127.0.0.1', port: 4447, strictPort: true } });
const base = 'http://127.0.0.1:4447';
const widths = [360, 375, 390, 480, 768, 1440];
const errors = [];
const list = { items: [], pagination: { total: 0, current_page: 1, last_page: 1 } };
const questions = Array.from({ length: 6 }, (_, i) => ({
  id: i + 1,
  question: { ar: 'سؤال ' + (i + 1), en: 'Practice ' + (i + 1) },
  hint: { ar: 'تلميح', en: 'Hint' },
  sample_answer: { ar: 'مثال', en: 'Example' },
}));

async function openPage(browser, lang) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  page.on('console', (message) => {
    if (message.text().includes('Failed to load resource') && message.text().includes('402') && state.session === 'blocked') return;
    if (['warning', 'error'].includes(message.type())) errors.push(message.type());
  });
  page.on('pageerror', (reason) => errors.push(reason.name));
  await page.addInitScript((language) => {
    localStorage.setItem('careerhub_language', language);
    if (/^\/(seeker|company)\//.test(location.pathname)) localStorage.setItem('careerhub_token', 'fixture');
  }, lang);

  const state = { role: 'seeker', provider: 'course_provider', session: 'free', periods: [], answers: [], exchanges: 0 };
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (!url.pathname.startsWith('/api/')) {
      if (url.origin === base) return route.continue();
      return route.fulfill({ body: '', contentType: 'text/css' });
    }
    const send = (data, status = 200) => route.fulfill({
      status,
      json: { status: status === 200 ? 'success' : 'error', data },
      headers: {
        'Access-Control-Allow-Origin': base,
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      },
    });
    if (req.method() === 'OPTIONS') return send({});
    const key = url.pathname.slice(4);
    const user = {
      id: 7, role: state.role, name: 'QA', email_verified: true,
      interview_prep: { free_uses_remaining: state.session === 'free' ? 1 : 0, access_active: state.session === 'paid' },
    };
    const company = { id: 1, company_name: 'Demo', name: 'Demo', verification_status: 'verified', provider_type: state.provider };
    const session = { role: state.role, user, token: 'fixture' };
    if (key === '/auth/google/exchange') {
      state.exchanges++;
      state.exchangePost = req.method() === 'POST' && !url.search && req.postDataJSON().code === 'x'.repeat(64);
      state.cleanLocation = !new URL(page.url()).hash && !new URL(page.url()).search;
      return send(session);
    }
    if (key === '/company/analytics') {
      state.periods.push(url.searchParams.get('period'));
      return send({
        provider_type: state.provider, active: 17, total: 28, reviews_count: 9, average_rating: state.noReviews ? null : 4.5,
        popular: [{ post_id: 1, title: 'QA course', total: 15 }],
      });
    }
    if (key === '/jobs/1/interview-prep/generate') {
      if (state.session === 'blocked') {
        return route.fulfill({
          status: 402, json: { status: 'error', code: 'SUBSCRIPTION_REQUIRED', errors: {} },
          headers: { 'Access-Control-Allow-Origin': base },
        });
      }
      return send({ questions, source: 'fallback', free_uses_remaining: 0, access_active: state.session === 'paid' });
    }
    if (key === '/jobs/1/interview-prep/evaluate') {
      state.answers = req.postDataJSON().answers;
      return send({ readiness_score: 86, feedback: [], strengths: [], improvement_tips: [] });
    }
    const fixtures = {
      '/admin/overview': { action_required: { pending_verifications: 0, failed_payments: 0 }, applications_by_status: {}, revenue_summary: [], course_revenue: {} },
      '/me': session,
      '/company/profile': { ...company, profile_score: 80 },
      '/company/stats': {
        total_applicants: 57, applicants_per_job: [], active_jobs: 12, shortlisted_count: 8, interview_count: 3,
        course_revenue: { gross_amount: 50, platform_share: 10, company_share: 40 },
      },
      '/seeker/profile': { ...user, skills: [] },
      '/seeker/academic-profile': { major_id: 1, target_career_path_id: 1 },
      '/seeker/saved-opportunities': { ...list, saved_count: url.searchParams.has('search') ? 4 : 0 },
      '/seeker/saved-opportunities/status': { saved_ids: [] },
      '/opportunities/1': {
        id: 1, title: 'QA internship', provider_type: 'internship_provider', post_type: 'internship',
        company: { ...company, provider_type: 'internship_provider' }, status: 'active',
      },
    };
    return send(fixtures[key] ?? list);
  });
  return { page, state };
}

async function fits(page, lang, width, section) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const root = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    dir: document.documentElement.dir,
    overflow: document.documentElement.scrollWidth - innerWidth,
  }));
  assert.deepEqual(root, { lang, dir: lang === 'ar' ? 'rtl' : 'ltr', overflow: 0 }, section + ' ' + lang + ' ' + width);
}

async function saved(page, lang, t) {
  for (const filter of ['', '?search=no-match']) {
    await page.goto(base + '/seeker/saved-opportunities' + filter);
    const button = page.locator('.empty-state a');
    await button.waitFor();
    for (const width of widths) {
      await fits(page, lang, width, 'saved' + filter);
      const rect = await button.boundingBox();
      assert.ok(rect.x >= 0 && rect.x + rect.width <= width && rect.width > 0);
      assert.equal((await button.innerText()).trim(), t.seeker.navigation.explore);
    }
    await page.setViewportSize({ width: 375, height: 900 });
    await button.click();
    await page.waitForURL('**/seeker/explore');
  }
}

async function overview(page, state, lang, t) {
  state.role = 'company';
  for (const provider of ['course_provider', 'internship_provider']) {
    state.provider = provider;
    await page.goto(base + '/company/dashboard');
    const courses = provider === 'course_provider';
    await page.getByText(courses ? t.companyAnalytics.enrollments : t.companyOverview.interviews, { exact: true }).first().waitFor();
    for (const width of widths) {
      await fits(page, lang, width, provider);
      const body = await page.locator('main').innerText();
      for (const term of [t.companyOverview.shortlistRate, t.companyOverview.interviews, t.companyOverview.averageMatch]) {
        assert.equal(body.includes(term), !courses, provider + ' training metrics');
      }
      assert.equal(body.includes(t.companyAnalytics.enrollments), courses);
      assert.equal(body.includes(t.companyAnalytics.average), courses);
      if (courses) {
        const format = new Intl.NumberFormat(lang === 'ar' ? 'ar-JO-u-nu-arab' : 'en-US');
        for (const value of [17, 28, 4.5]) assert.ok(body.includes(format.format(value)));
        assert.ok(body.includes(t.companyAnalytics.reviews) && body.includes('JOD'));
      }
    }
  }
  assert.deepEqual(state.periods, ['all']);
  state.provider = 'course_provider';
  state.noReviews = true;
  await page.goto(base + '/company/dashboard');
  await page.getByText(t.companyAnalytics.noValue, { exact: true }).first().waitFor();
}

async function practice(page, state, lang, t) {
  state.role = 'seeker';
  const words = t.interviewPrep;
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  for (const mode of ['free', 'cached', 'paid', 'blocked']) {
    state.session = mode;
    await page.goto(base + '/seeker/opportunities/1');
    await click(words.open);
    const dialog = page.getByRole('dialog');
    const upgrade = dialog.getByRole('button', { name: words.upgrade });
    const start = ['cached', 'blocked'].includes(mode) ? words.reopen : words.start;
    await dialog.getByRole('button', { name: start, exact: true }).waitFor();
    assert.equal(await upgrade.count(), 0);
    await click(start);
    if (mode === 'blocked') {
      await upgrade.waitFor();
      await dialog.getByText(words.passRequired).waitFor();
      assert.equal(await dialog.locator('textarea').count(), 0);
      continue;
    }
    for (let index = 0; index < 6; index++) {
      await dialog.getByText(questions[index].question[lang], { exact: true }).waitFor();
      assert.equal(await upgrade.count(), 0);
      assert.equal(await dialog.getByText(words.passTitle, { exact: true }).count(), 0);
      await dialog.locator('textarea').fill('Answer ' + index);
      await click(index < 5 ? words.next : words.evaluate);
    }
    await dialog.getByText(words.resultTitle, { exact: true }).waitFor();
    assert.deepEqual(state.answers.map((entry) => entry.answer), questions.map((_, i) => 'Answer ' + i));
    assert.equal(await upgrade.count(), 0);
    assert.equal(await dialog.evaluate((box) => box.scrollWidth <= box.clientWidth), true);
  }
}

async function googleReturn(page, state, t) {
  await page.evaluate(() => localStorage.clear());
  await page.goto(base + '/auth/callback?token=obsolete');
  await page.getByText(t.auth.callbackError, { exact: true }).waitFor();
  assert.equal(page.url(), base + '/auth/callback');
  assert.equal(state.exchanges, 0);
  for (const role of ['seeker', 'company', 'admin']) {
    state.role = role;
    const before = state.exchanges;
    await page.evaluate(() => localStorage.clear());
    // A provider redirect loads a new document, even after a rejected callback.
    await page.goto(base + '/login');
    await page.goto(base + '/auth/callback#code=' + 'x'.repeat(64));
    const path = role === 'admin' ? '/admin/overview' : '/' + role + '/dashboard';
    await page.waitForURL(base + path);
    assert.equal(state.exchanges, before + 1);
    assert.equal(state.exchangePost, true);
    assert.equal(state.cleanLocation, true);
  }
}

let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  for (const lang of ['ar', 'en']) {
    const { page, state } = await openPage(browser, lang);
    const labels = require('../src/locales/' + lang + '.json');
    await saved(page, lang, labels);
    console.log('PASS saved', lang, widths.join('/'));
    await overview(page, state, lang, labels);
    console.log('PASS dashboard', lang, widths.join('/'));
    await practice(page, state, lang, labels);
    console.log('PASS interview', lang, 'free / cached / paid / new premium session');
    await googleReturn(page, state, labels);
    console.log('PASS OAuth', lang, 'fragment cleanup / reject legacy / role navigation');
    await page.close();
  }
  console.log('Unexpected console or page events:', errors.length);
  assert.equal(errors.length, 0);
} finally {
  await browser?.close();
  await server.close();
}
