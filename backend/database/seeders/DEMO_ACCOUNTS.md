# CareerHub demo accounts

Run `php artisan db:seed` from `backend/` to populate the standard catalog and demo workflows, or run `php artisan db:seed --class=DemoDataSeeder` for demo records alone. Repeating either command preserves existing records. The existing admin account keeps its current credentials.

All accounts below use the password `DemoPass123!`.

| Role | Email | Scenario |
| --- | --- | --- |
| Company | company.tech.demo@careerhub.test | Verified, active jobs, applicants |
| Company | company.engineering.demo@careerhub.test | Verified, active jobs |
| Company | company.medical.demo@careerhub.test | Pending verification with sample document |
| Company | company.unverified.demo@careerhub.test | Unverified, closed draft |
| Seeker | seeker.tech.demo@careerhub.test | Complete CV, applications, notifications |
| Seeker | seeker.engineering.demo@careerhub.test | Engineering profile and applications |
| Seeker | seeker.business.demo@careerhub.test | Business profile and applications |
| Seeker | seeker.health.demo@careerhub.test | Healthcare profile and applications |
| Seeker | seeker.design.demo@careerhub.test | Design profile and applications |

The seed includes sample paid, failed, demo, and Stripe test-mode payment records. They do not represent real transactions and are excluded from live revenue. Company rejection is represented by the existing `unverified` status. The stored application statuses follow the current hiring pipeline. Generated CVs and verification files are demo assets.
