# Batch 7.3 — المراجعة البصرية النهائية

## تحديث الدفعة 7.3A — الاتجاه والتعريب والمحاذاة

تخدم هذه الدفعة تفعيل حساب الطالب وثقة المستخدم بالأرقام وملفات الجهات والفوترة. توثّق الصور أدناه حالة 7.3 السابقة للتعديلات. استند التحقق اللاحق إلى قياسات DOM في Chrome وبيانات محاكاة معزولة. تبقى ملاحظات مؤشرات الدورات وظهور دعوة الدفع أثناء المقابلة ضمن 7.3B.

### أسباب المشكلات ونتائجها

اتجاه المستند يتبدل بصورة صحيحة. كانت بعض العناصر الكتلية تغيّر اتجاهها حسب محتواها، فيتغير معها طرف محاذاة النص، بينما تتبع التسمية اتجاه الصفحة. استخدمت صفحات أخرى تنسيقات إنجليزية ثابتة أو أرقاماً خاماً، وغيّر التفاف العناوين موضع القيمة داخل البطاقة. كان عداد المقابلة يرث RTL، وبعض الصفحات تعرض رمز المحافظة مباشرة. وخصّص الشريط الجانبي لوناً مختلفاً للإدارة.

| المطلب | الحالة | التنفيذ والدليل |
|---|---|---|
| ٢. الاتجاه العام والنص المختلط | PASS | [DashboardLayout](frontend/src/layouts/DashboardLayout.jsx)، [OpportunityCardInfo](frontend/src/components/OpportunityCardInfo.jsx)، [InteractiveStudyPlan](frontend/src/components/InteractiveStudyPlan.jsx)، [CompanyApplicationStatusModal](frontend/src/components/CompanyApplicationStatusModal.jsx). ترث الحاويات اتجاه الصفحة ويعزل `bdi` القيم. |
| ٣. الأرقام في الواجهات الأربع | PASS | [displayFormat.js](frontend/src/utils/displayFormat.js) للدوال المشتركة و[i18n.js](frontend/src/i18n.js) للمواضع العددية في [العربية](frontend/src/locales/ar.json). تشمل [PaginationBar](frontend/src/components/PaginationBar.jsx)، [AcademicMatchBadge](frontend/src/components/AcademicMatchBadge.jsx)، [CourseRating](frontend/src/components/CourseRating.jsx)، [CourseReviews](frontend/src/components/CourseReviews.jsx)، [NotificationBell](frontend/src/components/NotificationBell.jsx)، [CompanyAnalyticsPage](frontend/src/pages/CompanyAnalyticsPage.jsx) و[UpgradeModal](frontend/src/components/UpgradeModal.jsx). احتُفظ بالأرقام الأصلية للحسابات ونسب عرض الأشرطة والمعرّفات. |
| ٤. التواريخ والمواعيد | PASS | [SeekerApplicationsPage](frontend/src/pages/SeekerApplicationsPage.jsx)، [CompanyJobsPage](frontend/src/pages/CompanyJobsPage.jsx)، [NotificationsPage](frontend/src/pages/NotificationsPage.jsx) و[AdminPaymentsPage](frontend/src/pages/AdminPaymentsPage.jsx). ظهر تاريخ المقابلة ووقتها باللغتين. بقيت قيمة الحقل الأصلي `2026-12-28T10:00` عند التبديل. **NOT VERIFIED** شكل التقويم وأرقام عناصر التحكم الأصلية على كل جهاز، إذ يعتمد عرضها على المتصفح والنظام. |
| ٥. محاذاة الملف والقيم الطويلة | PASS | [SeekerProfileView](frontend/src/components/SeekerProfileView.jsx)، [CompanyProfileView](frontend/src/components/CompanyProfileView.jsx)، [CompanyInfoPage](frontend/src/pages/CompanyInfoPage.jsx)، [CompanyProfilePage](frontend/src/pages/CompanyProfilePage.jsx)، [CompanyApplicantDetailsPage](frontend/src/pages/CompanyApplicantDetailsPage.jsx). ورثت الحقول المقاسة اتجاه المستند واستوعبت البريد والرابط الطويلين. |
| ٦. الإحصاءات والمدفوعات | PASS | [styles.css](frontend/src/styles.css) يحجز سطرين للعناوين عبر `.metric-label`. في [CompanyOverviewPage](frontend/src/pages/CompanyOverviewPage.jsx) تساوت ارتفاعات الصفوف العربية عند ١٤٤٠ إلى ١٣٨ ثم ١٣٠ ثم ١٤٦ بكسل لكل بطاقة في صفها. في [AdminOverviewPage](frontend/src/pages/AdminOverviewPage.jsx) بلغ الارتفاع ١٦٣ بكسل، وفي [AdminPaymentsPage](frontend/src/pages/AdminPaymentsPage.jsx) اتفقت بدايات القيم الأربع عند ٦٢٨ بكسل بالعربية و٦٢٦ بالإنجليزية. ظهر المبلغ الكبير بصيغة <bdi dir="ltr">١٬٢٣٤٬٥٦٧٫٨٧٥ JOD</bdi> و<bdi dir="ltr">1,234,567.875 JOD</bdi>. |
| ٧. عداد المقابلة | PASS | [InterviewPrepPanel](frontend/src/components/InterviewPrepPanel.jsx) أظهر <bdi dir="ltr">١ / ٦</bdi> و<bdi dir="ltr">1 / 6</bdi> باتجاه LTR معزول على العرضين. |
| ٨. الموقع والتخصص | PASS | [profileOptions.js](frontend/src/utils/profileOptions.js) و[opportunitySpecialization.js](frontend/src/utils/opportunitySpecialization.js). ظهر اسم عمّان المترجم في تفاصيل الفرصة وملفات الجهات وجدول الفرص. تغطي الاختبارات الترجمة العكسية وحفظ النص الحر. |
| ٩. حالة التنقل | PASS | [DashboardLayout](frontend/src/layouts/DashboardLayout.jsx) عرض خلفية العنصر الحالي بالأخضر `#2B362E` للأدوار الثلاثة. عمل الانتقال من ملف الجهة إلى لوحتها. |
| ١٠. الهوية | PASS | [styles.css](frontend/src/styles.css) و[DashboardLayout](frontend/src/layouts/DashboardLayout.jsx) يستخدمان مكونات المشروع ولوحته الحالية. |
| ١١. التحقق | PASS | ٢١ مساراً في Chrome بعرض ١٤٤٠ و٣٧٥ بكسل بالعربية والإنجليزية. لم يتجاوز عرض المستند مساحة العرض في العينات. استجاب زر اللغة مباشرة في الجلسة نفسها. نجحت اختبارات الواجهة ٢٠/٢٠، ومنها [displayFormat.test.js](frontend/src/utils/displayFormat.test.js)، ونجح `npm run build` و`git diff --check`. |
| ١ و١٢–١٤. النطاق والتوثيق | PASS | اقتصرت الدفعة على العرض في الواجهة واختبارات التنسيق وهذا التقرير. استخدمت بيانات محاكاة محلية وقياسات بلا صور جديدة. |

