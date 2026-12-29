# CareerHub — جاهزية الإصدار النهائي 7.7A

**PASS للتسليم المحلي لمشروع التخرّج من فهرس Git المعتمد.** اجتازت نسخة معزولة من المصدر اختبارات التطبيق والبناء وفحوص المتصفح المستهدفة. **NOT VERIFIED للإطلاق العام** حتى التحقق من تكامل الخدمات الخارجية وإعداد بيئة النشر. يبقى المرجع `fd26936` أساس المقارنة. جُهّز الفهرس محليًا بموافقة المالك، دون إنشاء commit أو push.

تخدم إصلاحات الدخول والمحفوظات تفعيل الطالب، وتحمي خصوصية الجلسة ودقة المؤشرات ثقة المستخدمين. يحافظ تمرين المقابلة على الجلسة المجانية قبل عرض الشراء عند طلب جلسة جديدة تتطلب صلاحية مدفوعة.

## إغلاق العيوب والاختبارات المرتبطة بها

| البند | الحالة | التنفيذ والدليل |
|---|---|---|
| REL-01 · P1 | **PASS** | طابقت ملفات الفهرس مع القائمة المعتمدة أسفل التقرير، وراجعت التعديلات والحذف والملفات غير المتتبعة. اجتاز تصدير المصدر عبر `git checkout-index` الاختبارات والبناء. شمل الترحيل والاعتماديات المستوردة ومكوّن التذييل واختبارات الأدوات. |
| REL-02 · P1 | **PASS** | وافق المالك على تعديل العودة وإضافة التبادل. يُرجع `backend/app/Http/Controllers/Api/AuthController.php::googleCallback` للمتصفح رمزًا عشوائيًا في الجزء `#` لمدة 60 ثانية. يحفظ `backend/app/Services/GoogleOAuthExchange.php::issue` الدور والمعرّف تحت بصمة الرمز. يزيل `consume` السجل تحت قفل. يعيد `googleExchange` فحص الحساب والصيانة قبل إصدار جلسة Sanctum. بقي مسار JSON المباشر وسلوك الأدوار. |
| REL-03 · P2 | **PASS** | في `frontend/src/pages/SeekerSavedOpportunitiesPage.jsx` تتراص عناصر الحالة الفارغة وغياب نتائج البحث عموديًا عند ضيق العرض. تحققت دالة `saved` من قياس المستند وظهور الزر كاملًا والنقر للانتقال إلى الاستكشاف. |
| REL-04 · P2 | **PASS** | تفصل `frontend/src/pages/CompanyOverviewPage.jsx` النوعين. تستعمل لوحة الدورات `GET /api/company/analytics?period=all` من `backend/app/Services/CompanyAnalyticsService.php::summary` للدورات النشطة حاليًا، والتسجيلات المؤكدة عبر كل الفترات، ومتوسط المراجعات المنشورة وعددها، والدورات الأعلى تسجيلًا. يظهر غياب التقييم بقيمة فارغة مخصصة. تحافظ اللوحة على عرض الإيرادات وحصة المنصة 20% وحصة المزوّد 80% من بيانات الإحصاءات. تبقى المقابلات والفرز والمطابقة للتدريب. غطّت `overview` النوعين والفترة والأرقام وغياب التقييم. |
| REL-05 · P2 | **PASS** | في `frontend/src/components/InterviewPrepPanel.jsx` يمنع `sessionOpen` دعوة الشراء أثناء الأسئلة والتقييم، وتظهر عند رفض التوليد لضرورة الاشتراك عبر HTTP 402. غطّت `practice` أول جلسة مجانية، الأسئلة الستة وتسليم الإجابات والنتيجة، وإعادة فتح المحفوظ، والصلاحية المدفوعة، ونفاد المجاني عند طلب جلسة جديدة. بقيت الحصص والتخزين والتقييم على الخادم وفق القواعد القائمة. |
| REL-06 · P3 | **PASS** | حدّثت `AGENTS.md` لجرد `OpportunityCardInfo` والتذييلات والمسارات الحالية. ميّزت `BUSINESS_RULES.md` مراحل الخطة والتوصيات المنفّذة عن السجل التاريخي. يتطابق وصف تبادل Google في `REQUIREMENTS.md` و`API_CONTRACT.md` مع `backend/routes/api.php`. |

تقرأ `frontend/src/pages/AuthCallbackPage.jsx` الرمز وتمسح عنوان العودة قبل إرسال الطلب مرة واحدة عبر `frontend/src/context/AuthContext.jsx::completeOAuth`. يستقبل `POST /api/auth/google/exchange` الرمز في جسم JSON فقط. تغطي `backend/tests/Feature/GoogleOAuthTest.php` ثماني حالات، منها نجاح التبادل ومنع الإعادة والانتهاء بعد 60 ثانية ورفض الحساب الموقوف والحفاظ على الدور. تحققت `googleReturn` من رفض رابط الجلسة القديم، وتنظيف العنوان قبل الطلب، وتوجيه الطالب والمزوّد والمسؤول. يحتاج تشغيل الخادم على عدة عقد إلى مخزن Cache مشترك يدعم الأقفال.

## نتائج التحقق النهائي

| الفحص | الحالة | النتيجة |
|---|---|---|
| الخادم | **PASS** | PHP 8.2.12 وPHPUnit 11.5.58 عبر `backend/phpunit.xml`. نجح 128 من 128 اختبارًا مع 1,882 تحققًا في مجلد العمل وتصدير الفهرس المعزول. |
| الواجهة | **PASS** | `frontend/src/utils/*.test.js` عبر `node --test`. نجح 23 من 23 في كلتا النسختين دون تخطٍّ أو إلغاء. |
| بناء الإنتاج | **PASS** | `frontend/package.json` عبر `npm run build` و`frontend/vite.config.js`. عالج Vite 2,199 وحدة. بلغت حزمة الدخول 303.70 kB و100.33 kB بعد gzip. بلغ مجموع 107 ملفات JavaScript نحو 1,267.91 kB و421.38 kB بعد ضغط كل ملف على حدة. حافظت حزمة الدخول على هامش 196.30 kB تحت حد 500 kB. صفر تحذيرات بناء. |
| المتصفح | **PASS** | `frontend/qa/release-7-7a.mjs` مع Chrome وPlaywright على بناء الإنتاج في النسختين. قيس اتجاه العربية والإنجليزية وعرض المحفوظات ولوحتَي المزوّد عند 360 و375 و390 و480 و768 و1440 بكسل. اختُبرت المقابلة وعودة Google باللغتين. صفر أخطاء أو تحذيرات غير متوقعة. استُثني خطأ المورد 402 المتوقع حصراً أثناء محاكاة نفاد الصلاحية. جرى القياس من DOM دون تصوير. |
| Git | **PASS** | `git status --short -uall` ومراجعة `git diff` و`git diff --cached` وفحص `--check` لكليهما. طابقت المسارات المعتمدة الفهرس، وبقيت أدلة QA خارج القائمة. تنبيهات Windows عن LF/CRLF تخص تحويل نهايات الأسطر. |

### حدود بيئة الاختبار وإعادة إنتاج المرشح

