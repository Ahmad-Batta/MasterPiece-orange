# CareerHub Business Rules — Jordan Tech Learning and Opportunities

## Course enrollment lifecycle — Batch 7.1B

**P1 · Trust and retention.** A course enrollment is separate from a training application. Keep the existing `Applied` row for a successful free enrollment. A paid enrollment also requires the verified, paid, timestamped payment matching the application, student, course and provider. Use this same rule for enrollment counts, review eligibility, published ratings and provider analytics. Count free enrollments at application time and paid ones at payment confirmation. Keep the original confirmation date when filtering activity.

- Providers may change between free and paid before enrollment. Once a course has an enrollment, retain its pricing type. Pending payments reserve that type too. Preserve ambiguous older application or payment links for review. A course with this history cannot be converted to a training post.
- A new positive JOD price applies only to new checkouts. A student returning to an open session keeps the original quote. Verify the session against the amounts stored for that student. Preserve paid amounts, currency, 20%/80% shares and linked enrollments.
- Closing stops new applications and checkout sessions. Confirmed enrollments, payment records, reviews and provider reporting survive closure. An already issued session may still settle through normal payment verification. Public discovery, public review pages, reviewer identity and new or edited reviews keep their visibility requirements.
- Course enrollment has no shortlist, interview, offer or rejection step. Keep existing training decisions, notes, schedules and notifications for training. Closing a course or changing its price never cancels a registration or refunds money. Existing payment failure and expiration handling continues.
- Keep legacy statuses and payment links as recorded. Flag inconsistent records for manual review. A paid listing with no linked payment cannot by itself establish whether an old application was originally free. Never infer paid access or repair records automatically from today's price.

## Course reviews and ratings

Before a new course review is submitted, tell the student that their full name and current profile photo will be public. Show initials when a photo is missing. A student who previously withheld their identity keeps a generic label with no personal initials or photo until they explicitly confirm publication for that review. Saving a rating or comment alone preserves that protection. Publishing identity is a one-way choice. Show identity only on a visible review with confirmed enrollment, an active account and a publicly available course. Moderation is independent of identity publication. Show the verified enrollment badge only when the current enrollment check succeeds.

P1 trust and retention. Only students with confirmed enrollment can rate a course. A successful free application creates an `Applied` record. A paid course also requires the matching verified payment, linked application and payment timestamp. University study-plan progress cannot establish completion of a provider course. Training has no ratings.

Each student owns one review per course. Only published, still eligible reviews affect the count, average and star distribution. Students may edit their own content and delete their own review. An edit preserves moderation. Only admins may hide or restore a review. The provider receives one notification on successful creation, with no private student or payment data. Ratings have no effect on matching, enrollment, pricing or bookmarks.

## Saved opportunities

Verified students may save visible training and course opportunities from any career path. Saving has no application, enrollment, payment, academic-score, or provider-notification effect. Each student owns their own unique bookmarks. Unavailable opportunities expose no private details and may be removed from the saved list.

## Notifications Center

Notify only after successful business operations. A paid course enrollment is confirmed through the existing verified payment path, and repeated webhook processing must not add another enrollment notification. A free course uses the successful application path. An unchanged application status, repeated verification decision, or edit to an already active opportunity adds no notification. New opportunity alerts respect provider visibility and the student's selected career path, without restricting by major or backfilling old posts. Notifications provide information and never change eligibility, payment, or enrollment rules.

CareerHub serves learners and job seekers in Jordan's technology sector. It connects them with clear opportunities, tech training, and courses from identifiable providers. The HU IT study-plan journey remains a supported academic path, but it is not the limit of the platform's audience or catalog. The outcomes are learner activation, continued use, provider trust, and paid conversion for explicitly approved optional features.

## Execution order

1. **P0 — Learner activation.** A seeker signs up, verifies email, and can browse useful Jordanian tech opportunities and courses without a CV or payment. An HU IT student can also record a major, completed credit hours and courses, and a career path to receive elective guidance.
2. **P1 — Retention and trust.** Show provider identity, logo, useful public details, and verified status accurately. Let seekers apply and track opportunities. Keep completed courses current, explain prerequisite and credit-hour locks, and show relevant training and affordable courses. Never imply a course is currently offered or officially approved merely because it appears in a study plan.
3. **P2 — Paid conversion.** Offer the optional 5 JOD, 30-day AI interview-prep pass with manual renewal only after the free journey works. It uses Stripe one-time Checkout (`mode=payment`) with the fixed equivalent charge of 705 USD cents and is separate from general AI analysis quotas and legacy Seeker Pro. Preserve payment history. Do not put essential browsing, applications, or study-plan guidance behind payment.

