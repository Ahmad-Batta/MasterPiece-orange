import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profileChecklist, profileCompleteness } from './seekerProfile.js';

const completeProfile = {
  first_name: 'Amina', last_name: 'Saleh', image_url: '/photo.jpg',
  headline: 'Civil engineer', major: 'Civil Engineering', category_id: 2,
  city: 'Amman', phone: '0790000000', bio: 'Graduate engineer',
  skills: ['Surveying'], education: [{ degree: 'BSc' }],
  experience: [{ title: 'Intern' }], projects: [{ title: 'Bridge design' }],
  linkedin_url: 'https://example.com/profile', has_cv: true,
};

test('every essential field controls one tip and the shared score', () => {
  const complete = profileChecklist(completeProfile);
  assert.equal(complete.length, 15);
  assert.ok(complete.every((item) => item.complete));
  assert.equal(profileCompleteness(completeProfile), 100);

  const values = {
    firstName: { first_name: '   ' }, lastName: { last_name: '' },
    photo: { image_url: '' }, headline: { headline: '   ' },
    major: { major: '' }, category: { category_id: null },
    location: { city: '   ' }, phone: { phone: '   ' },
    biography: { bio: '   ' }, skills: { skills: ['   '] },
    education: { education: [{ degree: '   ' }] },
    experience: { experience: [{ title: '   ' }] },
    projects: { projects: [{ title: '   ' }] },
    links: { linkedin_url: '   ' }, cv: { has_cv: false },
  };

  for (const item of complete) {
    const missing = { ...completeProfile, ...values[item.key] };
    const tips = profileChecklist(missing).filter((field) => !field.complete);
    assert.deepEqual(tips.map((field) => field.key), [item.key]);
    assert.equal(profileCompleteness(missing), 100 - item.weight);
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
