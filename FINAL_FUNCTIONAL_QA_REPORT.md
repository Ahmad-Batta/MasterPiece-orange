# CareerHub — Batch 7.1B | Course enrollment lifecycle

**النتيجة: اكتمل التحقق المحلي من اتساق تسجيل الدورات.** لا يغيّر إغلاق التسجيل أو تعديل سعر دورة مدفوعة التسجيلات المؤكدة أو حصص الدفعات السابقة. تشمل النتائج أدناه الدفعة 7.1B فقط. يحتفظ القسم التالي بنتائج 7.1 السابقة وقيودها.

## نتائج 7.1B

- **التحويل بين المجاني والمدفوع** — قبل وجود تسجيل أو دفعة معلّقة أو مؤكدة، نجح التحويل في الاتجاهين. بعد التسجيل رُفض التحويل في الاتجاهين برمز 422، بما في ذلك التعديل الجزئي والدورة المغلقة. لا ينقل تعديل نوع المزوّد دورات لها سجل إلى مسار التدريب. راجع `backend/app/Services/JobService.php::protectCourseHistory`.
- **تغيير السعر** — احتفظت جلسة مفتوحة بسعر 30 دينارًا بعد رفع السعر إلى 40. حصل طالب آخر على السعر الجديد. وفي اختبار مستقل تأكد دفع 10 دنانير بعد تغيير السعر إلى 12 ثم 15، وبقيت حصة المنصة دينارين وحصة المزوّد 8 دنانير. استمرت أهلية التقييم. راجع `backend/app/Services/CoursePaymentService.php::checkout` و`reservePayment` و`backend/tests/Feature/CoursePaymentTest.php`.
- **الإغلاق والتقييم** — مُنع التسجيل الجديد وبقي للطالب المسجّل حق قراءة أهليته وتقييمه الخاص. لم تعد القائمة العامة متاحة. ظل التقييم المؤهل في تحليلات المزوّد، وعاد للعامة عند إعادة الفتح. راجع `backend/app/Http/Controllers/Api/CourseReviewController.php::mine` و`backend/tests/Feature/CourseReviewTest.php`.
- **حالات التدريب** — رفض `backend/app/Services/JobService.php::updateApplicationStatus` قرارات التدريب على تسجيل الدورة دون تغيير الموعد أو الملاحظات أو إرسال إشعار جديد. بقيت جدولة التدريب وتعديل حالته تعملان في `backend/tests/Feature/NotificationsCenterTest.php`. لم يظهر مسار قائم لإلغاء تسجيل مؤكد أو استرداد الرسوم. استمر التعامل الحالي مع فشل جلسة الدفع وانتهائها.
- **العد والتحليلات** — استخدمت القوائم والإحصاءات والتحليلات والتقييمات قاعدة التأكيد في `backend/app/Models/Application.php::scopeConfirmedCourseEnrollment` و`scopeCountable`. احتسب اختبار المزوّد 3 تسجيلات مؤهلة، منها تسجيل مدفوع واحد، ومتوسط تقييم 3.67. راجع `backend/tests/Feature/CompanyAnalyticsTest.php` و`backend/app/Services/CompanyAnalyticsService.php::summary`.

### مراجعة السجلات القديمة

بعد التحقق من اسم قاعدة CareerHub المحلية استُخدمت معاملة قراءة فقط للاستعلام عن المجاميع. شمل الفحص دورتين، وتسجيلين بحالة `Applied`، ودفعتين مؤكدتين متطابقتين، وتقييمًا ظاهرًا واحدًا. لم تظهر تسجيلات مكررة، أو حالات تدريب أو بيانات مقابلة على الدورات، أو دفعات مؤكدة ناقصة الربط، أو اختلاف في مجموع الحصص، أو تقييم يفقد أهلية صاحبه. **عدد التعارضات المكتشفة صفر** ضمن العينة المحلية. لا يتوفر سجل مستقل لسعر الدورة المجانية عند التقديم، لذلك لا يمكن إثبات جميع تغييرات الأسعار السابقة من السعر الحالي وحده. تُترك السجلات الملتبسة للمراجعة اليدوية دون تعديل أو حذف. لم يُكتب أي سجل في MySQL.

### أدلة التشغيل

