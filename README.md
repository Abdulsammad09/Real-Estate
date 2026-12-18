# Real Estate SaaS — Phase 1

Multi-tenant SaaS. Each agency gets a website and a panel.

| Folder | App |
| --- | --- |
| `backend/` | Laravel 13 JSON API only. No Blade UI. |
| `frontend/` | Next.js 16 (App Router, TypeScript, Tailwind). All UI, including admin. |

One Laravel project serves public, panel, and admin APIs from one API domain. Admin panel UI uses shadcn/ui. Styling uses Tailwind CSS. Bootstrap is not used.

## Local requirements

- PHP 8.3+ (this machine: Laragon PHP 8.3.33)
- Composer
- MySQL 8 (Laragon MySQL 8.4.3 on `127.0.0.1:3306`)
- Node.js 20+

## Database

Created on Laragon. Credentials are Laragon defaults.

| Setting | Value |
| --- | --- |
| Host | `127.0.0.1` |
| Port | `3306` |
| User | `root` |
| Password | empty |
| App database | `real_estate_saas` |
| Test database | `real_estate_saas_test` |
| Charset | `utf8mb4` |
| Collation | `utf8mb4_unicode_ci` |

## Run

```bat
cd backend
copy .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```

```bat
cd frontend
copy .env.example .env.local
npm install
npm run dev
```

- API: http://127.0.0.1:8000
- Frontend: http://localhost:3000

## Tests

Feature tests use MySQL database `real_estate_saas_test`.

```bat
cd backend
php artisan test
```

Property images are processed on the queue. A developer machine uses `QUEUE_CONNECTION=sync`. Production uses the database queue and a worker:

```bat
php artisan queue:work
```

PHP GD with WebP (`imagewebp`) is required. Run `php artisan storage:link` so uploaded files are reachable.

## Versions installed 19 December 2026

- Laravel 13.11 skeleton, framework 13.48
- PHP 8.3.33
- Next.js 16.5.3
- React 19.3.1
- Tailwind CSS 4.3.3

Build rules live in `real-estate-saas-phase1.md` and `Real Estate SaaS Phase 1 Final Build Brief.pdf`.