1. صدّر من الفهرس `backend/` و`frontend/` ووثائق الجذر المحددة أدناه و`UI_UX_RULES.md` و`.gitignore`، مع استثناء إعدادات الخادم المحلي. بلغ المصدر 338 ملفًا. نُسخت حزم Composer المحلية وربطت حزم Node المحلية في مجلد مؤقت مستقل. **NOT VERIFIED** تنزيل التبعيات من الصفر.
2. يتوقع `backend/phpunit.xml` وجود `backend/tests/Unit/` الفارغ الذي يسقط من Git. توقفت المحاولة الأولى قبل تشغيل الاختبارات. أنشئ هذا المجلد في النسخة المؤقتة فقط قبل التشغيل، ثم أُعيد تشغيل المجموعة كاملة بنجاح. يُفضّل أن تتضمن بيئة الفحص خطوة إنشاء هذا المجلد.
3. من `backend/` استُخدمت SQLite في الذاكرة فقط، مع مفتاح مؤقت للعملية وكاش وبريد معزولين. استبدل مشغّل التحقق تهيئة `RefreshDatabase` في ذاكرة العملية بتهيئة عادية لقاعدة فارغة بعد التحقق من اسم الاتصال والمحرك و`:memory:`. بقيت ملفات المكتبة الأصلية سليمة. كل كتابة اختبارية تخص القاعدة المؤقتة.
4. من `frontend/` شغّل اختبارات Node ثم بناء الإنتاج ثم `node qa/release-7-7a.mjs` مع Chrome وPlaywright متاحين لبيئة الفحص. الطلبات محاكاة محلية. قارِن المحتوى مع الفهرس وأعد فحص الفروقات بعد تحديث التقرير.

### مطابقة 7.4A مع حالة قاعدة البيانات

**PASS** — ملف `backend/database/migrations/2026_12_29_000001_add_opportunity_cover_and_technologies.php` كان خارج التتبع أثناء 7.7. عبارة عدم تنفيذه محليًا في سجل 7.7 أدناه غير دقيقة. أثبت فحص قراءة فقط وجود سجل واحد في `migrations` بالدفعة 8، ووجود `job_posts.cover_image_path` من نوع varchar و`job_posts.technologies` بتمثيل longtext في MariaDB، وكلاهما يقبل NULL. أُدرج الملف الموجود في الفهرس. اقتصر فحص MySQL على القراءة، ولم يُشغّل ترحيل عليه.

## التحقق الحي والمحاكاة وحدود الاعتماد

- **PASS · Groq حي سابق** وفق نتائج الدوران المعتمدة، نُفّذ طلبان ببيانات اصطناعية للنموذج `openai/gpt-oss-120b`. أعاد توليد أسئلة المقابلة وتوليد وصف الفرصة HTTP 200 و`source=ai` في كل منهما. حُفظ المفتاح البديل في `backend/.env` وأزيل متغير الانتقال. لم يعثر الفحص السابق على المفتاح في الملفات المتتبعة المفحوصة أو ناتج الواجهة أو السجلات المحلية. حُفظت الإعدادات والحصص وبيانات المستخدمين، ولم يتكرر الاتصال الحي في هذه الجولة.
- **PASS · محاكاة** استخدمت اختبارات PHP استجابات معزولة للخدمات الخارجية، واستخدم Chrome عقود API اصطناعية. اقتصر Stripe على الاختبارات، دون دفع فعلي أو إرسال إشعارات حقيقية.
- **NOT VERIFIED** إلغاء المفتاح القديم لدى Groq، ودخول Google بحساب حقيقي، وتسليم OTP، والدفع والعودة على Stripe الخارجي، واختبارات الضغط والتزامن وتحديث قواعد بيانات قائمة، وربط المتصفح بخادم حي لكل الرحلات. يظل الاعتماد العام مشروطًا بالتحقق المرحلي من هذه الجوانب حسب نطاق النشر.
- **PASS** موافقتا تطبيق REL-02 وتجهيز القائمة محليًا موثّقتان في المحادثة. اكتمل نطاق الإصلاحات الستة. لا موافقات معلقة لهذه الدفعة.

## قائمة التسليم المعتمدة

تشمل القائمة فروقات المصدر المتراكمة من الدفعات السابقة وأعمال 7.7A. احتُفظ بتصميم صفحة الهبوط وتذييل لوحة التحكم. العلامات M تعديل وA إضافة وD حذف. تضم القائمة 100 مسار، منها 87 تعديلًا و12 إضافة وحذف مكوّن البطاقة المتقاعد.

```text
M  AGENTS.md
M  API_CONTRACT.md
M  BUSINESS_RULES.md
A  FINAL_RELEASE_QA_REPORT.md
M  README.md
M  REQUIREMENTS.md
M  backend/app/Http/Controllers/Api/AdminController.php
M  backend/app/Http/Controllers/Api/AuthController.php
M  backend/app/Http/Controllers/Api/CourseReviewController.php
M  backend/app/Http/Controllers/Api/JobController.php
M  backend/app/Http/Requests/JobPostRequest.php
M  backend/app/Http/Resources/ApplicationResource.php
M  backend/app/Http/Resources/JobPostResource.php
M  backend/app/Models/Application.php
M  backend/app/Models/JobPost.php
M  backend/app/Services/AdminService.php
M  backend/app/Services/ApplicationProcessor.php
M  backend/app/Services/CandidateService.php
M  backend/app/Services/CompanyAnalyticsService.php
M  backend/app/Services/CompanyService.php
M  backend/app/Services/CoursePaymentService.php
A  backend/app/Services/GoogleOAuthExchange.php
M  backend/app/Services/JobService.php
M  backend/app/Services/OpportunityService.php
A  backend/database/migrations/2026_12_29_000001_add_opportunity_cover_and_technologies.php
M  backend/routes/api.php
M  backend/tests/Feature/CompanyAnalyticsTest.php
M  backend/tests/Feature/CoreBusinessApiTest.php
M  backend/tests/Feature/CoursePaymentTest.php
M  backend/tests/Feature/CourseReviewTest.php
M  backend/tests/Feature/FreemiumPaymentTest.php
M  backend/tests/Feature/GoogleOAuthTest.php
M  backend/tests/Feature/NotificationsCenterTest.php
M  backend/tests/Feature/PhaseTwoAcademicApiTest.php
A  frontend/qa/release-7-7a.mjs
M  frontend/src/App.jsx
M  frontend/src/components/AcademicMatchBadge.jsx
A  frontend/src/components/BillingPanel.jsx
M  frontend/src/components/Button.jsx
M  frontend/src/components/CompanyApplicationStatusModal.jsx
M  frontend/src/components/CompanyLogoField.jsx
M  frontend/src/components/CompanyProfileView.jsx
M  frontend/src/components/CourseCheckoutButton.jsx
M  frontend/src/components/CourseRating.jsx
M  frontend/src/components/CourseReviews.jsx
A  frontend/src/components/DashboardFooter.jsx
M  frontend/src/components/FeaturedCreditPack.jsx
M  frontend/src/components/GoogleAuthLink.jsx
M  frontend/src/components/InsightBars.jsx
M  frontend/src/components/InteractiveStudyPlan.jsx
M  frontend/src/components/InterviewPrepPanel.jsx
D  frontend/src/components/JobCard.jsx
M  frontend/src/components/LanguageSwitcher.jsx
M  frontend/src/components/ModalShell.jsx
M  frontend/src/components/NotificationBell.jsx
M  frontend/src/components/OpportunityCardInfo.jsx
A  frontend/src/components/OpportunityFields.jsx
A  frontend/src/components/OpportunityMedia.jsx
M  frontend/src/components/PaginationBar.jsx
M  frontend/src/components/SeekerProfileView.jsx
M  frontend/src/components/UpgradeModal.jsx
M  frontend/src/context/AuthContext.jsx
M  frontend/src/context/ToastContext.jsx
M  frontend/src/i18n.js
M  frontend/src/layouts/DashboardLayout.jsx
M  frontend/src/locales/ar.json
M  frontend/src/locales/en.json
M  frontend/src/pages/AdminAccountsManagement.jsx
M  frontend/src/pages/AdminJobDetailsPage.jsx
M  frontend/src/pages/AdminJobsPage.jsx
M  frontend/src/pages/AdminOverviewPage.jsx
M  frontend/src/pages/AdminPaymentsPage.jsx
M  frontend/src/pages/AuthCallbackPage.jsx
M  frontend/src/pages/CompanyAnalyticsPage.jsx
M  frontend/src/pages/CompanyApplicantDetailsPage.jsx
M  frontend/src/pages/CompanyApplicantsPage.jsx
M  frontend/src/pages/CompanyInfoPage.jsx
M  frontend/src/pages/CompanyJobsPage.jsx
M  frontend/src/pages/CompanyOnboardingPage.jsx
M  frontend/src/pages/CompanyOverviewPage.jsx
M  frontend/src/pages/CompanyProfilePage.jsx
M  frontend/src/pages/EmailOtpPage.jsx
M  frontend/src/pages/LandingPage.jsx
M  frontend/src/pages/LoginPage.jsx
M  frontend/src/pages/NotificationsPage.jsx
M  frontend/src/pages/OpportunityApplyButton.jsx
M  frontend/src/pages/OpportunityDetailsPage.jsx
M  frontend/src/pages/RegisterPage.jsx
M  frontend/src/pages/SeekerApplicationsPage.jsx
M  frontend/src/pages/SeekerJobsPage.jsx
M  frontend/src/pages/SeekerOnboardingPage.jsx
M  frontend/src/pages/SeekerOverviewPage.jsx
M  frontend/src/pages/SeekerSavedOpportunitiesPage.jsx
M  frontend/src/styles.css
A  frontend/src/utils/displayFormat.js
A  frontend/src/utils/displayFormat.test.js
A  frontend/src/utils/opportunityForm.js
A  frontend/src/utils/opportunityForm.test.js
M  frontend/src/utils/profileOptions.js
M  frontend/vite.config.js
```