- نجح **123/123** من اختبارات PHPUnit مع **1,793** تحققًا على SQLite في الذاكرة باستخدام المشغّل المعزول الموصوف في تقرير 7.1. شمل ذلك 4 حالات جديدة وتوسيع فحوص الدفع والتحليلات القائمة. نجحت اختبارات الواجهة **17/17**. نجح `npm run build` بتحذير حجم واحد للحزمة الرئيسية **501.84 kB**. نجح `git diff --check` مع تنبيهات نهايات الأسطر في Windows.
- تحقّق Chrome محليًا بالعربية RTL والإنجليزية LTR من ظهور تسمية التسجيل وغياب زر قرار التدريب في تفاصيل تسجيل الدورة، ومن وجود الزر في تفاصيل طلب تدريب. استخدم الفحص Laravel وSQLite في الذاكرة دون لقطات شاشة. اختُبرت الأسعار والتأكيدات عبر API ومحاكاة Stripe، ولم تُنفّذ دفعات حقيقية أو اختبارات تزامن على MySQL.
- وُثّقت القواعد في `BUSINESS_RULES.md` و`REQUIREMENTS.md` وعقد المسارات في `API_CONTRACT.md`. لم تُضف جداول أو أعمدة أو مسارات أو حزم.

## نتائج الدفعة السابقة 7.1

**نتيجة إعادة التحقق: أُصلحت العيوب الأربعة QA-01 إلى QA-04 ونجحت اختبارات الانحدار على البيانات المعزولة.** عُرضت حالات المنع في واجهة المزوّد بالعربية والإنجليزية. تبقى حدود الاختبار المحلي والخدمات الخارجية الواردة أدناه سارية.

شمل التدقيق الأولي النسخة المحلية عند `fd26936`. اعتمدت المراجعة على `AGENTS.md` و`BUSINESS_RULES.md` و`REQUIREMENTS.md` و`API_CONTRACT.md` و`UI_UX_RULES.md`، مع تقديم المسارات النشطة على الأوصاف التاريخية. الأولوية لتفعيل حساب الطالب واستكشاف الفرص، ثم الثقة واستمرار الاستخدام، ثم التحويل المدفوع.

## نتائج الإصلاحات المعتمدة في الدفعة 7.1

| العيب | التغيير الفعلي ونتيجة التحقق |
|---|---|
| QA-01 | يجمع `backend/app/Models/JobPost.php::scopeAvailable` شروط العرض والتقديم. يستخدمه `backend/app/Services/OpportunityService.php::matching` و`backend/app/Services/JobService.php::discover` و`backend/app/Http/Controllers/Api/JobController.php::apply`. يعيد `backend/app/Services/ApplicationProcessor.php::apply` التحقق داخل المعاملة قبل إنشاء الوظيفة أو الطلب. أعادت حالات سحب التوثيق والتعطيل والإغلاق وعدم تطابق نوع المزوّد 404، مع **صفر** طلبات ووظائف وإشعارات. نجح التقديم خارج المسار والوظائف القديمة لدى مزوّد مؤهل. |
| QA-02 | يشترط `backend/app/Services/JobService.php::validateCourse` وجود موافقة مسجلة عند النشر أو إعادة الفتح عبر `syncPost` أو `backend/app/Services/AdminService.php::updateJobPost`. نجح حفظ المسودة، ورُفض النشر دون موافقة بـ422 للمزوّد والمشرف، ثم نجح النشر بعد الموافقة عبر `PUT /api/company/profile`. بقي وقت القبول الأول ثابتًا. |
| QA-03 | يتحقق `backend/app/Services/JobService.php::validateCourse` من المبلغ والعملة معًا بعد دمج التعديل الجزئي مع السعر المسجل. رُفضت الرسوم الموجبة بغير JOD عند الإنشاء وتعديل السعر وإعادة النشر، بما فيه إعادة الفتح الإدارية. قُبلت الدورة المجانية. نجح تعديل العنوان والإغلاق مع بقاء السعر التاريخي 20 USD، وتطلّب إعادة فتح الدورة تصحيحًا صريحًا من المزوّد. بقيت اختبارات التحويل وحصتي 20% و80% ناجحة بمحاكاة الدفع. |
| QA-04 | يمسح `backend/app/Services/JobService.php::updateApplicationStatus` التاريخ والرابط عند مغادرة حالة المقابلة. يخفي `backend/app/Http/Resources/ApplicationResource.php::toArray` القيم القديمة خارج الحالة المجدولة دون إعادة كتابة السجلات السابقة. تحقق الاختبار من ظهور الرابط عند الجدولة، واختفائه بعد رفض يتضمن الحالة وحدها، وبقاء الملاحظات خاصة، وإشعار واحد لكل انتقال عند تكرار الحفظ. |

