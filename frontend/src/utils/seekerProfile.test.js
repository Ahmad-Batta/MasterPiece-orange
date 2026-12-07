import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profileChecklist, profileCompleteness } from './seekerProfile.js';

const completeProfile = {
  first_name: 'Amina', last_name: 'Saleh', image_url: '/photo.jpg',
  headline: 'HU IT student', major: 'Computer Science', category_id: 2,
  city: 'Zarqa', phone: '0790000000', bio: 'Interested in software',
  skills: ['JavaScript'], linkedin_url: 'https://example.com/profile',
};

test('every essential field controls one tip and the shared score', () => {
  const complete = profileChecklist(completeProfile);
  assert.equal(complete.length, 7);
  assert.ok(complete.every((item) => item.complete));
  assert.equal(profileCompleteness(completeProfile), 100);

  const values = {
    firstName: { first_name: '   ' }, lastName: { last_name: '' },
    photo: { image_url: '' }, major: { major: '' },
    location: { city: '   ' }, phone: { phone: '   ' },
    biography: { bio: '   ' },
  };

  for (const item of complete) {
    const missing = { ...completeProfile, ...values[item.key] };
    const tips = profileChecklist(missing).filter((field) => !field.complete);
    assert.deepEqual(tips.map((field) => field.key), [item.key]);
    assert.equal(profileCompleteness(missing), Math.round(6 / 7 * 100));
  }
});

test('location tip clears when a saved city or legacy location is present', () => {
  const withoutLocation = { ...completeProfile, city: '   ' };
  assert.equal(profileChecklist(withoutLocation).find((item) => item.key === 'location').complete, false);
  const withCity = { ...withoutLocation, city: 'Irbid' };
  assert.equal(profileChecklist(withCity).find((item) => item.key === 'location').complete, true);
  const withLegacyLocation = { ...withoutLocation, location: 'Zarqa' };
  assert.equal(profileChecklist(withLegacyLocation).find((item) => item.key === 'location').complete, true);
});

test('career fields do not change the academic profile score', () => {
  const withoutCareerFields = {
    ...completeProfile,
    headline: '',
    category_id: null,
    skills: [],
    linkedin_url: '',
  };
  assert.equal(profileCompleteness(withoutCareerFields), 100);
  assert.equal(profileChecklist(withoutCareerFields).length, 7);
});

test('every essential field has a readable tip and checklist label in both languages', () => {
  for (const language of ['en', 'ar']) {
    const locale = JSON.parse(readFileSync(new URL(`../locales/${language}.json`, import.meta.url), 'utf8'));
    for (const { key } of profileChecklist(completeProfile)) {
      assert.ok(locale.profileView.tips[key]?.trim(), `${language} tip: ${key}`);
      assert.ok(locale.profileView.checklist[key]?.trim(), `${language} profile label: ${key}`);
      assert.ok(locale.seeker.overview.checklist[key]?.trim(), `${language} overview label: ${key}`);
    }
  }
});
