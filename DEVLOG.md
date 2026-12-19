# Devlog

The commit-level view of the week. `BUILD_LOG.md` is the narrative, one entry per day; this is the same history in the order it happened, so the two can be read against `git log` without translating between them.

```
git log --pretty=format:"%ad %h %s" --date=short
```

## 2026-12-16

- `2702325` **feat: cost engine, sourced price catalogue and schema-validated intake.** The spine: 23 models across 7 providers with every rate read off the provider's own page and stored with its URL and check date, five levers applied in a fixed order, and the zod schema that the plain-English path has to satisfy.
- `06c1433` **feat: OpenRouter intake client with a request budget and an honest failure taxonomy.** The key has no credit, so only `:free` model ids are accepted and the limit that matters is 50 requests a day, not dollars.
- `4961f40` **feat: report email behind an interface with a no-op default.** Keeps the lead route testable without a provider account, and keeps the provider out of the tests.
- `137c0cd` **feat: workload form with reload-safe state and the report page.** The form survives a reload through a small external store; the report is the page people screenshot.
- `f77c9e2` **refactor: audit the interface and fix what it found.** Three identical stat cards, one border token, contrast on small text, a focus ring, target sizes, and self-hosted type. The audit is in the build log.
- `c5a7e08` **chore: add a database connectivity check.** A script that answers "is the connection string right" without going through the app.

## 2026-12-17

- `180263c` **feat: persistence, intake route, share page and lead capture.** Postgres for reports, leads and the call log; the intake route with a per-IP limit and a daily request budget counted in the database; the public `/r/[id]` page with a generated Open Graph image.
- `c26654a` **docs: correct the Resend finding in the build log.** The 403 was not a provider restriction, it was a one-letter typo in my own test. Correcting the log rather than leaving a wrong claim in it.

## 2026-12-18

- `784e907` **chore: deploy to Vercel and measure Lighthouse on the live URL.** Live at burnline-teal.vercel.app, mobile Lighthouse on the deployed build, and the favicon 404 that was costing two best-practices points.

## 2026-12-19

- `1c5a21d` **docs: write the GTM, unit economics, metrics, landing copy and retro.** The five documents that carry the entrepreneurial score, plus the landing subheadline cut from 30 words to the brief's 25 and the README's test count corrected.
- `d887c76` **fix: put the share page metadata in the head of the first response.** Next streams metadata that comes from a database read, so the tags arrived after `</head>` and a crawler saw no description; blocking metadata for every user agent fixed it, verified with a Googlebot request.

## How to read the two logs together

Every day in `BUILD_LOG.md` maps to one or more commits above on the same date, and nothing in either log claims work that is not in `git log`. There are no backdated commits: the dates here are the dates the work happened.
