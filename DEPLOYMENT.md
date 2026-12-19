# Deploy BiteCraft to Vercel and Neon

BiteCraft uses two Vercel projects connected to the same GitHub repository. The React project serves the storefront. Requests to `/api/`, `/django-admin/` and `/static/` are forwarded to the Django project over HTTPS. The browser keeps the storefront origin, including for sign-in and Django admin.

Vercel Hobby is suitable for a personal or non-commercial BiteCraft demo. Use a plan that permits commercial use before operating a live business on Vercel. [Vercel terms](https://vercel.com/legal/terms#4-hobby-plan)

## 1. Choose the project domains and database

Choose distinct, stable HTTPS production domains for the storefront and API. For the examples below, replace `bitecraft-storefront.vercel.app` and `bitecraft-backend.vercel.app` with domains assigned to your own projects. Use the stable production domains rather than per-deployment preview URLs.

In Neon, select the project, branch, database and role you intend to use. Open **Connect** and copy both variants for that same database. Put the **pooled** URI (its host contains `-pooler`) in the Vercel Django project. Use the **direct** URI from PowerShell for migrations and administrator creation. Keep Neon's TLS options from the connection string. Choose a Vercel function region close to the Neon database region in the backend project settings. [Neon connection pooling](https://neon.com/docs/connect/connection-pooling)

## 2. Migrate and seed Neon from Windows

Run this in a fresh PowerShell terminal at the repository root. Use Python 3.12. Generate a separate random production Django signing key of at least 50 characters and store it in your password manager. You can generate one with Django's `get_random_secret_key()` or your password manager.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

$env:DJANGO_DEBUG = '0'
$env:DJANGO_ALLOWED_HOSTS = 'bitecraft-storefront.vercel.app,bitecraft-backend.vercel.app'
$env:DJANGO_CSRF_TRUSTED_ORIGINS = 'https://bitecraft-storefront.vercel.app'
$env:DJANGO_SECRET_KEY = [System.Net.NetworkCredential]::new('', (Read-Host 'Production Django signing key' -AsSecureString)).Password
$env:DATABASE_URL = [System.Net.NetworkCredential]::new('', (Read-Host 'Direct Neon PostgreSQL URI' -AsSecureString)).Password

.\.venv\Scripts\python.exe backend\manage.py migrate --plan
.\.venv\Scripts\python.exe backend\manage.py migrate
.\.venv\Scripts\python.exe backend\manage.py showmigrations
.\.venv\Scripts\python.exe backend\manage.py populate_strategy --skip-survey
.\.venv\Scripts\python.exe backend\manage.py createsuperuser

Remove-Item Env:DATABASE_URL, Env:DJANGO_SECRET_KEY
```

Run these steps in order and resolve any command failure before continuing. Review the migration plan before applying it to an existing database. `populate_strategy --skip-survey` loads the public model and preserves existing dashboard edits. Create the production staff account with a unique, strong password. Local SQLite users and private survey responses stay in the local database unless you explicitly transfer them.

## 3. Create the Django project in Vercel

1. Import the existing GitHub repository and set **Root Directory** to `backend`.
2. Use the **Django** framework preset. Leave the install, build and output overrides off. Vercel detects `manage.py` and the configured WSGI application using its Python runtime. The repository pins Python 3.12. Vercel collects Django static files from `STATIC_ROOT` and serves them at `STATIC_URL` from its CDN. [Vercel’s Django support](https://vercel.com/changelog/zero-configuration-django-support), [Vercel Django example](https://vercel.com/templates/python/django-hello-world), [Vercel Python runtime](https://vercel.com/docs/functions/runtimes/python)
3. Keep **Automatically expose System Environment Variables** enabled. Django uses Vercel's `VERCEL=1` marker to recognize the HTTPS proxy. Select the Vercel project's **Production** environment for these variables. Use the Vercel dashboard's sensitive-value option where available. [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables)

| Variable | Production value |
| --- | --- |
| `DATABASE_URL` | Private **pooled** PostgreSQL URI for the intended Neon database |
| `DJANGO_SECRET_KEY` | Private random production Django signing key of at least 50 characters |
| `DJANGO_DEBUG` | `0` |
| `DJANGO_ALLOWED_HOSTS` | `bitecraft-backend.vercel.app,bitecraft-storefront.vercel.app`, using your real hostnames without scheme, port or path |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | `https://bitecraft-storefront.vercel.app`, using your real frontend origin. Add other trusted storefront origins explicitly, comma-separated and without trailing slashes. |
| `WHATSAPP_BUSINESS_NUMBER` | Optional business number with international country code, such as `91` followed by the 10-digit number |
| `STRATEGY_FORECAST_START` | Optional launch month, in `YYYY-MM-01` format |

4. Deploy the backend from the Vercel dashboard. Use its stable production project domain for the rewrites. That domain must accept requests from the frontend rewrite without a Vercel account sign-in page. Django staff authentication protects the private endpoints. If enabling deployment protection, test the production backend alias from the storefront before launch.
5. Smoke-test the backend directly. Open `https://YOUR-BACKEND/api/session/` for a guest JSON response and `https://YOUR-BACKEND/static/admin/css/base.css` for a CSS response. The Django backend root has no storefront page.

Neon handles pooled connections. Django closes each request's connection, avoids server-side cursors and automatic statement preparation on the pooled endpoint, and requires TLS in production. Migrations and data seeding run from the direct connection in Step 2.

The backend includes the public product catalogue snapshot for listing validation and strategy analysis. The storefront project serves the actual product images. When changing the source catalogue or promotions, refresh the snapshot with `npm.cmd run strategy:catalogue` before deploying the revision.

## 4. Bind the frontend to your backend

In PowerShell, use the helper to set the production origin in the tracked `vercel.json`. This hostname is public. The frontend Vercel build checks it before it builds.

```powershell
node scripts/vercel-backend-origin.mjs 'https://bitecraft-backend.vercel.app'
node scripts/vercel-backend-origin.mjs --check
git diff -- vercel.json
npm.cmd ci
npm.cmd run build
```

Review the URL and include the updated configuration in the Git revision you choose to deploy. The initial reserved `.invalid` host deliberately fails the Vercel build until you set the real backend domain.

1. Import the same GitHub repository into the frontend Vercel project. Set **Root Directory** to `./` and use the **Vite** preset with Node.js 22.x or newer. The build command comes from `vercel.json` and the output is `dist`.
2. Keep database credentials and Django environment variables on the backend project. Browser requests already use relative API URLs. The `BITECRAFT_API_URL` shell variable remains for local Vite development and preview.
3. Deploy the reviewed frontend revision. If Vercel assigns a different storefront domain, update the backend host and CSRF lists and deploy the backend again. Use the storefront domain for both React admin and Django admin to share the same session. [Vercel external rewrites](https://vercel.com/docs/routing/rewrites)

The production storefront is the trusted browser origin. If setting up previews, use a separate Neon branch and deliberately configure exact preview hostnames, CSRF origins and the preview backend URL before testing write flows.

## 5. Check the production deployment

On the storefront domain, check these paths and flows.

| Check | Expected result |
| --- | --- |
| Open or refresh `/shop`, `/admin` and `/admin/strategy` | React loads each page directly |
| Open `/api/session/` and `/api/catalogue/` | JSON responses and the storefront catalogue |
| Open `/django-admin/` and `/static/admin/css/base.css` | Django admin and its CSS load under the storefront domain |
| Open `/api/admin/strategy/` as a guest | HTTP 403 |
| Register, sign in and sign out with a test shopper | The session persists across refreshes and clears on sign-out |
| Sign in at `/admin`, open `/admin/strategy`, and edit a test listing | Staff routes work and the listing is served from Neon on refresh |
| Download a strategy report and, if authorized, import a test file | Downloads work and parsed data persists on refresh |
| Complete a sample checkout and open account order history in the same browser | The existing simulated checkout and browser-local order history work |

Browser developer tools should show host-only, secure session and CSRF cookies with `SameSite=Lax`. The API itself issues a CSRF token for the React client, while Django admin embeds it in forms. If Django returns an origin error, check the exact storefront HTTPS origin in the backend environment. For a redirect loop, confirm Vercel's system environment variables are exposed and the upstream URL is HTTPS. [Vercel proxy headers](https://vercel.com/docs/headers/request-headers), [Django proxy SSL setting](https://docs.djangoproject.com/en/5.2/ref/settings/#secure-proxy-ssl-header)

Accounts, staff roles, listings, reviews, sessions, imported records and saved strategy scenarios live in PostgreSQL. Strategy file imports read up to 4 MB in memory, and reports are generated in memory. Private files and database connection strings stay outside Git and deployment bundles. Deploying the existing checkout keeps its simulated payments and browser-local cart and order history. Vercel imposes a 4.5 MB function request/response payload limit. [Vercel Functions limits](https://vercel.com/docs/functions/limitations)

Before publishing your own revision, run the frontend build, Django tests against a disposable database, and Playwright. For Django's production checks, run `backend\manage.py check --deploy` with the same environment as Step 2 using the virtual-environment Python. The production HSTS policy is scoped to the served hostname. Django can report optional subdomain and preload settings; evaluate them when managing your own domain and its subdomains.