**الملفات الأساسية المتتبعة التي ترافق القائمة** تشمل `backend/composer.json` و`backend/composer.lock` و`frontend/package.json` و`frontend/package-lock.json` وقالبَي `backend/.env.example` و`frontend/.env.example`، و`backend/database/data/hu_it_study_plans.json`. تعتمد الواجهة على `frontend/src/assets/laptop-learning-workspace.jpg` و`frontend/src/assets/students-tech-workshop-mobile.jpg` و`frontend/src/assets/students-tech-workshop-wide.jpg`. بقيت ملفات القفل مطابقة للمرجع.

**خارج التسليم** بقي `FINAL_FUNCTIONAL_QA_REPORT.md` و`FINAL_VISUAL_QA_REPORT.md` و100 ملف QA داخل `artifacts/` خارج الفهرس. يستبعد تصدير المصدر أيضًا الـ149 ملفًا المتتبعة تاريخيًا ضمن `artifacts/` ومجلدات `.codex-attachments/` و`audit/` و`design-refs/` و`figma-export/` و`presentation/`، وتقارير الإدارة والشركات القديمة والمستندات التاريخية، و`backend/careerhub-xampp.conf` و`backend/local-httpd.conf`. تُستبعد ملفات البيئة الفعلية والمفاتيح والرفع الشخصي والسجلات ونسخ البيانات والحزم المحلية وملفات البناء وذاكرة التشغيل المولّدة. لا يُستخدم أرشيف المستودع كاملًا كحزمة نشر.

## سجل المراجعة السابقة 7.7

<details>
<summary>نتائج ما قبل الإصلاح ومصفوفة التغطية الأصلية لأغراض التتبع فقط</summary>

الأحكام والأعداد ومسارات الأسطر التالية تخص الفحص السابق. تعتمد حالة الإصدار الحالية على جدول 7.7A أعلى التقرير. يحل فحص قاعدة البيانات أعلاه محل استنتاج حالة الترحيل القديم.

## أساس المراجعة وأولويات القرار

قرأت [AGENTS.md](AGENTS.md) و[BUSINESS_RULES.md](BUSINESS_RULES.md) و[REQUIREMENTS.md](REQUIREMENTS.md) و[API_CONTRACT.md](API_CONTRACT.md) و[UI_UX_RULES.md](UI_UX_RULES.md) و[FINAL_FUNCTIONAL_QA_REPORT.md](FINAL_FUNCTIONAL_QA_REPORT.md) و[FINAL_VISUAL_QA_REPORT.md](FINAL_VISUAL_QA_REPORT.md). اعتمدت المتطلبات الحالية وعقد المسارات النشطة، وتعاملت مع أقسام المخطط القديم ودفعات QA السابقة كسجل تاريخي. أرقام التشغيل أدناه من الجولة الحالية.

1. **تفعيل الطالب** عبر الدخول الموحّد والتحقق والتصفّح المجاني والملف والخطة الجامعية الاختيارية.
2. **الاحتفاظ والثقة** عبر المطابقة والحفظ والتقديم وسلامة التسجيل والمراجعات وخصوصية الحسابات ودقة تحليلات المزوّدين.
3. **التحويل المدفوع** عبر رسوم الدورات وبطاقة المقابلات وأرصدة التمييز. فصلت القيود المحاسبية عن تحصيل الأموال وتسوية مستحقات المزوّدين.

## نتائج التنفيذ

| الفحص | النتيجة والدليل |
|---|---|
| Laravel وPHPUnit | **125/125** و**1,865** تحققًا، 9.636 ثانية، 68 MB، PHP 8.2.12 وPHPUnit 11.5.58. عبر `backend/phpunit.xml` و`backend/tests/Feature/` من داخل `backend/`. |
| React وNode | **23/23** في 10 ملفات، بلا فشل أو تخطٍّ أو إلغاء، عبر `node --test --test-reporter=spec` داخل `frontend/`. تشمل الاختبارات تنسيق اللغتين والصور والخطط والحقول وعدّ الطلبات. |
| إنتاج Vite | نجح `npm run build` من `frontend/` باستخدام Vite 6.4.6، 2,199 وحدة، 3.52 ث. **لا تحذير لحجم الحزمة أو تحذير بناء آخر**. حدّ التنبيه الافتراضي 500 kB. |
| فحص الشيفرة | نجح `git diff --check` و`git diff --cached --check`. رسائل LF/CRLF تخص Windows. لا تغييرات مرحّلة إلى الفهرس. فُحصت حالة Git والفروقات والملفات غير المتتبعة بمعزل عن مخرجات الاختبارات. |
| متصفح الإنتاج | React المبني في Chrome محلي مع Playwright، اعتراض طلبات API والخدمات الخارجية، وقياسات DOM ونصوص وأحداث دون صور. 26 مسارًا × لغتين × 3 قياسات = **156 عينة**، منها 154 ضمن عرض الصفحة واثنتان تجاوزتاه. |
| الأخطاء | في المصفوفة النهائية لم تُرصد استثناءات JavaScript أو تحذيرات أو أخطاء console أو فشل ملفات التطبيق. في فحص منفصل ظهر خطآن متوقعان من HTTP 503 المتعمّد، واحد لكل لغة، وعمل زر الإعادة. تمت مراجعة أخطاء تجهيز بيانات المحاكاة وتصحيحها في المشغّل خارج التطبيق قبل احتساب النتائج. |