### حدود التحقق

**NOT VERIFIED** المتصفحات الأخرى والأجهزة الفعلية والمواعيد القادمة من خدمة حية. قياسات العرض تخص العينة المذكورة. يطبّق المتصفح إعدادات جهاز المستخدم على منتقي التاريخ والوقت الأصلي حتى عند تحديد لغة الحقل. تبقى الملاحظات اللاحقة في هذا المستند سجلاً لجولة 7.3.

## النطاق والطريقة

راجعت المسارات الفعلية في `frontend/src/App.jsx` مقابل `UI_UX_RULES.md` و`BUSINESS_RULES.md` و`REQUIREMENTS.md`. شُغّل تطبيق React نفسه في Chrome مع خادم بيانات محاكاة محلي مستقل. **كل الصور أدناه تستخدم بيانات محاكاة**، وليست صوراً لبيانات حسابات حقيقية. لم تُعدّل ملفات التطبيق أو سجلات قاعدة البيانات، ولم تُنفّذ مدفوعات أو ترحيلات أو نشر.

العرض الأساسي 1440×900 بالعربية. شملت الجولة عينات إنجليزية بعرض 1440، وعينات عربية بعرض 375، ونصوصاً طويلة وحالات تحميل وفراغ وترقيم ونوافذ وقوائم. الصور الطويلة تلتقط محتوى الصفحة بعد العرض؛ النوافذ تلتقط مساحة العرض. افتح [معرض الصور](artifacts/final-qa/index.html) للوصول إلى الصور الأصلية.

