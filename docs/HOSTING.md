# Production hosting plan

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

None of this has been done yet.

1. Make migrations runnable in production. Today `npm run db:migrate` uses `tsx`, a development
   dependency. Either move `tsx` into dependencies or compile the scripts, then run migrations as
   Render's pre-deploy command, so a failed migration stops the deploy instead of breaking the site.
2. Add a health endpoint that queries the database, for Render's health check and an uptime monitor.
3. Write a `render.yaml` blueprint describing the service, database and cron job, so the setup is in
   the repository and can be rebuilt, not clicked together by hand.
4. Set the database URL and any keys in Render's dashboard as secrets. They never go in the
   repository or the blueprint.
5. Add security headers (a content security policy, HSTS) and keep the `noindex` setting until launch.
6. Move the scraper from SQLite to PostgreSQL, in its own `market` schema, separate from the catalogue.
   It must keep obeying robots.txt and its ten-second delay. Moteur.ma may treat a data-centre address
   differently from a home connection; if it starts refusing requests, stop and ask rather than work
   around it.
7. Add a nightly `pg_dump` to R2, kept for 30 days. Test a restore into a scratch database once a
   month: a backup that has never been restored is not a backup.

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