### ضوابط العزل وإمكانية تكرار النتائج

- شُغّل PHPUnit مباشرة بعد فرض `APP_ENV=testing` و`DB_CONNECTION=sqlite` و`DB_DATABASE=:memory:` وعزل إعداد الاتصال المخزّن. استُخدم أسلوب المشغّل المؤقت الوارد في تقرير 7.1. جرى استبدال تهيئة `RefreshDatabase::migrateDatabases` في ذاكرة عملية PHP وحدها بتهيئة Laravel العادية لقاعدة اختبار فارغة بعد فحص نوع الاتصال واسمه. بقيت المعاملات والاختبارات الأصلية كما هي. نفّذت مجموعات المراجعات والمحفوظات والتحليلات تهيئة SQLite الداخلية المحروسة. **لم يُشغّل migrate:fresh**. تكرار الجولة يحتاج إلى هذا العزل، فالتشغيل الافتراضي للسمة يستدعي الأمر المحظور.
- بقيت MySQL خارج الجولة. استخدمت اختبارات الخادم مخازن مؤقتة وصورًا تجريبية وبريدًا في الذاكرة ومحاكيات الشبكة أو البديل المحلي. لم يُرسل إشعار خارجي أو بريد فعلي، ولم تُنفّذ دفعة أو عملية تسوية.
- اختبارات PHP أرسلت طلبات إلى تطبيق Laravel داخل عملية الاختبار. اختبارات Chrome استعملت عقودًا محاكية مستقلة عن PHP، مع منع الخروج إلى الخدمات الخارجية. نجح كل مستوى ضمن حدوده. ربط Chrome بخادم Laravel حقيقي لجميع الرحلات **INCOMPLETE**. لم تُحفظ ملفات مشغّل دائمة.

### أحجام JavaScript

الوحدة kB عشرية. gzip محسوب لكل ملف على حدة. يضمّ مدخل التطبيق التبعيات المحمّلة معه، وتضاف تبعيات المسار عند زيارته.

| الناتج | مصغّر | gzip |
|---|---:|---:|
| الملف الرئيسي index | 303.66 | 100.31 |
| translations | 184.93 | 51.21 |
| animation-motion | 104.86 | 38.01 |
| مجموع المدخل الأولي | 593.45 | 189.53 |
| animation-gsap | 115.42 | 45.63 |
| LandingPage وحده | 24.28 | 6.20 |
| OpportunityDetailsPage وحده | 44.23 | 12.75 |
| BillingPanel عند الطلب | 12.40 | 4.13 |
| مجموع 107 ملفات JS | 1,265.90 | 420.81 |

يتوافق حجم الملف الرئيسي مع 7.6B. أكبر ملف أدنى من الحد بـ196.34 kB. حُفظ تقسيم المسارات في `frontend/src/App.jsx`، وتُحمّل الترجمتان معًا في `frontend/vite.config.js` لضمان التبديل الفوري والرجوع للإنجليزية. إجمالي المدخل يتجاوز 500 kB موزّعًا على ثلاثة ملفات. التحذير يقيس الملف المنفرد. لم يُقَس زمن ظهور المحتوى على شبكة الجامعة أو الأجهزة الحقيقية.

## العيوب المؤكدة وأولوياتها

**P0** توقف شامل أو خسارة مؤكدة للبيانات أو المال. **P1** خطر كبير على الإصدار أو الخصوصية أو مسار أساسي. **P2** خلل مؤثر مع بقاء المسار متاحًا. **P3** خلل محدود في العرض أو التوثيق. لم يثبت عيب P0 في نطاق الجولة.

### REL-01 · P1 · نسخة التسليم غير مكتملة في Git

في حالة Git قبل التقرير، توجد 81 حالة تعديل وحذف واحد و111 ملفًا غير متتبع. يضم مجلد العمل ملفات يستوردها التطبيق ولم تُضم إلى Git. مثالان مباشران هما استيراد `BillingPanel` من `frontend/src/components/UpgradeModal.jsx` واستيراد `DashboardFooter` من `frontend/src/layouts/DashboardLayout.jsx`. كما تعتمد الأغلفة والتقنيات على ملف ترحيل غير متتبع. نجاح البناء المحلي يتضمن هذه الملفات. لا يمكن اعتماد نسخة مبنية من الملفات المتتبعة وحدها على أنها مطابقة لهذه الجولة.

**شرط الإغلاق** مراجعة قائمة التسليم أدناه، تضمين ملفات المصدر اللازمة بعد موافقة المالك ثم إعادة البناء والاختبارات من نسخة نظيفة للمرشح النهائي. أي تشغيل لترحيل على قاعدة قائمة يحتاج إلى موافقة مستقلة.

### REL-02 · P1 · رمز جلسة Google في رابط العودة

يعيد `backend/app/Http/Controllers/Api/AuthController.php:205` وموضع إعادة التوجيه عند السطر 220 رمز جلسة قابلًا للاستخدام ضمن استعلام عنوان المتصفح. تقرؤه `frontend/src/pages/AuthCallbackPage.jsx:19` ثم تنظّف العنوان عند السطر 20. يطابق هذا `API_CONTRACT.md:184`، ويظل الرابط الأول قابلًا للتسجيل في طبقات استقبال الطلب قبل تنفيذ React. الملاحظة مؤكدة من المصدر واختبار التحويل المحاكى في `backend/tests/Feature/GoogleOAuthTest.php`. لم يُثبت تسرّب فعلي.

**شرط الإغلاق قبل فتح الدخول العام** اعتماد تبادل قصير العمر يُستخدم مرة واحدة، أو تعطيل دخول Google في العرض الخارجي إلى أن يُعالج. يتطلب الإصلاح تنسيق الخادم وصفحة العودة والعقد واختبار فشل إعادة الاستخدام وانتهاء الصلاحية. تُراجع سياسة تنقيح سجلات الاستضافة دون استخراج بيانات حسابات حقيقية.

### REL-03 · P2 · تمرير أفقي في المحفوظات الفارغة

طالب موثّق مع `items=[]` و`saved_count=0` وصفحة واحدة، ثم فتح `/seeker/saved-opportunities` عند عرض 375px. وصل عرض المستند إلى **381px بالعربية و444px بالإنجليزية**. وصل الطرف الأيسر لزر الاستكشاف إلى ‎−6px بالعربية والطرف الأيمن إلى 444px بالإنجليزية. تكرّر عند 360px بفارق 21 و84px، وعند 390px بقي تجاوز الإنجليزية 54px. عند 480 و768 و1440 لم يتجاوز المستند العرض. عمل الرابط إلى `/seeker/explore` في اللغتين.

