# Real Estate SaaS — Phase 1

Project notes for Abdul Samad. Updated 19 December 2026.

These notes sit beside the Final Build Brief. Where a roadmap prompt conflicts with the brief, the brief wins. The rules in this file apply to every later step.

## Standing rules

### 1. Push as soon as the work is done

Every time work is completed in `D:\Real esatage` — code, files, configs, or anything else written in this workspace — commit it and push it immediately to `https://github.com/Abdulsammad09/Real-Estate.git` on `main`. Do this in the same flow. Do not batch commits for later. The commit message briefly says what was done.

### 2. Reusable, well-structured code

Code stays reusable and well structured. Do not leave messy or duplicated code. Shared logic goes into reusable components, functions, and modules.

### 3. Normalized database

The database follows a normalized schema with multiple tables. Anything used in more than one place gets its own table. Other tables reference it with a foreign key id. Do not copy that data into several tables.

### 4. Use maintained packages

When a popular, well-maintained package fits the job, install it. Do not write that piece from scratch. This includes Next.js UI, auth, forms, validation, and similar libraries. Pick reputable packages.

### 5. Admin panel UI

The Next.js admin panel uses [shadcn/ui](https://ui.shadcn.com/).

### 6. Laravel is API-only

Laravel serves JSON APIs only. It does not render Blade views or any server-side UI. Every screen, including the super admin panel, the agency panel, the marketing site, and each agency website, is built in Next.js. The admin panel uses shadcn/ui.

### 7. One Laravel project, one API domain

One Laravel project serves every API: public website APIs, agency panel APIs, and super admin APIs. Those APIs share one Laravel domain. There is no second Laravel project and no separate API domain for admin versus the public frontend. Next.js remains the only UI.

### 8. Tailwind CSS, not Bootstrap

All styling uses Tailwind CSS. Bootstrap is not used anywhere: not in the Next.js frontend, not in the Laravel backend, and not in any other part of the project.

## Repo

- Remote: `https://github.com/Abdulsammad09/Real-Estate.git`
- Branch: `main`
- `backend/` is the Laravel API (roadmap folder `/api`)
- `frontend/` is the Next.js App Router app (roadmap folder `/web`)

## Product already decided

Multi-tenant real-estate SaaS. Each agency gets a website and a panel. Shared MySQL, `tenant_id` on tenant-owned tables. Roles: `super_admin`, `agency_owner`, `agent`. Manual billing; super admin activates. Pakistan, PKR as whole rupees in an unsigned BIGINT. Area is value plus unit (`marla`, `kanal`, `sqft`, `sqyd`) plus `area_sqft`. No buyer login in Phase 1. Inquiry form and WhatsApp. English API messages. REST under `/api/v1`. Form Requests, API Resources, and feature tests. One step at a time: plan, wait for OK, then code. Phase 2 and Phase 3 stay parked until Phase 1 is live.

Source roadmap: `C:\Users\Abdul Samad\Downloads\Real Estate SaaS Phase 1 Roadmap.pdf` (22 pages, 18 December 2026).

Build brief: `Real Estate SaaS Phase 1 Final Build Brief.pdf` in this folder. 42 findings: 6 critical, 10 high, 18 medium, 8 low.

## Build rules

1. Unknown host returns 404 Website not found. A pending tenant shows Coming soon, noindex, and the owner can save drafts. Expired, suspended, and cancelled tenants show an unavailable page with HTTP 503, and panel writes return 403. Tenant status is the switch the rest of the app reads. Subscription changes update it in the same transaction. A manual suspend stays until someone lifts it. Expiry is the end of `ends_at` in Asia/Karachi. Phase 1 has no grace period.
2. Search returns `published` only. The detail page allows published, sold, and rented. Sold and rented show a badge and disable inquiry. Draft and archived stay in the panel. The plan cap counts published, sold, and rented. A sale listing can become sold. A rent listing can become rented. The crossed pair returns 422. Plots hide beds, baths, floors, and furnished.
3. The browser talks only to Next.js. The Sanctum token lives in an httpOnly, Secure, SameSite=Lax cookie. Next.js sends `Authorization: Bearer` to Laravel. The users table is not globally tenant-scoped. Email is unique for the whole product. An agency user logs in only on that tenant's host. `super_admin` logs in only on the admin host.
4. `marla_sqft` defaults to 225 in config. The canal marla, 272.25, is documented and not hard-coded. One kanal is 20 marla. One square yard is 9 square feet. Confirm 225 with Abdul before the first real listings.
5. Cache keys include a per-tenant version. Saves bump that version and revalidate the Next.js tag. A developer machine uses a sync queue from Step 9. Production uses the database queue and a worker. Mail in Steps 3 and 10 is tested with `Mail::fake` until Step 18.
6. One public proxy at deploy. Wildcard TLS covers the base domain. Custom domains use that proxy's on-demand TLS and the Laravel ask endpoint. After custom-domain HTTPS works, the subdomain redirects to it with 301.
7. SEO routes are `/buy`, `/rent`, `/buy/{type-slug}`, `/buy/{type-slug}/{area-slug}`, and the rent pair. Filters stay on `/properties`. JSON-LD uses RealEstateListing plus Offer, Organization on the home page, and BreadcrumbList. Product is not the primary type.
8. A lead requires a name and a phone. WhatsApp and call clicks are track events, not inbox rows. Phones accept `03xx` and `+92`, stored as `+92`.
9. Signup creates one pending subscription and one pending payment. Admin activation updates those rows. Area requests are approved or rejected in Step 6. Approve creates the area.
10. Soft-deleted subdomains, domains, and slugs can be reused. Reference codes come from a per-tenant counter inside a transaction. Feature tests run on MySQL. Images use PHP GD WebP.
11. The Step 22 tenant-isolation suite is mandatory.

## Still to confirm

1. Pending public page is Coming soon.
2. Sold and rented stay on the detail page.
3. Marla default is 225 square feet.
4. Folders are `backend` and `frontend`.

Still open before deploy: product name, base domain, admin host, and marketing host.

Local stand-ins until then: marketing on `localhost:3000`, admin on `admin.localhost:3000`, tenants on `{slug}.localhost:3000`, API on `127.0.0.1:8000`.

## Local database

Created 19 December 2026 on Laragon MySQL. No application tables yet.

- Host: `127.0.0.1`
- Port: `3306`
- User: `root`
- Password: empty (Laragon default)
- App database: `real_estate_saas`
- Test database: `real_estate_saas_test`
- Charset: `utf8mb4`
- Collation: `utf8mb4_unicode_ci`
- MySQL: 8.4.3
- PHP: 8.3.33 at `C:\laragon\bin\php\php-8.3.33-Win32-vs16-x64\php.exe`

## Build progress

- Step 1 scaffold is in place.
- Step 2 multi-tenancy core is in place.
- Step 3 auth, roles, and login APIs are in place.
- Step 4 super admin APIs and Next.js admin panel are in place.
- Step 5 plan usage endpoint and write lock for expired agencies are in place. Listing counts now include published, sold, and rented properties.
- Step 6 master data is in place: property types, amenities, cities, areas, area requests, public meta dropdowns, and super admin screens.
- Step 8 property APIs are in place: normalized property tables, panel CRUD, plan-limit checks, and agent visibility.
- Agency panel property screens and the super admin properties list are in place.
- The public marketing landing page is in place. Hero, stats, features, photos, pricing, FAQ, and the mobile menu were checked on localhost:3000.
- Laravel frontend scaffold (Blade, Vite, welcome page) is removed. Laravel stays API-only.
- Agency onboarding and website settings are in place.
- Property image uploads are in place: GD WebP, plan image limits, and panel reorder, cover, and delete.
- Agent invites, plan agent limits, and the owner team screens are in place.
- Leads and inquiries are in place: public inquiry, click tracking, and the panel inbox.
- Local super admin: `admin@example.com` / `password` on `/admin/login`.
