# CareerHub

CareerHub is a full-stack web platform built for technology learners and opportunity seekers in Jordan. It connects learners with training providers, course providers, and practical opportunities through structured workflows for seekers, companies/providers, and platform administrators[cite: 1, 2, 3].

## Overview

- **Bilingual RTL/LTR Experience:** Defaults to Arabic (`ar`) with a right-to-left (`RTL`) layout and supports English (`en`), while keeping numbers, dates, codes, emails, and URLs isolated in left-to-right (`LTR`) order for clear readability[cite: 1, 2].
- **Separated Offering Types:** Distinguishes between practical training opportunities and course offerings across discovery views, provider onboarding, and administrative oversight[cite: 1, 3].
- **Role-Based Workflows:** Provides dedicated journeys for **Seekers**, **Companies (Training & Course Providers)**, and **Administrators** backed by a REST API and relational database[cite: 1, 2, 3].
- **Academic & Career Alignment:** Supports HU IT academic progress tracking alongside opportunity discovery across CareerHub's core technology specializations[cite: 1, 2, 3].

## Tech Stack

- **Frontend:** React, React Router, and Vite for single-page public, seeker, provider, and admin routes[cite: 2]
- **Styling & Localization:** Tailwind CSS and i18next (`ar.json` / `en.json`) for responsive UI and language/direction handling[cite: 2, 16]
- **UI & Interactions:** Shared modal/confirmation components, Motion, GSAP, and Lucide icons[cite: 2]
- **Backend & Auth:** PHP and Laravel REST API with Laravel Sanctum authentication, email verification, and Google sign-in[cite: 2]
- **Database:** MySQL storing accounts, providers, opportunities, applications, verification records, and payment history[cite: 2, 16]
- **Payments & AI:** Stripe Checkout with verified webhook handling, and Groq AI integration supporting interview preparation and guidance[cite: 2, 16]
- **Storage & Media:** Laravel filesystem storage separating public logos from private verification and document files, with browser-based image cropping[cite: 2]

## Core Features

### 1. Seeker Workspace
- Explore training opportunities and course offerings separately, inspect offering and provider details, apply to eligible offerings, and track application history and statuses[cite: 1, 3].
- Filter offerings by offering type, major, and career path[cite: 3].
- Track completed courses, completed credit hours, major, and career path for HU IT learners[cite: 3].
- Practice with AI-assisted interview preparation and manage profile details and account settings[cite: 3].

### 2. Company / Training & Course Provider Workspace
- Complete guided onboarding choosing a **Training** or **Course** path, set up a public profile, upload a logo, and submit verification details for admin review[cite: 3].
- Create, edit, and manage opportunity/course listings, review applicants, update application outcomes, and maintain account settings[cite: 3].
- Use optional promotion workflows to feature eligible active opportunities with a visible badge and listing priority, and manage billing/credits through server-verified checkout states[cite: 2, 3, 4].

### 3. Admin Workspace
- Review provider profiles and private verification documents, approve or reject verification requests, and manage user/provider accounts[cite: 3].
- Monitor live overview metrics, specialization distributions, opportunities, applications, payment records, and platform settings[cite: 2, 3, 4].

## Design Reference

- **Figma Design:** [CareerHub on Figma](https://www.figma.com/design/wY8Zi4ynoFB02nDXu8J0hm/CareerHub?node-id=0-1&t=IyiSG3cgd8ihwr8A-1)[cite: 16]

## Project Structure

- `backend/` — Laravel controllers, form requests, services, API resources, Eloquent models, migrations, seeders, and feature tests[cite: 2, 16]
- `frontend/` — React application, routes, pages, shared components, layouts, and localization files[cite: 2, 16]