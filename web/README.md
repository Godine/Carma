# Carma web

Next.js (App Router, TypeScript) app for the new-car pages: a model page (`/neuf/[slug]`) and the
comparison page (`/comparer?modeles=a,b,c,d`, up to four models).

## The data is sample data

Everything in `src/data/sample.ts` is invented: "Magazine A" to "E" and all their scores. Prices and
warranties are empty until checked. `npm run db:seed` loads it with `is_sample = true` on every row.
The pages show a "Prototype" badge while any such row exists, and the site sets `noindex`
regardless. Never give the sample outlets real names: that would publish invented
reviews under real brands.

## How it is built

- `src/lib/scores.ts` converts each outlet's score to /100 and averages them into the Carma score.
  It is covered by `src/lib/scores.test.ts`.
- `src/lib/catalog.ts` is the only module the pages read data through. It reads PostgreSQL through
  Drizzle and computes scores in TypeScript from the stored originals (4.5 out of 5 is stored as
  4.5, not as 90), so changing the formula needs no data migration.
- Pages render per request (`force-dynamic`), so `npm run build` needs no database.
- `src/components/ComparisonTables.tsx` is the one client component: it handles the "Seulement les
  différences" switch and, on phones, shows two models at a time with a picker.
- Manrope is served from the app itself (`@fontsource-variable/manrope`), not from Google.

## Database

PostgreSQL. Schema in `src/db/schema.ts`, SQL migrations in `drizzle/` (committed; review them before
applying). Three tables: `outlets`, `models`, `reviews` (one review per outlet and model).

The database enforces what the code assumes: a score fits its outlet's scale (a trigger, migration
0001), no negative scores, Euro NCAP stars 0 to 5, prices above zero, no review for an unknown model
or outlet, and an outlet with reviews cannot be deleted.

- `DATABASE_URL` unset: PGlite (PostgreSQL in WebAssembly) stored in `./.pglite`. Local work only; no
  server to install. Delete the folder to start over.
- `DATABASE_URL=postgres://user:password@host:5432/db`: a real server. Required when
  `NODE_ENV=production`; the app refuses to fall back to PGlite there.
- Tests use a throwaway in-memory PGlite (`memory://`).

Commands:

    npm run db:migrate    # apply drizzle/*.sql
    npm run db:seed       # replace the sample rows; never touches rows with is_sample = false
    npm run db:generate   # after editing schema.ts: writes a new migration to review and commit
    npm run db:clear-sample   # delete every is_sample row, before importing real data

Sample and real data never mix: the import refuses to run while sample rows exist, and the seed
refuses to run once real rows exist.

## Importing real reviews

Fill the three files in `import-templates/` (Excel or Google Sheets, one row per line), put them in a
folder and run:

    npm run db:import -- path/to/folder            # dry run: checks everything, writes nothing
    npm run db:import -- path/to/folder --apply    # writes

Any of the three files may be left out. French Excel files work as saved ("CSV UTF-8": semicolons,
decimal commas such as 4,5, dates as 15/03/2025, prices as 129 900). Files in another encoding are
refused with the Excel menu to use instead.

- `outlets.csv`: `id` (lowercase-with-hyphens), `name`, `country`, `scale_max` (5, 10, 20 or 100),
  `scale_label` ("sur 20"), `website`.
- `models.csv`: `slug`, `make`, `name`, `version`, `segment` (citadine, berline or suv), `engine`,
  `power_hp`, `gearbox`, `boot_litres`; optional `euro_ncap_stars` with `euro_ncap_year`, `price_mad`
  with `price_checked_on`, `warranty`, and `pros` / `cons` separated by `|`.
- `reviews.csv`: `outlet_id`, `model_slug`, `score` on the outlet's own scale, `url` of the published
  test, `published_on`. Scores only: never copy the review's text.

The import is all or nothing: one bad row, or a refusal by the database, and nothing is written. Every
problem is listed with its file and line. Rows are added or updated, never deleted. Each run that
writes is logged in the `imports` table with the files' SHA-256 and its counts, and every row it wrote
carries that `import_id`, so a disputed score can be traced to the file it came from.

## Run

    npm install
    npm run db:migrate && npm run db:seed
    npm run dev        # http://localhost:3000
    npm test           # scoring, catalog and constraint tests
    npm run lint && npm run typecheck && npm run build

## Not done yet

Real reviews (and the legal opinion on showing them), Moroccan prices, car photos, the dealer offer
form (the buttons are disabled), the used-car section, an admin screen (the import is a command for
now), and hosting with backups for the production database.