## النتائج المؤكدة

| الملاحظة | الدليل | التصحيح المقترح بعد الموافقة |
|---|---|---|
| لوحة مزود الدورات تعرض مؤشرات قائمة مختصرة ومقابلات تخص التدريب. | [لوحة الدورات](artifacts/final-qa/provider/course-dashboard.png)، `CompanyOverviewPage` | إظهار مؤشرات التسجيلات والتقييمات المناسبة للدورات. |
| عداد أسئلة المقابلة يظهر بصرياً بترتيب معكوس في RTL؛ وعند بدء الجلسة المجانية تظهر دعوة الدفع فوق السؤال بعد استهلاك المجانية. | [أسئلة المقابلة](artifacts/final-qa/seeker/interview-questions.png)، `InterviewPrepPanel` | عزل العداد باتجاه LTR وإخفاء دعوة الشراء أثناء الجلسة المفتوحة. |
| يظهر `Amman` في جدول إدارة الفرص وملف الجهة الإداري بالعربية، رغم وجود ترجمة للموقع المعروف. | [قائمة الإجراءات](artifacts/final-qa/provider/actions-dropdown.png)، [ملف الجهة](artifacts/final-qa/admin/provider-verification.png) | استخدام `displayCompanyLocation` للقيم المعروفة مع إبقاء النص الحر كما هو. |
| عنصر الإدارة النشط في الشريط الجانبي رمادي فاتح، بينما عنصر الطالب والجهة أخضر داكن. | [حسابات الإدارة](artifacts/final-qa/admin/accounts.png)، [لوحة الطالب](artifacts/final-qa/seeker/dashboard.png)، `DashboardLayout` | توحيد تمييز العنصر النشط إذا كان معيار التصميم الموحد مقصوداً لجميع الأدوار. |
| حقل موعد المقابلة الأصلي ظهر بتنسيق إنجليزي داخل نافذة عربية في Chrome المستخدم. | [جدولة المقابلة](artifacts/final-qa/provider/interview-scheduling.png) | مراجعة تنسيق التاريخ على أجهزة عربية قبل اختيار معالجة مناسبة للحقل الأصلي. |

## اللغة والاستجابة

- ظهر الشريط الجانبي على اليمين في RTL، وتظهر القوائم والنوافذ والجداول ضمن القالب. تبديل اللغة عبر الزر غيّر `html.lang/dir` إلى `en/ltr` ثم `ar/rtl`؛ [سجل التبديل](artifacts/final-qa/language-check.json).
- عينات الإنجليزية: [الرئيسية](artifacts/final-qa/public/landing-en.png)، [الطالب](artifacts/final-qa/seeker/dashboard-en.png)، [الجهة](artifacts/final-qa/provider/analytics-en.png)، [الإدارة](artifacts/final-qa/admin/overview-en.png).
- في عينات 375px لم يسجل قياس عرض المستند تجاوزاً لعرض النافذة. ظهرت قائمة الهاتف كلوحة جانبية، وتحولت جداول الجهة إلى بطاقات. [نص طويل](artifacts/final-qa/public/long-text-mobile.png) التف على عدة أسطر. لا يعمم القياس على كل شاشة أو جهاز.
- بعد تغيير اسم الجهة في المحاكاة والانتقال من الملف إلى لوحة الجهة، ظهر الاسم المحدث. [سجل التحقق](artifacts/final-qa/freshness.json).

## ما يحتاج مراجعة يدوية

- اختبار قارئ الشاشة ولوحة المفاتيح وتركيز النوافذ والقوائم، وتنسيق التاريخ على متصفحات وأجهزة عربية فعلية.
- مراجعة النصوص الطويلة الواقعية، الصور والخطوط على اتصال الجامعة، والقيم المختلطة في جميع جداول الإدارة والجهة.
- إعادة فحص حالات بيانات حقيقية مصرح بها، خصوصاً التحقق المعلق، تباين حالات الدفع والمراجعة، وتدفق الأسئلة والتقييم. المحاكاة لا تثبت صحة استجابة API أو الدفع أو البريد أو OAuth.

## التصحيحات المقترحة

الأولوية لمؤشرات الدورات ونافذة المقابلة (ثقة المستخدم واستمراره)، ثم ترجمة المواقع وتوحيد التمييز البصري. لا توجد إصلاحات مطبقة؛ تنتظر هذه المقترحات الموافقة. تتعلق النتائج بمسارات التفعيل والثقة والاستمرار وعرض ميزة المقابلة المدفوعة، دون تغيير قواعدها.

