# Carma web

Next.js (App Router, TypeScript) app for the whole Carma prototype:

| Page | What it does |
|---|---|
| `/` | Entry points, quick valuation form, good deals, new cars by segment |
| `/neuf/[slug]`, `/comparer` | Critics' scores on /100, comparison of up to four models, "Demander une offre" form |
| `/occasion`, `/occasion/[id]` | Used-car search with filters; each listing rated against the Carma valuation; contact form |
| `/cote` | Valuation of a car (model, year, km, gearbox), median price by year, market index by month |
| `/vendre` | A private seller's listing; it waits for moderation and shows the seller's price against the valuation |
| `/pro` | Dealer view of the leads (offer requests and listing contacts), with a status per lead |
| `/admin` | Team dashboard, listing moderation, social media drafts to approve |

`/admin` and `/pro` sit behind one shared password, `ADMIN_PASSWORD` (HTTP Basic, any user name).
Unset, they are open in development and closed (503) in production. Set it in the Vercel dashboard.

## The data is sample data

Everything in `src/data/sample.ts` is invented: "Magazine A" to "E", all their scores, and the
prices and warranties. `src/data/sample-market.ts` generates 600 used-car listings from a fixed seed
(sellers are "Vendeur Exemple" and "Garage Exemple", phones 06000xxxxx), six sample leads, and
`npm run db:seed` also writes twelve social drafts. Every row has `is_sample = true`.
The pages show a "Prototype" badge while any such row exists, and the site sets `noindex`
regardless. Never give the sample outlets real names: that would publish invented
reviews under real brands.

## How it is built

- `src/lib/scores.ts` converts each outlet's score to /100 and averages them into the Carma score.
  It is covered by `src/lib/scores.test.ts`.
- `src/lib/catalog.ts` is the only module the pages read data through. It reads PostgreSQL through
  Drizzle and computes scores in TypeScript from the stored originals (4.5 out of 5 is stored as
  4.5, not as 90), so changing the formula needs no data migration.
- `src/lib/valuation.ts` is the Carma valuation: per model, a least-squares fit of
  log(price) on age, mileage and gearbox over published listings; the range is the 20th to 80th
  percentile of the residuals; confidence drops with few listings, wide spread or an unusual car
  (over 15 years or 250,000 km); no estimate below 12 listings. A listing 8 % or more under the
  estimate is a "Bonne affaire", 8 % or more over is "Au-dessus du marché". The market index is
  the monthly median of price divided by the fitted value. Fits run per request, which is fine for
  thousands of listings; move them to a nightly table well before hundreds of thousands.
- `src/lib/market.ts` reads listings and leads; public reads never select seller contact columns.
- `src/lib/forms.ts` checks the public forms on the server (Moroccan phone numbers, consent box,
  a hidden honeypot field). Consent time is stored on every lead.
- `src/lib/social.ts` writes social drafts from the data (comparison, good deal, monthly index,
  best-rated model) for Instagram, Facebook and TikTok (as a short video script). Nothing is posted
  automatically. With `ANTHROPIC_API_KEY` set, `/admin/social` offers "Réécrire avec Claude"
  (`src/lib/ai.ts`), which keeps the result as a draft.
- Pages render per request (`force-dynamic`), so `npm run build` needs no database.
- `src/components/ComparisonTables.tsx` is the one client component: it handles the "Seulement les
  différences" switch and, on phones, shows two models at a time with a picker.
- Manrope is served from the app itself (`@fontsource-variable/manrope`), not from Google.

## Database

PostgreSQL. Schema in `src/db/schema.ts`, SQL migrations in `drizzle/` (committed; review them before
applying). Tables: `outlets`, `models`, `reviews` (one review per outlet and model), `imports`,
`listings` (seller contacts never shown on the site), `leads`, `social_posts`.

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

Real reviews, prices and listings; car photos; accounts ("Connexion" is disabled) and one login
per dealer instead of the shared password; sending leads to dealers by e-mail or WhatsApp (today
they only appear in `/pro`); rate limiting on the public forms (only the honeypot stops bots);
posting approved social drafts through the platforms' APIs; hosting with backups for the
production database.
