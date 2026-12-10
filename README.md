# AutoCompare

A React + Vite vehicle comparison app with a Supabase-backed catalog, city-based on-road estimates, variant selection, spec scoring, and a responsive comparison table.

The site opens in a pure-black dark theme. Use the sun/moon button in the header to switch to light mode; your choice is saved in this browser.

## Run locally

```sh
npm install
npm run dev
```

Copy `.env.example` to `.env` and fill in the project's Supabase URL and public anon key. The `.env` file is ignored by Git; never put a Supabase service-role key in a Vite environment variable or browser code.

## Set up Supabase

1. Open the Supabase SQL Editor for the configured project.
2. Paste and run [`supabase_schema.sql`](./supabase_schema.sql). It creates the public catalog tables, admin allowlist, daily aggregate analytics tables, secure analytics functions, RLS policies and grants, plus sample vehicle, variant, and city-rate data, including the Toyota Land Cruiser 300.
3. Restart the Vite dev server if the environment file changed.

The customer frontend reads `vehicles` with the related `brands(name, logo_url)` and `variants(*)` records, and reads `city_tax_rates`. Vehicle rows include `gallery_image_urls` and `length_mm` for optional photo galleries and GST classification. Those names and columns match the SQL file. Public catalog access is read-only; anonymous interest is recorded only through a validated database function, with no direct table-write policy.

If Supabase is unreachable or the schema has not been applied, the app displays an explicit notice and uses its bundled sample catalog so the UI remains usable. If an existing database does not yet include the Toyota Land Cruiser 300, the app shows that vehicle as a clearly labeled local preview until the updated SQL is applied. The supplied Toyota photos are stored in `public/images/`. Sample specifications and prices are illustrative, not purchase quotations; verify them against current manufacturer/dealer information before relying on them.

## GST and road-tax estimates

The comparison and vehicle-detail pages show GST and road-tax estimates. The GST classification follows the post-22 September 2025 categories: qualifying small petrol/CNG cars (up to 1,200 cc and 4,000 mm) and diesel cars (up to 1,500 cc and 4,000 mm), plus two-wheelers up to 350 cc, use 18%; other listed combustion cars and two-wheelers use 40%; electric vehicles use 5%. The GST amount is reverse-calculated as the component already included in the ex-showroom price, so it is not added again to the on-road estimate. Classification needs vehicle length and engine capacity; if either is missing, the GST rate is shown as unavailable.

The `city_tax_rates` RTO and insurance percentages are **sample estimates**, applied uniformly to ex-showroom price for a simple comparison. Actual state motor-vehicle tax varies by state, vehicle class, fuel, price slab, and applicable fees; these figures are not a statutory tax quote. Confirm current charges with the relevant RTO/dealer before purchase. The GST categories are based on the [CBIC rate notification 09/2025](https://taxinformation.cbic.gov.in/content/pdf/tax_repository/gst/notifications/09-2025-CTR-eng.pdf) and the [56th GST Council press release](https://pib.gov.in/PressReleasePage.aspx?PRID=2165916); EV treatment is described in the [CBIC clarification](https://cbic-gst.gov.in/pdf/cir-179-08-2022-cgst.pdf).

## Admin and analytics

The customer site remains public and does not require customer accounts. The separate admin interface is available at `/admin/login` and uses Supabase email/password authentication; there is no public admin sign-up or shared password.

To authorize an owner-managed admin:

1. Create the admin account in the Supabase Dashboard under **Authentication → Users**.
2. In the SQL Editor, add that account's lowercase email to the allowlist:

   ```sql
   insert into public.admin_users (email)
   values (lower('admin@example.com'))
   on conflict (email) do nothing;
   ```

3. Sign in at `/admin/login`. Remove the row from `admin_users` to revoke dashboard access.

Analytics are privacy-minimized daily aggregates. The site counts successful catalog-search matches, vehicle comparison selections, and vehicle detail views; it stores only event totals and matched vehicle slugs. It does not store raw search text, customer accounts, IP addresses, or per-person activity. The dashboard reports vehicle interest only—this site has no checkout or purchase records, so actual sales are not available. Analytics begin after the updated SQL schema has been applied.

## Vehicle photos

Distinct vehicle photos are bundled under `public/images/` and used for both the sample catalog and known Supabase vehicle rows. The photo credits and reuse licenses are listed in [`public/image-credits.html`](./public/image-credits.html), also linked from the site footer. The Yamaha R15 photo is labeled only by model family in its source; its exact generation is not specified.

## Build

```sh
npm run build
```
