# API Contract — Jordan Tech Learning and Opportunities

CareerHub serves learners and job seekers in Jordan's technology sector, alongside course and training providers. The HU IT academic API remains one supported path. This section records the newer provider and learner contracts; older marketplace endpoints later in this file describe historical behavior during transition, subject to the Step 1B removals below. Email OTP, unified authentication, Google OAuth, and the shared JSON envelope remain required. Product requirements appear in [REQUIREMENTS.md](REQUIREMENTS.md); a documented workflow is not by itself a claim that all supporting code is implemented.

## Role and presentation rules

- `seeker` is the API role for the student/opportunity seeker (الطالب / الباحث عن فرص). Seekers browse courses and training opportunities, see provider logos and safe public company details, apply, and track applications. Company `image_url` maps to the public logo and should also appear in seeker application summaries when company information is shown.
- `company` is the provider role (الشركة / مزود الدورات أو التدريب). User-facing paths are Courses (`دورات`, `course_provider`) and Training (`تدريب`, current API value `internship_provider`). Keep the stored provider values for compatibility; never show raw slugs as labels.
- `admin` reviews commercial registration and other verification items and oversees accounts, opportunities, and moderation. Verification state is separate from provider type. Private registration, contact-person, and commission information never appears in public provider payloads.
- Arabic (`ar`) is the default presentation language. The UI uses RTL layout and isolates numbers, codes, emails, and URLs as LTR. Dashboard structure follows [UI_UX_RULES.md](UI_UX_RULES.md) and [design-refs/dashboard-layout/](design-refs/dashboard-layout/) with CareerHub's existing palette.

## Provider onboarding requirements

The company onboarding flow has five steps and no password fields. Registration and account settings own passwords. The flow collects a 10-digit Jordanian phone number starting `07` without a country code (`^07\d{8}$`), company identity, a selected governorate and manually entered area, operating details, logo, and commercial registration/verification information for admin review. Course providers must expressly accept the 20% CareerHub share on courses; the first acceptance is retained in `companies.courses_commission_agreed_at`. Logo uploads feed seeker-facing opportunity cards and application views. Where the current API has no dedicated field or endpoint for an item, this paragraph states the product requirement and does not change an existing payload by itself.

## Email correction and public provider details (December 2026)

- `PUT /api/auth/email-otp/email` requires a Seeker or Company Sanctum token and works only while the account email is unverified. It accepts `email` (required, valid, different, globally unique across `admin`, `seeker`, and `companies`) and optional `locale=ar|en`. It invalidates the previous six-digit challenge, changes the address, sends a fresh code, and returns `data: { email, email_verified: false, cooldown_seconds: 60 }`. A verified account receives `403 EMAIL_ALREADY_VERIFIED`; validation returns field-level `422`. If sending fails after the address is saved, the error includes the updated `email` so the client can display it and offer resend. Verification remains cache backed; these account tables have no `email_verified_at` column.
- `PUT /api/company/profile` accepts `courses_commission_agreed: true` for a `course_provider`. The first acceptance records `companies.courses_commission_agreed_at` as a nullable timestamp without changing existing accounts. Later edits preserve the original timestamp. The authenticated `GET /api/company/profile` response includes that timestamp.
- `GET /api/opportunities` also accepts `company_id=<company ID>` and returns the same paginated envelope. Each opportunity's `company` object contains the safe public fields below. This addition supersedes the smaller historical company object described later.
- `GET /api/companies/{id}` returns a verified, active provider's safe public profile or `404`. Its fields are `id`, `name`, `image_url`, `verification_status`, `provider_type`, `overview`, `specialization`, `domains[]`, `location`, `governorate`, `area`, `mode`, `highlights[]`, and `website`. The same object appears under `company` in opportunity responses. Commercial registration details, contact-person data, commission records, and private verification documents are never returned publicly.

## Product identity and fixed values

An HU IT student uses the existing `seeker` authentication role as one academic path within the wider Jordan tech platform. Supported HU IT major codes are `DS_AI`, `BIT`, `CIS`, `CS`, `CYBER`, and `SE`. Supported career path slugs are `fullstack`, `mobile`, `ai_data`, `cybersecurity`, `se_qa`, and `ui_ux_product`. Provider types are `internship_provider` and `course_provider`.

The course catalog has `faculty_mandatory`, `major_mandatory`, and `major_elective` classifications per major. Each catalog item has a stable course code, Arabic and English names, prerequisite course codes, minimum completed credit hours, and career path tags where relevant. The dataset records a source reference and a nullable study-plan edition. A career path tag is CareerHub guidance, not an official HU course label.

## Phase 2 student and opportunity endpoints

