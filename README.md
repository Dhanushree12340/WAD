# AutoCompare

A React + Vite vehicle comparison app with a Supabase-backed catalog, city-based on-road estimates, variant selection, spec scoring, and a responsive comparison table.

The appearance follows the operating system by default. Use the sun/moon button in the header to switch themes; your override is saved in this browser, and switching back to the system preference removes it.

## Run locally

```sh
npm install
npm run dev
```

Copy `.env.example` to `.env` and fill in the project's Supabase URL and public anon key. The `.env` file is ignored by Git; never put a Supabase service-role key in a Vite environment variable or browser code.

## Set up Supabase

1. Open the Supabase SQL Editor for the configured project.
2. Paste and run [`supabase_schema.sql`](./supabase_schema.sql). It creates the four tables, read-only RLS policies and grants, plus sample vehicle, variant, and city-rate data, including the Toyota Land Cruiser 300.
3. Restart the Vite dev server if the environment file changed.

The frontend reads `vehicles` with the related `brands(name, logo_url)` and `variants(*)` records, and reads `city_tax_rates`. Vehicle rows include `gallery_image_urls` for optional photo galleries. Those names and columns match the SQL file. The browser role is granted `SELECT` only; no frontend write policy is created.

If Supabase is unreachable or the schema has not been applied, the app displays an explicit notice and uses its bundled sample catalog so the UI remains usable. If an existing database does not yet include the Toyota Land Cruiser 300, the app shows that vehicle as a clearly labeled local preview until the updated SQL is applied. The supplied Toyota photos are stored in `public/images/`. Sample specifications and prices are illustrative, not purchase quotations; verify them against current manufacturer/dealer information before relying on them.

## Vehicle photos

Distinct vehicle photos are bundled under `public/images/` and used for both the sample catalog and known Supabase vehicle rows. The photo credits and reuse licenses are listed in [`public/image-credits.html`](./public/image-credits.html), also linked from the site footer. The Yamaha R15 photo is labeled only by model family in its source; its exact generation is not specified.

## Build

```sh
npm run build
```
