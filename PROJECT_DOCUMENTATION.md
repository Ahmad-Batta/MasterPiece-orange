# CareerHub Project Documentation

| Metadata | Details |
| --- | --- |
| Prepared By | Ahmad Bata |
| Academic Context | Coding Academy by Orange |
| Date | 12 December 2026 |
| Project | CareerHub |

## 1. Introduction

CareerHub is a platform for technology learners and opportunity seekers in Jordan. It connects them with companies and providers of practical training and courses. Seekers discover relevant offerings, review provider details, apply, and track their applications. Providers publish opportunities and manage applicants. Administrators oversee verification, accounts, the catalog, opportunities, payments, and platform settings.

The platform supports Arabic as its default interface language and English as an alternative. Arabic pages use a right-to-left (RTL) layout, while numbers, dates, codes, email addresses, and URLs keep left-to-right (LTR) order for readability. The HU IT study-plan journey is one supported academic path within the broader platform.

## 2. Problem Definition

Learners often search across disconnected sources for training, courses, and practical opportunities. It can be difficult to compare offerings, understand requirements, confirm provider identity, and follow the status of an application. Companies and training providers also need a clear place to maintain offerings and review candidates. Administrators need reliable tools for checking provider information and managing platform content.

CareerHub addresses these problems with separate journeys for seekers, providers, and administrators. Public provider profiles communicate useful identity information, while verification decisions remain under administrator control. Seekers can browse and apply without purchasing optional services.

## 3. Proposed Solution

CareerHub combines a responsive web application with a REST API and relational data storage. The seeker dashboard separates training opportunities from course offerings. Each opportunity has a detail view with provider information and relevant requirements. Seekers can apply to eligible opportunities and monitor their applications. Paid course applications follow a confirmed checkout flow.

Providers complete guided onboarding, submit verification information, maintain their profiles, publish and edit opportunities, review applicants, and update application outcomes. They can also choose to feature eligible opportunities through a credit-based promotion workflow. Administrators review verification requests and manage accounts, catalog entries, opportunities, payments, and platform settings.

Shared dialogs handle confirmation, applicant status, billing, interview preparation, and image cropping. The interface follows the active language direction and isolates LTR values inside RTL screens.

## 4. Key Objectives

1. Make training and course offerings easy to discover through separate entry points.
2. Support useful filtering by offering type, major, and career path, with category and location discovery controls planned for further development.
3. Give seekers a clear path from opportunity details to application and status tracking.
4. Let providers manage opportunities, applicants, and account information in one dashboard.
5. Build trust through provider identity, private verification documents, and administrator review.
6. Support optional checkout, interview access, course enrollment, and featured promotion workflows with verified payment states.
7. Handle profile images, provider logos, and private documents with appropriate upload and access controls.
8. Provide a consistent bilingual experience with RTL and LTR direction handling.

## 5. Technology Stack and Architecture

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React, React Router, and Vite | Build the single-page application and its public, seeker, provider, and administrator routes. |
| Styling and localization | Tailwind CSS and i18next | Provide responsive components, translated labels, and language-aware direction. |
| Interface behavior | Shared components, Motion, GSAP, and Lucide icons | Keep dialogs, feedback, navigation, and restrained animation consistent. |
| API and authentication | Laravel REST API and Laravel Sanctum | Handle business logic, token authentication, and role-based access. Email verification and Google sign-in are also supported. |
| Server structure | Controllers, Form Requests, services, API resources, and Eloquent models | Separate validation, workflows, data access, and API responses. |
| Database | MySQL | Store accounts, providers, catalog records, opportunities, applications, verification states, and payment history. |
| Payments | Stripe Checkout and verified webhooks | Confirm paid access, course applications, and promotion credits before fulfillment. |
| AI | Groq through Laravel services | Support interview preparation and existing analysis features, with validated responses and fallback behavior. |
| Files | Laravel filesystem storage and browser-based image cropping | Store public logos separately from private verification and resume files; prepare cropped profile images before upload. |

The API uses the roles `seeker`, `company`, and `admin`. Course and training providers share the `company` role. The backend enforces ownership, verification, payment, and access rules.

## 6. User Roles

### Seeker

Seekers register, verify their email, and complete a profile. They can explore training and course offerings in separate dashboard areas, review provider and opportunity details, apply where eligible, and track applications. HU IT learners can record academic progress and receive elective guidance. Interview preparation and account settings are available through the seeker experience. Paid features use a separate checkout flow and do not block basic discovery or applications.

### Company / Training Provider

Providers choose a course or training path during onboarding, complete a public profile, upload a logo, submit verification information, and request administrator review. They create and edit owned opportunities, manage their status, review applicants, update application outcomes, and maintain account settings. Eligible opportunities can be featured through promotion credits. Provider type and verification state are distinct.

### Admin

Administrators review provider profiles and private verification documents, approve or reject verification, and manage platform accounts. They inspect seeker and company profiles, maintain categories and standard job records, oversee opportunities and payments, and update platform settings. Private verification information is available only through authorized administrative workflows.

## 7. Features and Functionalities

### Discovery and applications

- Public opportunity listings and detail pages show offering information and safe provider details. The seeker dashboard provides separate views for training and course offerings.
- The current opportunity listing filters by provider type, major, and career path. Seeker-facing category and location filters remain a future improvement.
- Seekers can apply to eligible free offerings and view their application history. Paid courses use checkout and payment confirmation before the application is created.
- The academic journey records completed courses, completed credit hours, major, and career path. Elective guidance explains eligibility and prerequisite restrictions without presenting study-plan guidance as a currently available offering.

### Provider workflows and dialogs

- Guided onboarding and profile screens collect provider identity, operating details, a logo, and verification information. An image-cropping dialog prepares logos and seeker profile photos before upload.
- The provider opportunities screen includes a create/edit dialog and status controls. Applicant list and detail screens show candidate information. An applicant-status dialog updates application outcomes; company notes remain restricted to provider users.
- A billing dialog supports optional promotion credits and other eligible purchases. The opportunities screen shows available credits and lets a provider feature an owned active opportunity. Featured offerings receive a visible badge and listing priority.
- An interview-preparation dialog supports practice and evaluation. Additional paid access follows a separate checkout and manual renewal flow, independent of general AI analysis access.

### Administration and shared interactions

- Account-management dialogs support administrator review and account changes. Company detail views support verification decisions and authorized document access.
- Catalog dialogs manage categories and standard job records. Other administrator screens cover opportunities, payment history, overview statistics, and platform settings.
- A shared confirmation dialog protects consequential actions. A common modal shell provides consistent dialog presentation and dismissal behavior.

### Payments and files

- Checkout has success, cancellation, and failure states. The server verifies payment sessions, signed webhook events, ownership, and expected payment details before granting access or credits. Cancelled or rejected payments do not fulfill a purchase.
- Course payments record the course transaction and the platform/provider allocation. Provider payout settlement is a separate workflow.
- Provider logos are public media. Verification documents are stored privately. The codebase also contains a service for private resume and generated CV storage, although its CV endpoints are not registered in the current API routes.

## 8. Future Features

1. **Improved matching:** rank opportunities for seekers and candidates for providers using relevant skills and academic progress, with clear explanations and safeguards for quality.
2. **Verified outcomes and certificates:** let providers document completed training and courses, with moderation to support trust.
3. **Real-time notifications:** deliver application, interview, and verification updates promptly, with user-controlled preferences.
4. **Advanced analytics:** give providers and administrators deeper insight into applications, demand, and outcomes while protecting personal data.
5. **Expanded discovery controls:** add seeker-facing category and location filters to make relevant offerings easier to find.