### نتائج التشغيل بعد الإصلاح

- **الخادم** — نجح **119/119** مع **1,699** تحققًا باستخدام PHPUnit وSQLite في الذاكرة بالتهيئة المعزولة أدناه. أضيفت أربع حالات انحدار. عُدّلت بيانات الاختبار في `backend/tests/Feature/CoreBusinessApiTest.php` و`backend/tests/Feature/FreemiumPaymentTest.php` و`backend/tests/Feature/NotificationsCenterTest.php` و`backend/tests/Feature/PhaseTwoAcademicApiTest.php` لتستخدم مزوّدين مؤهلين في حالات النجاح.
- **الواجهة** — نجح **17/17** في `frontend/src/utils/*.test.js`. نجح `npm run build` مع تحذير حجم واحد للحزمة الرئيسية، 501.32 كيلوبايت بعد التصغير و155.24 كيلوبايت بعد الضغط.
- **المتصفح** — في Chrome محلي مع Laravel وSQLite في الذاكرة، أعادت محاولة إعادة نشر مسودة قبل قبول العمولة ومحاولة إعادة نشر دورة مدفوعة بعملة غير مدعومة 422 لكل منهما. ظهرت رسالة كل حالة باللغتين في `frontend/src/pages/CompanyJobsPage.jsx::changeStatus` باستخدام `frontend/src/locales/ar.json` و`frontend/src/locales/en.json`. اختُبر التقديم وتغيير حالة المقابلة بعد الإصلاح عبر API. مثّل الاختبار حقول نافذة المزوّد ولم يُنفّذ الجدولة تفاعليًا.
- **حدود البيانات** — اقتصرت الكتابات التجريبية على SQLite في الذاكرة. لا توجد تسوية آلية للأسعار أو موافقات قديمة. يلزم قبول صريح قبل نشر مسودة أو إعادة فتحها، وتصحيح صريح لسعر مدفوع بعملة غير مدعومة. لم تتغير الجداول أو المسارات.

## نتائج التدقيق الأولي قبل الإصلاح

## طريقة التحقق والنتائج

| الفحص | النتيجة وحدود الدليل |
|---|---|
| PHPUnit من `backend/` | نجح **115/115** مع **1,633** تحققًا. استخدمت إعدادات `backend/phpunit.xml` واتصال SQLite مؤقتًا في الذاكرة. استبدل مشغّل مؤقت داخل عملية PHP فقط تهيئة `RefreshDatabase::migrateDatabases` بأمر `migrate` العادي على ذاكرة فارغة بعد التحقق من العزل. استخدمت ثلاث مجموعات تهيئتها الداخلية المعتادة. لم يُنفّذ `migrate:fresh` ولم تتغير ملفات الاختبار أو Laravel على القرص. |
| اختبارات الواجهة | نجح **17/17** في ملفات الاختبار الثمانية عبر `node --test --test-reporter=spec "src/utils/*.test.js"` من `frontend/`. تغطي الأدوات المساعدة، منها الخطة الدراسية ووجهات الإشعارات والتحقق من النماذج. |
| بناء الإنتاج | نجح `npm run build` من `frontend/` بعد رفع قيد القراءة عن مسار Vite. حوّل Vite 2,192 وحدة. تحذير واحد عن الحزمة الرئيسية بحجم 500.82 كيلوبايت بعد التصغير و155.06 بعد gzip. لم يُقَس أثره على سرعة التحميل. |
| متصفح حقيقي | Chrome محلي بلا واجهة، نسخة الإنتاج من React مع توجيه عنوان API في الذاكرة إلى Laravel الفعلي على عنوان محلي. بيانات مصطنعة وSQLite في الذاكرة، مع تعطيل فرض OTP في جولة المتصفح. استُخدمت النماذج والأزرار والروابط والتنقل المباشر، وفُحصت حالات DOM واستجابات HTTP دون صور. |
| تكامل إضافي | استدعاءات محلية لعناوين API الفعلية عبر Laravel بحسابات اختبار منفصلة. أرقام الاستجابات أدناه من هذه الفحوص. لا تدخل في عدد اختبارات PHPUnit. |
| محاكاة ومراجعة مصدر | شملت المحاكاة Google ووسيلة إرسال البريد وطلبات Stripe وأحداث دفع اختبارية. استُخدم بديل المقابلة المحلي. تعني مراجعة المصدر تتبع الشروط والربط فقط. |
| Git | أُجري `git diff --check` وفحص مستقل للمسافات في التقرير الجديد لأنه خارج التتبّع. النتيجة النهائية في قائمة التحقق. |

