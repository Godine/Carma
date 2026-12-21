# Production hosting plan

## Now: Vercel for validation

For validating the product with a small group, the site runs on Vercel (Frankfurt functions,
`web/vercel.json`) with a Neon database in Frankfurt added through Vercel's Marketplace. Migrations
run inside the production build; preview deployments skip them unless `MIGRATE_PREVIEWS=1`. There
is no nightly backup in this phase: Neon's own restore window covers it. The Render setup below
stays in the repository for when a long-term host is agreed.

Environment variables on Vercel: `DATABASE_URL` and `DATABASE_URL_UNPOOLED` (set by the Neon
integration), `ADMIN_PASSWORD` (required: without it `/admin` and `/pro` answer 503 in production),
and optionally `ANTHROPIC_API_KEY` for the Claude rewrite of social drafts. After a deploy that adds
tables, run `npm run db:seed` once against Neon from `web/` to load the new sample rows.

Status: proposal, December 2026. Prices come from web searches on 21 December 2026, mostly third-party
summaries; confirm each one on the vendor's own price page before paying.

## Decision

Host everything on Render, in its Frankfurt region: the Next.js site as a web service, PostgreSQL as a
Render managed database, and the market scraper as a Render cron job. Put Cloudflare in front for DNS,
caching and attack protection, and use Cloudflare Access to keep the site private until the legal
opinion on showing reviews is in. Copy a nightly database dump to Cloudflare R2, so that the backups do
not live only with the vendor that runs the database.

The site does not go public on this setup until three things are done: the legal opinion, the CNDP
formalities for the dealer form, and real data in place of the samples. Hosting it now, behind a login,
is about having somewhere to test, not about launching.

## Why this and not the alternatives

The deciding factor is the scraper. Collecting listings at one page every ten seconds takes hours, so
it needs an ordinary long-running process. Serverless platforms cut functions off after minutes. Any
plan built on Vercel therefore needs a second vendor for the database and a third for the scraper:
three bills, three dashboards and three sets of credentials for a team with no operations person.
Render runs all three side by side in one region. On Render the site is a normal Node process, so the
database client in `src/db/client.ts` works as it is, with its small connection pool. On Vercel it
would need a connection pooler and changed settings.

Vercel with Neon is still the strongest alternative. Vercel is the best home for Next.js, and Neon has a
Frankfurt region. Vercel's Pro plan is about $20 a month per developer seat, and its free Hobby plan
appears to be limited to non-commercial use (not verified). Two cautions apply if it is ever chosen.
Function region must be set to Frankfurt (`fra1`), because the default is in the United States and
personal data would then cross the Atlantic on every request. And the scraper would still need a host
of its own.

A self-managed server (Hetzner, OVH, Scaleway) is the cheapest on paper and is rejected for now. The
saving is about ten dollars a month. In exchange someone has to patch the system, run and test the
backups, and wake up when the disk fills, and nobody on the team does that. Hetzner, the usual
budget choice, also raised cloud prices twice in 2026 and has limited stock of its cheapest servers.

Hosting in Morocco is not required by law 09-08 as far as the sources found say. The law allows
transfers abroad to countries on the CNDP's list of adequate protection, or with its authorisation. It
would cost more and offer far fewer managed services. Revisit it only if the lawyer says otherwise.

## The legal point the hosting choice depends on

As long as the database holds only cars, outlets and scores, no personal data leaves Morocco and the
transfer rules do not apply. That changes when any of these arrive: the dealer offer form (names and
phone numbers), user accounts, or seller details from scraped listings. Before the first of them goes
live, the lawyer has to confirm four things:

1. That Germany is on the CNDP's list of adequate countries. EU states are expected to be, but this
   was not verified.
