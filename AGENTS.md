# CAREERhub Agent Instructions

## Project Requirements
- Read [BUSINESS_RULES.md](BUSINESS_RULES.md) before proposing plans, prioritizing tasks, or writing code. Apply its execution order and state which activation, retention, trust, or paid conversion outcome the work serves.
- Read `REQUIREMENTS.md` before making application changes. Treat it as the source of truth for product scope, architecture, data model, and functional requirements.
- Current product direction: connect Jordanian technology learners and job seekers with course and training providers. HU IT academic guidance is one supported path, not the whole audience. Keep API roles `seeker`, `company`, and `admin`; use the role and provider labels in `REQUIREMENTS.md` for user-facing copy.
- Arabic (`ar`) is the default UI language. Follow `UI_UX_RULES.md` for RTL, isolated LTR numbers/codes/emails/URLs, translated labels rather than raw slugs, unified dashboard layouts from `design-refs/dashboard-layout/`, and the exact existing palette.
- Seeker AI interview prep is a separate 5 JOD, 30-day pass with manual Stripe `mode=payment` renewal. Stripe charges the fixed USD equivalent while the plan and payment record stay in JOD. Do not infer access from the general AI quota or legacy Seeker Pro. Company Courses and Training onboarding, 20% course-share agreement, and admin verification follow the current requirements and API contract.
- This is a monorepo: `backend/` contains the Laravel 12 REST API, and `frontend/` contains the React + Tailwind SPA. Keep `AGENTS.md`, `BUSINESS_RULES.md`, `API_CONTRACT.md`, `REQUIREMENTS.md`, and `UI_UX_RULES.md` at the repository root so both apps can share them; keep `.git/` at root.
- Run `php artisan`, Composer, Pint, and backend test commands from inside `backend/`. Laravel's environment file is `backend/.env`; do not move secrets into tracked files.
- The original MySQL `careerhub` schema contained `admin`, `applications`, `categories`, `companies`, `jobs`, `job_posts`, `matching_jobs`, and `seeker`. Later migrations retire some historical tables and CV columns. Read the exact migration order and columns in `REQUIREMENTS.md` before writing queries, models, migrations, or seeders.
- Preserve the existing MySQL database and its rows by default; schema work requires the approval defined in **Backend, Database & Advisory Policy** below. Eight ordered, table-guarded `create_*` migrations build the original schema on clean databases; on the existing MySQL database they skip all eight existing tables. Later migrations must be safe and additive unless the user explicitly authorizes a specific destructive operation.
- The split baseline migration order is `categories`, `admin`, `companies`, `seeker`, `jobs`, `job_posts`, `applications`, and `matching_jobs`. `2026_11_24_000000_create_existing_careerhub_schema.php` is retained as an empty historical marker for existing migration histories.
- `jobs` is the existing CAREERhub domain table. Do not install Laravel's database queue migration under that name.
- The existing schema needs additive authentication columns: `admin.password`, `seeker.password`, `companies.email`, and `companies.password`. Keep legacy columns, including `seeker.hashed password`, intact.
- Milestone 2 added `job_posts.status`, nullable `job_posts.job_id`, `job_posts.category_id`, and `job_posts.location`, salary/experience fields, `applications.job_post_id`, profile/verification fields, and `is_active` flags. Preserve historical migration records and existing application job links. Do not assume retired CV or matching columns exist in the current schema.
- New application statuses are `Applied`, `Shortlisted`, `Interview Scheduled`, `Offered`, and `Rejected`; preserve legacy statuses already stored in old rows. Job-post states are `active` and `closed`; company verification states are `unverified`, `pending`, and `verified`.
- Preserve existing column spellings and spaces such as `first name`, `last name`, `created at`, and `Phone_number` in SQL and Eloquent mappings.
- Use Laravel for the REST API, MySQL for persistence, Sanctum for token authentication, React for the SPA, and Tailwind CSS for styling, as specified in `REQUIREMENTS.md`.
- Keep backend responsibilities modular: use Controllers, Form Requests, Services, API Resources, Eloquent Models, and focused tests where appropriate.
- Preserve the unified login flow across Admin, Seeker, and Company roles. Enforce global email uniqueness across their account tables and role-based access control.
- Keep AI analysis behind a service boundary and validate structured Groq responses. Cache interview questions for 30 days by student, opportunity and context. Evaluation is local.
- Never place a real `GROQ_API_KEY` in tracked files. Read it from environment configuration and keep a no-key/timeout fallback that preserves the API report schema.
- Freemium quota and payment schema changes must follow the approval and data-preservation requirements in **Backend, Database & Advisory Policy**. Seeker/company accounts currently start with one free AI use. Enforce quota before uncached Groq calls, allow unexpired Pro plans, and preserve cached-report access.
- Keep Stripe credentials (`STRIPE_KEY`, `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET`) in environment configuration only. Verify webhook signatures and payment/session/amount/currency before upgrading accounts; keep payment history and only allow demo confirmation in local/testing when Stripe secret is blank.
- Keep API payloads aligned with `API_CONTRACT.md`; preserve the shared success/error JSON envelope.
- Google OAuth must remain stateless and validate its encrypted, expiring role state before using it; keep Google credentials in environment variables and limit CORS to the configured frontend origin. Browser redirects carry only a short-lived, single-use code in the fragment. Exchange it through `POST /api/auth/google/exchange` before issuing the session.
- The old CV generation, resume parsing, skill-gap, saved-job, and legacy notification endpoints are retired. The current Saved Opportunities and Notifications Center routes in `API_CONTRACT.md` are active. Keep their migration history and existing account data for compatibility; do not restore the retired service code as part of unrelated work.
- Seeker profiles use the active profile and image endpoints. Applications retain legacy statuses and job links without rewriting old rows.
- Keep application notes visible only to company users. The historical notification and match-score triggers are not active endpoints in the current platform.
- Keep `GET /api/company/stats` and `GET /api/admin/stats` chart arrays stable as specified in `API_CONTRACT.md`. The backend API contract is complete for React frontend integration.

