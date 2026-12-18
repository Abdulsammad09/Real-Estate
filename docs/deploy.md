# Production deployment checklist

Step 23 notes for a later Ubuntu VPS. This file is documentation and example config only. Nothing here deploys the product, and no live credentials belong in git.

Where the original roadmap asks for Nginx on ports 80/443 **and** Caddy in front for on-demand TLS, the Final Build Brief wins: **one public proxy**. Wildcard TLS covers the base domain. Custom-domain HTTPS uses that same proxy plus a Laravel ask endpoint.

This Windows machine cannot prove wildcard DNS, wildcard certificates, or custom-domain HTTPS. Those checks wait for a real server, real DNS, and chosen hostnames.

## Still open before a real deploy

Abdul still needs to choose:

- Product name
- Base domain
- Admin host
- Marketing host
- API host
- ACME contact email
- DNS provider (wildcard certificates need a DNS challenge)
- VPS provider, SSH access, and MySQL credentials

Until those exist, keep the local stand-ins:

- Marketing: `localhost:3000`
- Admin: `admin.localhost:3000`
- Tenants: `{slug}.localhost:3000`
- API: `127.0.0.1:8000`

Local placeholders in examples below use `example.com`. Replace every placeholder on the server. Do not commit filled `.env` files.

## What this repo already assumes

- `backend/` is the Laravel JSON API. `frontend/` is the Next.js app. One API domain serves public, panel, and admin APIs.
- The browser talks to Next.js. Next.js calls Laravel. CORS on Laravel stays limited to the configured app origins.
- Host order: API, admin, marketing apex, `www` redirect to apex, tenant subdomain, verified custom domain, else Website not found.
- A developer machine uses `QUEUE_CONNECTION=sync`. Production uses `QUEUE_CONNECTION=database` and a worker.
- Property images use PHP GD with WebP (`imagewebp`). The media disk stays local in Phase 1 and can move to S3 later.
- `php artisan storage:link` publishes uploaded files.
- The scheduler already registers `subscriptions:expire` daily. Compare expiry at the end of `ends_at` in `Asia/Karachi`. Phase 1 has no grace period.
- Verified on a custom domain currently means DNS checked. It does not mean HTTPS already works.

## One public proxy

Use **one** process on ports 80 and 443.

The example in this repo is Caddy, because the same proxy can:

1. Terminate wildcard TLS for `example.com` and `*.example.com`
2. Reverse-proxy UI hosts to Next.js
3. Send the API host to PHP-FPM
4. Issue on-demand certificates for verified custom domains after Laravel allows the host

Do **not** also put Nginx on 80/443. Two public proxies on the same hosts fight over TLS and Host headers.

PHP-FPM, Next.js, and MySQL stay on localhost. They are not public listeners.

Copy and adapt:

- Example proxy: [`docs/examples/Caddyfile.example`](examples/Caddyfile.example)

Caddy needs a DNS plugin that matches the chosen registrar. Install that plugin on the server after the domain is chosen. The example names the plugin `YOUR_DNS_PROVIDER`.

## Production checklist

Complete these on the VPS. Leave every box unchecked until the real server exists.

### Hosts, DNS, and TLS

- [ ] Choose product name, base domain, admin host, marketing host, and API host.
- [ ] Point the apex `A` record at the VPS.
- [ ] Point wildcard `*.base-domain` at the same VPS. `admin`, `api`, `www`, and tenant subdomains use that wildcard.
- [ ] Confirm public DNS from outside this Windows machine. Local `hosts` files and `.localhost` names do not count.
- [ ] Install Caddy as the only public proxy.
- [ ] Issue a wildcard certificate for the base domain with a DNS challenge.
- [ ] Confirm `https://example.com`, `https://admin.example.com`, `https://api.example.com`, and one tenant subdomain such as `https://alpha.example.com` all present valid TLS.
- [ ] Redirect `www` to the marketing apex.

### Application runtime

- [ ] Ubuntu with PHP 8.3+, Composer, PHP-FPM, MySQL 8, Node.js 20+, Caddy.
- [ ] PHP GD with WebP. Fail the deploy if `imagewebp` is missing.
- [ ] Create the production MySQL database and a dedicated DB user. Store the password only on the server.
- [ ] Copy `backend/.env.example` to `backend/.env` on the server. Set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://api.example.com`, and a generated `APP_KEY`.
- [ ] Set `SAAS_BASE_DOMAIN`, `SAAS_ADMIN_HOST`, `SAAS_MARKETING_HOST`, and `SAAS_API_HOST` to the chosen production hosts.
- [ ] Set real mail credentials only on the server. Do not invent SMTP passwords in git.
- [ ] Keep `CACHE_STORE=database` unless a later decision adds Redis.
- [ ] Set production frontend env on the server: `LARAVEL_API_URL` to the local Laravel URL or the API origin Next.js should call, plus the public host variables from `frontend/.env.example`.
- [ ] `composer install --no-dev --optimize-autoloader` in `backend/`.
- [ ] `php artisan migrate --force`.
- [ ] `php artisan storage:link`.
- [ ] `php artisan config:cache`, `route:cache`, and `view:cache` after env is final.
- [ ] `npm ci` and `npm run build` in `frontend/`, then run `next start` under a process manager such as PM2, bound to `127.0.0.1:3000`.
- [ ] Confirm PHP-FPM serves `backend/public` for the API host only.
- [ ] Confirm Laravel trusts the local proxy so HTTPS and the original host survive `X-Forwarded-*`. Check generated URLs after the first request.
- [ ] Confirm `GET /api/v1/health` returns JSON on the API host.
- [ ] Confirm marketing, admin login, and one tenant host load through Caddy.

