# Architecture

## System

```
                    +-------------------------------+
  cold visitor ---> |  Next.js app (Vercel)         |
  from a tweet      |                               |
                    |  /                landing     |
                    |  /build           intake      |
                    |  /r/[id]          report      |
                    |  /r/[id]/opengraph-image      |
                    |                               |
                    |  /api/intake      LLM proxy   |
                    |  /api/reports     save report |
                    |  /api/leads       email capture|
                    +---------------+---------------+
                                    |
              +---------------------+---------------------+
              |                     |                     |
      +-------v------+      +-------v------+      +-------v------+
      | OpenRouter   |      | Postgres     |      | Resend       |
      | extraction   |      | reports,     |      | report email |
      | only         |      | leads, caps  |      |              |
      +--------------+      +--------------+      +--------------+
```

The engine itself is pure TypeScript with no I/O, imported by both the server route and the tests.

## Data flow, plain English to report

1. **Intake.** The user writes something like "we run 400k support chats a month on GPT-6.2 Sol, prompts are about 1.8k tokens, answers 250, and the first 60% of every prompt is the same policy document".
2. **Extraction.** `POST /api/intake` sends that text to OpenRouter, pinned to a model whose id ends in `:free`, with a JSON-only instruction and a schema in the prompt. The response is parsed, then run through `validateIntake`, which checks the zod shape, that each model id exists in the catalogue, and that the provider matches the model.
3. **Review.** Valid lines come back with a `sources` map: which fields the model read from the user's words, which it guessed. The UI shows every field as an editable input, with guessed ones marked. Nothing is priced yet.
4. **Calculation.** The user confirms. `analyseWorkload` runs on the server (and on the client for instant edits) and returns the per-line breakdown, the five levers in order, the top three options per line and the totals. No model call is involved in this step.
5. **Report.** The report is written to Postgres and gets a short public id. `/r/[id]` renders it server-side, with email and company name stripped from the public payload.
6. **Share.** `/r/[id]/opengraph-image` renders the savings figure as an image at request time, cached at the edge. Twitter card tags point at it, so a pasted link shows the number.
7. **Lead.** Email, company, role and spend band are captured after the results are on screen, then Resend sends the report link.

## Why this stack

**Next.js (App Router) with TypeScript.** The product has three shapes: a static landing page, a server route that holds an API key, and a per-report page that has to render a generated image. Next is the shortest path to all three in one deploy, and `next/og` turns the share image into a route instead of a service. TypeScript because the cost engine is the product, and the difference between `share: 0.6` and `share: 60` is a hundred-fold billing error.

**Postgres (Neon).** Reports are a row with a JSON payload; leads are a row with a foreign key to it. Nothing here needs a document store, and Postgres gives me a unique index on the public id for free.

**Resend.** One API call, no SMTP, and a free tier that covers a launch.

**Vitest.** The engine is pure functions. No DOM, no mocks, no database, so the whole suite runs in two seconds.

**What I did not use.** No component library beyond Tailwind, because the results page is the thing people screenshot and a default shadcn dashboard would look like every other submission. No ORM: five queries do not justify one, and a migration step in CI would slow the loop.

## How LLM cost and latency are bounded

**The spend cap is zero dollars, and that is a stronger claim than a dollar cap.** The intake runs on OpenRouter and only model ids ending in `:free` are accepted. The check is in code (`isFreeModel` in `src/lib/intake/prompt.ts`) and it fails closed: a paid model id is refused before any request is made, so the key cannot draw on a balance it does not have. The brief's $5 a day ceiling is therefore satisfied with the entire budget unspent. What actually runs out is the provider's allowance of **50 free requests per day per account**, so the limiter counts requests rather than dollars:

- **A request budget, not a dollar budget.** `LLM_DAILY_REQUEST_BUDGET` defaults to 50. Every attempt consumes one before the call is made, so a failing provider cannot be retried for free. At the ceiling the route returns `budget_exhausted` and the client opens the manual form.
- **Per-IP rate limit.** 5 intake calls per IP per hour, 30 per day, in a Postgres table with a rolling window, so one visitor cannot spend the whole daily allowance. Over the limit returns 429 with a message that points at the manual form.
- **One call per submission.** No retries, no agent loop, `temperature: 0`, `max_tokens` capped at 2,000. A retry on a failing request doubles the cost of a failure and the manual form is a better answer than a second guess.
- **Input capped before it leaves the server.** Text over 1,200 characters is rejected before the provider sees it.
- **Timeout and fallback.** 40 second ceiling. The free model usually takes 15 to 25 seconds on a real description, and a 25 second ceiling was cutting off real extractions: one live run took 25.6 seconds and the user got a timeout for an answer that was arriving. 40 seconds leaves room without leaving a visitor staring at a dead screen, and Vercel's function limit for the route is set to 60. Any error, timeout, truncation, invalid JSON or schema failure returns `{ ok: false, reason }` and the UI opens the manual form with the reason shown. The tool is fully usable with the LLM switched off, which is how it is tested in CI.
- **Latency.** Extraction is 15 to 30 seconds on the free tier, occasionally longer, which is why the intake screen shows what it is doing rather than a spinner. Everything after it, the cost engine and the report, is computed locally in under 5 ms for eight lines.

## Deployment

One Vercel project, one Neon database, one environment. The build is the Next.js build; there is no separate worker, queue or cron. Environment is set in Vercel rather than in the repo, and the repo contains no secret: `.env.example` lists the names, nothing lists the values.

Three things only show up once it is deployed, all now handled. `NEXT_PUBLIC_SITE_URL` must exist at build time because the Open Graph image URL has to be absolute. A missing favicon costs two Lighthouse points under best practices because it shows up as a 404 in the console. And the share page's metadata is built from a database read, which makes Next stream it: the tags arrive after `</head>` and a script moves them into place, so a crawler reading the first response sees a page with no description. `htmlLimitedBots` set to match every user agent forces blocking metadata and puts the tags in the head of the first response.

## What would change at 10,000 reports a day

- **Report storage.** Ten thousand rows a day is still small for Postgres, but the read path changes: `/r/[id]` becomes a statically cached page with revalidation on edit, and the OG image gets rendered once and cached in blob storage keyed by report id and payload hash instead of on every request.
- **Rate limiting.** The Postgres rolling window becomes a Redis or Upstash counter, because one row per request per IP is the first thing that will feel slow.
- **LLM.** Extraction stays one call, but the cap moves from a per-day sum to a token budget per key with a queue, and I would add a cheap classifier in front to reject obvious junk before spending a call.
- **Email.** Resend's batch API and a queue, because transactional email is the part that rate limits first.
- **Analytics.** Right now the interesting events are in Postgres. At that volume they go to a warehouse and the app emits events, not queries.