المصدر `frontend/src/pages/SeekerSavedOpportunitiesPage.jsx:117` و`frontend/src/styles.css:112,140`. تجمع حالة الفراغ الأيقونة والعنوان والوصف والزر في صف واحد مع منع التفاف الزر. يُقترح ترتيب محتويات الحالة عموديًا في المقاسات الصغيرة وإعادة قياس حالتي الفراغ والبحث الخالي باللغتين. يقتصر الأثر المقترح على هذا الموضع لتجنب تغيير الصفحات المشتركة.

### REL-04 · P2 · مؤشرات تدريب في لوحة مزوّد دورات

في `/company/dashboard` وبملف `course_provider` ظهرت حصة إيراد الدورات 20% وبطاقتا «نسبة الطلبات في القائمة المختصرة حاليًا» و«المقابلات المجدولة» معًا، بالعربية والإنجليزية. يعرض `frontend/src/pages/CompanyOverviewPage.jsx:98` وموضعه التالي هذين المؤشرين للجميع. أكد الاختبار وجود العناوين في نموذج مزوّد دورات. لا يثبت ذلك خطأً في حسابات الدفعات. تفصل صفحة التحليلات بين النوعين، وتمنع اختبارات الخادم قرارات التدريب على تسجيلات الدورة.

**المقترح** قصر مؤشرات التوظيف على التدريب، ومراجعة عرض عدد التسجيلات المؤكدة والتقييمات لدى مزوّد الدورات بناءً على تعريف `backend/app/Services/CompanyAnalyticsService.php::summary`. يلزم التأكد من توافق الفترة الزمنية قبل إعادة استخدام الأرقام. هذه الملاحظة من التقرير البصري السابق وما زالت قابلة للتكرار.

### REL-05 · P2 · دعوة شراء أثناء الجلسة المجانية المفتوحة

حُوكيت حالة استخدام مجاني متبقٍ، ثم استجابة توليد ناجحة بستة أسئلة و`free_uses_remaining=0` و`access_active=false`. أظهر حوار `/seeker/opportunities/1` زر عرض الخطة والدفع قبل السؤال الأول باللغتين. عند 375px بلغ ارتفاع المحتوى 851px عربي و901px إنجليزي مقابل 808px متاحة. ظل العداد معزولًا وواضحًا والكتابة متاحة. أعاد `backend/tests/Feature/PhaseTwoAcademicApiTest.php` تأكيد استهلاك المجانية وإعادة فتح الأسئلة المخزنة.

في `frontend/src/components/InterviewPrepPanel.jsx:118` يعتمد عرض الخطة على الرصيد والوصول قبل فحص وجود الأسئلة. يُقترح إخفاء العرض أثناء جلسة مفتوحة، وإبقاؤه عند طلب جلسة جديدة مدفوعة. يجب إعادة فحص إعادة الفتح والتقييم ووصول البطاقة السارية. لم يُرصد خصم مالي غير مطلوب.

### REL-06 · P3 · مراجع قديمة قد تربك التسليم

تشير قائمة إعادة الاستخدام في `AGENTS.md` إلى `frontend/src/components/JobCard.jsx` المحذوف في شجرة العمل. تستخدم القوائم الآن `frontend/src/components/OpportunityCardInfo.jsx`. تنص نهاية `BUSINESS_RULES.md` على أن المرحلة الثانية ستنفذ التوصيات لاحقًا مع أن `backend/app/Http/Controllers/Api/AcademicProfileController.php::recommendations` والمسارات واختبارات المرحلة الثانية موجودة. يُقترح تحديث الجرد ووضع علامة تاريخية صريحة على وصف المرحلة. لا يُعاد إدخال وظائف السيرة الذاتية أو المسارات المؤرشفة لمعالجة هذا الاختلاف.

## فحص الواجهة باللغتين

استُخدمت نسخة الإنتاج محليًا مع محاكاة بيانات الأدوار. الفحص نصّي وهندسي. تعني العينة عرض الصفحة مباشرة، وقراءة اللغة والاتجاه والعنوان وعرض المستند، ووجود التذييل حيث يلزم. لم تشمل تعبئة جميع الحقول أو الضغط على جميع الأزرار في كل مقاس.

| العرض × الارتفاع | عينات عربي / إنجليزي | تجاوز عرض المستند | ملاحظة |
|---|---:|---:|---|
| 375 × 900 | 26 / 26 | 2 | المحفوظات الفارغة في اللغتين. جدول الدفع بعرض 720px داخل حاوية 291px ذات تمرير داخلي. |
| 768 × 900 | 26 / 26 | 0 | فتح القائمة الجانبية عند 768 و375، عرضها 240px على اليمين بالعربية واليسار بالإنجليزية. |
| 1440 × 900 | 26 / 26 | 0 | تطابق موضع الشريط الجانبي مع حافة بداية التخطيط حسب اللغة في 38 عينة محمية. رُصدت عناوين الصفحات وتذييلات الأدوار. |

**المسارات في المصفوفة** وفق `frontend/src/App.jsx::ApplicationRoutes`

- عامة (7) — `/`، `/login`، `/register`، `/opportunities`، `/opportunities/1`، `/opportunities/2`، `/companies/1`.
- الطالب (8) — `/seeker/dashboard`، `/seeker/profile`، `/seeker/onboarding`، `/seeker/courses`، `/seeker/trainings`، `/seeker/saved-opportunities`، `/seeker/applications`، `/seeker/opportunities/1`.
- المزوّد (6) — `/company/dashboard`، `/company/analytics`، `/company/profile`، `/company/onboarding`، `/company/jobs`، `/company/applicants`.
- الإدارة (5) — `/admin/overview`، `/admin/users`، `/admin/jobs`، `/admin/payments`، `/admin/companies`. اختُبرت صفحة الاستكشاف والحالات الأخرى منفصلة عن هذا العدد.

**تفاصيل الاختبار**

- تبدّل `html.lang` و`dir` فعليًا بين ar/rtl وen/ltr. أظهر `frontend/src/pages/AdminPaymentsPage.jsx` مبلغًا تجريبيًا قدره ⁦١٬٢٣٤٬٥٦٧٫٨٧٥ JOD⁩ و⁦1,234,567.875 JOD⁩. عُرضت نسبة ⁦٢٠%⁩ و⁦20%⁩ لدى المزوّد. ظهر موعد المقابلة في `frontend/src/pages/SeekerApplicationsPage.jsx` بتاريخ ٢٨/١٢/٢٠٢٦ والساعة ١:٠٠ م وDec 28, 2026, 1:00 PM في بيئة المتصفح.
- راجعت 918 مفتاحًا ثابتًا مميزًا باستدعاءات الترجمة المباشرة في `frontend/src`. للمفتاحين `academic.completedCount` و`seeker.applications.resultCount` صيغ جمع عربية. لم أجد مفتاحًا ظاهرًا دون ترجمة في عينة المصفوفة. المفاتيح الديناميكية والنصوص التي تأتي من المستخدم لا يغطيها المسح بالكامل.
- تأكدت من ظهور تذييل الهبوط وتذييل لوحات الأدوار، وفتحت رابط الفرص في كليهما باللغتين. راجعت بطاقات وفرصًا بعنوان طويل مختلط، وبـ C++ و.NET واسم تقنية بطول 50 حرفًا وتفاصيل اختيارية ناقصة. عند غياب الغلاف أو تعذر فك الصورة ظهر بديل CareerHub بنسبة 1.78:1. لم تُفحص جميع الصور الفعلية.
- على `/opportunities` أُجّل الرد ثانية واحدة، ثم عُرضت البيانات. ظهرت حالة عدم وجود نتائج باللغتين. بعد رد 503 ظهرت رسالة مترجمة ونجحت إعادة المحاولة. ظهرت حالة النجاح أيضًا بعد التسجيل بدورة مجانية. لم يُثبت اكتمال هذه الحالات لكل مكوّن.
- التذييل، واتجاه الصفحة، ومحاذاة القوائم، وعرض الجداول خضعت لقياس DOM. لم تُنفَّذ مقارنة بكسلية مع التصميم المعتمد أو اختبارات قارئ شاشة أو أجهزة حقيقية أو Safari وFirefox. لم أعدّل صفحة الهبوط أو أي تصميم.

