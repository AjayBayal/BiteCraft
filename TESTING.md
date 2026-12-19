# BiteCraft verification report

## Strategy dashboard verification

The production build and TypeScript checks passed, all 12 Django tests passed, and all 18 Playwright tests passed against the production preview with the local SQLite API. The strategy preview was also inspected at 1440 and 390 px. The seeded workbook imported 60 responses, and rerunning the seed recognized the duplicate workbook.

From the repository root in Windows PowerShell, use your local SQLite database for the strategy preview and Django tests.

```powershell
$env:DJANGO_LOCAL_SQLITE = '1'
.\.venv\Scripts\python.exe backend/manage.py check
.\.venv\Scripts\python.exe backend/manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe backend/manage.py test storefront strategy
npm.cmd run build
npm.cmd test
```

The Django suite covers staff authorization and CSRF, idempotent research seeds, cross-dimensional account reconciliation, coupon and shipping thresholds, scenario isolation, survey parsing and exclusions, duplicate detection, and actuals and Excel/CSV/PDF exports.

For the seeded Playwright smoke test, keep a populated, disposable Django database running and set `BITECRAFT_STRATEGY_TEST_EMAIL` and `BITECRAFT_STRATEGY_TEST_PASSWORD` in the test process from a private source. Set `BITECRAFT_API_URL` if Django is on a different port from 8001. The guest test runs independently, and the authenticated test skips when test credentials are absent. The authenticated flow covers every module, simulator changes and reset, report download, theme toggle, 390 px layout and presentation mode.

## Build and browser checks

- TypeScript and the Vite production build completed successfully. The production files are in `dist/`.
- All 16 Playwright tests passed in local Google Chrome against the production preview. Coverage includes screen widths of 360, 390, 768, 1024, 1366, 1440 and 1920 px.
- The catalogue contains 18 SKUs across four price tiers. The suite checks each listing, every product URL, image availability and mapping, all collection routes, each filter group and its options, sorting, live search, active filters and empty results.
- Shopping checks cover quantity controls, duplicate additions, coupon eligibility, free shipping, saved items, wishlist transfers, local persistence, checkout validation, simulated payment, confirmation and order history.
- Interaction checks cover the price-free carousel, three featured flavours, Bini’s combined listings, the search focus border, mobile menu and filters, image gallery and zoom, flavour variant routing, delivery PIN validation, quick view, comparison, FAQs, newsletter, contact form, sign-in screen, flavour quiz and custom 404. Responsive checks also look for horizontal overflow and browser errors.
- All five Django tests passed. They cover credential registration, email and phone sign-in, phone validation, existing accounts, separate staff sign-in, profile editing, password changes, CSRF, listings, approved reviews, WhatsApp configuration and removal of the old OAuth routes.
- A browser check used the provisioned administrator to publish a temporary listing, verify its selling price on the public product page, unpublish it and remove the test record.
- Django uses the configured Neon project for the preview. The phone-number migration was applied, and the live account, admin and session routes responded successfully. A browser check on a disposable database completed signup, sign-out, and sign-in with both email and phone number.
- The floating WhatsApp launcher and Contact Us button open the same configured chat. The browser checks cover the link destination, keyboard dismissal, focus restoration and the homepage’s custom Made in India badge.
- Checkout verification confirmed that the sample name, mobile number, email, address and PIN were absent from local storage after placing the demo order.

## Price verification

| Range | SKUs | Price |
| --- | ---: | ---: |
| Adult Protein Bars | 10 | ₹89 |
| Protein Wafer Bars | 2 | ₹59 |
| BiteCraft Bini | 5 | ₹25 |
| Bini Assorted Value Pack | 1 | ₹199 |

| Scenario | Subtotal | Discount | Shipping | Total |
| --- | ---: | ---: | ---: | ---: |
| One adult bar, one wafer bar and one Bini pouch | ₹173 | ₹0 | ₹49 | **₹222** |
| BITE10 below its minimum | ₹298 | ₹0 | ₹49 | ₹347 |
| BITE10 at its minimum | ₹299 | ₹29.90 | ₹49 | ₹318.10 |
| BITE10 at the free-shipping threshold | ₹499 | ₹49.90 | ₹0 | ₹449.10 |

Coupon and shipping eligibility use the merchandise subtotal before discounts. The value pack contains ten 30 g pouches with 5 g of protein per pouch. The 50 g combined figure applies only to all ten pouches together.

## Asset and product-data notes

- The original assets were provided in three folders at the project root. They contained 34 individual product mockups, six sets of desktop, mobile and clean-background banners, one banner-copy file and three logo variants. There were no archives to extract.
- The 17 individual products use their matching front and styled WebP mockups. All 34 copies were checked against the source files. The desktop banners use the supplied clean backgrounds. The mobile artwork was cropped from the image panels of the supplied mobile banners so the headings, current prices and links appear once as interactive HTML.
- The Bini value pack had no standalone product gallery files. Its two gallery views come from the original box and maze artwork in the mobile and clean desktop value-pack banners.
- The supplied folders had no back-of-pack mockups, ingredient or allergen declarations, full nutrition tables, or clearly identified founder portraits. The gallery uses available front and styled art. Ingredients and allergens are marked pending. The approved protein targets appear per serving, with derived per-100 g values labelled as estimates.
- The Bini pack’s selling price is ₹199. The combined individual MRP is ₹250. Ajay Kumar Bayal is listed by name, and the other two founder names are editable in `src/data/content.ts`. The three homepage review examples are explicitly labelled as sample feedback.

