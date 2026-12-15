import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getCourseCredits } from './courseCredits.js';
import { organizeStudyPlanYears, requiredElectiveCreditsByYear } from './studyPlanYears.js';

const catalogPath = new URL('../../../backend/database/data/hu_it_study_plans.json', import.meta.url);
const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));

test('all six majors keep every course once in a suggested year', () => {
  assert.equal(catalog.majors.length, 6);
  assert.equal(requiredElectiveCreditsByYear.reduce((sum, hours) => sum + hours, 0), 12);

  for (const major of catalog.majors) {
    const plan = organizeStudyPlanYears(major.courses, major.code);
    const displayed = plan.years.flat();
    const years = new Map();

    assert.equal(plan.years.length, 4, major.code);
    assert.deepEqual(plan.missing, [], major.code);
    assert.equal(displayed.length, major.courses.length, major.code);
    assert.equal(new Set(displayed.map((course) => course.code)).size, major.courses.length, major.code);

    plan.years.forEach((courses, index) => {
      courses.forEach((course) => years.set(course.code, index + 1));
      const requiredHours = courses
        .filter((course) => course.type !== 'major_elective')
        .reduce((sum, course) => sum + getCourseCredits(course), requiredElectiveCreditsByYear[index]);
      assert.equal(plan.requiredHours[index], requiredHours, major.code);
    });

    for (const course of displayed) {
      if (Number(course.min_credit_hours || 0) >= 80) {
        assert.equal(years.get(course.code), 4, `${major.code}: ${course.code}`);
      }
      for (const prerequisite of course.prerequisites || []) {
        if (years.has(prerequisite)) {
          assert.ok(years.get(prerequisite) <= years.get(course.code), `${major.code}: ${course.code}`);
        }
      }
    }
  }
});
