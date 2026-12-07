# CareerHub Business Rules — HU IT Guidance

CareerHub serves current students in the Hashemite University Faculty of Information Technology. Its outcomes are student activation, continued academic use, trustworthy opportunities, and eventual paid conversion only when a paid feature is explicitly designed and approved.

## Execution order

1. **P0 — Student activation.** A student signs up, verifies email, selects one of the six HU IT majors, records completed credit hours and courses, selects a career path, and receives a useful elective classification. The first recommendation must work without a CV or payment.
2. **P1 — Retention and trust.** Keep completed courses current, explain prerequisite and credit-hour locks, and show relevant internships and affordable courses from clearly identified providers. Never imply a course is currently offered or officially approved merely because it appears in a study plan.
3. **P2 — Paid conversion.** Consider optional paid guidance only after the free academic journey and provider opportunities work end to end. Preserve existing payment history during any transition. Do not make an essential study-plan recommendation depend on a payment or AI quota.

## Supported students and paths

The six major codes are `DS_AI`, `BIT`, `CIS`, `CS`, `CYBER`, and `SE`. The six career path slugs are `fullstack`, `mobile`, `ai_data`, `cybersecurity`, `se_qa`, and `ui_ux_product`. Student accounts retain the API role `seeker` for compatibility; product copy calls them students.

Elective classifications are `eligible_now`, `locked_prerequisite`, and `already_completed`. A lock states every missing course code and credit-hour threshold. Only major electives in the student's major and selected career path are recommended. Course tags are guidance, not a claim of an official HU career-path endorsement. The study-plan edition and source must be visible in the dataset so future plan revisions can be distinguished.

## Provider trust

Companies choose one provider type: `internship_provider` for practical student internships, or `course_provider` for career-skill courses with a clear fee and currency, including free or symbolic-fee offerings. Opportunities state their target majors and career paths. Verification status remains distinct from provider type. Student-facing publishing must honor the existing company verification rule until a replacement trust policy is explicitly approved.

## Data and transition rules

Keep authentication, Sanctum, global email uniqueness, Google OAuth, and Email OTP working. Do not log secrets or OTP codes. Existing accounts and financial history require a deliberate transition before any live-data cleanup. The user has explicitly requested `migrate:fresh --seed` for verification; that command is destructive and must run only against an isolated test database, never the existing `careerhub` database. Follow the approval policy in [AGENTS.md](AGENTS.md) for schema and backend changes.

Phase 1 builds the study-plan dataset, simple schema, and idempotent seeder. Phase 2 will implement student recommendations and opportunity APIs and then wire the frontend. The API target is documented in [API_CONTRACT.md](API_CONTRACT.md).