## فهرس الصفحات والصور

<!-- inventory:start -->

### الواجهات العامة

| الواجهة | المسار | المكوّن | العرض | الصورة |
|---|---|---|---|---|
| تفاصيل الدورة والتقييمات | `/opportunities/2` | [pages/OpportunityDetailsPage.jsx](frontend/src/pages/OpportunityDetailsPage.jsx) | ar / 1440px | [public/course-detail-reviews.png](artifacts/final-qa/public/course-detail-reviews.png) |
| تأكيد البريد | `/verify-email` | [pages/EmailOtpPage.jsx](frontend/src/pages/EmailOtpPage.jsx) | ar / 1440px | [public/email-verification.png](artifacts/final-qa/public/email-verification.png) |
| الرئيسية بالإنجليزية | `/` | [pages/LandingPage.jsx](frontend/src/pages/LandingPage.jsx) | en / 1440px | [public/landing-en.png](artifacts/final-qa/public/landing-en.png) |
| الرئيسية على الهاتف | `/` | [pages/LandingPage.jsx](frontend/src/pages/LandingPage.jsx) | ar / 375px | [public/landing-mobile.png](artifacts/final-qa/public/landing-mobile.png) |
| الصفحة الرئيسية | `/` | [pages/LandingPage.jsx](frontend/src/pages/LandingPage.jsx) | ar / 1440px | [public/landing.png](artifacts/final-qa/public/landing.png) |
| تبديل اللغة في تسجيل الدخول | `/login` | [pages/LoginPage.jsx](frontend/src/pages/LoginPage.jsx) | en / 1440px | [public/language-switch.png](artifacts/final-qa/public/language-switch.png) |
| حالة القائمة الفارغة | `/opportunities` | [pages/SeekerJobsPage.jsx](frontend/src/pages/SeekerJobsPage.jsx) | ar / 1440px | [public/listings-empty.png](artifacts/final-qa/public/listings-empty.png) |
| حالة التحميل | `/opportunities` | [pages/SeekerJobsPage.jsx](frontend/src/pages/SeekerJobsPage.jsx) | ar / 1440px | [public/listings-loading.png](artifacts/final-qa/public/listings-loading.png) |
| قائمة الفرص | `/opportunities` | [pages/SeekerJobsPage.jsx](frontend/src/pages/SeekerJobsPage.jsx) | ar / 1440px | [public/listings.png](artifacts/final-qa/public/listings.png) |
| تسجيل الدخول | `/login` | [pages/LoginPage.jsx](frontend/src/pages/LoginPage.jsx) | ar / 1440px | [public/login.png](artifacts/final-qa/public/login.png) |
| نص طويل على الهاتف | `/opportunities/1` | [pages/OpportunityDetailsPage.jsx](frontend/src/pages/OpportunityDetailsPage.jsx) | ar / 375px | [public/long-text-mobile.png](artifacts/final-qa/public/long-text-mobile.png) |
| الصفحة الثانية والترقيم | `/opportunities` | [pages/SeekerJobsPage.jsx](frontend/src/pages/SeekerJobsPage.jsx) | ar / 1440px | [public/pagination.png](artifacts/final-qa/public/pagination.png) |
| ملف الجهة | `/companies/1` | [pages/CompanyInfoPage.jsx](frontend/src/pages/CompanyInfoPage.jsx) | ar / 1440px | [public/provider-profile.png](artifacts/final-qa/public/provider-profile.png) |
| إنشاء حساب | `/register` | [pages/RegisterPage.jsx](frontend/src/pages/RegisterPage.jsx) | ar / 1440px | [public/register.png](artifacts/final-qa/public/register.png) |
| تفاصيل التدريب | `/opportunities/1` | [pages/OpportunityDetailsPage.jsx](frontend/src/pages/OpportunityDetailsPage.jsx) | ar / 1440px | [public/training-detail.png](artifacts/final-qa/public/training-detail.png) |

### الطالب