- `GET /api/majors` and `GET /api/career-paths` return `data.items` in the shared success envelope.
- `GET /api/majors/{code}/courses` returns `data.major`, `data.items`, `data.source`, and nullable `data.study_plan_edition`. Each course has its code, bilingual names, type, prerequisite codes, minimum credit hours, and career path tags. Unknown major codes return `404`.
- `GET /api/seeker/academic-profile` returns `major_id`, `completed_credit_hours`, `completed_course_codes`, and `target_career_path_id` for the authenticated student.
- `PUT /api/seeker/academic-profile` validates and stores those fields. Course codes must belong to the selected major. A completed credit-hour count is a nonnegative integer.
- `GET /api/seeker/elective-recommendations` requires a saved major and path, otherwise returns `422`. `data.electives` groups matching major electives under `eligible_now`, `locked_prerequisite`, and `already_completed`. Each item includes `status`, `missing_prerequisite_codes`, and `missing_credit_hours` (the required threshold, such as `90`, or `null`). Completed courses take precedence. `data.internships` contains up to 10 active verified internships matching the student's career path; `data.low_cost_courses` contains up to 10 active verified courses matching that path and free in any currency or at most 50 JOD. Target academic majors do not filter these provider offerings; they remain separate from the HU study plan.
- `POST /api/seeker/academic-matches` requires an authenticated, email-verified seeker and `opportunity_ids` containing 1 to 100 distinct positive integers. It returns `data.items` for visible active opportunities from verified, active providers only. Each item has `opportunity_id`, `available`, and nullable `score`. Available items also have `path_points` (0 or 50), `course_points` (`completed required courses / total required courses * 40`, rounded to two decimals), `major_points` (0 or 10), and `completed_required_course_codes[]` / `missing_required_course_codes[]`. Completed shared course codes count across academic majors. Missing academic profile fields, target lists, or explicit required course codes produce `available: false` and `score: null`. Target majors are preferences; a mismatch lowers the score but does not hide the opportunity or block applications or enrollment. This advisory score is calculated from current saved data; it never changes applications, enrollment, or historical `match_percentage`.
- `GET /api/opportunities` accepts optional `provider_type=internship_provider|course_provider`, `major=<major code>`, `career_path=<path slug>`, `search=<title or description>`, and `per_page=1..100` (default 15). It lists only active offerings from verified, active providers of the matching type. The major filter applies only when explicitly supplied; career-path discovery does not add the student's major as a filter. Search and filters apply before pagination. A course includes `course_details`, `course_fee_amount`, and `course_fee_currency`; an internship includes `internship_details` and `internship_duration_weeks`. Responses use paginated `data.items` and `data.pagination`.
- Phase 1 training publication costs `0 JOD` with `0%` commission. `GET /api/opportunities`, `GET /api/jobs`, and company job responses include `is_featured`; public lists order featured posts first, then newest posts. A featured badge is shown only when `is_featured` is true.
- `POST /api/company/featured-checkout` buys five featured credits without selecting posts. It returns `data: { promotion_id, checkout_url, amount: "10.000", currency: "JOD", credits: 5 }`. CareerHub records 10.000 JOD; Stripe Checkout charges 1410 USD cents. The session and PaymentIntent metadata record the JOD display amount and USD charge. Checkout requires the Stripe secret; a failure returns `502` without exposing a raw Stripe error to the Arabic UI.
- `GET /api/company/featured-promotions/{id}?session_id=...` returns only the owning company's promotion with `remaining_credits`. With a session ID, it verifies the completed, paid USD session and confirms the credit purchase. The signed `POST /api/payments/webhook` also confirms it. Confirmation checks session ID, promotion reference, metadata, currency, and exact amount. Repeat confirmations are idempotent. Previously pending promotions with selected `post_ids` still feature those posts when confirmed.
- `GET /api/company/featured-credits` returns the authenticated company's `remaining_credits` and `can_buy` verification flag. Each paid promotion supplies five credits minus the number of post IDs recorded against it. `POST /api/company/jobs/{id}/feature` uses one credit to feature an active, unfeatured post owned by a verified company and returns `is_featured` plus `remaining_credits`. The operation locks the post and credit records in one transaction. Zero credits returns `402` with `FEATURE_CREDITS_EXHAUSTED`; invalid posts cannot spend credits.
- Phase 2 paid-course checkout uses `POST /api/seeker/courses/{id}/checkout` for an active verified provider's paid JOD course. It returns `data: { payment_id, checkout_url, gross_amount, currency: "JOD", status }`. Stripe test-mode Checkout charges the fixed equivalent of 1 JOD = 1.41 USD in USD cents, rounded to the nearest cent. The session and PaymentIntent metadata retain the JOD display amount and USD charge. A failed Stripe request returns a visible `502` without exposing the gateway error. An existing pending payment reuses its Checkout URL; a paid enrollment cannot be bought twice.
- `GET /api/seeker/courses/{id}/payment?session_id=...` returns the owning student's `status`, `payment_id`, `application_id`, `gross_amount`, `currency`, and `paid_at`. A supplied session ID is retrieved from Stripe and must match the payment ID, test session, paid state, USD currency and exact USD cents, plus the JOD display amount/currency and USD charge metadata, before confirmation. The signed `POST /api/payments/webhook` confirms the same transaction. Confirmation is idempotent and creates one application for the course. `POST /api/jobs/{id}/apply` returns HTTP `402` with `errors.course: ["COURSE_PAYMENT_REQUIRED"]` for an unpaid paid course; free courses continue to use the existing apply flow.
- `course_payments` records one student/course pair with 100% gross, 20% platform share, and 80% company share in JOD. These are accounting allocations, not Stripe Connect payouts. `GET /api/company/stats` returns company-scoped `course_revenue: { gross_amount, platform_share, company_share, paid_enrollments, currency: "JOD" }` and `featured_promotion_spend: { amount, purchases, currency: "JOD" }`, counting paid records only. `GET /api/admin/stats` and `GET /api/admin/payments` return the platform-wide `course_revenue` object and `featured_promotions: { amount, purchases, currency: "JOD" }`. Their currency totals include only the 20% course commission, the full paid promotion fee, and paid legacy plan payments; the 80% company course share is excluded. `revenue_sources` contains three JOD rows keyed `course_commission`, `featured_promotions`, and `legacy_payments`, each with `amount`, `transactions`, and `currency`. The legacy row covers JOD only; other legacy currencies remain separate in currency totals. Existing hiring chart arrays stay unchanged.
- `GET|PUT /api/company/profile` includes `provider_type` (`internship_provider` or `course_provider`). A company must close active opportunities before changing its provider type.
- `GET|POST /api/company/jobs` and `PUT|PATCH /api/company/jobs/{id}` serve company-owned opportunities as well as legacy jobs. A new typed provider post requires `title`, `content`, nonempty `target_major_codes[]` and `target_career_path_slugs[]`; `category_id` is optional. Course providers also require nonnegative `course_fee_amount` and a three-letter uppercase `course_fee_currency`. Internship details and duration, and course details, are optional. Active publishing requires a verified company; unverified companies may save closed drafts. Responses include `provider_type`, targets, practical details, and fee fields. Updates check ownership. Legacy `job` posts retain their existing behavior.
- Typed provider posts may include `required_academic_course_codes[]` with up to 100 distinct codes from the existing unique `courses.code` catalog. The field is optional and remains unchanged when omitted from an update. Old opportunities retain `null`; requirements are never inferred from their text or skill names. Opportunity responses include the codes as an array. A numerical academic match is available only when this list and both target lists are nonempty and the seeker has saved academic fields.
- Student registration needs no resume. A migration drops the legacy `seeker."resume url"` column only when every value is empty; when saved URLs exist, it preserves them and makes the column nullable for new registrations.

### Opportunity covers and technologies (Batch 7.4A)

- `POST /api/company/jobs` requires a `cover_image` file and 1–20 `technologies` for new training and course posts, including closed drafts. Send multipart form data. JPEG, PNG and WebP images must be at most 2048 KiB. The 16:9 ratio is a recommendation. The server generates the storage path.
- `PUT|PATCH /api/company/jobs/{id}` preserves omitted fields, including missing covers and technologies on older posts. Send a replacement via multipart POST with `_method=PUT` or `PATCH`. An explicit empty technology list clears the selection. Supply arrays as JSON arrays in JSON requests. In multipart requests use repeated `field[]` values or JSON-encoded lists for `technologies` and `required_academic_course_codes` (including `[]`).
- Technology names are trimmed, nonempty strings up to 50 characters, unique ignoring case. Keep punctuation and capitalization. Validation returns 422 with field errors. A different provider receives 404 for a valid edit of another provider's post.
- Opportunity resources and admin post details and provider records expose `post_type`, `cover_image_url` (public URL or null) and `technologies` (list, defaults to `[]`). Availability and ownership checks still apply. A missing image uses the client fallback.

## Internship interview practice

- `POST /api/jobs/{id}/interview-prep/generate` requires an authenticated, email-verified student. The ID is `job_posts.post_id` for an active internship from a verified, active provider. It returns `data.questions` with exactly six items. Each item has `id` (1–6), and `question`, `hint`, and `sample_answer` objects with `ar` and `en` strings. `data.source` is `ai` or `fallback`; `data.free_uses_remaining`, `data.access_active`, and `data.access_expires_at` describe access. Questions use the internship details and the student's saved major, completed courses, and credit hours. Reports are cached by student and content for 30 days. Each student gets one new session without payment, independently of the old AI quota. Reopening a cached session is free. After that, a new session requires a paid student interview pass.
- `POST /api/jobs/{id}/interview-prep/evaluate` has the same access rule and accepts `answers: [{ "id": 1, "answer": "..." }, ..., { "id": 6, "answer": "..." }]` in order. Empty answers are allowed for practice. It returns `data.readiness_score` (integer 0–100), bilingual `data.strengths` and `data.improvement_tips` arrays, and six `data.feedback` items with `id`, `score`, and bilingual `message`. Evaluation is local practice feedback based on answer detail and does not make a hiring decision or consume AI quota. No answers or reports are saved in MySQL.
- `GET /api/me` includes `data.user.interview_prep: { "free_uses_remaining": 0|1, "access_active": true|false, "access_expires_at": null|"..." }` for students. After the free session, a new generation without active access returns HTTP `402` with `code: "SUBSCRIPTION_REQUIRED"`, `price_monthly: 5`, `currency: "JOD"`, `free_uses_remaining: 0`, `auto_renew: false`, `billing_period_days: 30`, `plan_id`, and `checkout_target: "/api/payments/checkout"`.
- The active `student-interview-30-day` plan costs 5 JOD for 30 days. Stripe charges the fixed equivalent of 705 USD cents; Checkout and PaymentIntent metadata contain the JOD display amount/currency and USD charged amount/currency. The signed webhook and verified return check both amounts and currencies before activation. Renewal is manual, with no automatic charge. Access is based on a paid payment for that plan within the past 30 days, including historical USD 5 payments. A second checkout while access is active returns `409`. Purchasing this pass does not change the legacy Seeker Pro plan or old payment records. `seeker.free_interview_used` is the only new account column.