## حالات إعادة الإنتاج قبل الإصلاح

تسجّل الحالات التالية السلوك الذي ظهر في التدقيق الأولي. يوضح جدول نتائج الإصلاحات أعلاه سلوك النسخة الحالية.

### QA-01 · P0 · التقديم متاح بعد إخفاء فرصة المزوّد

في بيانات الاختبار أبقيت التدريب نشطًا وغيّرت حالة المزوّد إلى غير موثّق. أعاد `GET /api/opportunities/{id}` الرمز 404، وأعاد الحفظ 404، لكن `POST /api/jobs/{id}/apply` أعاد 201 وسُجّل طلب واحد. تكرر اختلاف 404 و201 مع دورة مجانية لمزوّد معطّل. يستطيع الطالب التقديم من رابط سابق رغم سحب إتاحة الفرصة. يربط الطلب بيانات الطالب بمزوّد فقد أهليته للظهور.

- **الموضع** — `backend/app/Http/Controllers/Api/JobController.php` في `apply` يجلب المنشور بالمعرّف، و`backend/app/Services/ApplicationProcessor.php` في `apply` يفحص حالة المنشور والتكرار. شرط أهلية المزوّد موجود في `backend/app/Services/OpportunityService.php` في `matching`.
- **الإصلاح والتحقق** — توحيد شرط الإتاحة عند التقديم وإعادة فحصه قبل إنشاء الطلب مع مراعاة الوظائف التاريخية. اختبار سحب التوثيق والتعطيل والإغلاق، والتأكد من غياب الطلب والإشعار وأي سجل وظيفي تابع عند الرفض. إعادة اختبار التقديم خارج المسار لدى مزوّد نشط وموثّق.

### QA-02 · P1 · نشر دورة دون تسجيل الموافقة على حصة المنصة

أنشأ مزوّد دورات موثّق ذو حقل موافقة فارغ دورة مدفوعة بالدينار عبر `POST /api/company/jobs`. أعاد الخادم 201 بحالة نشطة، ونجح العرض العام 200، وبقي `courses_commission_agreed_at` فارغًا. تشترط واجهة الإعداد موافقة المزوّد على حصة 20%، ويقبل الخادم النشر دون سجل الموافقة.

- **الموضع** — `frontend/src/pages/CompanyOnboardingPage.jsx` في `validate` و`saveStep`، و`backend/app/Http/Requests/UpdateCompanyProfileRequest.php`، و`backend/app/Services/CompanyService.php` في `updateProfile`، و`backend/app/Services/JobService.php` في `syncPost`.
- **الإصلاح والتحقق** — فرض الموافقة قبل نشر دورة أو إعادة تفعيلها، مع إتاحة استكمال الإعداد وحفظ المسودة. التحقق من رفض النشر قبل الموافقة ونجاحه بعدها وثبات تاريخ القبول الأول عند التعديل. مراجعة وضع الحسابات القديمة قبل تطبيق الشرط عليها.

### QA-03 · P1 · يمكن نشر دورة مدفوعة بعملة يتعذر سدادها

قَبِل `POST /api/company/jobs` دورة بقيمة 20 USD وأعاد 201، وظهرت للعامة برمز 200. أعاد `POST /api/seeker/courses/{id}/checkout` الرمز 422 لأن الدفع يقبل رسومًا بالدينار الأردني فقط. وقع الرفض قبل الاتصال ببوابة الدفع.

- **الموضع** — `frontend/src/pages/CompanyJobsPage.jsx` في حقل العملة، و`backend/app/Http/Requests/JobPostRequest.php` في `rules` يقبل ثلاثة أحرف كبيرة، و`backend/app/Services/CoursePaymentService.php` في `checkout` يشترط JOD.
- **الإصلاح والتحقق** — توحيد التحقق عند الإنشاء والتعديل مع عملة الدفع المعتمدة للرسوم الموجبة. اختبار رفض العملة غير المدعومة قبل النشر، وقبول الدورة المجانية، ومحاكاة دورة بالدينار مع التحويل وتقسيم 20% و80%. يلزم قرار بشأن العروض القديمة قبل تغيير أسعارها.

### QA-04 · P2 · تبقى بيانات مقابلة سابقة بعد رفض الطلب