2. Whether a transfer notification to the CNDP is needed even so.
3. Whether a US-owned company running servers in Frankfurt changes the answer (US law can reach
   American providers' data abroad).
4. Which data processing agreement to sign with Render and Cloudflare.

The penalties reported for an unauthorised transfer include prison terms and fines of 20,000 to 200,000
DH (from a consulting firm's summary, not checked against the text). Scraped seller identities stay out
of the database until then, as already decided.

## Estimated monthly cost

| Item | Estimate | Note |
|---|---|---|
| Render web service, Starter | about $7 | 512 MB of memory; may need the next size up for server rendering |
| Render Postgres, smallest paid plan | about $6 | includes point-in-time recovery |
| Render cron job (scraper) | about $1 | billed per minute of running time |
| Render workspace | $0 now, $25 at launch | the paid workspace raises point-in-time recovery from 3 to 7 days |
| Cloudflare DNS, CDN, Access | $0 | Access is free for small teams |
| Cloudflare R2 (dump copies) | under $1 | |
| Domain | yearly fee | wait for the trademark check before buying the name |

That is roughly $15 a month for the private phase and $40 to $60 at launch, assuming one larger web
instance. These are estimates. The two numbers that could move them most are the web instance size
(server rendering may need more memory than Starter offers) and database storage once the market
listings are added.

## Work in the code before the first deploy

Done (December 2026):

1. Migrations run in production: `tsx` is a runtime dependency, and Render runs `npm run db:migrate`
   as the pre-deploy command, so a failed migration stops the deploy instead of breaking the site.
2. `GET /api/health` answers 200 when the database answers and 503 when it does not.
3. `render.yaml` at the root of the repository describes the web service, the database and the
   backup job. Secrets are marked `sync: false` and typed into the dashboard.
4. Security headers in production (`web/next.config.ts`): a content security policy, HSTS without
   subdomains until the domain is chosen, `noindex` on every response, and no `X-Powered-By`.
5. The nightly backup: `ops/backup/backup.sh` dumps the database, checks that the dump can be read
   back, and uploads it to R2. `ops/backup/restore-check.sh` restores the newest dump into an empty
   database, prints its row counts, and fails if the dump is more than 36 hours old. It refuses a
   database that already has tables, so it cannot overwrite production.

Not done:

6. Moving the scraper from SQLite to PostgreSQL. That code is on the `claude/phase0-collector`
   branch, and the first deploy runs with sample data, so it does not block it. It needs its own
   `market` schema, and seller identities stay out until the legal opinion.

What was not tested here: the backup image itself. The scripts were run against PostgreSQL 16 with the
same tools, but this environment's network blocks the image's package mirrors, so `docker build`
could not finish. Render's builders are not limited this way, and the first nightly run will show
whether it builds. The blueprint's field names and plan names (`basic-256mb`, `starter`) follow
Render's documentation as known in December 2026; Render validates the file when it is applied and
names any field it rejects.

## First deploy, step by step

1. Merge the work into `main`: the blueprint deploys from `main`.
2. In Cloudflare, create an R2 bucket named `carma-db-backups`, add a lifecycle rule that deletes
   objects after 30 days, and create an R2 API token limited to that bucket with read and write
   rights.
3. In Render, choose New, then Blueprint, and select the repository. When asked, enter the R2
   endpoint and the token's two keys for the backup job.
4. Once the deploy is green, load the sample data. The database refuses outside connections, so open
   it briefly: add your own IP address to the database's access list, copy its external URL, run
   `DATABASE_URL="<external URL>?sslmode=require" npm run db:seed` from `web/`, then remove your IP
   again. Real imports later work the same way.
5. Put the domain on Cloudflare, point it at the Render service, and add a Cloudflare Access policy
   so only the team can open the site.
6. Point a free uptime monitor at `/api/health`.
7. The next morning, check that the backup job ran. Then run the restore check against an empty
   local database:
   `BACKUP_DEST=r2:carma-db-backups/db RESTORE_DATABASE_URL=<empty local database> ops/backup/restore-check.sh`
   with the same `RCLONE_CONFIG_R2_*` variables set. Repeat it every month.

## Order of work

First, the founders open the Render and Cloudflare accounts themselves (they hold the billing and the
recovery access) and pick the domain once the trademark check clears. Then the code changes above,
then a first deploy behind Cloudflare Access with the sample data, then the restore test. Real data,
the dealer form and public launch follow the legal opinion, and only then is the workspace upgraded and
Access removed.

## What would change this plan

Moving to Vercel with Neon makes sense if the scraper moves elsewhere for good, for example to a
partner data feed. Moving to a self-managed server makes sense if someone joins who will own operations.
Hosting in Morocco makes sense if the lawyer says personal data must stay in the country. Render's
region is fixed when a service is created, so Frankfurt has to be chosen at the start.