### Course enrollment lifecycle — Batch 7.1B

The following rules apply to existing course routes. The shared API envelope, role ownership, email verification and training workflows are unchanged.

- `PATCH|PUT /api/company/jobs/{id}` merges a partial edit with the stored fee. A switch between zero and positive fees returns 422 on `course_fee_amount` when there are existing applications or pending/paid payments. This also protects closed posts and ambiguous historical applications. A switch to training with that history returns 422 on `status`. Before the first registration or payment, either pricing mode is allowed. A positive JOD fee can change to another positive JOD fee. No edit reprices an existing session or payment.
- `POST /api/jobs/{id}/apply` rechecks the fee while the opportunity is locked. A paid course requires verified checkout (402); an already confirmed enrollment returns 409. A closed course rejects new applications with 404 and rejects new `POST /api/seeker/courses/{id}/checkout` requests with 422.
- Checkout reserves the current price before contacting Stripe. Reusing a pending URL returns the original `gross_amount`. New sessions for other students use the updated amount. `GET /api/seeker/courses/{id}/payment` and `POST /api/payments/webhook` verify the reserved amounts, currencies and session, even if the course price changed or the post closed after checkout began. Duplicate confirmation retains one enrollment. An expired or failed checkout does not establish enrollment.
- `PATCH /api/company/applications/{id}/status` is for training and legacy job applications only. For an owned course enrollment it returns 422 on `status` without changing notes, dates or stored status, and without sending a status notification. Other owners still receive 404. The stored value `Applied` represents enrollment, not a pending training decision. Use `job.provider_type=course_provider` in the existing application resource to display a read-only course record. Interview fields are null for courses. Validation messages for the pricing and status guards follow `Accept-Language: ar|en`.
- `GET /api/company/jobs`, `GET /api/company/jobs/{id}/applicants`, `GET /api/company/stats` and `GET /api/company/analytics` count confirmed course enrollments, including closed courses. An Applied record is eligible for a free course. For a paid course require a matching paid record with a payment timestamp, independent of the current positive fee. Use the payment confirmation date for paid activity and the application date for free activity. Ratings still use visible eligible reviews at their creation dates. Financial reports retain the amounts from paid transactions.
- `GET /api/seeker/courses/{id}/review` lets an enrolled student read their own eligibility and saved review after closure. Public listings and review submission/editing still require a public course. Provider review lists for owned closed courses, moderation, identity protection and owner deletion remain available under their existing rules.

## Phase 1 boundaries

### Course reviews and ratings — active API

**Reviewer identity.** `GET /api/seeker/courses/{id}/review` returns `share_profile` and `created_at` with the owner's saved review. This flag is independent of `is_visible`. `POST` sets `share_profile=true` on the server even when omitted. A supplied `share_profile` must pass both boolean and accepted validation on `POST` and `PUT` (true, 1 or "1"). False, null and invalid values return 422. `PUT` preserves the stored value when omitted. Only the enrolled author can explicitly publish a protected review's identity by sending `share_profile=true` with the edit. This change is one-way. Edits preserve moderation and send no creation notification.

Public, provider and admin list items include `verified_enrollment` from the existing confirmed enrollment check. `reviewer` contains the safe full name and `reviewer_image_url` contains a temporary signed link when a valid photo is available. With no photo, the URL is null and the UI uses initials. Identity requires a public identity flag, a visible review, confirmed enrollment, an active student and a public course. If a check fails or the name is unsafe, the list returns an empty `reviewer` and null `reviewer_image_url` for a generic student label. Responses exclude student IDs, storage paths and contact details.

`GET /api/course-reviews/avatar/{token}` serves the current profile image through a signed URL with an encrypted token valid for 15 minutes. A bad signature or expiry returns 403. The server rechecks consent, review visibility, enrollment, account and opportunity access, and file ownership on each request. Unavailable images return 404. Successful responses use private, no-store caching and a generic filename.