## مراجعة الجوانب الهندسية والوثائق

- **التطابق المالي** — تتفق القواعد والعقد النشط واختبارات الحساب على 5 JOD لمقابلات 30 يومًا بتجديد يدوي و705 سنتات، و10 JOD لخمسة أرصدة تمييز و1,410 سنتات. دورة 12.500 JOD تسجّل 2.500 للمنصة و10.000 للمزوّد، وتحصّل 1,763 سنتًا في المحاكاة. بقيت رسوم نشر التدريب وعمولته صفرًا. الاشتراك العام القديم مستقل عن بطاقة المقابلة.
- **التطابق الوظيفي** — تحقّقت من صيغ المسارات الحالية في `backend/routes/api.php` مقابل الأقسام النشطة من `API_CONTRACT.md`، ومنها المسارات الأكاديمية والحفظ والإشعارات ومراجعات الدورات والطلبات. وصف الخطط والجداول القديم في `REQUIREMENTS.md` بعد قسم المتطلبات التاريخية لا يُستخدم لتحديد السعر أو إعادة الميزات المتقاعدة. توثّق `API_CONTRACT.md` طريقة عودة Google الحالية التي تحتاج إلى معالجة REL-02. يلزم تحديث الوثائق معها.
- **الانحدارات السابقة** — نجحت اختبارات `backend/tests/Feature/NotificationsCenterTest.php` و`backend/tests/Feature/PhaseTwoAcademicApiTest.php` المتعلقة بمنع الطلبات على الفرص المخفية، وموافقة العمولة، وقصر السعر المدفوع على JOD، ومسح الجدولة بعد تغيير الحالة. نجحت اختبارات دورة حياة التسجيل في `backend/tests/Feature/CoursePaymentTest.php` و`backend/tests/Feature/CourseReviewTest.php`. أعدت التحقق من اتجاه عدّاد المقابلة وتنسيق الأرقام. بقيت REL-04 وREL-05 من الملاحظات البصرية. لم أعتمد أرقام التقارير السابقة كنتائج حالية.
- **الدفع قبل التشغيل** — `backend/app/Services/CoursePaymentService.php::reservePayment` يشترط إعداد Stripe الاختباري للدورات. يتطلب إطلاق تحصيل خارجي حسم البيئة المدعومة. يشغّل `backend/app/Http/Controllers/Api/PaymentController.php::webhook` خدمتي الدورات والتمييز قبل خدمة الخطط. تتحقق الخدمتان من التوقيع عبر Stripe، بينما حارس غياب سر التوقيع الصريح موجود في `backend/app/Services/PaymentService.php::verifyAndProcessWebhook`. يُوصى باختبار رفض الطلب عند نقص الإعداد قبل توزيع الحدث. أثر غياب السر على النشر الفعلي **INCOMPLETE**. لم يثبت قبول دفعة غير صالحة.
- **فصل الأدوار** — عادت زيارة المشرف بلا جلسة إلى تسجيل الدخول، وأعيد حساب الطالب الموجّه لمسار مدفوعات الإدارة إلى لوحته. تغطي اختبارات الخادم حماية الأدوار والملكية. نقاط إعادة التحقق من الوثائق والصور والتزامن تحتاج إلى بيئة مرحلية؛ SQLite لا يثبت سلوك قفل MySQL.

## محتوى التسليم

الحالة السابقة لإضافة التقرير تخص مجلد العمل. يوجد 82 تغيّرًا متتبعًا، منها حذف `frontend/src/components/JobCard.jsx` و81 تعديلًا، و111 ملفًا غير متتبّع. لا ملفات مرحّلة. لا يُنصح بتضمين جميع الملفات دفعة واحدة.

| القرار المقترح | الملفات |
|---|---|
| مراجعة وإدراج مع المصدر الموافق عليه | `backend/database/migrations/2026_12_29_000001_add_opportunity_cover_and_technologies.php` لإضافة حقلي `job_posts.cover_image_path` و`job_posts.technologies`. الملف غير متتبّع، ولم ينفَّذ على MySQL. |
| اعتماديات واجهة غير متتبعة | `frontend/src/components/BillingPanel.jsx`، `frontend/src/components/DashboardFooter.jsx`، `frontend/src/components/OpportunityFields.jsx`، `frontend/src/components/OpportunityMedia.jsx`، `frontend/src/utils/displayFormat.js`، `frontend/src/utils/opportunityForm.js`. راجع حذف JobCard مع استخدام OpportunityCardInfo. |
| تضمين لاختبارات المصدر | `frontend/src/utils/displayFormat.test.js` و`frontend/src/utils/opportunityForm.test.js`. التقارير `FINAL_FUNCTIONAL_QA_REPORT.md` و`FINAL_VISUAL_QA_REPORT.md` و`FINAL_RELEASE_QA_REPORT.md` تصلح لملحق التوثيق بعد المراجعة. |
| خارج حزمة تشغيل التطبيق | 100 ملف غير متتبع تحت `artifacts/batch-7.4b/` و`artifacts/batch-7.4b.1/` و`artifacts/batch-7.4c/` و`artifacts/final-qa/` والأرشيفات التابعة. يوجد أيضًا 149 ملفًا متتبعًا تحت `artifacts/` منها `artifacts/admin-final.zip`. افصل أدلة QA عند الحاجة وراجع روابط التقرير البصري. لم أحذفها. |
| ضبط التغليف | استبعد `backend/.env` و`frontend/.env.development.local` و`backend/vendor/` و`frontend/node_modules/` والسجلات والبيانات المرفوعة وأرشيفات التجارب. تحققت من تجاهل ملفّي البيئة ومجلدي الحزم و`frontend/dist/` في Git. مجلد dist ناتج لبناء الواجهة على خادم العرض. احتفظ بملفات القفل وقوالب الإعداد الخالية من الأسرار في المصدر. |

## حدود الاعتماد والخطوة المقترحة

**العرض الجامعي المحلي ممكن بشروط.** يجب تجميع مرشح تسليم كامل وإعادة بنائه، والتعامل مع عيوب العرض الثلاثة قبل العرض أو توثيق قبولها صراحة. يُفضّل إظهار صفحة تحليلات الدورات الصحيحة عند شرح دور المزوّد. يُشترط حل نقل رمز الدخول أو حصر العرض بحسابات تجريبية محلية مع إيقاف OAuth الخارجي. لم يُطبق أي إصلاح أو قرار تعطيل.

