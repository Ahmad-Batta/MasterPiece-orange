import http from 'node:http';

// Isolated, fictional data for visual review. No database or payment integration.
const major = { id: 1, code: 'CS', name_ar: 'علم الحاسوب', name_en: 'Computer Science' };
const path = { id: 1, slug: 'fullstack', name_ar: 'تطوير البرمجيات الشامل', name_en: 'Full Stack Development' };
const company = { id: 1, role: 'company', is_active: true, name: 'أكاديمية المدار', company_name: 'أكاديمية المدار', email: 'provider@example.test', provider_type: 'course_provider', verification_status: 'verified', email_verified: true, location: 'Amman', city: 'Amman', about: 'أكاديمية تعليمية تجريبية لتطوير المهارات التقنية في الأردن.', industry: 'Technology', website: 'https://example.test', profile_score: 90, has_verification_document: true, courses_commission_agreed_at: '2026-12-01', master_profile: {}, highlights: [] };
const seeker = { id: 1, role: 'seeker', status: 'active', is_active: true, name: 'طالب تجريبي', first_name: 'طالب', last_name: 'تجريبي', email: 'student@example.test', email_verified: true, headline: 'طالب علم الحاسوب', bio: 'أتعلم تطوير تطبيقات الويب وأبحث عن فرص تدريب عملية.', major: 'CS', major_code: 'CS', academic_major: major, career_path: path, city: 'Amman', skills: ['React', 'JavaScript'], profile_strength: 85, plan: 'free', interview_prep: { free_uses_remaining: 1, access_active: false } };
const training = { id: 1, title: 'تدريب تطوير تطبيقات الويب', description: 'تدريب عملي في بناء تطبيقات الويب ضمن فريق تقني، مع متابعة أسبوعية للمشاريع.', provider_type: 'internship_provider', status: 'active', location: 'Amman', internship_duration_weeks: 8, target_major_codes: ['CS'], target_career_path_slugs: ['fullstack'], required_academic_course_codes: ['CS101'], company, company_id: 1, required_skills: ['JavaScript', 'React'], internship_details: 'تدريب حضوري في عمان' };
const course = { ...training, id: 2, title: 'أساسيات تطوير الواجهات باستخدام React', provider_type: 'course_provider', course_fee_amount: 25, course_fee_currency: 'JOD', reviews_count: 2, average_rating: 4.5 };
const application = { id: 1, status: 'Interview Scheduled', applied_at: '2026-12-12T10:00:00Z', interview_date: '2026-12-28T10:00:00Z', job: training, candidate: seeker, candidate_profile: seeker, match_percentage: 82 };
const review = { id: 1, rating: 5, comment: 'شرح واضح وتمارين عملية مفيدة.', is_visible: true, verified_enrollment: true, created_at: '2026-12-14T10:00:00Z', reviewer: 'طالب تجريبي', course_title: course.title };
const page = (items) => ({ items, pagination: { current_page: 1, last_page: 1, total: items.length, per_page: 20 } });
const academic = { major_id: 1, target_career_path_id: 1, completed_course_codes: ['cpp_intro'], completed_credit_hours: 3 };
const courses = [{ code: 'cpp_intro', name_ar: 'مقدمة في البرمجة', name_en: 'Introduction to Programming', credit_hours: 3, type: 'faculty_mandatory', prerequisites: [] }, { code: 'web', name_ar: 'برمجة الويب', name_en: 'Web Programming', credit_hours: 3, type: 'major_mandatory', prerequisites: ['cpp_intro'] }];
const adminStats = { total_seekers: 24, training_providers: 4, course_providers: 3, untyped_companies: 0, active_job_posts: 8, total_applications: 32, applications_by_status: { pending: 10, reviewed: 5, shortlisted: 6, interview: 5, accepted: 4, rejected: 2 }, action_required: { pending_verifications: 2, failed_payments: 0 }, revenue_breakdown: [], revenue_sources: [], activity_daily: [], active_by_specialization: [], recent_activities: [], course_revenue: {} };
const stats = { active_jobs: 3, total_applicants: 8, shortlisted_count: 3, interview_count: 2, average_match_percentage: 82, applicants_per_job: [], course_revenue: { gross_amount: 100, company_share: 80, platform_share: 20 }, featured_promotion_spend: {} };
let revision = false;
let mode = 'normal';
function response(url, role) {
  const p = url.pathname.replace(/^\/api/, '');
  if (/^\/jobs\/\d+\/interview-prep\/generate$/.test(p)) return {
    source: 'fallback', free_uses_remaining: 0, access_active: false,
    questions: Array.from({ length: 6 }, (_, index) => ({
      id: index + 1,
      question: { ar: 'كيف تخطط لبناء واجهة ويب سهلة الاستخدام؟', en: 'How would you plan an accessible web interface?' },
      hint: { ar: 'اذكر خطوات التخطيط والاختبار.', en: 'Describe planning and testing.' },
      sample_answer: { ar: 'أبدأ بفهم المستخدمين ثم أختبر نموذجاً أولياً.', en: 'Start with user needs and test a prototype.' },
    })),
  };
  if (p === '/me') return { role: role === 'training' ? 'company' : role === 'unverified' ? 'seeker' : role, user: ['company', 'training'].includes(role) ? company : role === 'admin' ? { id: 1, name: 'مشرف تجريبي', email: 'admin@example.test', email_verified: true } : { ...seeker, email_verified: role !== 'unverified' }, token: 'qa-' + role };
  if (p === '/platform-config') return { maintenance_mode: false, support_email: 'support@example.test' };
  if (p === '/notifications/unread-count') return { unread_count: 1 };
  if (p === '/notifications') return page([{ id: 1, type: 'course_enrollment_confirmed', read_at: null, created_at: '2026-12-14T10:00:00Z', data: { title: course.title } }]);
  if (p === '/majors') return [major];
  if (p === '/career-paths') return [path];
  if (p === '/categories') return [{ id: 1, category_name: 'Technology' }];
  if (/^\/majors\/.+\/courses$/.test(p)) return { ...page(courses), source: 'HU', edition: '2025' };
  if (p === '/seeker/academic-profile') return academic;
  if (p === '/seeker/profile') return seeker;
  if (p === '/company/profile') return { ...company, name: revision ? 'أكاديمية المدار المحدثة' : company.name, company_name: revision ? 'أكاديمية المدار المحدثة' : company.company_name, provider_type: role === 'training' ? 'internship_provider' : 'course_provider' };
  if (p === '/opportunities') {
    if (mode === 'empty') return page([]);
    if (mode === 'pages') {
      const current = Number(url.searchParams.get('page') || 1);
      return { items: Array.from({ length: 4 }, (_, index) => ({ ...training, id: index + 1 + (current - 1) * 4, title: training.title + ' ' + (index + 1 + (current - 1) * 4) })), pagination: { current_page: current, last_page: 2, total: 8, per_page: 4 } };
    }
    const type = url.searchParams.get('provider_type');
    return page(type === 'course_provider' ? [course] : type === 'internship_provider' ? [training] : [training, course]);
  }
  if (/^\/opportunities\/\d+$/.test(p)) {
    if (mode === 'long') return { ...training, title: 'تدريب تطوير تطبيقات الويب وبناء الأنظمة التقنية للمؤسسات التعليمية باستخدام React and Advanced Web Application Development', description: 'تجربة نص عربي طويل للتحقق من التفاف السطور. '.repeat(12) + ' Long English description for layout review. '.repeat(8) };
    return p.endsWith('/2') ? course : training;
  }
  if (/^\/companies\//.test(p)) return company;
  if (p.includes('academic-match')) return { items: [1, 2].map((id) => ({ opportunity_id: id, score: 90, available: true, path_points: 50, course_points: 30, major_points: 10, completed_required_course_codes: ['CS101'], missing_required_course_codes: [] })) };
  if (p.includes('saved-opportunities')) return page([course]);
  if (p.includes('course-reviews') || /\/reviews$/.test(p)) return { ...page([review]), course_title: course.title, average_rating: 5, reviews_count: 1, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 } };
  if (/^\/seeker\/courses\/\d+\/review$/.test(p)) return { eligible: true, review: null };
  if (p === '/seeker/applications') return { ...page([application]), summary: { total: 1, review: 0, shortlisted: 0 } };
  if (p === '/company/stats') return stats;
  if (p === '/company/analytics') return { provider_type: role === 'training' ? 'internship_provider' : 'course_provider', active: 2, closed: 1, total: 8, reviews_count: 2, average_rating: 4.5, popular: [{ post_id: 2, title: course.title, total: 8 }], highest_rated: [course], statuses: { pending: 3, accepted: 5 }, offer_rate: 62.5, majors: [{ ...major, total: 8 }], paths: [{ ...path, total: 8 }], trend: [{ date: '2026-12-12', count: 3 }, { date: '2026-12-13', count: 5 }] };
  if (p === '/company/jobs') return page(role === 'training' ? [training] : [course]);
  if (/\/applicants$/.test(p)) return page([application]);
  if (/^\/company\/applications\//.test(p)) return application;
  if (p === '/company/featured-credits') return { remaining_credits: 3, can_buy: true };
  if (p === '/admin/overview') return adminStats;
  if (p === '/admin/users') return page(url.searchParams.get('role') === 'seeker' ? [seeker] : [company]);
  if (/^\/admin\/users\/seeker\//.test(p)) return { ...seeker, applications: [application] };
  if (/^\/admin\/users\/company\//.test(p)) return { ...company, jobs: [course] };
  if (p === '/admin/job-posts') return page([training, course]);
  if (/^\/admin\/job-posts\//.test(p)) return { ...course, applicants: [application] };
  if (p === '/admin/settings') return { maintenance_mode: false, support_email: 'support@example.test' };
  if (p === '/plans') return [{ id: 1, slug: 'student-interview-30-day', name: 'AI interview prep', price: 5, currency: 'JOD', duration_days: 30 }];
  if (p.includes('payments') || p.includes('subscriptions')) return page([]);
  return page([]);
}
http.createServer(async (req, res) => {
  if (req.url === '/qa/revision' && req.method === 'POST') { revision = !revision; res.end(JSON.stringify({ revision })); return; }
  if (req.url.startsWith('/qa/mode/') && req.method === 'POST') { mode = req.url.split('/').pop(); res.end(JSON.stringify({ mode })); return; }
  res.setHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:4173');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, Accept-Language');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  const requestPath = new URL(req.url, 'http://127.0.0.1:18080').pathname;
  const readOnlySimulation = ['/api/seeker/academic-matches', '/api/seeker/saved-opportunities/status', '/api/jobs/1/interview-prep/generate'].includes(requestPath);
  if (req.method !== 'GET' && !(req.method === 'POST' && readOnlySimulation)) { res.writeHead(405); res.end(); return; }
  const role = (req.headers.authorization || '').replace('Bearer qa-', '') || 'public';
  const url = new URL(req.url, 'http://127.0.0.1:18080');
  if (mode === 'loading' && url.pathname === '/api/opportunities') await new Promise((resolve) => setTimeout(resolve, 8000));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const data = url.pathname === '/api/seeker/saved-opportunities/status' ? { saved_ids: [] } : response(url, role);
  res.end(JSON.stringify({ success: true, data }));
}).listen(18080, '127.0.0.1');
