import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createInstance } from 'i18next';

test('Arabic application counts use zero, singular, dual, and plural forms', async () => {
  const locale = JSON.parse(readFileSync(new URL('../locales/ar.json', import.meta.url), 'utf8'));
  const i18n = createInstance();
  await i18n.init({ lng: 'ar', resources: { ar: { translation: locale } } });

  assert.equal(i18n.t('seeker.applications.resultCount', { count: 0 }), 'لا توجد طلبات');
  assert.equal(i18n.t('seeker.applications.resultCount', { count: 1 }), 'طلب واحد');
  assert.equal(i18n.t('seeker.applications.resultCount', { count: 2 }), 'طلبان');
  assert.equal(i18n.t('seeker.applications.resultCount', { count: 3 }), '3 طلبات');
  assert.equal(i18n.t('seeker.applications.resultCount', { count: 11 }), '11 طلبًا');
  assert.equal(i18n.t('seeker.applications.resultCount', { count: 100 }), '100 طلب');
});