All paths below use the standard JSON envelope. `{id}` is `job_posts.post_id` for a course. Public access follows the active opportunity and verified, active provider rules. The student and company routes use Sanctum, role checks and verified email. Review ownership comes from the authenticated student.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/opportunities/{id}/reviews` | Published reviews, newest first, ten per page. |
| GET | `/api/seeker/courses/{id}/review` | `eligible` and the caller's nullable `review` with rating, comment and visibility. |
| POST | `/api/seeker/courses/{id}/review` | Publish with the author's identity (201). Duplicate 409, anonymous request 422. |
| PUT | `/api/seeker/courses/{id}/review` | Edit the owner's rating and optional comment. Explicit `share_profile=true` publishes a protected identity. Hidden content stays hidden. |
| DELETE | `/api/seeker/courses/{id}/review` | Remove the caller's review, including after closure. |
| GET | `/api/company/jobs/{id}/reviews` | Published reviews for an owned course, including closed courses. |
| GET | `/api/admin/course-reviews` | Optional `search` (course title or comment, max 100), `job_post_id`, `rating`, `visibility=visible,hidden` (choose one) and `page`. Includes review ID, course ID, title and visibility. |
| PATCH | `/api/admin/course-reviews/{reviewId}` | Set only `is_visible` (boolean). |

Writes require an integer `rating` from 1 to 5 and allow a nullable `comment` up to 1,000 characters (422 on invalid input). Creating and editing require an `Applied` course application for this student and post. A positive fee additionally requires a `paid` record with `paid_at` matching the application, provider, post and student. Ineligible submissions return 403. Unavailable courses and other owners' records return 404.

Public and owner lists return `course_title`, `average_rating` (null for no ratings), `reviews_count`, `distribution` keyed 1–5, `items` and `pagination` (current_page, last_page, total, per_page). Each item contains `reviewer` (safe display name or empty), `rating`, `comment` and `created_at`. Course items in opportunity, saved, academic recommendation and provider lists include the same published average and count. The provider's `course_review_created` notification contains only `opportunity_id` and `opportunity_title` and links to `/company/jobs/{id}/reviews` after ownership checks. Edits and moderation send no notifications.

### Notifications Center — active API

All four routes require a Sanctum token for `seeker`, `company`, or `admin`. The server derives the recipient from the token; the client cannot choose one. `GET /api/notifications?filter=all|unread&page=1&per_page=20` returns newest first in the shared success envelope as `data.items`, `data.unread_count`, and `data.pagination`. Each item contains a UUID `id`, event `type`, minimal `data`, `read_at`, `created_at`, and `target_available`. `GET /api/notifications/unread-count` returns `data.unread_count`. `PATCH /api/notifications/{id}/read` marks only the caller's item read and is repeat-safe. `PATCH /api/notifications/read-all` marks only the caller's unread items read. Missing or other-account IDs return 404. Notification targets are existing internal role routes; unavailable targets cannot be opened. The current `careerhub.notifications` table uses Laravel's polymorphic recipient columns and UUID IDs. Historical notification API descriptions below remain archived context.

Step 1A adds the study-plan JSON file. Step 1B removed obsolete CV, AI matching, saved-job, and notification endpoints without changing the database. The following historical endpoints remain unavailable: `/api/seeker/cv*`, `/api/seeker/recommendations`, `/api/seeker/saved-jobs`, `/api/seeker/jobs/{id}/toggle-save`, `/api/jobs/{id}/skill-gap`, `/api/company/applications/{id}/cv`, and `/api/company/applications/{id}/ai-review`. Saved opportunities and the Notifications Center now have active replacement endpoints documented above and below. Historical endpoint descriptions below are archived migration context, not current API promises. The active routes are defined in `backend/routes/api.php`. Existing Email OTP endpoints remain in force. Financial records must be retained.

---

## Legacy API contract during transition

# API Contract — Standardized JSON Responses

All API responses use one JSON envelope.

**Success**

```json
{ "status": "success", "message": "...", "data": { } }
```

**Validation or operational error**

```json
{ "status": "error", "message": "...", "errors": { } }
```

Validation errors return HTTP `422`. Unauthenticated and forbidden requests return `401` and `403`; missing resources return `404`; conflicts such as duplicate applications return `409`.

Paginated lists accept a one-based `page` query parameter (default 1). They return `data.items` and `data.pagination` with `current_page`, `last_page`, `per_page`, and `total`. Filters apply before pagination, and `total` counts matching records across all pages. Endpoints that support a configurable page size document `per_page` as a query parameter.

## 1. Unified Authentication

### `POST /api/login`

Request:

```json
{ "email": "string", "password": "string" }
```

Response `200`:

```json
{
  "status": "success",
  "message": "Login successful.",
  "data": {
    "token": "sanctum_plain_text_token",
    "role": "seeker | company | admin",
    "user": { "id": 1, "name": "...", "email": "..." }
  }
}
```

### `POST /api/register`

Request: `{ "role": "seeker | company", "name": "string", "email": "string", "password": "string", "password_confirmation": "string" }`. New passwords require at least 8 characters, uppercase and lowercase letters, a number, and a symbol.

Success returns HTTP `201` with `{ "status": "success", "message": "...", "data": { "token": "...", "role": "seeker | company", "user": { "id": 1, "name": "...", "email": "..." } } }`. Email must be unique across `admin`, `seeker`, and `companies`.

### Authenticated account endpoints

- `POST /api/logout` revokes the current Sanctum token.
- `GET /api/me` returns `{ "role": "seeker | company | admin", "user": { "id": 1, "name": "...", "email": "..." } }` inside `data`. Seeker user summaries also include a public `image_url` or `null`. The same seeker summary is used by login, signup, JSON Google OAuth, and account updates.
- `PUT /api/me/account` accepts `{ "name": "string", "email": "string" }` and returns the updated `{ "role": "seeker | company | admin", "user": { "id": 1, "name": "...", "email": "..." } }` inside the success envelope's `data`. Both fields are required; `name` is limited to 255 characters and `email` must be valid and globally unique across `admin`, `seeker`, and `companies`, excluding the current account. Legacy `admin.username`, `seeker.first name` / `last name`, and `companies.company_name` storage limits are enforced with field-level `422` errors.
- `PUT /api/me/password` accepts `{ "current_password": "string", "password": "string", "password_confirmation": "string" }`. The new password follows the registration strength rule and must match its confirmation. A wrong current password returns HTTP `422` with `errors.current_password`; success returns `{ "status": "success", "message": "Password updated successfully.", "data": { "updated": true } }`.
- Protected routes require `Authorization: Bearer <token>` and the matching account role.

### Email OTP verification (Seeker and Company)

New Seeker and Company accounts must verify their login email before using role-protected APIs. Existing accounts created before `EMAIL_OTP_ENFORCE_FROM` remain usable; changing their email requires verification. `data.user.email_verified` is a boolean in registration, login, `GET /api/me`, account updates, and role profile responses. Admin accounts are unaffected.

- `POST /api/auth/email-otp/send` requires a Seeker or Company Sanctum token and accepts optional `{ "locale": "en | ar" }`. It emails a six-digit code to the current account email and returns `data: { "email_verified": false, "cooldown_seconds": 60, "expires_in_seconds": 600 }`. An already verified account returns `email_verified: true`. One send per 60 seconds, three per ten minutes per account, and twenty per ten minutes per IP are allowed. A limit returns `429` with `code: "OTP_RATE_LIMITED"` and `retry_after` seconds. Delivery/configuration failures return `503` with `code: "MAIL_DELIVERY_FAILED"` or `"MAIL_NOT_CONFIGURED"`; no code is returned in JSON.
- `POST /api/auth/email-otp/verify` requires the same token and `{ "code": "123456" }`. It returns `data: { "email_verified": true }` after a correct, unexpired code. Codes expire after ten minutes, are stored hashed in cache, allow at most five incorrect attempts per code, and verification is rate limited. Invalid or expired codes return field-level `422` on `code`.
- Unverified Seeker/Company requests to their protected role endpoints return `403` with `code: "EMAIL_NOT_VERIFIED"`. `/api/me`, `/api/me/account`, `/api/me/password`, logout, and the OTP endpoints remain available so the account can recover.

For Gmail delivery, configure `MAIL_MAILER=smtp`, `MAIL_HOST=smtp.gmail.com`, `MAIL_PORT=587`, `MAIL_SCHEME=tls`, `MAIL_USERNAME`, `MAIL_PASSWORD` (a Gmail app password), and `MAIL_FROM_ADDRESS` in `backend/.env`, then clear Laravel's config cache. OTP sending refuses the `log` mailer so codes cannot enter `laravel.log`. The cache driver must persist between requests; no database schema change is required.

### Google OAuth

- `GET /api/auth/google/redirect` redirects to Google's consent screen. Optional query parameter `role` accepts `seeker` or `company`; it defaults to `seeker` for new accounts. The role is carried in encrypted, expiring OAuth state.
- `GET /api/auth/google/callback` uses the existing account and its role when Google's email already exists. Otherwise, it creates a seeker or company according to the state role. Existing inactive accounts are rejected.
- With `Accept: application/json`, callback success keeps the existing success envelope containing `token`, `role`, and `user`. For browser requests, redirect to `${FRONTEND_URL}/auth/callback#code=<one-time-code>`. No session credential, account data or role in the URL. The SPA removes the fragment immediately before exchange. The Google provider callback and the encrypted expiring role state stay stateless.
- `POST /api/auth/google/exchange` accepts JSON `{ "code": "<one-time-code>" }` only. The 64-character alphanumeric code expires after 60 seconds. A cache lock protects consumption of the hashed code. Store only the resolved account ID and role, using a shared, lock-capable cache across API instances. Recheck activity and maintenance before issuing a Sanctum session. Success returns the login envelope in the response body with `Cache-Control: no-store`. Missing or malformed codes return 422, expired/unknown/consumed codes return 401, inactive accounts return 403, maintenance for non-admin accounts returns 503, and excessive attempts return 429. Start a new Google login on failure. Never record callback or exchange values in logs.
- Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, and `FRONTEND_URL` in `backend/.env`. The local CORS origin is `http://localhost:5173` by default.

## 2. Seeker APIs

After seeker registration, the React client opens the four-step profile form at `/seeker/onboarding`; the Google callback also opens it when onboarding is incomplete. The form loads academic categories from `GET /api/categories`, saves supported profile fields through `PUT /api/seeker/profile`, and saves academic progress through `PUT /api/seeker/academic-profile`. It then opens `/seeker/dashboard`. Current onboarding has no resume upload or CV generation step. The Seeker Overview loads verified, active opportunities; it does not call AI recommendations.

- `GET /api/seeker/profile` returns the current seeker profile, public image URL, contact and specialization fields, skills, and profile strength. The strength score checks name, photo, major, city/location, phone, and biography. Historical CV fields are not returned.
- `PUT /api/seeker/profile` accepts optional `first_name`, `last_name`, `email`, `headline`, `bio`, `major`, `category_id`, `skills` (string array), `city` (up to 100 characters), `phone` (nullable string matching `^\d{10}$`), and HTTP(S) `linkedin_url`, `github_url`, and `portfolio_url` (up to 255 characters each). `biography`, `location`, and integer `phone_number` remain accepted for compatibility; a provided legacy integer must contain ten digits within the signed integer column range and is returned as a `phone` string. When both forms are sent, `bio`, `city`, and `phone` take precedence. Send `null` to clear optional profile fields or `[]` to clear skills. The saved response is the updated profile. The UI combines the chosen country and city into the existing `city` field.
- `POST /api/seeker/image` accepts seeker-authenticated `multipart/form-data` with an `image` file (JPG, JPEG, PNG, or WEBP, up to 2 MB). The profile and onboarding forms crop selected images to a square JPEG before upload. On success, returns the updated profile with `data.image_url` and replaces the previous uploaded image. Images use the Laravel public disk and require the `public/storage` link (`php artisan storage:link`).
- `GET /api/seeker/applications` returns the authenticated seeker's applications, status, job summary, and AI evaluation. Pass `page` and an optional case-insensitive `status` filter. `data.pagination` contains `current_page`, `last_page`, `per_page` (15), and the filtered `total`. `data.summary` contains account-wide `total`, `review`, and `shortlisted` counts. For checking application badges on a job results page, send up to 15 distinct `job_post_ids[]`; the results remain scoped to the seeker and omit `summary`.