**الإطلاق العام غير معتمد.** يلزم أولًا إغلاق REL-01 وREL-02، ثم التحقق من تهيئة Stripe في بيئة اختبار مصرح بها، والعودة والتوقيع وإعادة الحدث، وتجربة OTP وGoogle وخدمة المقابلات على بيئة مرحلية منفصلة. لم تُختبر رسائل حية أو مدفوعات حقيقية أو سحب حصص الشركات أو إشعارات خارجية أو تزامن MySQL أو ترقية بيانات قائمة أو استعادة النسخ الاحتياطية أو اختبار ضغط أو اختراق. يلزم تصريح مستقل لأي عمليات تتجاوز نطاق QA الحالي.

## قائمة التحقق حسب المتطلبات

تعني «آلي» نجاح حالات محددة في الاختبارات الحالية، و«محاكاة» التفاعل أو القياس في Chrome بردود اصطناعية، و«مصدر» مراجعة الشيفرة. المسارات في كل صف تُقرأ من جذر المستودع. يبيّن **INCOMPLETE** الجزء غير المثبت أو الذي أخفق في معيار القبول.

| المتطلب | التحقق والأثر | موضع التنفيذ والدليل |
|---|---|---|
| الصفحات العامة والتنقل | محاكاة. روابط الهبوط والفرص والتفاصيل والجهة والدخول والتسجيل والحماية والتحويل. **INCOMPLETE** كل رابط خارجي. | `frontend/src/App.jsx::ApplicationRoutes`، `frontend/src/pages/LandingPage.jsx`، `frontend/src/components/ProtectedRoute.jsx`، `frontend/src/pages/CompanyInfoPage.jsx`. |
| التسجيل والتحقق والدخول والخروج | آلي. أدوار الدخول الثلاثة، التفرد وقوة كلمة المرور والتحقق وتصحيح البريد وإبطال الجلسة. محاكاة. 4 حقول غير صالحة عند الإرسال الفارغ، ثم توجيه تسجيل الطالب والشركة للإعداد، ودخول الطالب وخروجه. **INCOMPLETE** OAuth وSMTP الحيّان. | `backend/tests/Feature/UnifiedAuthenticationTest.php`، `backend/tests/Feature/EmailOtpTest.php`، `backend/tests/Feature/GoogleOAuthTest.php`، `frontend/src/pages/RegisterPage.jsx`، `frontend/src/pages/LoginPage.jsx`، `frontend/src/context/AuthContext.jsx::logout`. |
| إعداد الحسابات | محاكاة فتح المسارين ومراجعة حفظ بيانات الطالب والاتفاق والوثائق والخطوات الخمس. **INCOMPLETE** إكمال جميع الخطوات تفاعليًا ورفع الوثائق من جهاز حقيقي. | `frontend/src/pages/SeekerOnboardingPage.jsx` و`frontend/src/pages/CompanyOnboardingPage.jsx`، `PUT /api/seeker/profile`، `PUT /api/company/profile`، `POST /api/company/verify-request`. |
| ملف الطالب والخطة الجامعية | آلي. تحديث الملف والصورة، الخطط الست والمتطلبات والساعات والتوصيات. محاكاة فتح الملف والخطة. **INCOMPLETE** تحرير خطة كاملة وحفظها من المتصفح. | `frontend/src/components/SeekerProfileView.jsx`، `frontend/src/components/InteractiveStudyPlan.jsx`، `backend/app/Http/Controllers/Api/AcademicProfileController.php::update, recommendations`، `backend/tests/Feature/SeekerProfileImageTest.php`، `frontend/src/utils/studyPlanYears.test.js`. |
| البحث والتصفية والتفاصيل | آلي. الأهلية، المسار والجهة والتصفية قبل الترقيم. محاكاة استعراض ونقر التفاصيل وطلب search=react من الصفحة الأولى. | `frontend/src/pages/SeekerJobsPage.jsx` و`frontend/src/pages/OpportunityDetailsPage.jsx`، `backend/app/Services/OpportunityService.php::matching`، `backend/tests/Feature/PhaseTwoAcademicApiTest.php`. |
| الأغلفة والتقنيات | آلي. الحدود والتفرد وحقوق الاستبدال والحفاظ على الملفات القديمة. محاكاة عرض بديل لغطاء غائب وتالف ووسوم مختلطة حتى 50 حرفًا. | `backend/app/Http/Requests/JobPostRequest.php`، `backend/app/Services/JobService.php::syncPost`، `frontend/src/components/OpportunityMedia.jsx::OpportunityCover, TechnologyChips`، `frontend/src/utils/opportunityForm.test.js`. |
| التوافق الأكاديمي | آلي. 50 للمسار و40 نسبيًا للمساقات و10 للتخصص وحالات عدم التوفر. اختلاف التخصص لا يمنع التقديم. محاكاة عرض 90 وأسماء المواد. | `backend/app/Http/Controllers/Api/AcademicProfileController.php::matches`، `backend/tests/Feature/PhaseTwoAcademicApiTest.php::test_academic_matches_use_explicit_courses_and_current_student_profile`، `frontend/src/components/AcademicMatchBadge.jsx`، `frontend/src/pages/OpportunityDetailsPage.jsx::AcademicDetails`. |
| الحفظ وطلبات التدريب | آلي. الملكية والتكرار وحجب غير المتاح وآثار الطلب. محاكاة PUT ثم DELETE وسجل الطلبات. **INCOMPLETE** العرض الفارغ REL-03. | `backend/tests/Feature/SavedOpportunitiesTest.php`، `backend/tests/Feature/CoreBusinessApiTest.php`، `backend/app/Services/ApplicationProcessor.php::apply`، `frontend/src/utils/useSavedOpportunities.js::toggle`، `frontend/src/pages/SeekerSavedOpportunitiesPage.jsx`. |
| التحضير والمواعيد والتنبيهات | آلي. ستة أسئلة مع البديل المحلي والتقييم والحصة والإعادة وفصل صلاحية البطاقة. جدولة التدريب وتغيير الموعد وإزالته وخصوصية الملاحظات والإشعارات. محاكاة فتح سؤال وتاريخ موعد. **INCOMPLETE** REL-05، تجربة Groq حيّة وجلسة متصفح حتى التقييم. | `backend/app/Services/InterviewPrepService.php::generate`، `backend/app/Services/InterviewAccessService.php`، `backend/app/Services/JobService.php::updateApplicationStatus`، `backend/tests/Feature/NotificationsCenterTest.php`، `frontend/src/components/CompanyApplicationStatusModal.jsx`، `frontend/src/components/InterviewPrepPanel.jsx`، `frontend/src/pages/SeekerApplicationsPage.jsx`. |
| التسجيل المجاني والمدفوع | آلي. التسجيل المؤكد والإغلاق وحماية السعر وتثبيت الحصة وعدم مضاعفة التأكيد. محاكاة التسجيل المجاني والتحويل إلى صفحة دفع معترضة محليًا. **INCOMPLETE** التحصيل الحقيقي. | `frontend/src/pages/OpportunityApplyButton.jsx`، `frontend/src/components/CourseCheckoutButton.jsx`، `backend/app/Models/Application.php::scopeConfirmedCourseEnrollment`، `backend/app/Services/CoursePaymentService.php::reservePayment, sessionMatches, markPaid`، `backend/tests/Feature/CoursePaymentTest.php`. |
| المراجعات | آلي. حد تقييم واحد، الإخفاء وحق إظهار الهوية والصورة والأهلية والتوزيع والإشعار. **INCOMPLETE** تحرير وحذف ومراجعة إدارية تفاعلية كاملة. | `frontend/src/components/CourseReviews.jsx`، `backend/app/Http/Controllers/Api/CourseReviewController.php::store, update, destroy, avatar`، `backend/tests/Feature/CourseReviewTest.php`. |
| إدارة التدريب والدورات | آلي. التوثيق والموافقة والتحقق من السعر والتعديل وحماية التاريخ والخصوصية. محاكاة صفحات الإدارة والملف. **INCOMPLETE** رفع ونشر فعلي من واجهة المزوّد. | `frontend/src/pages/CompanyJobsPage.jsx`، `frontend/src/components/OpportunityFields.jsx`، `frontend/src/components/CompanyProfileView.jsx`، `backend/app/Services/JobService.php::validateCourse, protectCourseHistory`، `backend/tests/Feature/CompanyProfileUploadsTest.php`، `backend/tests/Feature/PhaseTwoAcademicApiTest.php`. |
| المتقدمون وتحليلات النوعين | آلي. ملكية الملف والفترات والحالات وعدّ المسجلين والتقييمات المؤهلة ورفض قرارات التدريب للدورات. **INCOMPLETE** REL-04 وجدولة من واجهة المزوّد إلى حساب الطالب في بيئة متكاملة. | `frontend/src/pages/CompanyApplicantsPage.jsx`، `frontend/src/pages/CompanyAnalyticsPage.jsx::AnalyticsResults`، `frontend/src/pages/CompanyOverviewPage.jsx`، `backend/app/Services/CompanyAnalyticsService.php::summary`، `backend/tests/Feature/CompanyAnalyticsTest.php`، `backend/tests/Feature/CompanyApplicantDetailsTest.php`. |
| الإدارة | آلي. التوثيق والصلاحيات والمستخدمون والإعلانات والصيانة والتقارير. محاكاة بطاقات الإدارة والجداول. **INCOMPLETE** جميع عمليات الكتابة عبر Chrome. | `frontend/src/pages/AdminOverviewPage.jsx`، `frontend/src/pages/AdminAccountsManagement.jsx`، `frontend/src/pages/AdminJobsPage.jsx`، `backend/tests/Feature/AdminCrudTest.php`، `backend/tests/Feature/AdminFinalizationTest.php`. |
| العمولات وسجل الدفع | آلي ومحاكاة Stripe. 20/80 وسجل الدفع والمبالغ والعملات والتكرار والبطاقة وخمس نقاط التمييز. **INCOMPLETE** التسوية الفعلية والربط الخارجي. | `backend/app/Services/CoursePaymentService.php::totals`، `backend/app/Services/PaymentService.php::platformRevenue, paidTotalsByCurrency`، `backend/tests/Feature/FreemiumPaymentTest.php`، `backend/tests/Feature/FeaturedPromotionTest.php`، `frontend/src/pages/AdminPaymentsPage.jsx`. |
| العربية والإنجليزية والاستجابة والتذييلات | قياسات اللغتين والأدوار عند 375 و768 و1440، العداد والتاريخ والعملات والنسب والملفات والجداول والبطاقات. **INCOMPLETE** استجابة المحفوظات وإثبات المطابقة البصرية الشاملة. | `frontend/src/i18n.js::applyDocumentLanguage`، `frontend/src/utils/displayFormat.js`، `frontend/src/layouts/DashboardLayout.jsx`، `frontend/src/components/Footer.jsx`، `frontend/src/components/DashboardFooter.jsx`، `frontend/src/pages/AdminPaymentsPage.jsx`. |
| حالات الواجهة | محاكاة التحميل والفراغ والفشل وإعادة المحاولة والنجاح والنص الطويل والصورة المفقودة. **INCOMPLETE** جميع الحالات في كل مسار. | `frontend/src/pages/SeekerJobsPage.jsx`، `frontend/src/components/OpportunityCardInfo.jsx`، `frontend/src/components/OpportunityMedia.jsx`، `frontend/src/pages/OpportunityDetailsPage.jsx`. |
| الاختبارات والبناء وتحذيرات المتصفح وGit | اكتمل التشغيل المحلي وفحص البناء والحجم والفروقات. **INCOMPLETE** إعادة الإنتاج من مرشح Git نظيف بسبب REL-01. | `backend/phpunit.xml`، `frontend/src/utils/*.test.js`، `frontend/package.json` script build، `frontend/vite.config.js::manualChunks`، `frontend/dist/assets/*.js`. |
| التوثيق وضوابط التسليم | روجعت الوثائق السبع وحدود التشغيل وفروق التقارير السابقة. **INCOMPLETE** اعتماد الإصدار بسبب REL-01 وREL-02. التوصيات تنتظر قرار المالك. | `AGENTS.md`، `BUSINESS_RULES.md`، `REQUIREMENTS.md`، `API_CONTRACT.md`، `UI_UX_RULES.md`، `FINAL_FUNCTIONAL_QA_REPORT.md`، `FINAL_VISUAL_QA_REPORT.md`، `FINAL_RELEASE_QA_REPORT.md`. |

