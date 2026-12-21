# Carma web

Next.js (App Router, TypeScript) app for the new-car pages: a model page (`/neuf/[slug]`) and the
comparison page (`/comparer?modeles=a,b,c,d`, up to four models).

## The data is sample data

Everything in `src/data/sample.ts` is invented: "Magazine A" to "E" and all their scores. Prices and
warranties are empty until checked. The site sets `noindex` and shows a "Prototype" badge while
`IS_SAMPLE_DATA` is true. Never give the sample outlets real names: that would publish invented
reviews under real brands.

## How it is built

- `src/lib/scores.ts` converts each outlet's score to /100 and averages them into the Carma score.
  It is covered by `src/lib/scores.test.ts`.
- `src/lib/catalog.ts` is the only module the pages read data through. Moving to PostgreSQL means
  reimplementing it, not the pages.
- `src/components/ComparisonTables.tsx` is the one client component: it handles the "Seulement les
  différences" switch and, on phones, shows two models at a time with a picker.
- Manrope is served from the app itself (`@fontsource-variable/manrope`), not from Google.

## Run

    npm install
    npm run dev        # http://localhost:3000
    npm test           # scoring tests
    npm run lint && npm run typecheck && npm run build

## Not done yet

Real reviews (and the legal opinion on showing them), Moroccan prices, car photos, the dealer offer
form (the buttons are disabled), the database, and the used-car section.