## 3. Job Discovery and Applications

- `GET /api/categories` is public and returns all academic categories as `data.items`, with `id` and `name` per item, sorted by name then ID.

### `GET /api/jobs`

Pass `page` to select one of the 15-result pages. Optional `category_terms[]` accepts up to eight category-name search terms (50 characters each) and matches any of them before pagination. The landing page combines it with the existing keyword filter for specialization shortcuts.

Public endpoint. Optional query parameters: `keyword`, `category_id`, `major`, `location`, `salary_min`, `salary_max`, and `job_type` (exact standardized job type, case-insensitive on the configured MySQL collation). SQL filtering and pagination return only active job posts from active, verified companies. Results use `data.items` and `data.pagination`. Each job item includes `company: { id, name, image_url, verification_status, location }`; `image_url` maps to the company's nullable `logo_url`. The verified badge must be shown only when `verification_status` is `verified`.

### `POST /api/jobs/{id}/apply`

Seeker-only endpoint. The `id` is the `job_posts.post_id`; no request body is required. Success returns HTTP `201` with the application and AI report. A repeated application or a closed job returns HTTP `409`.

New application statuses are `Applied`, `Shortlisted`, `Interview Scheduled`, `Offered`, and `Rejected`. Existing rows may retain legacy status values; the additive migration does not rewrite them.

## 4. Company APIs

### Provider analytics

`GET /api/company/analytics?period=30` requires the verified company session. The server uses the authenticated company and its current provider type. Clients cannot select an owner. Only owned `internship` or `course` posts of the corresponding type qualify. Untyped companies receive `data: { provider_type: null }`. The existing stats response stays independent.

- `period` accepts `7`, `30` (default), `90` or `all`. Other values return 422. Calendar days include today through the request time in UTC.
- `data.provider_type`, `active` and `closed` describe the current inventory across all dates. The remaining fields describe activity in the period, including activity on now-closed posts.
- `total` counts applications for training or confirmed enrollments for courses. `trend` contains ordered `{date, count}` rows by day (YYYY-MM-DD) or month (YYYY-MM for all time). Zero buckets fill gaps. With no activity the array is empty. `popular` ranks up to five posts by that count as `{post_id, title, total}`, breaking ties by post ID.
- Training uses `applied_at` and the current `statuses` buckets from admin stats. **Acceptance Offer Rate** (نسبة عروض القبول) is `offer_rate` = 100 × applications currently Offered or Accepted / all applications submitted in the period, rounded to two decimals. No applications gives null. `majors` and `paths` contain `{id, name_ar, name_en, total}` with distinct applicants counted once per group using current profiles. Missing values have null identifiers and names.
- Courses count confirmed free applications at submission and eligible paid enrollments at verified payment time. `reviews_count` and `average_rating` cover visible reviews created in the period that still pass enrollment checks. The average weights each review equally and is null without ratings. `highest_rated` lists up to five courses with `post_id`, `title`, `average_rating` and `reviews_count`, ordered by average, then review count descending, then post ID ascending.

- `GET /api/company/profile` returns company details, `verification_status`, `profile_score` (0–100), the boolean `has_verification_document`, and `master_profile` (an object). Company profile responses and the company `data.user` from `GET /api/me` expose the same nullable logo URL under both `image_url` and `logo_url`. `culture` remains a plain string in the response.
- `POST /api/company/logo` accepts multipart `image` (JPEG, PNG, or WEBP, up to 2 MB). The company profile form crops a selected logo to a square JPEG before upload. Returns the updated profile with both logo URL fields. Replaces the previous managed logo on the public disk. Public logo URLs use Laravel's `public/storage` link.
- `POST /api/company/verification-document` accepts multipart `document` (PDF, JPEG, or PNG, up to 5 MB). Returns the updated profile with `has_verification_document: true`. Unverified companies enter the manual queue as `pending`. Pending and verified companies retain their current status when replacing a document. Documents are stored privately and their paths are omitted from responses. Invalid uploads return a field-specific `422`.
- `PUT /api/company/profile` accepts optional `company_name`, `email`, `industry`, `about`, `culture`, `location`, `website`, and `logo_url`; it recalculates `profile_score`. It also accepts partial `master_profile` with `username`, `phone_country_code`, `phone_number` (nullable string matching `^\d{10}$`), `headquarters_city`, `headquarters_country`, `linkedin_url`, `founded_date` (`YYYY-MM-DD`, 1800-01-01 through today), legacy `founded_year` (1800 through current year), `company_size` (`1-10`, `11-50`, `51-200`, `201-500`, `501-1000`, `1000+`), `business_model` (`b2b`, `b2c`, `b2g`, `nonprofit`, `mixed`, `other`), `workflow` (`project`, `agile`, `waterfall`, `lean`, `research`, `clinical`, `other`), `work_mode` (`onsite`, `hybrid`, `remote`, `flexible`), `tools[]`, and `benefits[]`. Industry remains a stored string; the UI offers bilingual select choices and preserves older values. The server merges partial changes and stores them in a versioned object within the existing `culture` field while returning the existing culture text unchanged. Company registration opens `/company/onboarding`, a five-step form using this endpoint, `PUT /api/me/password`, and `POST /api/company/logo`. Each Next action saves its step; the final Save action uploads the optional cropped logo.
- `POST /api/company/verify-request` changes an `unverified` company to `pending`.
- `GET /api/company/jobs` lists the authenticated company's posts.
- `POST /api/company/jobs` creates a job post. Required: `title`, `content`, and `category_id`. Optional: `location`, `job_type`, `required_skills` (string array), `experience_level`, `salary_min`, `salary_max`, and `status` (`active` or `closed`). Success returns HTTP `201`.
- `POST /api/company/jobs/ai-description` is company-only. Required: `title`; optional: `category_id` or `category`, `job_type`, `location`, `notes`, `experience_level`. It consumes one free company AI use (unexpired Pro is unlimited) and returns `data: { description, required_skills: [], source: "ai|fallback", free_ai_uses_remaining }`. Missing or failing Groq uses a structured local fallback. Exhausted quota returns the standard `402 AI_QUOTA_EXCEEDED` envelope.
- Company job creation defaults to `active`. Creating an active post or changing a closed post to `active` requires `verification_status=verified`; otherwise the API returns `422` with `errors.status`. Unverified companies may save closed drafts.
- `PUT|PATCH /api/company/jobs/{id}` updates an owned post; `DELETE /api/company/jobs/{id}` deletes it when it has no application or match history, otherwise closes it to preserve history.
- `GET /api/company/jobs/{id}/applicants` scopes results to the authenticated company's job post (`id` is `job_posts.post_id`). SQL filters before pagination with optional `status` and `sort=match_score|latest` (default `match_score` descending). Each candidate includes `image_url`, `headline`, `city`, and `has_cv`; each application includes `match_percentage` and the equivalent `match_score`, strengths, weaknesses, and interview questions.
- `GET /api/company/applications/{id}` returns one application only when its opportunity belongs to the authenticated company. It includes the registered candidate profile (contact, academic path, skills, biography, and public links) without passwords or private CV text. `application_responses` is an empty array because the current application action does not ask or store additional questions.
- `GET /api/company/applications/{application}/cv` downloads the attached private PDF or DOCX only when the application belongs to the authenticated company's job post. Missing application, CV, or file returns `404`.
- `POST /api/company/applications/{application}/ai-review` verifies company ownership, consumes the company's shared AI quota (active Pro is unlimited), refreshes the Groq match report or its structured fallback, persists the application and matching-job reports, and returns the updated application with `free_ai_uses_remaining`. Exhausted quota returns the standard `402 AI_QUOTA_EXCEEDED` envelope.
- `PATCH /api/company/applications/{id}/status` accepts `status=Applied|Shortlisted|Interview Scheduled|Offered|Rejected` and optional `interview_date`, `interview_link`, and `company_notes`. `interview_date` is required when status is `Interview Scheduled`; dates must be current or future, and links must be HTTP(S). The update notifies the seeker when the status or interview schedule changes.

