import assert from 'node:assert/strict';
import test from 'node:test';
import { notificationTarget, notificationText } from './notificationContent.js';
import ar from '../locales/ar.json' with { type: 'json' };
import en from '../locales/en.json' with { type: 'json' };

test('notification targets stay within the recipient role', () => {
  const application = { type: 'training_application', data: { application_id: 7 } };
  assert.equal(notificationTarget(application, 'company'), '/company/applicants/7');
  assert.equal(notificationTarget(application, 'seeker'), null);
  const review = { type: 'course_review_created', data: { opportunity_id: 25 } };
  assert.equal(notificationTarget(review, 'company'), '/company/jobs/25/reviews');
  assert.equal(notificationTarget(review, 'seeker'), null);
  assert.equal(notificationTarget({ ...review, data: { opportunity_id: '../profile' } }, 'company'), null);
  assert.equal(notificationTarget({ type: 'new_opportunity', data: { opportunity_id: 3 } }, 'seeker'), '/seeker/opportunities/3');
  assert.equal(notificationTarget({ type: 'verification_requested', data: { company_id: 5 } }, 'admin'), '/admin/companies/5');
});

test('every notification type has Arabic and English copy', () => {
  const types = [
    'training_application', 'course_enrolled_student', 'course_enrolled_provider', 'course_review_created',
    'application_status', 'interview_updated', 'new_opportunity',
    'verification_requested', 'verification_decided',
  ];
  for (const type of types) {
    assert.ok(ar.notifications.types[type].title);
    assert.ok(ar.notifications.types[type].message);
    assert.ok(en.notifications.types[type].title);
    assert.ok(en.notifications.types[type].message);
  }
  const result = notificationText({ type: 'new_opportunity', data: { opportunity_title: 'Course' } }, (key) => key);
  assert.equal(result.title, 'notifications.types.new_opportunity.title');
});
