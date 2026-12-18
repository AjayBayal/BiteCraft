# BiteCraft storefront

BiteCraft is a React, TypeScript and Tailwind storefront with a Django backend for accounts and product listings. The brand art and fonts are served locally. Checkout remains a simulation.

## Run on Windows

Open this folder in VS Code. Use Node.js 22.12 or newer and Python 3.12 or newer. In the first terminal, start Django.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe backend/manage.py migrate
.\.venv\Scripts\python.exe backend/manage.py runserver 127.0.0.1:8001
```

In a second terminal, start the storefront.

```powershell
npm.cmd install
npm.cmd run dev -- --host 127.0.0.1 --port 3000
```

Open [http://localhost:3000](http://localhost:3000).

Vite forwards API and admin requests to Django on port `8001`. If Django runs on another port, set `BITECRAFT_API_URL` in the Vite terminal before starting it.

## Build and preview

```powershell
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 3000
```

Open [http://localhost:3000](http://localhost:3000) for the production preview. The build is emitted to `dist/`. Vite serves the storefront and its direct product URLs from the same local address.

## Database and administrator

With an empty `DATABASE_URL`, local development uses `backend/db.sqlite3`. To use the **BiteCraft** Neon project, copy `backend/.env.example` to `backend/.env` if needed. Paste the Neon PostgreSQL connection string after `DATABASE_URL=` and keep the file private. Run `migrate` again, then restart Django. Use the connection string for the branch and database intended for BiteCraft. [Neon’s Django connection guide](https://neon.com/docs/guides/django)

Create the administrator on the database Django is actually using. Enter the intended email and choose a password at the prompts.

```powershell
.\.venv\Scripts\python.exe backend/manage.py createsuperuser
```

Staff sign in at [http://localhost:3000/admin](http://localhost:3000/admin) in the current preview. The initial sign-in details are in the ignored file `.local/admin-login.txt`. The dashboard lets staff add, edit, publish or unpublish listings. New listings use the packaging and base specifications of an existing product template.

Approved customer reviews can be entered from `/django-admin/storefront/review/`. The homepage displays labeled sample feedback until an approved review is available.

## Customer accounts and WhatsApp

Customers register with a name, email address, phone number and password. They can then sign in with their email address or saved phone number and password. The profile also lets existing customers add or update their phone number.

The storefront and Contact Us sidebar use `WHATSAPP_BUSINESS_NUMBER` from `backend/.env`. Enter a full international number and restart Django if it changes. The widget opens WhatsApp with a draft the shopper can edit and send. [WhatsApp click-to-chat guide](https://faq.whatsapp.com/5913398998672934/)

## Presentation walkthrough

1. Start at the homepage and use the hero controls to show adult protein bars, protein wafer bars and BiteCraft Bini.
2. Explore a filtered collection, open a product gallery, or take the four-question flavour quiz.
3. Add Biscoff Cheesecake, Mango Cream and ChocoZoo. The bag shows ₹173 in products and ₹49 shipping, for a ₹222 total.
4. Continue through checkout using sample contact and delivery details. Pick a simulated payment method and view the confirmation.
5. Open **My account → Order history** to see your demo receipts from the same browser. The profile supports sign-up, sign-in, profile edits and password changes.

The payment choices are simulated. Contact and newsletter forms show local confirmation messages. The browser stores shopping selections and non-personal order summaries in local storage. Checkout contact and address data remain in memory during the flow. Password recovery by email requires a future mail-service setup.

## Update the storefront

| File | Purpose |
| --- | --- |
| [src/data/catalogue.ts](src/data/catalogue.ts) | Product facts, flavours, collections, imagery and search keywords |
| [src/data/pricing.ts](src/data/pricing.ts) | Prices, coupon rules and shipping thresholds |
| [src/data/content.ts](src/data/content.ts) | Founders, FAQs and policies. Enter the two missing founder names here when available. |
| [src/styles/tailwind.css](src/styles/tailwind.css) | Tailwind theme, shared utilities and motion rules |
| [backend/storefront](backend/storefront) | Django accounts, admin listing API and review approval |
| [public/assets](public/assets) | Local logo, banner and product image copies |
| [TESTING.md](TESTING.md) | Verification results and asset notes |

The source art is in `LOGO/`, `BiteCraft-Banners/` and `BiteCraft-Website-Mockups/`. See the asset notes in the verification report for the mobile crops and Bini value-pack imagery.

## Run browser checks

Install Google Chrome on the workstation and leave the local Django server running. The browser suite uses the installed Chrome and starts a local Vite preview against the current build.

```powershell
npm.cmd run build
npm.cmd test
```

Run Django’s automated account and listing tests against the local test database.

```powershell
$env:DJANGO_LOCAL_SQLITE = '1'
.\.venv\Scripts\python.exe backend/manage.py test storefront
Remove-Item Env:DJANGO_LOCAL_SQLITE
```