## 5. Groq AI Analysis

`POST /api/jobs/{id}/apply` and `GET /api/seeker/recommendations?refresh=1` evaluate the seeker against the job post, its linked role, and parsed CV text. Groq uses the Chat Completions endpoint and structured JSON output. The API key is configured by `GROQ_API_KEY`; the configured model is set by `GROQ_MODEL` (`llama-3.3-70b-versatile` by default). Missing keys, timeouts, invalid responses, or upstream errors use a deterministic fallback and do not block the application. The seeker skill-gap request has the model retry described in section 9.

The persisted and returned evaluation schema is:

```json
{
  "match_percentage": 85,
  "strengths": ["Strong match with academic major", "Relevant project experience"],
  "weaknesses": ["Missing formal certification in X"],
  "interview_questions": [
    "Can you walk us through your experience with...?",
    "How would you handle...?"
  ]
}
```

## 6. Admin APIs

The admin-only seeker detail response (`GET /api/admin/users/seeker/{id}`) includes `interview_date`, `interview_link`, and `company_notes` on each `applications.items[]` row in addition to opportunity title, provider name, status, and application date. Optional details are `null` when absent.

`GET /api/admin/stats` and its `/api/admin/overview` alias include `active_by_specialization`: six ordered `{ key, count }` rows for `ai`, `cs`, `se`, `cyber`, `data_ml`, and `cis`. Each count is the number of active `job_posts` whose `target_major_codes` contains the mapped code. `ai` and `data_ml` both use `DS_AI`, so they intentionally share a count; the counts can overlap. Empty groups return `0`.

`GET /api/admin/job-posts` also accepts `specialization=ai|cs|se|cyber|data_ml|cis`. This filters `job_posts.target_major_codes` before pagination and combines with existing search, status, provider type, and legacy `category_id` filters. `ai` and `data_ml` both match `DS_AI`. List items from this endpoint and `GET /api/company/jobs` include `applicants_count`, calculated from linked `applications` records.

Admin lists filter in SQL before pagination. `GET /api/admin/stats` additionally returns `activity_daily`: seven chronological `{ date, seekers, companies, jobs, applications, events }` rows, including zero-activity dates, plus `activity_timezone`. Pending verification totals use `data.pagination.total` from the verification queue.

`GET /api/admin/users` accepts `verification_status=unverified|pending|verified` for companies. `GET /api/admin/users/{role}/{id}` returns account details without credentials. For `role=seeker`, it returns `image_url`, contact/location, headline, bio, skills, education, experience, projects, certifications, languages, `cv: {has_cv, file_name}`, `is_active`, `joined_at`, `applications_count`, and `applications: { items, pagination }`. `GET /api/admin/users/seeker/{id}?applications_page=1&applications_per_page=10` paginates applications newest-first (`applications_per_page` 1–50); each item has `id`, `job_title`, `company_name`, `status`, and `applied_at`. Private CV paths and parsed text are omitted. The admin-only route powers `/admin/seekers/:id`; the seeker uses the same profile-view component on `/seeker/profile`. For `role=company`, it returns `company_name`, `image_url` / `logo_url`, `email`, `industry`, `location`, `website`, `about`, `culture`, `verification_status`, `is_active`, `has_verification_document`, `joined_at`, `job_posts_summary: { total, active, closed, recent: [{ id, title, status, created_at }] }`, and `job_posts: { items, pagination }`. `GET /api/admin/users/company/{id}?jobs_page=1&jobs_per_page=10` paginates all that company's posts newest-first (`jobs_per_page` 1–50). Each `job_posts.items[]` contains `id`, `title`, `category`, `job_type`, `location`, `salary_min`, `salary_max`, `status`, `applicants_count`, and `created_at`; all stored statuses, including drafts, are preserved. Private verification-document paths are omitted. The admin-only route powers `/admin/companies/:id`; public job discovery continues to show verified active companies and jobs only. `PUT|PATCH /api/admin/users/{id}` with `role=seeker|company` accepts only account status; profile-edit fields return `422`. Self-deactivation and deactivation of the last active administrator return `422` with a `status` error. Job-post `search` matches company names too.

`GET /api/admin/settings` and `PUT /api/admin/settings` read/update the singleton `platform_settings` row. PUT requires `support_email`, integer `default_seeker_ai_uses` and `default_company_ai_uses` (0–1000), `company_verification_mode=manual`, `maintenance_enabled`, and optional `maintenance_message_ar`/`maintenance_message_en`. New accounts receive the role's configured free AI quota; existing balances remain intact. All verification requests enter `pending` for administrator review; a stored legacy `automatic` value does not approve requests. Public `GET /api/platform-config` exposes only support email and maintenance status/messages. During maintenance, non-admin operations return `503` with `code=MAINTENANCE_MODE`; admin routes, authentication entry, public config and Stripe webhooks remain reachable. Non-admin login and Google callback are denied.

`GET /api/admin/subscriptions` lists unexpired Pro seeker/company accounts, with optional `role=seeker|company`, `provider_type=internship_provider|course_provider`, `search`, and `per_page=1..100` filters. Company rows include `provider_type`.

- `GET /api/admin/stats` returns `total_seekers`, `total_companies`, `active_job_posts`, `total_applications`, `average_ai_match_score`, and `recent_activities` (up to 10 newest events, each `{ "type": "application | seeker_registered | company_registered | job_post_published", "occurred_at": "timestamp", "description": "...", "entity_id": 1 }`; company events also include `provider_type`). `description` contains the account name or opportunity title for localization; `job_post_published` is the historical event key for record creation and does not claim a draft was published. Events are sorted newest first.
- `GET /api/admin/overview` is an admin-only alias of `GET /api/admin/stats`. Both return these fields in `data`:
  - `training_providers`, `course_providers`, and `untyped_companies` count stored `companies.provider_type` values (`internship_provider`, `course_provider`, and legacy null/unknown values respectively). `total_companies` remains the count of all provider accounts.
  - `applications_by_status`: integer counts under `pending`, `reviewed`, `shortlisted`, `interview`, `accepted`, `rejected`, and `other`, including zero counts. Stored `Applied` and `Pending` map to `pending`, `Interview Scheduled` and `Interview` to `interview`, and `Offered` and `Accepted` to `accepted`. Other legacy values are counted under `other`. These are current statuses, not historical stage transitions.
  - `action_required`: `{ "pending_verifications": 0, "failed_payments": 0 }` with the counts of companies pending verification and payment records in failed status.
  - `revenue_breakdown`: one `{ "currency": "USD", "amount": "25.00", "transactions": 2 }` row per currency across paid legacy payments, paid featured promotions, and paid course platform shares. It uses the same currency aggregation as `GET /api/admin/payments` totals.
  - `total_revenue` remains available for compatibility and sums paid platform amounts across currencies. Use `revenue_breakdown` to keep currencies separate; amounts include live, demo, test, and unknown legacy modes and are not live-only revenue.