جدول المزوّد مقابلة بتاريخ مستقبلي ورابط اختباري، ثم أرسل تحديثًا يتضمن `status=Rejected` فقط. نجح التحديثان برمز 200. أعاد `GET /api/seeker/applications` التاريخ والرابط السابقين، وتعرض الواجهة الرابط كلما كانت قيمته موجودة. ترسل نافذة المزوّد المعتادة قيمًا فارغة عند مغادرة حالة المقابلة، لذلك ثبت الخلل في التحديث الجزئي عبر API.

- **الموضع** — `backend/app/Http/Requests/UpdateApplicationStatusRequest.php` في `rules`، و`backend/app/Services/JobService.php` في `updateApplicationStatus`، و`backend/app/Http/Resources/ApplicationResource.php` في `toArray`، و`frontend/src/pages/SeekerApplicationsPage.jsx`، و`frontend/src/components/CompanyApplicationStatusModal.jsx`.
- **الإصلاح والتحقق** — حجب رابط الانضمام عند انتهاء حالة المقابلة وتحديد ما يلزم حفظه كسجل سابق. اختبار تحديث الحالة وحدها وعبر النافذة، والتأكد من اختفاء الرابط للطالب وبقاء ملاحظات المزوّد خاصة وعدم تكرار التنبيه.

## التحقق حسب الدور والميزة

المسارات المختصرة في عمود الدليل تُقرأ نسبةً إلى `backend/tests/Feature/` للاختبارات، و`frontend/src/` للشاشات. تعني مشاهدة الشاشة وصولًا وعرضًا فقط، وترد العمليات المنفّذة صراحة.

