import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const groups = { public: 'الواجهات العامة', seeker: 'الطالب', provider: 'الجهة المقدمة', admin: 'الإدارة' };
const names = {
  landing: 'الصفحة الرئيسية', listings: 'قائمة الفرص', 'training-detail': 'تفاصيل التدريب',
  'course-detail-reviews': 'تفاصيل الدورة والتقييمات', 'provider-profile': 'ملف الجهة',
  login: 'تسجيل الدخول', register: 'إنشاء حساب', 'email-verification': 'تأكيد البريد',
  'landing-en': 'الرئيسية بالإنجليزية', 'landing-mobile': 'الرئيسية على الهاتف',
  'listings-empty': 'حالة القائمة الفارغة', 'listings-loading': 'حالة التحميل',
  'long-text-mobile': 'نص طويل على الهاتف', pagination: 'الصفحة الثانية والترقيم',
  'language-switch': 'تبديل اللغة في تسجيل الدخول',
  dashboard: 'لوحة الطالب', onboarding: 'الإعداد الأولي', profile: 'الملف الشخصي',
  'study-plan': 'الخطة الدراسية', training: 'التدريب المخصص', courses: 'الدورات المخصصة',
  explore: 'استكشاف المجالات', 'training-detail-match': 'تفاصيل التدريب والتوافق',
  'course-detail': 'تفاصيل الدورة', saved: 'الفرص المحفوظة', applications: 'طلباتي',
  notifications: 'الإشعارات', 'settings-billing': 'الإعدادات', 'review-editor': 'كتابة تقييم',
  'profile-editor': 'تعديل الملف', 'interview-simulator': 'نافذة التدريب على المقابلة',
  'interview-questions': 'أسئلة محاكاة المقابلة',
  'billing-dialog': 'نافذة الخطة والفوترة', 'mobile-navigation': 'قائمة الهاتف',
  'dashboard-en': 'لوحة الطالب بالإنجليزية', 'dashboard-mobile': 'لوحة الطالب على الهاتف',
  'course-mobile': 'تفاصيل الدورة على الهاتف', 'course-dashboard': 'لوحة مزود الدورات',
  'training-dashboard': 'لوحة مزود التدريب', opportunities: 'إدارة الفرص',
  'create-opportunity': 'إنشاء دورة', 'create-training': 'إنشاء تدريب', 'edit-opportunity': 'تعديل فرصة',
  applicants: 'طلبات المتقدمين', 'applicant-details': 'تفاصيل المتقدم',
  'applicants-selected': 'طلبات فرصة تدريب محددة',
  'interview-scheduling': 'جدولة المقابلة', 'course-reviews': 'تقييمات الدورات',
  'course-analytics': 'تحليلات الدورات', 'training-analytics': 'تحليلات التدريب',
  'analytics-en': 'التحليلات بالإنجليزية', 'jobs-mobile': 'إدارة الفرص على الهاتف',
  'actions-dropdown': 'قائمة إجراءات الفرصة', overview: 'لوحة الإدارة', accounts: 'إدارة الحسابات',
  'student-details': 'تفاصيل الطالب', providers: 'إدارة الجهات والتوثيق',
  'training-providers': 'جهات التدريب', 'course-providers': 'جهات الدورات',
  'provider-verification': 'تفاصيل الجهة والتوثيق', 'opportunity-details': 'تفاصيل الفرصة',
  'review-moderation': 'مراجعة التقييمات', payments: 'المدفوعات', settings: 'إعدادات المنصة',
  'overview-en': 'لوحة الإدارة بالإنجليزية', 'accounts-mobile': 'الحسابات على الهاتف',
  'notification-dropdown': 'قائمة الإشعارات',
};
const routes = {
  '/': 'pages/LandingPage.jsx', '/opportunities': 'pages/SeekerJobsPage.jsx',
  '/opportunities/:id': 'pages/OpportunityDetailsPage.jsx', '/companies/:id': 'pages/CompanyInfoPage.jsx',
  '/login': 'pages/LoginPage.jsx', '/register': 'pages/RegisterPage.jsx', '/verify-email': 'pages/EmailOtpPage.jsx',
  '/seeker/dashboard': 'pages/SeekerOverviewPage.jsx', '/seeker/onboarding': 'pages/SeekerOnboardingPage.jsx',
  '/seeker/profile': 'pages/SeekerProfilePage.jsx', '/seeker/courses': 'pages/SeekerCoursesPage.jsx',
  '/seeker/trainings': 'pages/SeekerJobsPage.jsx', '/seeker/course-offerings': 'pages/SeekerJobsPage.jsx',
  '/seeker/explore': 'pages/SeekerJobsPage.jsx', '/seeker/opportunities/:id': 'pages/OpportunityDetailsPage.jsx',
  '/seeker/companies/:id': 'pages/CompanyInfoPage.jsx', '/seeker/saved-opportunities': 'pages/SeekerSavedOpportunitiesPage.jsx',
  '/seeker/applications': 'pages/SeekerApplicationsPage.jsx', '/seeker/settings': 'pages/SeekerSettingsPage.jsx',
  '/company/dashboard': 'pages/CompanyOverviewPage.jsx', '/company/analytics': 'pages/CompanyAnalyticsPage.jsx',
  '/company/onboarding': 'pages/CompanyOnboardingPage.jsx', '/company/profile': 'pages/CompanyProfilePage.jsx',
  '/company/jobs': 'pages/CompanyJobsPage.jsx', '/company/jobs/:id/reviews': 'components/CourseReviews.jsx',
  '/company/applicants': 'pages/CompanyApplicantsPage.jsx', '/company/applicants/:id': 'pages/CompanyApplicantDetailsPage.jsx',
  '/company/settings': 'pages/CompanySettingsPage.jsx', '/admin/overview': 'pages/AdminOverviewPage.jsx',
  '/admin/users': 'pages/AdminUsersPage.jsx', '/admin/companies': 'pages/AdminCompaniesPage.jsx',
  '/admin/training-providers': 'pages/AdminCompaniesPage.jsx', '/admin/course-providers': 'pages/AdminCompaniesPage.jsx',
  '/admin/companies/:id': 'pages/AdminCompanyProfilePage.jsx', '/admin/seekers/:id': 'pages/AdminSeekerProfilePage.jsx',
  '/admin/jobs': 'pages/AdminJobsPage.jsx', '/admin/jobs/:id': 'pages/AdminJobDetailsPage.jsx',
  '/admin/jobs/reviews': 'components/CourseReviews.jsx', '/admin/payments': 'pages/AdminPaymentsPage.jsx',
  '/admin/settings': 'pages/AdminSettingsPage.jsx',
};
const contexts = {
  'interview-questions': 'components/InterviewPrepPanel.jsx', 'interview-simulator': 'components/InterviewPrepPanel.jsx',
  'review-editor': 'components/CourseReviews.jsx', 'billing-dialog': 'components/UpgradeModal.jsx',
  'notification-dropdown': 'components/NotificationBell.jsx', 'mobile-navigation': 'layouts/DashboardLayout.jsx',
  'create-opportunity': 'pages/CompanyJobsPage.jsx', 'create-training': 'pages/CompanyJobsPage.jsx',
  'edit-opportunity': 'pages/CompanyJobsPage.jsx', 'actions-dropdown': 'pages/CompanyJobsPage.jsx',
  'interview-scheduling': 'components/CompanyApplicationStatusModal.jsx',
};
function component(route, name) {
  if (contexts[name]) return contexts[name];
  if (route.endsWith('/notifications')) return 'pages/NotificationsPage.jsx';
  const key = route.replace(/\/\d+(?=\/|$)/g, '/:id');
  return routes[key] || 'App.jsx';
}

