import test from 'node:test';
import assert from 'node:assert/strict';
import { localizedSpecialization, opportunitySpecialization } from './opportunitySpecialization.js';

const names = {
  ai: 'الذكاء الاصطناعي',
  cs: 'علم الحاسوب',
  se: 'هندسة البرمجيات',
  cyber: 'أمن المعلومات والسيبراني',
  data_ml: 'علوم البيانات وتعلم الآلة',
  cis: 'نظم المعلومات الحاسوبية',
};

function translate(key, options = {}) {
  if (key.startsWith('admin.charts.specializations.')) return names[key.split('.').pop()];
  if (key === 'opportunities.catalogFallback.CS') return names.cs;
  if (key === 'companyOnboarding.courseOptions.domains.Web development') return 'تطوير الويب';
  return options.defaultValue ?? key;
}

test('maps real opportunity categories to the six Arabic specializations', () => {
  const categories = [
    'Artificial Intelligence', 'Computer Science', 'Software Engineering',
    'Cybersecurity', 'Data Science and Machine Learning', 'Computer Information Systems',
  ];
  assert.deepEqual(categories.map((category) => opportunitySpecialization({ category }, translate)), Object.values(names));
});

test('does not show a legacy Engineering category as an opportunity specialization', () => {
  assert.equal(opportunitySpecialization({ category: 'Engineering', target_major_codes: ['CS'] }, translate), names.cs);
  assert.equal(opportunitySpecialization({ category: 'Engineering', company: { specialization: 'Engineering' } }, translate), '');
});

test('uses the recorded course domain and leaves missing specialization empty', () => {
  const course = { provider_type: 'course_provider', category: 'Information Technology', course_details: 'Course / دورة:\nDomain / المجال: Web development / تطوير الويب' };
  assert.equal(opportunitySpecialization(course, translate), 'تطوير الويب');
  assert.equal(opportunitySpecialization({}, translate), '');
});

test('localizes a candidate major stored as an English name or an academic code', () => {
  assert.equal(localizedSpecialization('Computer Information Systems', translate), names.cis);
  assert.equal(localizedSpecialization('CS', translate), names.cs);
  assert.equal(localizedSpecialization('', translate), '');
});