| الدور والتدفق | الدليل والنتيجة | الملفات أو المسارات |
|---|---|---|
| الزائر والمصادقة | عرض Chrome الفرص بالعربية RTL والإنجليزية LTR. أعاد مسار الإدارة للضيف صفحة الدخول. نجح تسجيل طالب وفتح الإعداد الأولي، ودخول الأدوار الثلاثة وخروجها. أعاد توجيه الطالب من الإدارة إلى لوحته. اختبرت الأتمتة التسجيل بالدورين وتفرّد البريد وكلمة المرور وإلغاء الجلسة. | `UnifiedAuthenticationTest.php`، `pages/RegisterPage.jsx`، `pages/LoginPage.jsx`، `components/ProtectedRoute.jsx`، `context/AuthContext.jsx` |
| التحقق والحسابات | اختبارات البريد الوهمي غطت التصحيح والانتهاء والمحاولات الخاطئة. غطت محاكاة Google الحالة والدور والحسابات الجديدة والقائمة. مع تفعيل OTP رُفض الملف والتقديم قبل التحقق بـ403. بعد تعطيل الطالب إداريًا أعاد رمزه السابق 401 ورفض الدخول بـ403. | `EmailOtpTest.php`، `GoogleOAuthTest.php`، `backend/app/Services/EmailOtpService.php`، `backend/app/Services/AdminService.php::updateAccount` |
| الطالب والملف والخطة | وصل المتصفح إلى الإعدادات وبداية التهيئة. اختار التخصص والمسار وعدّل المقررات وحفظ الخطة بـ200 وعاد إليها. اختبرت الأتمتة تعديل الملف والصورة وقبول مقررات التخصص والتوصيات والمتطلبات. | `pages/SeekerOnboardingPage.jsx`، `components/InteractiveStudyPlan.jsx`، `SeekerProfileImageTest.php`، `PhaseTwoAcademicApiTest.php`، `backend/app/Services/ElectiveRecommendationService.php` |
| الاستكشاف والمطابقة | أثبتت الاختبارات أن المسار يخصص النتائج ويسمح بالتقديم خارجه. شملت مقررات مشتركة بالرمز نفسه، ونتائج 100 و90 و80 و60 و50، وغياب النتيجة عند نقص البيانات. الحساب 50 للمسار + 40 × نسبة المقررات المكتملة + 10 للتخصص. | `PhaseTwoAcademicApiTest.php`، `backend/app/Http/Controllers/Api/AcademicProfileController.php::matches`، `pages/SeekerJobsPage.jsx` |
| الحفظ والطلبات | حفظ المتصفح تدريبًا من الاستكشاف، ووجده بالقائمة والتفاصيل، ثم ألغاه وتحقق من الحالة عند الرجوع. نجح التقديم للتدريب والالتحاق المجاني بـ201 وظهرا في طلباتي. أعاد التقديم المتكرر 409. اختبرت الأتمتة عزل المحفوظات وعدم تأثيرها على المطابقة وإخفاء تفاصيل غير المتاح. راجع QA-01. | `SavedOpportunitiesTest.php`، `NotificationsCenterTest.php`، `utils/useSavedOpportunities.js`، `pages/SeekerSavedOpportunitiesPage.jsx`، `pages/SeekerApplicationsPage.jsx` |
| الالتحاق المدفوع | أعاد التقديم المباشر لدورة مدفوعة 402. غطت محاكاة Stripe قيمة الدفع بالدولار والقيد بالدينار وبيانات الجلسة والتقسيم المالي وتكرار التأكيد مع طلب واحد وإشعار لكل طرف. راجع QA-03. | `CoursePaymentTest.php`، `backend/app/Services/CoursePaymentService.php::sessionMatches` و`markPaid`، `components/CourseCheckoutButton.jsx` |
| التقييمات والأدوار الثلاثة | نشر الطالب في Chrome تقييمًا بعد التحاق مجاني بـ201 وظهر خيار التعديل عند العودة. فُتحت صفحة المزوّد وقائمة الإشراف. رفض API التكرار بـ409. أخفى المشرف التقييم فأصبح العدد العام وفي التحليلات صفرًا ثم أعاده. غطت الاختبارات الدفع المطابق، والهوية التاريخية المحمية عند التحرير، والموافقة الصريحة، وصلاحية رابط الصورة وملكيّتها والتوزيع ومتوسط التقييم. | `CourseReviewTest.php`، `backend/app/Http/Controllers/Api/CourseReviewController.php`، `backend/app/Models/CourseReview.php::scopePublished`، `components/CourseReviews.jsx` |
| المقابلات والحصص | غطت الاختبارات ستة أسئلة بالبديل المحلي، والتقييم والحصة المجانية وإعادة استخدام المحتوى، وتفعيل بطاقة 5 دنانير لمدة 30 يومًا والتحقق من 705 سنتات وفصلها عن الخطة القديمة. | `PhaseTwoAcademicApiTest.php`، `FreemiumPaymentTest.php`، `backend/app/Services/InterviewAccessService.php`، `backend/app/Services/InterviewPrepService.php`، `components/InterviewPrepPanel.jsx` |
| الإشعارات | فُتحت شاشة الطالب والمزوّد، ونجح تعليم الكل كمقروء للمزوّد. اختبرت الأتمتة ملكية الأدوار حتى عند تساوي المعرّفات، وانتقالات النشر والتحقق، وإشعارات التسجيل والتقييم. أنتج تكرار موعد المقابلة نفسه إشعارًا واحدًا، وقرار التوثيق المكرر إشعارًا واحدًا. | `NotificationsCenterTest.php`، `backend/app/Services/NotificationService.php`، `backend/app/Http/Controllers/Api/NotificationController.php`، `pages/NotificationsPage.jsx` |
| المزوّد والفرص | فتح المتصفح إدارة الدورات. غطت اختبارات API نوع المزوّد وحقول التدريب والمقررات المطلوبة والدورات والمسودات وشرط التوثيق وخصوصية الملف العام. نجح طلب التوثيق ورُفض تكراره بـ422. شرط العمولة في QA-02. | `CoreBusinessApiTest.php`، `CompanyJobWriterTest.php`، `PhaseTwoAcademicApiTest.php`، `pages/CompanyOnboardingPage.jsx`، `pages/CompanyJobsPage.jsx` |
| المتقدمون والمقابلات | نجحت الجدولة عبر API، ورُفض تعديل طلب يملكه مزوّد آخر بـ404. غابت ملاحظات المزوّد عن سجل الطالب. راجع QA-04. | `CompanyApplicantDetailsTest.php`، `backend/app/Services/JobService.php::applicantDetails` و`updateApplicationStatus`، `pages/CompanyApplicantsPage.jsx` |
| تحليلات المزوّد | عرض Chrome تحليلات الدورات. اختبرت الأتمتة تقييد المالك والأنواع والفترات والتجميع الزمني والطلاب المميزين والتحاق المجاني والمدفوع المؤكد وأهلية التقييمات. | `CompanyAnalyticsTest.php`، `backend/app/Services/CompanyAnalyticsService.php::summary` و`courseRatings`، `pages/CompanyAnalyticsPage.jsx` |
| التمييز والفوترة | اختبرت المحاكاة شراء خمس أرصدة بقيمة 10 دنانير مقابل 1,410 سنتات، وخصم الرصيد من فرصة مملوكة، ورفض تمييز فرصة الغير أو تكرار التمييز. مراجعة مسار الإعدادات والفوترة في المصدر. | `FeaturedPromotionTest.php`، `FreemiumPaymentTest.php`، `backend/app/Services/FeaturedPromotionService.php::feature`، `pages/CompanySettingsPage.jsx` |
| المشرف | فتح المتصفح النظرة العامة والشركات والتوثيق ومراجعات الدورات والمدفوعات والإعدادات. غطت الأتمتة إدارة الحسابات والفرص والتصفية وحماية آخر مشرف والصيانة والإحصاءات وتجميع الإيراد. فُحصت قرارات التوثيق والإشراف محليًا عبر API. | `AdminCrudTest.php`، `AdminFinalizationTest.php`، `backend/app/Http/Controllers/Api/AdminController.php`، `pages/AdminOverviewPage.jsx`، `pages/AdminPaymentsPage.jsx`، `pages/AdminSettingsPage.jsx` |