const metadata = new Map();
try {
  const saved = JSON.parse(await fs.readFile(path.join(root, 'manifest.json'), 'utf8'));
  for (const item of saved) metadata.set(item.file, { ...item, viewport: item.width });
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
for (const log of ['capture-log', 'context-log', 'repair-log', 'refresh-log', 'extra-log', 'final-log']) {
  try {
    const entries = JSON.parse(await fs.readFile(path.join(root, log + '.json'), 'utf8'));
    for (const entry of entries) metadata.set(entry.file, entry);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
const manifest = [];
for (const group of Object.keys(groups)) {
  const files = (await fs.readdir(path.join(root, group))).filter((file) => file.endsWith('.png')).sort();
  for (const file of files) {
    const key = group + '/' + file;
    const entry = metadata.get(key);
    if (!entry) throw Error('Missing screenshot metadata: ' + key);
    const name = file.slice(0, -4);
    manifest.push({ file: key, group, title: names[name] || name, route: entry.route,
      language: name === 'language-switch' ? 'en' : entry.language,
      width: typeof entry.viewport === 'number' ? entry.viewport : entry.viewport[0],
      component: component(entry.route, name) });
  }
}
const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const sections = Object.entries(groups).map(([group, title]) => `
  <section id="${group}"><h2>${title}</h2><div class="grid">
  ${manifest.filter((item) => item.group === group).map((item) => `
    <article><a href="${escape(item.file)}"><img loading="lazy" src="${escape(item.file)}" alt="${escape(item.title)}"></a>
    <div class="caption"><strong>${escape(item.title)}</strong><small>${item.language === 'ar' ? 'عربي RTL' : 'English LTR'} · <bdi>${item.width}px</bdi></small>
    <code dir="ltr">${escape(item.route)}</code><a href="${escape(item.file)}">فتح الصورة</a></div></article>`).join('')}
  </div></section>`).join('');
const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>CareerHub | Final Visual QA</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#faf9f5;color:#1c221e;font:16px/1.7 Arial,sans-serif}
main{max-width:1440px;margin:auto;padding:24px}h1,h2{color:#2b362e}a{color:#2b362e}
nav{display:flex;gap:16px;flex-wrap:wrap}section{margin-top:40px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}
article{overflow:hidden;border:1px solid #e5e2d9;border-radius:12px;background:white}
img{display:block;width:100%;height:180px;object-fit:cover;object-position:top;background:#faf9f5}
.caption{padding:12px;display:grid;gap:4px}small,code{color:#465349}code{overflow-wrap:anywhere;text-align:left}
</style></head><body><main><h1>CareerHub — المراجعة البصرية النهائية</h1>
<p>كل الصور من التطبيق المعروض ببيانات محاكاة معزولة. افتح الصورة لرؤيتها بالحجم الأصلي.</p>
<nav>${Object.entries(groups).map(([group, title]) => `<a href="#${group}">${title}</a>`).join('')}</nav>
${sections}</main></body></html>`;
await fs.writeFile(path.join(root, 'index.html'), html);
await fs.writeFile(path.join(root, 'manifest.json'), JSON.stringify(manifest, null, 2));
const reportPath = path.join(root, '../../FINAL_VISUAL_QA_REPORT.md');
const report = await fs.readFile(reportPath, 'utf8');
const inventory = Object.entries(groups).map(([group, title]) => `### ${title}

| الواجهة | المسار | المكوّن | العرض | الصورة |
|---|---|---|---|---|
${manifest.filter((item) => item.group === group).map((item) => `| ${item.title} | \`${item.route}\` | [${item.component}](frontend/src/${item.component}) | ${item.language} / ${item.width}px | [${item.file}](artifacts/final-qa/${item.file}) |`).join('\n')}`).join('\n\n');
await fs.writeFile(reportPath, report.replace(/<!-- inventory:start -->[\s\S]*?<!-- inventory:end -->/, '<!-- inventory:start -->\n\n' + inventory + '\n\n<!-- inventory:end -->'));
