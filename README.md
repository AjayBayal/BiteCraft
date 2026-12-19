# BiteCraft

<img src="public/assets/logos/bitecraft.webp" alt="BiteCraft logo" width="240">

BiteCraft is a full-stack e-commerce prototype for a student-led Indian protein snack brand. The starter catalogue contains 18 products across adult protein bars, protein wafer bars and BiteCraft Bini, including an assorted value pack. The project was built for an academic presentation at Taxila Business School in Jaipur.

## Features

- **Product discovery** with responsive product galleries, search, filters, sorting, quick view, comparison and a flavour recommendation quiz.
- **Shopping** with a cart, wishlist, saved items, coupons and shipping calculations in Indian rupees.
- **Customer accounts** with name, email, phone number and password registration, plus email or phone sign-in and profile management.
- **Staff dashboard** for creating and editing listings, changing prices, and publishing or unpublishing products. Staff can moderate customer reviews through Django admin.
- **Business strategy dashboard** with market research, primary survey analysis, 18-SKU economics, 11 distribution channels, a 90-day campaign, a 12-month forecast and an interactive simulator.
- **Customer support** through FAQs, a contact form and an optional WhatsApp chat link.

Checkout, payment and order confirmation are simulated. Cart selections, wishlists and demo order summaries are stored in the browser. Django stores customer accounts, listing changes and review records. Contact and newsletter forms show demo confirmations.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, Tailwind CSS and Recharts |
| Backend | Django 5.2, session authentication and JSON endpoints |
| Database | SQLite for local development or PostgreSQL with Neon |
| Testing | Playwright with Chrome and Django’s test runner |

## Run locally

Install Git, Node.js 22.12 or newer, npm, and Python 3.12 or newer.

```sh
git clone https://github.com/AjayBayal/BiteCraft.git
cd BiteCraft
```

### 1. Start Django

Run these commands from the repository root in the first terminal. The example environment uses SQLite, so you can try the full app without a hosted database.

**Windows PowerShell**

```powershell
python -m venv .venv
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe backend/manage.py migrate
.\.venv\Scripts\python.exe backend/manage.py populate_strategy
.\.venv\Scripts\python.exe backend/manage.py runserver 127.0.0.1:8001
```

**macOS or Linux**

```sh
python3 -m venv .venv
test -f backend/.env || cp backend/.env.example backend/.env
./.venv/bin/python -m pip install -r backend/requirements.txt
./.venv/bin/python backend/manage.py migrate
./.venv/bin/python backend/manage.py populate_strategy
./.venv/bin/python backend/manage.py runserver 127.0.0.1:8001
```

### 2. Start the storefront

Install the frontend dependencies and start Vite in a second terminal.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 3000
```

On Windows PowerShell, use `npm.cmd` for both npm commands if script execution is restricted. Open the [storefront](http://localhost:3000) in your browser. Vite forwards `/api/` and `/django-admin/` requests to Django on port 8001.

### 3. Create a staff account

Create a staff account in the same database used by Django. Enter your own email address and password at the prompts.

```sh
# Windows PowerShell
.\.venv\Scripts\python.exe backend/manage.py createsuperuser

