<p align="center">
  <img src="public/assets/logos/bitecraft.png" alt="BiteCraft" width="220">
</p>

# BiteCraft

**Crafted for Taste. Made for Goodness.**

BiteCraft is a demo storefront for protein bars, wafer bars and the BiteCraft Bini range for kids. Visitors can take a flavour quiz, compare products and try the shopping experience from discovery to order confirmation.

> **Demo only.** Checkout simulates payments and orders. No money changes hands and no products are shipped. Use fictional details when trying the demo.

## Explore the storefront

1. **Find a flavour.** Browse the product gallery, search by name or use the quiz for recommendations.
2. **Compare snacks.** Open a quick view, compare products side by side and save favourites to the wishlist.
3. **Try checkout.** Add items to the cart, apply a coupon if available and review shipping charges and totals in Indian rupees.
4. **Review the order.** Complete the simulated checkout and open the receipt in the same browser.

The browser saves the cart, wishlist and demo receipts. Clearing site data removes those items. Contact and newsletter forms show simulated confirmations.

## Run locally

Install Node.js 22.12 or later, npm and Python 3.12 or later. Open two terminals in the project root.

### 1. Start the Django backend

**Windows PowerShell**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe backend/manage.py migrate
.\.venv\Scripts\python.exe backend/manage.py runserver 127.0.0.1:8001
```

**macOS or Linux**

```bash
python3 -m venv .venv
./.venv/bin/python -m pip install -r backend/requirements.txt
./.venv/bin/python backend/manage.py migrate
./.venv/bin/python backend/manage.py runserver 127.0.0.1:8001
```

### 2. Start the React storefront

Leave Django running. In the second terminal, run these commands.

```bash
npm ci
npm run dev -- --host 127.0.0.1 --port 3000
```

Open [BiteCraft locally](http://127.0.0.1:3000). If account features are unavailable, check that Django is still running on port 8001 and that migrations completed successfully.

## Project layout

| Directory | Contents |
| --- | --- |
| [src/pages](src/pages) | React and TypeScript pages for browsing, accounts and checkout |
| [src/store](src/store) | Shopping state, browser storage and requests to Django |
| [public/assets](public/assets) | Product images, banners and logos |
| [backend/storefront](backend/storefront) | Django models, views, migrations and tests |

The frontend uses Vite, React Router and Tailwind CSS. Playwright covers browser interactions.

## Build and test

Run `npm run build` to check TypeScript and build the storefront into `dist/`.

For browser tests, install Google Chrome, keep Django running and run `npm test` after the build. Playwright starts or reuses a local preview.

## Contributing

Include a short description of your change and how you tested it. For visual changes, use screenshots with sample data. Keep credentials, local configuration, database files and personal information out of commits and screenshots.