| الواجهة | المسار | المكوّن | العرض | الصورة |
|---|---|---|---|---|
| طلباتي | `/seeker/applications` | [pages/SeekerApplicationsPage.jsx](frontend/src/pages/SeekerApplicationsPage.jsx) | ar / 1440px | [seeker/applications.png](artifacts/final-qa/seeker/applications.png) |
| نافذة الخطة والفوترة | `/seeker/dashboard` | [components/UpgradeModal.jsx](frontend/src/components/UpgradeModal.jsx) | ar / 1440px | [seeker/billing-dialog.png](artifacts/final-qa/seeker/billing-dialog.png) |
| تفاصيل الدورة | `/seeker/opportunities/2` | [pages/OpportunityDetailsPage.jsx](frontend/src/pages/OpportunityDetailsPage.jsx) | ar / 1440px | [seeker/course-detail.png](artifacts/final-qa/seeker/course-detail.png) |
| تفاصيل الدورة على الهاتف | `/seeker/opportunities/2` | [pages/OpportunityDetailsPage.jsx](frontend/src/pages/OpportunityDetailsPage.jsx) | ar / 375px | [seeker/course-mobile.png](artifacts/final-qa/seeker/course-mobile.png) |
| الدورات المخصصة | `/seeker/course-offerings` | [pages/SeekerJobsPage.jsx](frontend/src/pages/SeekerJobsPage.jsx) | ar / 1440px | [seeker/courses.png](artifacts/final-qa/seeker/courses.png) |
| لوحة الطالب بالإنجليزية | `/seeker/dashboard` | [pages/SeekerOverviewPage.jsx](frontend/src/pages/SeekerOverviewPage.jsx) | en / 1440px | [seeker/dashboard-en.png](artifacts/final-qa/seeker/dashboard-en.png) |
| لوحة الطالب على الهاتف | `/seeker/dashboard` | [pages/SeekerOverviewPage.jsx](frontend/src/pages/SeekerOverviewPage.jsx) | ar / 375px | [seeker/dashboard-mobile.png](artifacts/final-qa/seeker/dashboard-mobile.png) |
| لوحة الطالب | `/seeker/dashboard` | [pages/SeekerOverviewPage.jsx](frontend/src/pages/SeekerOverviewPage.jsx) | ar / 1440px | [seeker/dashboard.png](artifacts/final-qa/seeker/dashboard.png) |
| استكشاف المجالات | `/seeker/explore` | [pages/SeekerJobsPage.jsx](frontend/src/pages/SeekerJobsPage.jsx) | ar / 1440px | [seeker/explore.png](artifacts/final-qa/seeker/explore.png) |
| أسئلة محاكاة المقابلة | `/seeker/opportunities/1` | [components/InterviewPrepPanel.jsx](frontend/src/components/InterviewPrepPanel.jsx) | ar / 1440px | [seeker/interview-questions.png](artifacts/final-qa/seeker/interview-questions.png) |
| نافذة التدريب على المقابلة | `/seeker/opportunities/1` | [components/InterviewPrepPanel.jsx](frontend/src/components/InterviewPrepPanel.jsx) | ar / 1440px | [seeker/interview-simulator.png](artifacts/final-qa/seeker/interview-simulator.png) |
| قائمة الهاتف | `/seeker/dashboard` | [layouts/DashboardLayout.jsx](frontend/src/layouts/DashboardLayout.jsx) | ar / 375px | [seeker/mobile-navigation.png](artifacts/final-qa/seeker/mobile-navigation.png) |
| الإشعارات | `/seeker/notifications` | [pages/NotificationsPage.jsx](frontend/src/pages/NotificationsPage.jsx) | ar / 1440px | [seeker/notifications.png](artifacts/final-qa/seeker/notifications.png) |
| الإعداد الأولي | `/seeker/onboarding` | [pages/SeekerOnboardingPage.jsx](frontend/src/pages/SeekerOnboardingPage.jsx) | ar / 1440px | [seeker/onboarding.png](artifacts/final-qa/seeker/onboarding.png) |
| تعديل الملف | `/seeker/profile` | [pages/SeekerProfilePage.jsx](frontend/src/pages/SeekerProfilePage.jsx) | ar / 1440px | [seeker/profile-editor.png](artifacts/final-qa/seeker/profile-editor.png) |
| الملف الشخصي | `/seeker/profile` | [pages/SeekerProfilePage.jsx](frontend/src/pages/SeekerProfilePage.jsx) | ar / 1440px | [seeker/profile.png](artifacts/final-qa/seeker/profile.png) |
| ملف الجهة | `/seeker/companies/1` | [pages/CompanyInfoPage.jsx](frontend/src/pages/CompanyInfoPage.jsx) | ar / 1440px | [seeker/provider-profile.png](artifacts/final-qa/seeker/provider-profile.png) |
| كتابة تقييم | `/seeker/opportunities/2` | [components/CourseReviews.jsx](frontend/src/components/CourseReviews.jsx) | ar / 1440px | [seeker/review-editor.png](artifacts/final-qa/seeker/review-editor.png) |
| الفرص المحفوظة | `/seeker/saved-opportunities` | [pages/SeekerSavedOpportunitiesPage.jsx](frontend/src/pages/SeekerSavedOpportunitiesPage.jsx) | ar / 1440px | [seeker/saved.png](artifacts/final-qa/seeker/saved.png) |
| الإعدادات | `/seeker/settings` | [pages/SeekerSettingsPage.jsx](frontend/src/pages/SeekerSettingsPage.jsx) | ar / 1440px | [seeker/settings-billing.png](artifacts/final-qa/seeker/settings-billing.png) |
| الخطة الدراسية | `/seeker/courses` | [pages/SeekerCoursesPage.jsx](frontend/src/pages/SeekerCoursesPage.jsx) | ar / 1440px | [seeker/study-plan.png](artifacts/final-qa/seeker/study-plan.png) |
| تفاصيل التدريب والتوافق | `/seeker/opportunities/1` | [pages/OpportunityDetailsPage.jsx](frontend/src/pages/OpportunityDetailsPage.jsx) | ar / 1440px | [seeker/training-detail-match.png](artifacts/final-qa/seeker/training-detail-match.png) |
| التدريب المخصص | `/seeker/trainings` | [pages/SeekerJobsPage.jsx](frontend/src/pages/SeekerJobsPage.jsx) | ar / 1440px | [seeker/training.png](artifacts/final-qa/seeker/training.png) |