## الأمان وسلامة البيانات

- **حدود الوصول** — رُفض وصول الطالب لتحليلات مزوّد بـ403، ومزوّد آخر لطلب أو قائمة متقدمين بـ404، والطالب والمزوّد لوثيقة إدارية بـ403. أعاد طلب المشرف لوثيقة غائبة 404. غطى `backend/tests/Feature/CompanyProfileUploadsTest.php` ملفات اختبار خاصة والتحقق من النوع والحجم والاستبدال. يقيّد `backend/app/Http/Controllers/Api/AdminController.php::downloadVerificationDocument` القراءة بمجلد الشركة على القرص الخاص.
- **الخصوصية** — اختُبرت استجابات الشركات العامة وهوية التقييمات. ينشئ `backend/app/Http/Controllers/Api/AuthController.php::googleCallback` رابط عودة يحمل رمز الجلسة ضمن الاستعلام. يحذف `frontend/src/pages/AuthCallbackPage.jsx` الاستعلام بعد بدء الصفحة. هذا تعرّض محتمل في سجل الطلبات، ولم يثبت تسريب فعلي. يُقترح استبدال الرمز في الرابط برمز تبادل قصير العمر يستخدم مرة واحدة، مع اختبار انتهاء الصلاحية وإعادة الاستخدام ومراجعة سجلات بيئة الاختبار.
- **التحقق بالبريد** — في فحص بحساب جديد غير متحقق، نجحت قراءة إشعارات الحساب نفسه وتعليمها كمقروء بـ200، فيما رُفض الملف والتقديم بـ403. يضع `backend/routes/api.php` الإشعارات تحت المصادقة وحدها، ويشترط عقد الإشعارات جلسة مصادقة. يلزم حسم شمول الإشعارات بشرط البريد قبل تصنيف السلوك عيبًا. لم تظهر إشعارات تخص حسابًا آخر.
- **الدفع والتكرار** — راجعت تسلسل `backend/app/Http/Controllers/Api/PaymentController.php::webhook` وخدمات `backend/app/Services/PaymentService.php` و`backend/app/Services/CoursePaymentService.php` و`backend/app/Services/FeaturedPromotionService.php`. غطت الاختبارات أحداثًا محلية موقعة ومطابقة المبالغ والعملات والجلسات ورفض حالات خاطئة وإعادة التأكيد. يقتصر إنشاء جلسات الدورات حاليًا على إعداد Stripe التجريبي. يوصى بالتحقق من رفض أحداث الدفع عند غياب إعداد التوقيع قبل أي تشغيل خارجي.
- **القيود والعلاقات** — فحص `backend/tests/Feature/PortableSchemaTest.php` العلاقات الأساسية على SQLite. راجعت التفرد في `backend/database/migrations/2026_12_26_000001_restore_saved_jobs_if_missing.php` و`backend/database/migrations/2026_12_27_000001_create_course_reviews.php` و`backend/database/migrations/2026_12_11_000002_create_course_payments.php`. يفحص `backend/app/Services/ApplicationProcessor.php::apply` التكرار مجددًا داخل المعاملة. لم يُختبر تزامن طلبات MySQL.

## حدود التغطية بعد الإصلاح