### Queue, scheduler, backups

- [ ] Set production `QUEUE_CONNECTION=database`. Leave developer machines on `sync`.
- [ ] Run a queue worker under Supervisor (or an equivalent process manager):

```bash
php artisan queue:work --sleep=1 --tries=3 --timeout=90
```

- [ ] Confirm a property image upload produces WebP files while the worker is running.
- [ ] Install the Laravel scheduler cron as the deploy user:

```cron
* * * * * cd /var/www/real-estate/backend && php artisan schedule:run >> /dev/null 2>&1
```

- [ ] Confirm `subscriptions:expire` is listed by `php artisan schedule:list`.
- [ ] Add a daily MySQL dump and a copy of `backend/storage` with 7-day retention. Store backup credentials only on the server.
- [ ] Restore one backup on a spare database before treating backups as proven.

### Custom domains

- [ ] Agency points a CNAME at the base domain, then Verify DNS in the panel.
- [ ] Treat `custom_domain_status=verified` as DNS checked only.
- [ ] Add the Laravel ask endpoint before enabling custom-domain HTTPS. The current API has no ask route. Caddy on-demand TLS must call that endpoint and issue a certificate only for a verified custom domain.
- [ ] Enable the on-demand site block in the Caddy example only after the ask endpoint exists and returns allow/deny correctly.
- [ ] After HTTPS works on the custom domain, 301 the tenant subdomain to that custom domain. Canonical tags alone are not the redirect.
- [ ] Prove one real custom domain on the VPS. This cannot be finished on local Windows.

### Release hygiene

- [ ] Feature tests still pass against MySQL `real_estate_saas_test` before a production migrate.
- [ ] `APP_DEBUG=false`. No `.env`, database dumps, or ACME/DNS tokens in git.
- [ ] Super admin password is set on the server, not copied from a local example.
- [ ] Step 22 isolation tests remain mandatory before launch.

## Example production env (placeholders only)

Fill these on the server. Do not commit the filled file.

Laravel (`backend/.env`):

```env
APP_NAME="Real Estate SaaS"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://api.example.com

SAAS_BASE_DOMAIN=example.com
SAAS_ADMIN_HOST=admin.example.com
SAAS_MARKETING_HOST=example.com
SAAS_API_HOST=api.example.com

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=real_estate_saas
DB_USERNAME=YOUR_DB_USER
DB_PASSWORD=

QUEUE_CONNECTION=database
CACHE_STORE=database
SESSION_DRIVER=database
FILESYSTEM_DISK=local
MEDIA_DISK=media
MEDIA_DRIVER=local

MAIL_MAILER=smtp
MAIL_HOST=YOUR_SMTP_HOST
MAIL_PORT=587
MAIL_USERNAME=YOUR_SMTP_USER
MAIL_PASSWORD=
MAIL_FROM_ADDRESS="hello@example.com"
MAIL_FROM_NAME="${APP_NAME}"
```

Next.js (`frontend/.env.local` or the process manager environment):

```env
LARAVEL_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_MARKETING_HOST=example.com
NEXT_PUBLIC_ADMIN_HOST=admin.example.com
NEXT_PUBLIC_BASE_DOMAIN=example.com
```

If Next.js calls Laravel over the public API host instead of localhost, set `LARAVEL_API_URL=https://api.example.com` and keep that origin off the browser.

## Example process manager snippets

Supervisor queue worker (`/etc/supervisor/conf.d/real-estate-worker.conf`):

```ini
[program:real-estate-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/real-estate/backend/artisan queue:work --sleep=1 --tries=3 --timeout=90
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
user=www-data
numprocs=1
redirect_stderr=true
stdout_logfile=/var/www/real-estate/backend/storage/logs/worker.log
stopwaitsecs=3600
```

PM2 for Next.js, from `frontend/` after `npm run build`:

```bash
pm2 start npm --name real-estate-frontend -- start -- --hostname 127.0.0.1 --port 3000
pm2 save
```

Replace `/var/www/real-estate` with the real deploy path.

## Local developer machine

Keep using the README run commands. Leave `QUEUE_CONNECTION=sync` so image jobs run without a worker.

```bat
php artisan queue:work
```

is for a database queue. Production needs that worker. Local Windows does not.

## What a real server still has to prove

- Chosen domain, DNS, and wildcard TLS
- Caddy as the only public proxy
- Production `.env` values, mail, and MySQL
- Database queue plus Supervisor worker
- Cron scheduler and daily backups
- Laravel ask endpoint, then custom-domain HTTPS
- Subdomain 301 after custom-domain HTTPS works
- End-to-end checks from the Step 23 done list: wildcard HTTPS, custom domain on HTTPS, queue, cron, and a backup file