## Phase 1 provider pricing

- Training providers (`تدريب`, `internship_provider`) publish training opportunities for free: **0 JOD posting fee and 0% commission**. Verification rules still apply. This supports provider activation and learner retention by keeping the training catalog open.
- A company may optionally buy **5 featured credits for 10 JOD**. A verified payment grants five credits; each active, owned opportunity uses one credit when the company chooses to feature it. Featured posts display a localized badge and sort ahead of ordinary posts in public listings. Promotion is separate from free publication and supports paid conversion.
- For paid courses (`دورات`, `course_provider`), students pay CareerHub first through Stripe Checkout in USD at the agreed fixed equivalent of 1 JOD = 1.41 USD. Show and record the course fee and 20%/80% shares in JOD. After verifying both the USD charge and JOD metadata, create the student's course application once. Free courses remain free to apply to. The split is an accounting allocation; provider payouts require a separate settlement workflow.
- Featured credit packs display and record 10 JOD while Stripe Checkout charges the agreed fixed equivalent of 1410 USD cents; verify both amounts and currencies before granting credits. Paid courses use JOD at 1,000 minor units per dinar for accounting and convert to USD cents for Stripe. A rejected payment must show an error.

## Supported students and paths

The six HU IT major codes are `DS_AI`, `BIT`, `CIS`, `CS`, `CYBER`, and `SE`. The six career path slugs are `fullstack`, `mobile`, `ai_data`, `cybersecurity`, `se_qa`, and `ui_ux_product`. Accounts retain the API role `seeker`; user-facing copy calls them students or opportunity seekers as appropriate. Show localized names, never raw slugs.

Elective classifications are `eligible_now`, `locked_prerequisite`, and `already_completed`. A lock states every missing course code and credit-hour threshold. Only major electives in the student's major and selected career path are recommended. Course tags are guidance, not a claim of an official HU career-path endorsement. The study-plan edition and source must be visible in the dataset so future plan revisions can be distinguished.

Academic opportunity matching is advisory: career path compatibility earns 50 points, completed required courses earn up to 40 points (`completed / required * 40`), and academic major compatibility earns 10 points. A student's desired career path is more important than their university major. Target majors are preferences; a different major must not hide a career-path-matching opportunity or prevent an application or course enrollment. Completed shared courses count by their existing unique codes across majors. Missing academic information leaves the score unavailable rather than inventing points. Keep publication, verification, authorization, payment, and other existing restrictions.

## Provider trust

Companies choose a Courses (`دورات`, `course_provider`) or Training (`تدريب`, currently `internship_provider`) path. Training includes practical opportunities; the existing API value stays for compatibility. The five-step provider onboarding collects contact and company details, a Jordanian phone number of exactly ten digits starting `07` without a country code, governorate plus a manually entered area, operating details, logo, and commercial registration/verification information. Password fields belong to account registration or account settings, not this onboarding flow. Course providers explicitly agree to CareerHub's 20% share of course revenue; record the first acceptance. Course offerings show a clear fee and currency, including free offerings. Opportunities state their target majors and career paths where the API requires them. Verification status remains distinct from provider type. Only active, verified providers are shown publicly under the current trust rule. Public profiles and opportunity cards may show logos and helpful provider details, but commercial registration, contact-person, commission, and private verification records stay private.

Admins review company identity, commercial registration, and other verification items, then approve or reject verification. They also oversee users, opportunities, moderation, and payments. Keep verification decisions separate from the provider's Courses or Training choice.

## Data and transition rules

Keep authentication, Sanctum, global email uniqueness, Google OAuth, and Email OTP working. Do not log secrets or OTP codes. Existing accounts and financial history require a deliberate transition before any live-data cleanup. Past test approvals do not authorize database resets or changes in a new batch. Follow the approval policy in [AGENTS.md](AGENTS.md) for schema and backend changes.

Phase 1 introduced the study-plan dataset, schema, and idempotent seeder. Phase 2 connected student recommendations and the opportunity catalog to the frontend. The active academic profile, recommendations, matching, and discovery endpoints are documented in [API_CONTRACT.md](API_CONTRACT.md).