- `GET /api/admin/verifications` lists pending companies and includes `has_verification_document`. The same flag is available on `company_profile` from the admin users list and detail endpoints. It is true only when a private document exists at the company's authorized verification path. The Admin Companies verification-request view uses the equivalent SQL-filtered, paginated `GET /api/admin/users?role=company&verification_status=pending` so search and account-status filters work across all pending records; approval actions are shown only in that view.
- `GET /api/admin/companies/{id}/verification-document` downloads the current PDF or image as a private attachment. Admin authentication is required. Missing companies or files return `404`.
- `PATCH /api/admin/companies/{id}/verify` accepts `{ "verification_status": "verified | unverified" }` for any company. The Admin UI may label `unverified` as Rejected. `{id}` is the company's `company_id` (the same ID returned as `company_profile.id` on the admin users endpoint).
- `GET /api/admin/users` returns paginated `data.items` and `data.pagination`; supports `search`, `role=seeker|company|admin`, `provider_type=internship_provider|course_provider`, `status=active|inactive`, and `per_page=1..100`. Provider type filtering happens before pagination. User summaries never include credentials. Company entries include `provider_type` and `company_profile: { "id", "company_name", "industry", "verification_status", "provider_type" }`.
- `POST /api/admin/users` creates a seeker or company. Required: `{ "role": "seeker|company", "name": "...", "email": "...", "password": "..." }`; company creation also requires `provider_type=internship_provider|course_provider`. New passwords, including optional admin password updates, follow the registration strength rule. Optional profile fields include `industry`, `description`, `location`, `major`, and `category_id`. Email is checked globally across all account tables. Success is `201`.
- `PUT|PATCH /api/admin/users/{id}` requires `role=seeker|company|admin`. For seekers and companies, only `status=active|inactive` or `is_active` is accepted; profile changes are handled by their own authenticated profile endpoints. Admin account updates retain their applicable name, email, password, and status fields.
- `DELETE /api/admin/users/{role}/{id}` (`role`: `admin`, `seeker`, or `company`) deactivates the account while preserving its data.
- `GET /api/admin/job-posts` returns paginated `data.items` and `data.pagination`; supports `search`, `status=active|closed`, `category_id`, `provider_type=internship_provider|course_provider` (from the owning company), and `per_page=1..100`. Each admin list item includes its owning company's `provider_type`.
- `GET /api/admin/job-posts/{id}` returns one job post with `id`, `job_id`, `category_id`, `title`, `description`, `requirements` / `required_skills` (arrays from the linked standard job), `responsibilities`, `benefits`, `specialization`, `job_type`, `work_mode`, `experience_level`, `location`, `salary_min`, `salary_max`, `currency`, `status`, `created_at`, `updated_at`, and `applicants_count`. The `company` object contains `id`, `name`, `provider_type`, `logo_url`, `verification_status`, and `account_status`. `applicants` contains `items` and `pagination`; each item has application `id`, `seeker: { id, name }`, `status`, and `applied_at`. Query parameters `applicants_page` and `applicants_per_page` (1–50, default 10) paginate newest-first. Fields without storage in the current schema (`work_mode`, `currency`, `responsibilities`, `benefits`, `updated_at`) are `null`, never fabricated. This admin-only endpoint powers `/admin/jobs/:id`; `/api/admin/jobs` remains the standardized job-title catalog.
- `PUT|PATCH /api/admin/job-posts/{id}` accepts optional `title`, `description`, `category_id`, `location`, `salary_min`, `salary_max`, and `status=active|closed` (also `job_type` and `required_skills`).
- `DELETE /api/admin/job-posts/{id}` removes a post without history or closes it when applications/matches exist.
- `GET /api/admin/categories` returns paginated items and pagination; supports `search`, `category_id`, and `per_page=1..100`. `POST /api/admin/categories` requires `{ "category_name": "..." }`. `PUT|PATCH /api/admin/categories/{id}` updates `category_name`; `DELETE /api/admin/categories/{id}` deletes an unused category or returns `409` when seekers or standard jobs reference it.
- `GET /api/admin/jobs` returns paginated standard job items and pagination; supports `search`, `category_id`, and `per_page=1..100`. `POST /api/admin/jobs` requires `company_id`, `category_id`, `title`, `description`, `location`, and `job_type`, with optional `required_skills` array. `PUT|PATCH /api/admin/jobs/{id}` accepts those fields optionally. `DELETE /api/admin/jobs/{id}` deletes an unreferenced job or returns `409` if applications, matches, or job posts reference it.

All paginated admin list endpoints return `{ "items": [], "pagination": { "current_page": 1, "last_page": 1, "per_page": 25, "total": 0 } }` inside the standard `data` envelope.

## 7. Freemium Plans & Payments

Seeker and company profile responses include `plan`, `plan_expires_at`, and `free_ai_uses_remaining`. Accounts start on `free` with one AI use. Active Pro accounts have `plan=pro` and a future `plan_expires_at`; Pro permits unlimited new analyses. Cached AI reports do not consume quota.

When the free quota is exhausted, an uncached AI request returns HTTP `402`:

```json
{
  "status": "error",
  "code": "AI_QUOTA_EXCEEDED",
  "message": "Your free AI uses are finished. Choose a Pro plan to continue.",
  "errors": { "upgrade_plans": [{ "id": 1, "name": "Seeker Pro", "slug": "seeker-pro", "price": "9.99", "currency": "USD", "duration_days": 30, "features": [] }] }
}
```

- `GET /api/plans?role=seeker|company` returns active plans in `data.items`. Seekers see only `student-interview-30-day` (5 JOD for 30 days); the legacy Seeker Pro plan stays in historical payment records but cannot be bought again. Companies still see their active company plans.
- `POST /api/payments/checkout` (authenticated seeker/company) accepts `{ "plan_id": 1 }`. It creates a pending payment and returns `payment_id`, `status`, `gateway`, `checkout_url`, and `publishable_key`. With Stripe keys and webhook secret configured, it creates a card Checkout Session; missing Stripe configuration returns a clear `502` before creating a payment. With a blank secret in local/testing, it returns the authenticated demo checkout route.
- `GET /api/payments/demo-checkout/{paymentId}` returns plan/amount details and the confirmation method/URL for the owning account. `POST /api/payments/demo-confirm/{paymentId}` confirms only pending demo payments in local/testing environments when the Stripe secret is blank.
- `POST /api/payments/webhook` requires Stripe's `Stripe-Signature` header. Signed successful Checkout events must match a payment's session ID, amount, currency, and paid state before Pro activation; expired or failed Checkout events mark matching pending transactions as failed. Repeated events are idempotent.
- `GET /api/payments/history` returns only the authenticated seeker's or company's paginated payment history. After Stripe redirects to the success page, the frontend sends its optional `session_id` to this existing endpoint. The server retrieves that session from Stripe and immediately marks the owning pending payment paid when its status, account reference, amount, and currency all match. The signed webhook remains active for payments completed without a return visit.
- `GET /api/admin/payments` (admin only) returns the legacy paginated transaction list plus `totals` grouped by currency for paid platform income from all three sources, independent of page/status filter. Each total is `{ "currency": "USD", "amount": "25.00", "transactions": 2 }`. The response also has `revenue_sources` and `featured_promotions` as above. Transaction rows remain legacy plan payments and retain `mode=demo|live|test|unknown` from gateway/session ID for audit use; unrecognized legacy Stripe sessions are `unknown`. Admin transaction rows include `payable.provider_type` for companies. The Admin Payments UI shows the combined totals and omits gateway/mode columns. Optional filters: `status=pending|paid|failed`, `per_page=1..100`.
- Configure `STRIPE_KEY`, `STRIPE_SECRET`, and `STRIPE_WEBHOOK_SECRET` in `backend/.env`. Never commit live credentials.

