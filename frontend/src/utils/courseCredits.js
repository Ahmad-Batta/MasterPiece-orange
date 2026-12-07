export function getCourseCredits(course) {
  const code = String(course.code || '').toLowerCase();
  const englishName = String(course.name_en || '').trim().toLowerCase();

  if (code === 'graduation_project1') return 1;
  if (code === 'graduation_project2') return 2;
  if (code === 'field_training') return 3;
  if (code.endsWith('_lab') || englishName.endsWith(' lab')) return 1;

  return 3;
}

export function getCompletedCredits(courses, completedCodes) {
  let total = 0;
  for (const course of courses) {
    if (completedCodes.includes(course.code)) total += getCourseCredits(course);
  }
  return total;
}

export function normalizeCompletedCourseCodes(codes) {
  const completed = [];
  for (const code of codes) {
    if (code === 'java1_with_lab' || code === 'java2_with_lab') {
      const mainCode = code.replace('_with_lab', '');
      completed.push(mainCode, `${mainCode}_lab`);
    } else {
      completed.push(code);
    }
  }
  return [...new Set(completed)];
}
