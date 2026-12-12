# CareerHub Figma export

## الاستيراد إلى ملف Figma الحالي

يحتوي ملف Figma الحالي على 20 شاشة داشبورد في صفحة `wireframe` و20 شاشة مطابقة لها بالاسم في صفحة `mockup`: 7 للطالب، 7 للشركة، و6 للمشرف. الشاشات العامة السابقة (الرئيسية، تسجيل الدخول، تفاصيل الفرصة، ونافذة تصريح المقابلة) محفوظة في صفحة `أرشيف الشاشات العامة` داخل Figma. جُهّز [ملف الوايرفريمات الناقصة](figma-import-remaining-wireframes.html) بـ14 شاشة لم تكن موجودة في صفحة الوايرفريم؛ وجُهّز [ملف الموك أب المختصر](figma-import-dashboard-mockups.html) بالشاشات العشرين كلها.

| المساحة | الشاشات المختارة | الناقص في الوايرفريم |
| --- | --- | --- |
| الطالب | النظرة العامة، التدريبات، الدورات، الملف الشخصي، الخطة الأكاديمية، الطلبات، الإعدادات | الملف الشخصي، الخطة الأكاديمية، الطلبات، الإعدادات |
| الشركة | النظرة العامة، الفرص، تفاصيل المتقدم، التهيئة، الملف التعريفي، إنشاء فرصة، قائمة المتقدمين | التهيئة، الملف التعريفي، إنشاء فرصة، قائمة المتقدمين |
| المشرف | النظرة العامة، توثيق الشركات، المستخدمون، الفرص، المدفوعات، ملف الشركة | الشاشات الست كلها |

افتح ملف الاستيراد المطلوب في Chrome واستورده بإضافة `html.to.design` إلى صفحة Figma المناسبة عند إنشاء ملف Figma جديد. كل شاشة هي `section.frame` مستقلة بمعرّفها الأصلي. الملفان الأصليان أدناه يحتفظان بجميع الشاشات الـ47 إذا احتجت استيراد شاشة إضافية لاحقاً. تتطلب الإضافة رصيد استيراد أو تسجيل دخول حين تظهر رسالة نفاد الاستيرادات المجانية.

افتح `wireframes.html` أو `mockups.html` مباشرة في المتصفح. لا تحتاج الملفات إلى خادم أو حزم أو اتصال بالإنترنت؛ صورة الصفحة الرئيسية مضمنة في ملف الـ mockups.

للاستيراد باستخدام **html.to.design**: افتح الملف المطلوب محلياً في Chrome، وفعّل للإضافة خيار **Allow access to file URLs** إن طلبه المتصفح، ثم شغّل الإضافة واختر **Current tab**. يحتوي كل ملف على 47 إطاراً مستقلاً بعرض ثابت `1280px`. لاستيراد شاشة واحدة دون بقية الصفحة، أضف معرّفها إلى رابط الملف مثل `mockups.html#discovery` أو `wireframes.html#admin-verification`؛ سيعرض المتصفح هذا الإطار وحده. كرر ذلك لكل شاشة وسمّ Frame في Figma بحسب العنوان المرقم داخلها.

`wireframes.html` للتخطيط العربي RTL بدرجات رمادية فقط. `mockups.html` للنماذج العربية RTL بألوان الهوية. البيانات والأسماء المعروضة أمثلة تصميمية، وليست سجلات حية أو تأكيداً لتوفر الفرص. هذه معاينات ثابتة مخصصة للتصميم، وليست واجهات التطبيق التفاعلية.

## فهرس الإطارات

كل بند يفتح الشاشة وحدها في ملف النموذج العربي أو التخطيط الرمادي:

1. الصفحة الرئيسية — [النموذج](mockups.html#landing) · [التخطيط](wireframes.html#landing)
2. اكتشاف الطالب: التدريب والدورات — [النموذج](mockups.html#discovery) · [التخطيط](wireframes.html#discovery)
3. تفاصيل الفرصة — [النموذج](mockups.html#opportunity) · [التخطيط](wireframes.html#opportunity)
4. نظرة عامة للشركة — [النموذج](mockups.html#company-overview) · [التخطيط](wireframes.html#company-overview)
5. فرص الشركة وأرصدة التمييز — [النموذج](mockups.html#company-jobs) · [التخطيط](wireframes.html#company-jobs)
6. تفاصيل المتقدم للشركة — [النموذج](mockups.html#applicant) · [التخطيط](wireframes.html#applicant)
7. توثيق الشركات للأدمن — [النموذج](mockups.html#admin-verification) · [التخطيط](wireframes.html#admin-verification)
8. صفحة الفرص العامة — [النموذج](mockups.html#public-opportunities) · [التخطيط](wireframes.html#public-opportunities)
9. الملف العام للمزود — [النموذج](mockups.html#company-public-profile) · [التخطيط](wireframes.html#company-public-profile)
10. تسجيل الدخول الموحد — [النموذج](mockups.html#login) · [التخطيط](wireframes.html#login)
11. إنشاء حساب — [النموذج](mockups.html#register) · [التخطيط](wireframes.html#register)
12. تأكيد البريد الإلكتروني — [النموذج](mockups.html#email-verification) · [التخطيط](wireframes.html#email-verification)
13. العودة من تسجيل Google — [النموذج](mockups.html#auth-callback) · [التخطيط](wireframes.html#auth-callback)
14. نظرة عامة للطالب — [النموذج](mockups.html#seeker-overview) · [التخطيط](wireframes.html#seeker-overview)
15. تهيئة ملف الطالب — [النموذج](mockups.html#seeker-onboarding) · [التخطيط](wireframes.html#seeker-onboarding)
16. الملف الشخصي للطالب — [النموذج](mockups.html#seeker-profile) · [التخطيط](wireframes.html#seeker-profile)
17. الخطة الدراسية الأكاديمية — [النموذج](mockups.html#seeker-academic-courses) · [التخطيط](wireframes.html#seeker-academic-courses)
18. اكتشاف التدريبات — [النموذج](mockups.html#seeker-trainings) · [التخطيط](wireframes.html#seeker-trainings)
19. اكتشاف الدورات — [النموذج](mockups.html#seeker-course-offerings) · [التخطيط](wireframes.html#seeker-course-offerings)
20. طلبات الطالب — [النموذج](mockups.html#seeker-applications) · [التخطيط](wireframes.html#seeker-applications)
21. إعدادات حساب الطالب — [النموذج](mockups.html#seeker-settings) · [التخطيط](wireframes.html#seeker-settings)
22. تهيئة ملف الشركة — [النموذج](mockups.html#company-onboarding) · [التخطيط](wireframes.html#company-onboarding)
23. الملف التعريفي للشركة — [النموذج](mockups.html#company-profile) · [التخطيط](wireframes.html#company-profile)
24. نافذة إنشاء فرصة — [النموذج](mockups.html#company-post-opportunity) · [التخطيط](wireframes.html#company-post-opportunity)
25. نافذة تعديل فرصة — [النموذج](mockups.html#company-edit-opportunity) · [التخطيط](wireframes.html#company-edit-opportunity)
26. قائمة المتقدمين للشركة — [النموذج](mockups.html#company-applicants) · [التخطيط](wireframes.html#company-applicants)
27. إعدادات حساب الشركة — [النموذج](mockups.html#company-settings) · [التخطيط](wireframes.html#company-settings)
28. نظرة عامة للأدمن — [النموذج](mockups.html#admin-overview) · [التخطيط](wireframes.html#admin-overview)
29. إدارة المستخدمين — [النموذج](mockups.html#admin-users) · [التخطيط](wireframes.html#admin-users)
30. ملف الشركة للأدمن — [النموذج](mockups.html#admin-company-profile) · [التخطيط](wireframes.html#admin-company-profile)
31. ملف الطالب للأدمن — [النموذج](mockups.html#admin-seeker-profile) · [التخطيط](wireframes.html#admin-seeker-profile)
32. فئات الكتالوج — [النموذج](mockups.html#admin-catalog-categories) · [التخطيط](wireframes.html#admin-catalog-categories)
33. المهن القياسية في الكتالوج — [النموذج](mockups.html#admin-catalog-standard-jobs) · [التخطيط](wireframes.html#admin-catalog-standard-jobs)
34. إدارة الفرص للأدمن — [النموذج](mockups.html#admin-jobs) · [التخطيط](wireframes.html#admin-jobs)
35. تفاصيل الفرصة للأدمن — [النموذج](mockups.html#admin-job-details) · [التخطيط](wireframes.html#admin-job-details)
36. المدفوعات للأدمن — [النموذج](mockups.html#admin-payments) · [التخطيط](wireframes.html#admin-payments)
37. إعدادات المنصة والأدمن — [النموذج](mockups.html#admin-settings) · [التخطيط](wireframes.html#admin-settings)
38. الصفحة غير موجودة — [النموذج](mockups.html#not-found) · [التخطيط](wireframes.html#not-found)
39. نافذة تصريح التدريب على المقابلة — [النموذج](mockups.html#billing-seeker-modal) · [التخطيط](wireframes.html#billing-seeker-modal)
40. نافذة شراء أرصدة التمييز — [النموذج](mockups.html#billing-company-modal) · [التخطيط](wireframes.html#billing-company-modal)
41. نافذة تحديث حالة المتقدم — [النموذج](mockups.html#application-status-modal) · [التخطيط](wireframes.html#application-status-modal)
42. نافذة التدريب على المقابلة — [النموذج](mockups.html#interview-prep-modal) · [التخطيط](wireframes.html#interview-prep-modal)
43. نافذة إنشاء أو تعديل حساب للأدمن — [النموذج](mockups.html#admin-account-modal) · [التخطيط](wireframes.html#admin-account-modal)
44. نافذة الفئة للأدمن — [النموذج](mockups.html#admin-category-modal) · [التخطيط](wireframes.html#admin-category-modal)
45. نافذة المهنة أو الفرصة للأدمن — [النموذج](mockups.html#admin-catalog-entity-modal) · [التخطيط](wireframes.html#admin-catalog-entity-modal)
46. نافذة تأكيد الإجراء — [النموذج](mockups.html#confirm-modal) · [التخطيط](wireframes.html#confirm-modal)
47. نافذة قص الصورة — [النموذج](mockups.html#image-crop-modal) · [التخطيط](wireframes.html#image-crop-modal)

مسارات إعادة التوجيه في `App.jsx`، ومنها `/payments/success` و`/payments/cancelled`، لا تعرض شاشة دائمة؛ تظهر نتيجة الدفع في نافذة الفوترة بعد الانتقال إلى اللوحة. ملفا `AdminAccountsManagement.jsx` و`AdminCatalogManagement.jsx` يغذيان شاشات الإدارة أعلاه، و`OpportunityApplyButton.jsx` جزء من إطار تفاصيل الفرصة.
