# Burnline

Burnline tells a team what their LLM workload should cost. You describe the traffic, it prices the stack against published provider rates, and it shows which cheaper models would hold up and which pricing levers are being left on the table. It is built for engineering leads at companies spending a few thousand dollars a month on model APIs, and it is the free lead-generation tool for Meterline's committed-capacity product.

**Deployed:** https://burnline-teal.vercel.app
**Demo video:** [75-second walkthrough](https://github.com/YadavSourabhGH/burnline/blob/main/docs/demo.mp4), recorded against the deployed site: plain English in, the review step with every guessed field marked, the report, then the public share link.

![The landing page](docs/screenshots/00-home.png)
![The workload form](docs/screenshots/01-workload-form.png)
![The report](docs/screenshots/02-report-desktop.png)
![The report on a phone](docs/screenshots/03-report-mobile.png)
![The honest no-savings case](docs/screenshots/05-already-efficient.png)

## What works today

- A price catalogue of 23 models across 7 providers, every rate read off the provider's own pricing page on 2026-12-16 and listed in [PRICING_SOURCES.md](./PRICING_SOURCES.md).
- A deterministic cost engine that prices a workload, recommends the cheapest model that clears the stated quality bar, and applies five levers in a fixed order without double counting: right-size the model, prompt caching, batch pricing, routing the easy traffic, then Meterline's committed capacity.
- Schema-validated plain-English intake with a manual fallback.
- The workload form, which survives a reload, and the report page: headline numbers, per-line breakdown, top three options, and a chart of what each lever contributes.
- Plain-English intake on a free model, with a review step that marks every field it guessed. If the model is slow, busy or wrong, the manual form takes over with a sentence that says why.
- Save and share: a public `/r/[id]` page with email and company left off it, a generated Open Graph image so a pasted link shows the number, and an email that delivers the link.
- Lead capture with company, role and spend band, stored in Postgres, rate limited per IP, with a daily request budget counted in the database.
- 67 automated tests over the engine, the intake validator, the intake client, the report repository and its validation, the email layer, the HTTP limits and the form validation, plus a live smoke test that is kept out of CI. See [TESTS.md](./TESTS.md).

## Lighthouse, mobile, on the deployed URL

| Page | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Home | 99 | 100 | 100 | 100 |
| `/build` | 98 | 100 | 100 | 100 |
| A shared report | 99 | 100 | 100 | 100 |

Measured with Lighthouse 12 against `https://burnline-teal.vercel.app` on 2026-12-19, mobile form factor, simulated throttling. Performance moves a point or two between runs on the same build; accessibility, best practices and SEO have been 100 on every run since the favicon fix.

## Quick start

```bash
git clone https://github.com/YadavSourabhGH/burnline.git
cd burnline
npm install
npm run dev          # http://localhost:3000
```

```bash
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm test             # vitest run
npm run build        # production build
```

### Database

```bash
PG_FILE=/path/to/connection-string node scripts/migrate.mjs
```

The schema is idempotent. With `DATABASE_URL` unset the app runs on an in-memory repository, which is what CI does.

### Environment variables

Everything is optional. With none of them set, the app runs with the manual form and stores leads in memory.

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon or Supabase, pooled) for saved reports and leads. |
| `RESEND_API_KEY` | Resend key for the report email. |
| `RESEND_FROM` | Sender address. On the shared `resend.dev` sender Resend delivers only to the account owner's own address until a sending domain is verified, so the report email is demonstrated to that address; any other recipient gets a 403 from Resend, which the lead route reports honestly instead of pretending the email went out. |
| `LLM_PROVIDER` | `openrouter` (only provider wired up). |
| `LLM_API_KEY` | OpenRouter key. Only `:free` model ids are accepted, so it cannot spend money. |
| `LLM_MODEL` | Pinned extraction model, default `nvidia/nemotron-3-ultra-550b-a55b:free`. |
| `LLM_DAILY_REQUEST_BUDGET` | Calls allowed per day against the provider ceiling, default `50`. |
| `NEXT_PUBLIC_SITE_URL` | Public origin, used for share links and the OG image URL. |

### Deploy

Vercel, one project, no build flags. `vercel deploy --prod` with the variables above set in the project, then run the migration against the same database. The app is server-rendered, so there is nothing to configure beyond the environment. `NEXT_PUBLIC_SITE_URL` has to be set before the first build, because it is what makes the Open Graph image paths absolute.

## Decisions

_Five trade-offs, written as they were actually made. Filled in as the week goes on._

1. **Next.js over vanilla React.** The shareable report needs a server-rendered page and a generated Open Graph image, and the LLM call needs a server route with a rate limit and a spend cap. Vanilla React would mean building all three by hand.
2. **Prices in a TypeScript module, not a database.** The catalogue changes when a provider changes a price, which is a code review, not a live query. It also means the engine is pure and testable with no fixtures.
3. **Caching priced on the recommended model.** The obvious implementation prices each lever against the current model, which double counts: caching savings on a model you are about to replace are not real.
4. **DeepSeek at peak rates.** Off-peak is half price, so recording peak makes every DeepSeek saving conservative instead of flattering.
5. **The LLM never touches the maths.** Extraction only, validated against a schema, then a deterministic engine. The failure mode of a wrong extraction is a form the user can fix, not a wrong dollar figure.

## Repository layout

```
src/lib/pricing/   price catalogue, provider and model types
src/lib/engine/    cost engine, tier rules, lever ordering
src/lib/intake/    zod schema, validator, prompt and provider client for the intake
src/lib/leads/     report email behind an interface, no-op by default
src/lib/workload/  the saved form state, as a tiny external store
src/components/    the form and the report
src/app/           Next.js app router pages and routes
```

## Licence

MIT. Built as a take-home for Credex; the brief is theirs, the code is mine.