</details>

## قائمة التحقق النهائية حسب المتطلبات

| البند | النتيجة | ملف التحقق أو نقطة التنفيذ |
|---|---|---|
| REL-01 واكتمال المصدر | PASS | `FINAL_RELEASE_QA_REPORT.md` قائمة التسليم، `backend/database/migrations/2026_12_29_000001_add_opportunity_cover_and_technologies.php::up` و`frontend/vite.config.js` |
| REL-02 وخصوصية العودة | PASS | `backend/routes/api.php`، `backend/app/Services/GoogleOAuthExchange.php::consume`، `backend/tests/Feature/GoogleOAuthTest.php` و`frontend/qa/release-7-7a.mjs::googleReturn` |
| REL-03 والزر على الهاتف | PASS | `frontend/src/pages/SeekerSavedOpportunitiesPage.jsx` و`frontend/qa/release-7-7a.mjs::saved` |
| REL-04 ونوع المزوّد | PASS | `frontend/src/pages/CompanyOverviewPage.jsx` و`backend/tests/Feature/CompanyAnalyticsTest.php` و`frontend/qa/release-7-7a.mjs::overview` |
| REL-05 والجلسة المجانية | PASS | `frontend/src/components/InterviewPrepPanel.jsx` و`frontend/qa/release-7-7a.mjs::practice` |
| REL-06 وتوافق الوثائق | PASS | `AGENTS.md` جرد المكوّنات، `BUSINESS_RULES.md` المرحلة الثانية، `API_CONTRACT.md` و`REQUIREMENTS.md` قسم Google OAuth |
| الاختبارات والبناء والفروقات | PASS | `backend/phpunit.xml`، `frontend/package.json`، `frontend/qa/release-7-7a.mjs` وفهرس Git المحلي |
| Groq والبيئة | PASS للتحقق الحي السابق | `backend/.env` محلي ومُستثنى و`FINAL_RELEASE_QA_REPORT.md` قسم التحقق الحي. إلغاء المفتاح السابق **NOT VERIFIED**. |
| النشر العام والتكامل الخارجي | NOT VERIFIED | `backend/config/services.php` و`backend/config/cache.php`. يقتصر الاعتماد على المرشح المحلي. |