## Backend, Database & Advisory Policy
- **Permitted Scope:** Backend work is permitted when a feature genuinely needs server-side persistence or new API capabilities. This includes changes to `backend/` routes, controllers, services, and models, plus safe additive migrations, subject to the approval requirement below. There is no blanket frontend-only restriction; respect any narrower scope explicitly requested for the current task.
- **Mandatory Approval Before DB/Backend Changes:** Before creating a migration file, preparing or executing any `php artisan migrate` command, altering a database schema, or adding a backend endpoint, first present a concise plan naming the affected tables, columns, endpoints, and intended data impact. Wait for explicit user approval of that plan before implementing or running those changes. Approval to inspect or propose improvements is not approval to implement them.
- **Strict Safety Guardrail:** Never run `migrate:fresh`, `migrate:reset`, `db:wipe`, raw `DROP` or `TRUNCATE`, or another destructive database operation unless the user explicitly instructs that specific destructive action. General feature approval does not authorize destructive database commands. Preserve existing data when using additive migrations.
- **Proactive Technical Advisory:** When reviewing a module or planning a feature, proactively identify relevant architectural bottlenecks, UX improvements, and missing high-value features. Explain the practical benefit, drawbacks, and affected scope so the user can decide before implementation. Present recommendations separately from approved work; do not implement advisory proposals without approval.

## UI and UX Requirements
- Read and follow `UI_UX_RULES.md` for every page and component. Its palette, spacing, typography, component styling, responsive behavior, and interaction states are mandatory.
- Do not introduce colors or styles prohibited by `UI_UX_RULES.md`.

## Code Reuse, Anti-Redundancy & Performance Hygiene
- **Search Before Create:** Inspect `frontend/src/components/`, `frontend/src/layouts/`, and `frontend/src/utils/` before adding a component, modal, or helper. Reuse or extend an existing module where it fits.
- **DRY Locales:** Keep shared UI labels such as `save`, `cancel`, `edit`, `delete`, `create`, `search`, `loading`, `actions`, `status`, `close`, and `confirm` under `common.*` in both locale files. Page-specific wording stays with its feature namespace.
- **Single API Client:** Make all frontend HTTP requests through `frontend/src/api/axios.js`; do not create separate Axios instances or call `fetch` for API requests.
- **Zero Bloat:** Do not install npm or Composer packages without explicit approval. Remove unused imports and safely confirmed dead files as part of the change that makes them obsolete.
- **Reusable Frontend Inventory:**
  - `frontend/src/components/`: `AuthVisualPanel` (shared authentication photography panel), `Button` (shared button states), `ConfirmProvider` (branded confirmation dialog), `Footer` (public site footer), `DashboardFooter` (dashboard footer), `FormField` (labeled form control), `GoogleAuthLink` (Google OAuth entry), `OpportunityCardInfo` (shared opportunity result card), `OpportunityMedia` (cover and technology chips), `LanguageSwitcher` (bilingual toggle), `Navbar` (public navigation), `ProtectedRoute` (role guard), `ModalShell` (animated modal backdrop and dismissal), and `PaginationBar` (compact paginated navigation).
  - `frontend/src/context/`: `PlatformConfigContext` loads public support and maintenance configuration from the API.
  - `frontend/src/layouts/`: `DashboardLayout` (authenticated dashboard sidebar and topbar shell).
  - `frontend/src/utils/`: `apiResponse.js` (API envelope and list extraction), `validationErrors.js` (Laravel 422 field-error extraction and normalization).

## General Working Rules
- Make focused changes that support the requested task and preserve existing project conventions.
- Do not expose credentials, tokens, or other secrets in source files or output.
- When changing behavior, update or add relevant automated tests and run the applicable checks when requested.

## Beginner-Friendly Minimalist Code Style
- Write all new or modified code so a very new beginner can understand it (مبتدئ جداً جداً جداً).
- Use straightforward, step-by-step logic, clear variable and function names, and short, easy-to-follow blocks. Prefer basic PHP/Laravel and React/JavaScript fundamentals such as `if/else`, `foreach`, straightforward Eloquent queries, `useState`, `useEffect`, and `.map()`.
- Avoid clever one-liners, complex abstractions, over-engineering, and hard-to-read patterns.
- Touch only the files and lines needed for the current request.
- Keep 100% of the required functionality complete while following this style; simplicity must not leave behavior unfinished.

## Anti-Premature-Completion & Proof-of-Work
- Do not claim any task is complete while it leaves placeholder data, unwired UI, or half-finished handlers. Every UI element must connect end-to-end to real application state or the documented API.
- **Mandatory Post-Edit Self-Audit:** Before reporting completion, run `git status` and inspect `git diff` across every modified file. Verify each prompt requirement against the code currently on disk.
- **Evidence-Based Final Report:** End every task report with a **Requirement-by-Requirement Verification Checklist**. Pair every requested item with its exact file path and component, function, or endpoint implementing it. Mark any unmet requirement explicitly as `INCOMPLETE`.