### الجهة المقدمة

| الواجهة | المسار | المكوّن | العرض | الصورة |
|---|---|---|---|---|
| قائمة إجراءات الفرصة | `/company/jobs` | [pages/CompanyJobsPage.jsx](frontend/src/pages/CompanyJobsPage.jsx) | ar / 1440px | [provider/actions-dropdown.png](artifacts/final-qa/provider/actions-dropdown.png) |
| التحليلات بالإنجليزية | `/company/analytics` | [pages/CompanyAnalyticsPage.jsx](frontend/src/pages/CompanyAnalyticsPage.jsx) | en / 1440px | [provider/analytics-en.png](artifacts/final-qa/provider/analytics-en.png) |
| تفاصيل المتقدم | `/company/applicants/1` | [pages/CompanyApplicantDetailsPage.jsx](frontend/src/pages/CompanyApplicantDetailsPage.jsx) | ar / 1440px | [provider/applicant-details.png](artifacts/final-qa/provider/applicant-details.png) |
| طلبات فرصة تدريب محددة | `/company/applicants` | [pages/CompanyApplicantsPage.jsx](frontend/src/pages/CompanyApplicantsPage.jsx) | ar / 1440px | [provider/applicants-selected.png](artifacts/final-qa/provider/applicants-selected.png) |
| طلبات المتقدمين | `/company/applicants` | [pages/CompanyApplicantsPage.jsx](frontend/src/pages/CompanyApplicantsPage.jsx) | ar / 1440px | [provider/applicants.png](artifacts/final-qa/provider/applicants.png) |
| نافذة الخطة والفوترة | `/company/dashboard` | [components/UpgradeModal.jsx](frontend/src/components/UpgradeModal.jsx) | ar / 1440px | [provider/billing-dialog.png](artifacts/final-qa/provider/billing-dialog.png) |
| تحليلات الدورات | `/company/analytics` | [pages/CompanyAnalyticsPage.jsx](frontend/src/pages/CompanyAnalyticsPage.jsx) | ar / 1440px | [provider/course-analytics.png](artifacts/final-qa/provider/course-analytics.png) |
| لوحة مزود الدورات | `/company/dashboard` | [pages/CompanyOverviewPage.jsx](frontend/src/pages/CompanyOverviewPage.jsx) | ar / 1440px | [provider/course-dashboard.png](artifacts/final-qa/provider/course-dashboard.png) |
| تقييمات الدورات | `/company/jobs/2/reviews` | [components/CourseReviews.jsx](frontend/src/components/CourseReviews.jsx) | ar / 1440px | [provider/course-reviews.png](artifacts/final-qa/provider/course-reviews.png) |
| إنشاء دورة | `/company/jobs` | [pages/CompanyJobsPage.jsx](frontend/src/pages/CompanyJobsPage.jsx) | ar / 1440px | [provider/create-opportunity.png](artifacts/final-qa/provider/create-opportunity.png) |
| إنشاء تدريب | `/company/jobs` | [pages/CompanyJobsPage.jsx](frontend/src/pages/CompanyJobsPage.jsx) | ar / 1440px | [provider/create-training.png](artifacts/final-qa/provider/create-training.png) |
| تعديل فرصة | `/company/jobs` | [pages/CompanyJobsPage.jsx](frontend/src/pages/CompanyJobsPage.jsx) | ar / 1440px | [provider/edit-opportunity.png](artifacts/final-qa/provider/edit-opportunity.png) |
| جدولة المقابلة | `/company/applicants/1` | [components/CompanyApplicationStatusModal.jsx](frontend/src/components/CompanyApplicationStatusModal.jsx) | ar / 1440px | [provider/interview-scheduling.png](artifacts/final-qa/provider/interview-scheduling.png) |
| إدارة الفرص على الهاتف | `/company/jobs` | [pages/CompanyJobsPage.jsx](frontend/src/pages/CompanyJobsPage.jsx) | ar / 375px | [provider/jobs-mobile.png](artifacts/final-qa/provider/jobs-mobile.png) |
| الإشعارات | `/company/notifications` | [pages/NotificationsPage.jsx](frontend/src/pages/NotificationsPage.jsx) | ar / 1440px | [provider/notifications.png](artifacts/final-qa/provider/notifications.png) |
| الإعداد الأولي | `/company/onboarding` | [pages/CompanyOnboardingPage.jsx](frontend/src/pages/CompanyOnboardingPage.jsx) | ar / 1440px | [provider/onboarding.png](artifacts/final-qa/provider/onboarding.png) |
| إدارة الفرص | `/company/jobs` | [pages/CompanyJobsPage.jsx](frontend/src/pages/CompanyJobsPage.jsx) | ar / 1440px | [provider/opportunities.png](artifacts/final-qa/provider/opportunities.png) |
| الملف الشخصي | `/company/profile` | [pages/CompanyProfilePage.jsx](frontend/src/pages/CompanyProfilePage.jsx) | ar / 1440px | [provider/profile.png](artifacts/final-qa/provider/profile.png) |
| الإعدادات | `/company/settings` | [pages/CompanySettingsPage.jsx](frontend/src/pages/CompanySettingsPage.jsx) | ar / 1440px | [provider/settings-billing.png](artifacts/final-qa/provider/settings-billing.png) |
| تحليلات التدريب | `/company/analytics` | [pages/CompanyAnalyticsPage.jsx](frontend/src/pages/CompanyAnalyticsPage.jsx) | ar / 1440px | [provider/training-analytics.png](artifacts/final-qa/provider/training-analytics.png) |
| لوحة مزود التدريب | `/company/dashboard` | [pages/CompanyOverviewPage.jsx](frontend/src/pages/CompanyOverviewPage.jsx) | ar / 1440px | [provider/training-dashboard.png](artifacts/final-qa/provider/training-dashboard.png) |