# macOS or Linux
./.venv/bin/python backend/manage.py createsuperuser
```

Use [BiteCraft Admin](http://localhost:3000/admin) to manage product listings. New listings use an existing product template for packaging and product specifications. Use [Django admin](http://localhost:3000/django-admin/) to manage customer reviews. Until a review is approved, the homepage shows labeled sample feedback.

## Business strategy

Open [Strategy Dashboard](http://127.0.0.1:3000/admin/strategy) and sign in using the staff account for the current Django database. The **Business strategy** link is also available in the product dashboard. Open the Vite address for the user interface. Port 8001 serves Django's API and Django admin.

- **Overview, market and research.** Explore financial KPIs, market sizing, competitive benchmarks and the dated source register.
- **Consumer and product.** Explore survey answers, segment cross-tabs, private response review and the active storefront portfolio.
- **Commercial planning.** Compare unit and basket economics, distribution costs and the 90-day campaign.
- **Forecast and simulator.** Compare conservative, base and optimistic projections, test revised assumptions and save named scenarios privately. The simulation operates on a copy of the catalogue inputs.
- **Data and reports.** Edit research and assumptions, validate CSV/XLSX uploads, and export the selected forecast or actuals to Excel, CSV or PDF.

Public research and model assumptions are seeded idempotently. Pass `--skip-survey` when you want to seed only public research, including on a hosted database. To load your survey locally, place it under `data/research/` or pass the file explicitly. Import reads only the `Form_Responses` worksheet and ignores the Index column.

```powershell
$env:DJANGO_LOCAL_SQLITE = '1'
.\.venv\Scripts\python.exe backend/manage.py migrate
.\.venv\Scripts\python.exe backend/manage.py populate_strategy --survey "data/research/Protein Bar Consumer Survey — Responses (1).xlsx"
```

If `backend/.env` points to Neon, keep `DJANGO_LOCAL_SQLITE=1` in every Django terminal that uses the local SQLite copy. The local and hosted databases have separate users, research edits and imports. With a hosted database, choose deliberately which survey and actual data should be stored there. Private survey files, SQLite and environment files are ignored by Git. Import confidential records only into a database approved for that data.

To run a separate local strategy preview while the existing storefront uses ports 3000 and 8001, use two PowerShell terminals. Run the seed commands above first and create a local staff account with `createsuperuser` if needed.

```powershell
# Terminal 1
$env:DJANGO_LOCAL_SQLITE = '1'
.\.venv\Scripts\python.exe backend/manage.py runserver 127.0.0.1:8002
```

```powershell
# Terminal 2
$env:BITECRAFT_API_URL = 'http://127.0.0.1:8002'
npm.cmd run dev -- --host 127.0.0.1 --port 3001 --strictPort
```

Open [the separate strategy preview](http://127.0.0.1:3001/admin/strategy) and sign in with the staff credentials for the local SQLite database.

The model uses tax-exclusive retained sales, landed product costs, variable channel costs, marketing and fixed expenses to reconcile forecasts. Actuals start empty and use the staff upload template. Market sizing and unit economics expose sources and estimated drivers. Validate manufacturer quotes, recipe yields, nutrition tests, GST classification and partner agreements before using the figures commercially.

After changing the source catalogue or promotion rules, run `npm run strategy:catalogue` to refresh the Django snapshot and commit the generated JSON with the source change. Published Django listing overrides are read live.

## Environment variables

Django reads `backend/.env`. Start with the [example file](backend/.env.example). Keep actual connection strings and application secrets in your private environment.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Optional PostgreSQL connection string. An empty value uses SQLite in development. |
| `DJANGO_DEBUG` | Defaults to `1` for local development. |
| `DJANGO_SECRET_KEY` | Django’s signing key. A private key is required when debug mode is disabled. |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated hostnames. Defaults to `localhost,127.0.0.1`. |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | Comma-separated trusted origins for setups that need them. |
| `WHATSAPP_BUSINESS_NUMBER` | Optional support number in international format, including the country code. |
| `DJANGO_LOCAL_SQLITE` | Set to `1` in development to use the local SQLite database even when a Neon URI is configured. |
| `STRATEGY_FORECAST_START` | Launch month for the internal 12-month projection. Defaults to `2027-01-01`. |

To use Neon, set `DATABASE_URL` to the PostgreSQL connection string for your database, run Django migrations, and restart Django. Create the staff account in that database.

Vite reads `BITECRAFT_API_URL` from its shell environment. Set it before starting Vite if Django uses a different address than `http://127.0.0.1:8001`.

## Try the demo

1. Open the [shop](http://localhost:3000/shop) or take the [flavour quiz](http://localhost:3000/flavour-quiz).
2. Add Biscoff Cheesecake, Mango Cream and ChocoZoo to the cart. At the starter catalogue prices, the items total **₹173** and standard shipping brings the total to **₹222**.
3. Complete checkout with sample details and choose a simulated payment method. View the order confirmation and find the demo receipt in the same browser.

## Project structure

| Path | Contents |
| --- | --- |
| [src/pages](src/pages) | Storefront, account, checkout and staff dashboard pages |
| [src/components](src/components) | Shared navigation, product cards, cart controls and support widget |
| [src/data/catalogue.ts](src/data/catalogue.ts) | Product templates, collections and asset references |
| [src/data/pricing.ts](src/data/pricing.ts) | Starter prices, coupon rules and shipping thresholds |
| [src/store](src/store) | Client state, Django requests and browser storage |
| [src/styles/tailwind.css](src/styles/tailwind.css) | Theme, shared styles and motion rules |
| [public/assets](public/assets) | Product mockups, responsive banners and brand assets served by Vite |
| [backend/storefront](backend/storefront) | Django models, migrations, API views and backend tests |
| [backend/strategy](backend/strategy) | Strategy models, Decimal calculations, source seed, survey importer and report exports |
| [src/pages/strategy](src/pages/strategy) | Staff-only strategy workspace, charts, filters and simulator |
| [tests](tests) | Playwright browser tests |

Original banner and product artwork is available in [BiteCraft-Banners](BiteCraft-Banners) and [BiteCraft-Website-Mockups](BiteCraft-Website-Mockups).

## Build and test

Build the frontend into `dist/`. With Django running, stop the Vite development server before previewing the build on the same port.

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 3000
```

For browser tests, install Google Chrome, keep Django running and build the frontend first. Playwright starts or reuses a preview on port 4173. Set `BITECRAFT_TEST_PORT` in the test terminal to use another port.

```sh
npm run build
npm test
```

Run the Django tests against a local SQLite test database with the development settings.

```powershell
$env:DJANGO_LOCAL_SQLITE = '1'
.\.venv\Scripts\python.exe backend/manage.py test storefront
Remove-Item Env:DJANGO_LOCAL_SQLITE
```

On macOS or Linux, run `DJANGO_LOCAL_SQLITE=1 ./.venv/bin/python backend/manage.py test storefront`.

See the [verification report](TESTING.md) for tested scenarios and asset notes.