1. **التغطية المحلية** — نجحت اختبارات الانحدار الأربعة واختبارات المسارات المشتركة وحساب المطابقة. اقتصرت إعادة التحقق بالمتصفح بعد الإصلاح على رسائل إعادة نشر الدورة.
2. **تسجيل الدورات** — عالجت الدفعة 7.1B تعارض تغيير نوع السعر وتطبيق قرارات التدريب على تسجيلات الدورات. نتائج التحقق وحدود مراجعة السجلات السابقة في بداية التقرير.
3. **المتصفح** — التحقق كان نصيًا وتفاعليًا على مقاسات محددة، وأبلغ Chrome عن عرض داخلي 512 بكسل في الجولة الضيقة. لم يُتحقق من عرض 375 بكسل أو جميع حالات الاستجابة واللغة. بقي إتمام التهيئة لكل دور، رفع الوثائق ومراجعتها، إدارة الفرص والجدولة، التعديل الإداري الكامل، الدفع والعودة منه والمقابلة الكاملة خارج تغطية المتصفح. تَحقّق التسجيل مع تعطيل فرض OTP في بيئة المتصفح، واختُبر الرمز منفصلًا في الخادم.
4. **الخدمات والبيئة** — لم يُختبر Google الحقيقي أو تسليم SMTP أو Groq المباشر أو Stripe الخارجي أو إعادة إرسال أحداث حية. يلزم استخدام بيئات اختبار منفصلة مع خدمات تجريبية، والتحقق من عودة الدفع والتأكيد مرة واحدة، ثم مطابقة الطلب والإشعارات والتقارير المالية. لا توجد نتيجة تخص MySQL الفعلية أو بيانات العرض أو اختبار حمل أو اختبار اختراق.

## Requirement-by-Requirement Verification Checklist

| المتطلب | الحالة والدليل |
|---|---|
| QA-01 | مكتمل. `backend/tests/Feature/NotificationsCenterTest.php::test_hidden_opportunities_cannot_create_applications_jobs_or_notifications` يختبر `POST /api/jobs/{id}/apply` وآثاره الجانبية. |
| QA-02 | مكتمل. `backend/tests/Feature/PhaseTwoAcademicApiTest.php::test_course_publication_requires_consent_even_when_an_admin_reopens_a_draft` يغطي الموافقة والنشر وإعادة الفتح. |
| QA-03 | مكتمل. `backend/tests/Feature/PhaseTwoAcademicApiTest.php::test_paid_course_prices_require_jod_on_creation_partial_edits_and_reopening` و`backend/tests/Feature/CoursePaymentTest.php` يغطيان التسعير والدفع المحاكى. |
| QA-04 | مكتمل. `backend/tests/Feature/NotificationsCenterTest.php::test_leaving_an_interview_clears_the_schedule_once_and_keeps_notes_private` يغطي التحديث الجزئي وبيانات الطالب والتنبيهات. |
| الاختبارات والبناء | مكتمل. `backend/phpunit.xml` و`frontend/src/utils/*.test.js` و`frontend/package.json`، أمر `build`. أرقام التشغيل الحالي في قسم نتائج التشغيل بعد الإصلاح. |
| فحص Git والتقرير | نجح `git diff --check`. يشمل الفحص المستقل ملف `FINAL_FUNCTIONAL_QA_REPORT.md` الجديد خارج التتبع. تنبيهات LF وCRLF تخص نهايات الأسطر في Windows. |
| نطاق موافقة 7.1 | اقتصرت المعالجة على QA-01 إلى QA-04 واختباراتها وتحديث هذا التقرير. لا ترحيل جديد أو تعديل جماعي أو تغيير في سجلات MySQL. |
| حماية السعر والسجل في 7.1B | مكتمل. `backend/app/Services/JobService.php::protectCourseHistory` و`backend/app/Services/CoursePaymentService.php::reservePayment` و`frontend/src/components/CourseCheckoutButton.jsx` تُبقي سعر الجلسة الأصلية وتطبّق السعر الجديد على جلسات لاحقة. |
| الإغلاق والتقييم والتحليلات في 7.1B | مكتمل. `backend/app/Models/Application.php::scopeConfirmedCourseEnrollment` و`backend/app/Models/CourseReview.php::scopePublished` و`backend/app/Services/CompanyAnalyticsService.php::summary`. |
| فصل التدريب في 7.1B | مكتمل. `backend/app/Services/JobService.php::updateApplicationStatus` و`frontend/src/pages/CompanyApplicantsPage.jsx` و`frontend/src/pages/CompanyApplicantDetailsPage.jsx` و`frontend/src/locales/ar.json` و`frontend/src/locales/en.json`. |
| التحقق وحفظ البيانات في 7.1B | مكتمل. نتائج SQLite وفحص القراءة التجميعي في بداية `FINAL_FUNCTIONAL_QA_REPORT.md`. لم تتغير قاعدة MySQL. |
