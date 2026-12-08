# CareerHub

CareerHub is a full-stack recruitment, career readiness, and academic progress tracking platform built with a **React** frontend and a **Laravel** backend. It connects students/job seekers, companies, and platform administrators in a structured workflow with bilingual support—defaulting to Arabic (`ar`) alongside English (`en`).

---

## Tech Stack

* **Frontend:** React (Vite), Tailwind CSS, localization (`ar.json` / `en.json`)
* **Backend:** PHP, Laravel (RESTful API architecture), Laravel Sanctum authentication
* **Database:** Relational database with controlled migrations and seeders
* **Payments & AI:** Stripe Checkout & Webhooks (`mode=payment`), Groq AI integration for interview prep and career analysis

---

## Core Features

### 1. Role-Based Dashboards
* **Seeker Workspace:** Allows students and job seekers to manage their profile, browse and apply for internships or job opportunities, track application statuses, review academic course progress, and practice AI-assisted interviews.
* **Companies Dashboard:** Enables employers and training providers to publish opportunities, review candidate applications, and manage recruitment pipelines.
* **Admin Dashboard:** Provides platform oversight, user and company management, plan configuration, and payment monitoring.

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
* Layout and spacing reference assets are organized under `design-refs/dashboard-layout/` to guide future structural updates for the Admin and Companies dashboards while preserving CareerHub's exact color palette, business rules, and existing logic.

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