## 8. Seeker CV Onboarding and Builder

CV files are stored on the private local disk. Parsed resume text remains private and is never included in API responses.

- `POST /api/seeker/cv/auto-fill` accepts `multipart/form-data` with `resume` (PDF or DOCX, maximum 10 MB). Extracted text preserves paragraph breaks. Groq returns strict JSON with `full_name`, `headline`, `email`, `phone`, `city`, `linkedin_url`, `github_url`, `portfolio_url`, `summary`, `skills[]`, `experiences[]` (`title`, `company`, `start_date`, `end_date`, `description`), `education[]` (`degree`, `institution`, `start_date`, `end_date`), `languages[]` (`name`, `level`), `certificates[]` (`title`, `issuer`, `date`), and existing `projects[]`. The service maps these to the saved seeker fields (`bio`, `experience`, `skills_grouped`, `certifications`, etc.). The summary stops at the next section heading, including `Core Competencies`, tools, `Experience & Internship`, and academic projects. Those sections populate their own structured fields; `Personal Information` is never added as a project. The local heading parser supplements empty AI section arrays, joins split date lines, trims trailing skill punctuation, and handles unavailable Groq. Contact lines and headings never become `bio`, and missing extracted fields preserve existing saved values. Success returns the updated seeker profile plus `data.cv_import: { "full_name": "...", "email": "..." }` for the CV Studio draft. These two identity values are for review and PDF output; uploading a resume never silently changes the account's login email or registered name. The response omits `parsed_cv_text`. This endpoint does not consume AI quota.
- `POST /api/seeker/cv/generate` accepts optional `full_name` and `email` for the generated PDF only, alongside `bio`, nullable `phone` matching `^\d{10}$`, `city`, `linkedin_url`, `github_url`, `education[]`, `skills_grouped[]`, `experience[]`, `projects[]`, `certifications[]`, and `languages[]`. It saves the structured sections, renders a private A4 PDF, updates the active CV path, parsed text, and profile strength, and returns `{ "profile": { ... }, "download_url": "..." }` inside `data`. The optional CV identity fields do not alter the account name or email. Existing imported CV phone strings remain readable until the user changes them; new manual submissions require exactly ten digits.
- Credential sections accept up to 30 entries each. Certification entries require `title` (max 255) and accept optional `issuer` (max 255) and `year` (max 50). Language entries require `language` (max 100) and accept optional `proficiency` (max 100). The lists are stored in nullable JSON columns on `seeker`.
- `POST /api/seeker/cv/rewrite` is seeker-only and accepts `{ "section": "summary | experience", "text": "...", "role": "...", "category": "..." }`. Context fields are optional (max 255 and 100 characters respectively). Summary text allows 10,000 characters. Experience takes one bullet per line, up to 20 non-empty lines of 1,000 characters each. Each valid request goes through the shared AI quota service before calling Groq. Free accounts spend one use, active Pro accounts do not, and exhausted accounts receive the standard `402 AI_QUOTA_EXCEEDED` envelope. Success returns `{ "rewritten_text": "...", "source": "ai | fallback", "free_ai_uses_remaining": 0 }` inside `data`. The fallback applies basic edits when the provider fails. The endpoint returns a suggestion without changing the saved CV.
- `GET /api/seeker/cv/download` streams the current generated PDF for the authenticated seeker. It returns `404` when no active generated PDF exists.

An additive migration adds nullable `phone`, `city`, `linkedin_url`, `github_url`, and JSON `education`, `experience`, `projects`, and `skills_grouped` columns to `seeker`. Existing rows and legacy columns remain intact.

## 9. AI CV Review, Job Skill Gaps, Saved Jobs, Notifications, and Analytics

- `POST /api/seeker/cv/analyze` reviews the active CV and structured profile. Success `data` contains `{ "ats_readiness_score": 0, "sections": [{ "section": "Skills", "strengths": [], "weaknesses": [] }], "missing_keywords": [], "actionable_edits": [] }`. Groq uses the configured model with a supported response format; a deterministic fallback is returned if Groq is unavailable. Results are cached by profile content for 30 days. Uncached analyses use the seeker AI quota and return the standard `402` `AI_QUOTA_EXCEEDED` payload after free use is exhausted.
- `GET /api/jobs/{id}/skill-gap` is seeker-only and compares the profile against that active job post. Success `data` contains `{ "match_percentage": 0, "missing_skills": [], "roadmap": [{ "step": 1, "action": "...", "focus": "..." }], "priority_topics": [], "interview_questions": ["..."], "source": "ai|fallback|unknown" }`; `roadmap` always contains exactly three steps and `interview_questions` contains four to six role-specific domain and behavioral questions. Older cached reports receive deterministic questions; `unknown` identifies a cached report without source metadata. Cached reports remain accessible without another quota charge. The UI labels fallback and unknown estimates. Results are cached by seeker, job, and profile content; uncached requests use the seeker quota. `refresh=1` bypasses the report cache and uses quota for a new Groq attempt. If the configured Llama model returns 404, the service retries once with `GROQ_FALLBACK_MODEL` (default `openai/gpt-oss-120b`) and still reports `source=ai` when valid model output arrives. Other provider failures return `source=fallback`; exhausted free quota returns the standard `402` response.
- `POST /api/seeker/jobs/{id}/toggle-save` toggles the seeker's saved-job state and returns `{ "saved": true, "job_post_id": 1 }`. `GET /api/seeker/saved-jobs` returns paginated `data.items` with a `job` summary and `saved_at` timestamp.
- `GET /api/notifications` returns the authenticated account's paginated notifications and `unread_count`. Each item is `{ "id": 1, "title": "...", "message": "...", "type": "...", "data": {}, "read_at": null, "created_at": "..." }`. `PATCH /api/notifications/{id}/read` marks only the caller's notification read; `PATCH /api/notifications/read-all` marks all of the caller's unread notifications read.
- A match score of at least 80% on a new application notifies the company. Application status changes and interview scheduling notify the seeker. Notifications are stored in the new polymorphic `notifications` table.
- `GET /api/company/stats` returns `active_jobs`, `total_applicants`, `shortlisted_count`, `interview_count`, `average_match_percentage`, and chart-ready `applicants_per_job` items (`job_post_id`, `title`, `applicants_count`, `average_match_percentage`).
- `GET /api/admin/stats` also returns chart-ready `jobs_by_category` (`category_id`, `category`, `count`) and `match_score_distribution` (`range`, `count`) arrays. Score buckets are `0-19`, `20-39`, `40-59`, `60-79`, and `80-100`.

The additive `applications` migration adds nullable `interview_date`, `interview_link`, and `company_notes` columns. New application records start at `Applied`; old application status values remain untouched. New `saved_jobs` and `notifications` tables are created with their indexes and foreign keys where applicable. This paragraph is retained as historical migration context; the active API is defined by the current routes and the current-contract sections above.
# Saved opportunities — active API

All routes require Sanctum, the seeker role and verified email.

| Method | Path | Response data |
|---|---|---|
| GET | `/api/seeker/saved-opportunities` | `items`, `saved_count`, `pagination` |
| PUT | `/api/seeker/saved-opportunities/{id}` | `job_post_id`, `saved: true` |
| DELETE | `/api/seeker/saved-opportunities/{id}` | `job_post_id`, `saved: false` |
| POST | `/api/seeker/saved-opportunities/status` | `saved_ids` |

List parameters are `provider_type`, `search`, `page` and `per_page` (maximum 100). Items contain `job_post_id`, `saved_at`, `available` and `opportunity` (null when unavailable). The unfiltered count includes unavailable bookmarks. Search and type filters match visible opportunities only. Status accepts up to 100 distinct `opportunity_ids` and returns only the caller's visible saved IDs. Saving requires a visible opportunity; repeated saves and removals are idempotent.