### الإدارة

| الواجهة | المسار | المكوّن | العرض | الصورة |
|---|---|---|---|---|
| الحسابات على الهاتف | `/admin/users` | [pages/AdminUsersPage.jsx](frontend/src/pages/AdminUsersPage.jsx) | ar / 375px | [admin/accounts-mobile.png](artifacts/final-qa/admin/accounts-mobile.png) |
| إدارة الحسابات | `/admin/users` | [pages/AdminUsersPage.jsx](frontend/src/pages/AdminUsersPage.jsx) | ar / 1440px | [admin/accounts.png](artifacts/final-qa/admin/accounts.png) |
| جهات الدورات | `/admin/course-providers` | [pages/AdminCompaniesPage.jsx](frontend/src/pages/AdminCompaniesPage.jsx) | ar / 1440px | [admin/course-providers.png](artifacts/final-qa/admin/course-providers.png) |
| قائمة الإشعارات | `/admin/overview` | [components/NotificationBell.jsx](frontend/src/components/NotificationBell.jsx) | ar / 1440px | [admin/notification-dropdown.png](artifacts/final-qa/admin/notification-dropdown.png) |
| الإشعارات | `/admin/notifications` | [pages/NotificationsPage.jsx](frontend/src/pages/NotificationsPage.jsx) | ar / 1440px | [admin/notifications.png](artifacts/final-qa/admin/notifications.png) |
| إدارة الفرص | `/admin/jobs` | [pages/AdminJobsPage.jsx](frontend/src/pages/AdminJobsPage.jsx) | ar / 1440px | [admin/opportunities.png](artifacts/final-qa/admin/opportunities.png) |
| تفاصيل الفرصة | `/admin/jobs/2` | [pages/AdminJobDetailsPage.jsx](frontend/src/pages/AdminJobDetailsPage.jsx) | ar / 1440px | [admin/opportunity-details.png](artifacts/final-qa/admin/opportunity-details.png) |
| لوحة الإدارة بالإنجليزية | `/admin/overview` | [pages/AdminOverviewPage.jsx](frontend/src/pages/AdminOverviewPage.jsx) | en / 1440px | [admin/overview-en.png](artifacts/final-qa/admin/overview-en.png) |
| لوحة الإدارة | `/admin/overview` | [pages/AdminOverviewPage.jsx](frontend/src/pages/AdminOverviewPage.jsx) | ar / 1440px | [admin/overview.png](artifacts/final-qa/admin/overview.png) |
| المدفوعات | `/admin/payments` | [pages/AdminPaymentsPage.jsx](frontend/src/pages/AdminPaymentsPage.jsx) | ar / 1440px | [admin/payments.png](artifacts/final-qa/admin/payments.png) |
| تفاصيل الجهة والتوثيق | `/admin/companies/1` | [pages/AdminCompanyProfilePage.jsx](frontend/src/pages/AdminCompanyProfilePage.jsx) | ar / 1440px | [admin/provider-verification.png](artifacts/final-qa/admin/provider-verification.png) |
| إدارة الجهات والتوثيق | `/admin/companies` | [pages/AdminCompaniesPage.jsx](frontend/src/pages/AdminCompaniesPage.jsx) | ar / 1440px | [admin/providers.png](artifacts/final-qa/admin/providers.png) |
| مراجعة التقييمات | `/admin/jobs/reviews` | [components/CourseReviews.jsx](frontend/src/components/CourseReviews.jsx) | ar / 1440px | [admin/review-moderation.png](artifacts/final-qa/admin/review-moderation.png) |
| إعدادات المنصة | `/admin/settings` | [pages/AdminSettingsPage.jsx](frontend/src/pages/AdminSettingsPage.jsx) | ar / 1440px | [admin/settings.png](artifacts/final-qa/admin/settings.png) |
| تفاصيل الطالب | `/admin/seekers/1` | [pages/AdminSeekerProfilePage.jsx](frontend/src/pages/AdminSeekerProfilePage.jsx) | ar / 1440px | [admin/student-details.png](artifacts/final-qa/admin/student-details.png) |
| جهات التدريب | `/admin/training-providers` | [pages/AdminCompaniesPage.jsx](frontend/src/pages/AdminCompaniesPage.jsx) | ar / 1440px | [admin/training-providers.png](artifacts/final-qa/admin/training-providers.png) |

<!-- inventory:end -->

## قائمة التحقق حسب المتطلبات

- [x] المسارات واللقطات: الفهرس أعلاه، و[المعرض](artifacts/final-qa/index.html)؛ يشمل النوافذ والسياقات داخل المسارات.
- [x] العربية والإنجليزية والهاتف: العينات أعلاه وملفات التحقق.
- [x] حالات الفراغ والتحميل والترقيم والقوائم والنوافذ: صورها في الفهرس.
- [x] حداثة ملف الجهة بعد التنقل: `/company/dashboard` و[سجل المحاكاة](artifacts/final-qa/freshness.json).
- [x] العزل: بيانات وهمية محلية؛ لا تعديل لقاعدة البيانات أو التطبيق، ولا دفع أو ترحيل أو commit أو push.
- [ ] **INCOMPLETE —** مراجعة الأجهزة الفعلية والخدمات الحية؛ موضحة في قسم المراجعة اليدوية.
