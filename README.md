# CareerHub

CareerHub is a full-stack platform for technology learners and job seekers in Jordan. It connects them with courses, training, and practical opportunities from identifiable providers through a **React** frontend and **Laravel** backend. HU IT academic guidance is one supported path. Arabic (`ar`) is the default language alongside English (`en`).

---

## Tech Stack

* **Frontend:** React (Vite), Tailwind CSS, localization (`ar.json` / `en.json`)
* **Backend:** PHP, Laravel (RESTful API architecture), Laravel Sanctum authentication
* **Database:** Relational database with controlled migrations and seeders
* **Payments & AI:** Stripe Checkout & Webhooks (`mode=payment`), Groq AI integration for interview prep and career analysis

---

## Core Features

### 1. Role-Based Dashboards
* **Seeker Workspace (الطالب / الباحث عن فرص):** Lets learners browse opportunities and courses, see company logos and safe public details, apply, track applications, review academic progress where relevant, and practice AI-assisted interviews. An unverified seeker can correct their email on the OTP screen and receive a new code.
* **Company Dashboard (الشركة / مزود الدورات أو التدريب):** Supports separate Courses (`دورات`) and Training (`تدريب`) paths. Five-step onboarding collects a 10-digit `07` phone without country code, governorate and manual area, commercial registration/verification details, and a logo, with no password fields. Course providers explicitly agree to CareerHub's 20% share.
* **Admin Dashboard (الأدمن):** Reviews company commercial registration and verification items and oversees users, opportunities, moderation, plans, and payments.

### 2. Academic Courses & Study Plan
* Direct sidebar navigation (`Courses` / `Study Courses`) to `SeekerCoursesPage.jsx`, allowing students to view completed vs. remaining courses and track academic progress cleanly alongside career opportunities.

### 3. Freemium AI Interview Prep
* **Independent Free Trial:** Every seeker receives **one free AI interview prep session** tracked via `free_interview_used` on the seeker record, completely separate from the general AI analysis quota.
* **Cached Session Review:** Seekers can reopen and evaluate temporarily cached interview questions for the same opportunity without consuming extra sessions.
* **Clear Quota Visibility:** The interview panel displays available free trial or active plan status before initiating a session.

### 4. Stripe Billing (Manual 30-Day Renewal)
* **Student Interview Prep Plan:** Priced at **$5.00 USD for 30 days**, managed through the existing `plans` table and Stripe Checkout/Webhook pipeline (`mode=payment`).
* **Manual Renewal Model:** Grants 30 days of new interview prep sessions per successful payment with manual renewal (no complex recurring subscription tables or legacy `Seeker Pro` upgrade side effects).
* **Instant Activation:** Access is activated immediately once Stripe confirms payment without waiting for manual admin approval.

### 5. Design References (`design-refs/`)
* Layout and spacing reference assets under `design-refs/dashboard-layout/` guide all role dashboards while preserving CareerHub's exact color palette. Arabic uses RTL layout; numbers, codes, emails, and URLs stay isolated LTR, and user-facing labels replace raw slugs.

---

## Project Structure

```text
CareerHub/
├── backend/                  # Laravel API, services, models, migrations, seeders, and feature tests
├── frontend/                 # React application, pages, components, layouts, and locale files
├── design-refs/              # Layout and spacing reference assets for upcoming UI updates
├── AGENTS.md                 # Engineering and workflow rules
├── BUSINESS_RULES.md         # Domain and subscription business rules
├── API_CONTRACT.md           # API endpoints and response contracts
└── UI_UX_RULES.md            # Bilingual, RTL/LTR, and styling standards
```
