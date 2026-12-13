# CareerHub Laravel API

This directory contains the CareerHub REST API. Product rules and the current route contract are maintained at the repository root in [BUSINESS_RULES.md](../BUSINESS_RULES.md), [REQUIREMENTS.md](../REQUIREMENTS.md), and [API_CONTRACT.md](../API_CONTRACT.md).

Run backend commands from this directory:

```powershell
php artisan test
php artisan route:list --path=api
```

The test suite uses an in-memory SQLite database configured in `phpunit.xml`. The local application uses settings from the untracked `.env` file. Preserve the existing MySQL `careerhub` database and follow [AGENTS.md](../AGENTS.md) before any migration or new endpoint.
