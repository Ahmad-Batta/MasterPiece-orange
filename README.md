# CareerHub

CareerHub is a bilingual recruitment and career platform for job seekers and employers across academic disciplines. The React and Tailwind CSS single page app supports Arabic (RTL) and English (LTR). It connects to a Laravel 12 REST API with Sanctum authentication, MySQL persistence, and Groq for AI features. Job seekers, companies, and admins use the same sign-in page and have dedicated workspaces.

## Repository structure

| Path | Contents |
| --- | --- |
| [`backend/`](backend/) | Laravel API, migrations, seeders, and automated tests |
| [`frontend/`](frontend/) | React SPA built with Vite, with role dashboards and Arabic and English translations |
| [`BUSINESS_RULES.md`](BUSINESS_RULES.md) | Marketplace trust, activation, and freemium rules |
| [`UI_UX_RULES.md`](UI_UX_RULES.md) | Design system, accessibility, and RTL/LTR conventions |
| [`API_CONTRACT.md`](API_CONTRACT.md) | Endpoints, request and response formats, and error codes |

## Implemented features

Public job listings, dashboard lists, and notifications use server-side pagination with shared smart-ellipsis page controls in Arabic and English.

### Job seeker

- Onboarding supports uploading an existing CV or starting with a blank one. Job seekers can update their profile, photo, skills, and links, and see their profile strength.
- **AI CV Studio** includes a multi-section editor, PDF and DOCX auto-fill, and AI rewrite suggestions for the summary and experience bullets. Saving a CV persists structured sections, including certifications and languages, on the server. The studio shows a live A4 preview and exports it through an isolated browser print dialog. Choose **Save as PDF** in the dialog. The server can also generate and serve a private PDF for the saved CV.
- Job discovery shows active listings from active, verified employers. Search and filters help narrow results. Job seekers can apply, track application status and interview details, and update their account and password.

### Company

- The overview shows verification status, active jobs, applicant counts, remaining AI quota, and recent applicants. The profile uses shared drag-and-drop controls for the company logo and verification document. The logo appears as `image_url`, with `logo_url` also returned by the API. Verification documents stay private and go to the admin review queue for unverified companies.
- **Job management** supports creating and editing posts, changing their status, and removing or closing them. Publishing or reactivating an active listing requires company verification. The **AI Job Description Writer** drafts a description and required skills for review before publishing.
- **AI Applicants Screening** ranks applicants by match score and also supports sorting by newest and filtering by application status. Companies can read strengths, weaknesses, and tailored interview questions, request a fresh AI review, download a private CV for an application to one of their own job posts, and update application status or schedule an interview. Account and password settings are available in the company workspace.

### Admin

The dashboard has seven navigation sections. Active Pro subscriptions are a tab within Payments & Subscriptions.

| Section | What admins can do |
| --- | --- |
| Overview (`/admin`) | View platform metrics, charts, and recent activity |
| Accounts (`/admin/users`) | Search accounts, create seeker accounts, edit account details, and manage account status |
| Companies & Verification (`/admin/companies`) | Manage company accounts, download private verification documents, and approve or reject verification |
| Categories & Job Titles (`/admin/catalog`) | Manage academic categories and standard job titles |
| Job Posts (`/admin/jobs`) | Search, edit, close, and moderate published or closed vacancies |
| Payments & Subscriptions (`/admin/payments`) | Review payment history and active Pro subscriptions |
| Platform Settings (`/admin/settings`) | Configure support contact, starting AI allowances, company verification mode, and maintenance settings |

## AI quota and billing

Seeker and Company accounts each have a shared free AI allowance for their quota-controlled tools. New accounts receive the allowance configured for their role in Platform Settings. For example, Seeker CV rewrites and Company job-description drafts and applicant re-reviews use their account's remaining allowance. Active Pro accounts can make new analyses without spending free uses. Cached reports remain available without another charge, and onboarding CV auto-fill is quota-free.

When a quota-controlled request exceeds the available allowance, the API returns HTTP `402` with `AI_QUOTA_EXCEEDED`. The SPA opens its upgrade dialog with plans for the current role. Checkout uses Stripe when configured, and Pro activates after the server verifies the payment. Local and testing environments can use demo checkout when `STRIPE_SECRET` is blank. Active plans come from the database and are seeded by `PlansSeeder`.

## Local setup

Use PHP 8.2 or newer within the Composer constraint, Composer, MySQL, and Node.js 22+ with npm. Enable PHP's `pdo_mysql` driver for the application and `pdo_sqlite` for the test suite.

### 1. Start the Laravel API

From the repository root, install dependencies in PowerShell:

```powershell
cd backend
composer install
```

For a new local environment, create `.env` and generate the application key:

```powershell
Copy-Item .env.example .env
php artisan key:generate
```

On Bash, use `cp .env.example .env` for the copy step. Create a local MySQL database named `careerhub`, or use a database you already prepared, and set `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` in `backend/.env` to match. Set `APP_URL=http://localhost:8000` so uploaded logo URLs point to the local API host, and keep `FRONTEND_URL=http://localhost:5173` for the SPA's origin.

Still in `backend/`, apply the migrations and create the public storage link:

```bash
php artisan migrate
php artisan storage:link
```

If the storage link already exists, use the existing link. It serves public logos and profile images. Verification documents and CVs use private storage.

For a **disposable local demo database**, run `php artisan db:seed` to populate demo accounts, categories, jobs, and plans. The seeded admin login is `admin@careerhub.com` with password `password`. The seeder can reset demo credentials on matching accounts, so keep it on a disposable database. Verify a sample company in the admin dashboard before expecting its active posts to appear in job discovery. To populate only the upgrade plans, run `php artisan db:seed --class=PlansSeeder`.

Optional integrations in `backend/.env`:

- **Groq:** Set `GROQ_API_KEY` to enable provider-backed AI. The default model is `gpt-oss-20b`. Supported AI flows use fallback responses when the provider is unavailable.
- **Stripe:** Set `STRIPE_KEY`, `STRIPE_SECRET`, and `STRIPE_WEBHOOK_SECRET` for Stripe checkout. Configure Stripe to deliver signed events to `/api/payments/webhook` on the API host. Leave `STRIPE_SECRET` blank to use local demo checkout.
- **Google sign-in:** Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and register `GOOGLE_REDIRECT_URI=http://localhost:8000/api/auth/google/callback` with Google for local development. Keep credentials in the local `.env` file.

Start the API in this terminal:

```bash
php artisan serve
```

### 2. Start the React SPA

From the repository root in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The SPA defaults to `http://localhost:8000/api`. To override it, copy `frontend/.env.example` to `frontend/.env`, set `VITE_API_URL` to the API base URL ending in `/api`, and restart Vite. If the dev server uses another origin, update `FRONTEND_URL` in `backend/.env` to match.

### 3. Verify the code and build

Run the backend suite from `backend/`:

```bash
php artisan test
```

The PHPUnit configuration uses an in-memory SQLite database for tests.

Build the SPA from `frontend/`:

```bash
npm run build
```

Vite writes the production assets to `frontend/dist/`.
