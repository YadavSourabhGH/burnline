# Build log

Five build days, 16 to 20 December 2026, submission on the 21st. Hours are the length of the working session, not a rounded-up figure, and the work was done with AI assistance for most of the typing, which RETRO.md covers in full.

## Day 1 — 2026-12-16

**Hours worked:** 1 (build session, AI-assisted)

**Shipped today:** The spine, because everything else depends on it. Next.js 16 App Router with TypeScript and Tailwind, strict mode on, `noUncheckedIndexedAccess` on. A price catalogue of 23 models across 7 providers, every rate read off the provider's own pricing page today, with the URL and the check date stored on each model. A deterministic cost engine that prices a workload and then applies five levers in a fixed order: right-size the model, prompt caching, batch pricing, routing the easy traffic, then Meterline's committed capacity at a flat 20%. A zod schema and validator for the plain-English intake, including a check that the model id exists and belongs to the provider the model claims. 24 tests, all passing, including one that proves the lever savings add up to the headline saving exactly and one that proves caching is priced on the recommended model rather than the one being replaced. CI running lint, type-check and tests on push. `PRICING_SOURCES.md` generated from the catalogue so a price cannot drift from its citation, and `MODEL_TIERS.md` with a source or an explicit "judgment call" on every one of the 23 placements.

**Also shipped, later the same day:** the workload form, which keeps its state in localStorage through a small external store so a reload does not lose anything, and the report page: headline numbers, the verdict banner for the three cases (big win, modest, already efficient), a chart of what each lever contributes, a per-line breakdown with the reason and the top three options, and the assumptions in writing. Screenshots of both, desktop and mobile, are in `docs/screenshots/`.

**Also shipped, because the credentials arrived mid-session:** the intake client and the prompt, against the real provider rather than a mock. OpenRouter, pinned to a free model, with a request budget instead of a dollar budget, a 25 second ceiling, and a failure taxonomy that distinguishes our daily allowance from the provider throttling us. Validated against four free models with one real paragraph: three failed, one returned schema-valid JSON in 19.8 seconds with every guess marked as a guess. The full run, including the two bugs it exposed, is in PROMPTS.md.

**Also shipped, third pass, a UI audit rather than a feature:** he asked whether the UI looked AI-generated, so I audited it against a checklist instead of guessing. What I found and fixed: three identical stat cards, which is the most recognisable dashboard tell, so the headline numbers are now a ruled row with tabular figures; the same border, radius and shadow on every surface, so panels now use one border token and no shadow while inner rows use rules; grey-500 small text on an off-white paper, which failed contrast on five pages, so small text is grey-600; a scrollable table that a keyboard could not reach, now a labelled, focusable region; no visible focus style outside inputs, now one global focus ring; sliders and the remove button under the 24px target minimum, now 44px; and no validation, so a zero would have produced a confident $0 report, now an alert region and a disabled submit. Typography changed too: self-hosted Instrument Serif for headlines and Inter for text, both latin subsets committed to the repo, because the default system stack is the other half of looking generated.

**Learned, second pass:** two things the screenshots caught that the tests could not. First, the engine was recommending a model two tiers below what the user runs and calling it "the same quality bar", which is arithmetically true and rhetorically a trap, so the report now flags a two-tier drop and tells the reader which knob to turn if the bar was a loose answer. Second, a same-tier swap with a 13x price gap is not free money either, and the report says so instead of presenting it as one. Neither change is a bug fix; both are the difference between a calculator and advice.

**Learned:** Provider caching is not one feature. OpenAI charges a write premium that depends on the TTL ($10 per million for 30 minutes on Astra against $8 for a plain input token), Anthropic charges 1.25x input to write, Gemini only caches implicitly and charges nothing to write until 2027-01-12 when that changes to 1.25x, and Groq and Together do not cache at all. Modelling "prompt caching" as one discount would have been wrong by an order of magnitude in both directions. Also learned that the obvious implementation of the levers double counts: if caching savings are computed on the current model and the current model is about to be replaced, the number is fiction. That is why the engine prices each lever on the state the previous lever left behind, and why there is a test for it.

And learned that free-tier models are not interchangeable: of four tried, two were rate limited upstream, one spent its whole token budget thinking and never finished the JSON, and one worked. A tool that shopped for models at request time would have failed three times out of four.

**Stuck on:** The deploy token has not arrived, so there is no live URL and no Lighthouse score yet. And SWE-bench's leaderboard renders client-side, so I could not get a citable per-model table for codegen tiers; those placements inherit the general-answer ranking, which `MODEL_TIERS.md` says out loud rather than hiding.

**Tomorrow:** The intake route on top of the tested schema, client and prompt, and the plain-English box in the form with the review step that marks inferred fields. Then lead capture against Postgres, which is the piece that turns a report into a lead.

### Assumptions made today, no questions asked

1. **Cross-provider swaps are allowed.** The brief asks for "the cheapest models whose quality tier meets the requirement", so the engine recommends across providers rather than within one. The trade-off (migration work) belongs in the UI copy, not in the maths.
2. **The baseline assumes no caching today.** The user may already be caching; if they are, the baseline is overstated and the savings understated. Safe direction, and the form asks for the cacheable share explicitly.
3. **Cache hit rate is 90% for explicit caching, 100% for implicit.** Explicit caching pays a write premium on misses, so 90% is the honest steady-state number; implicit caching has no write step to miss.
4. **DeepSeek is priced at peak.** Off-peak is half price, so every DeepSeek saving is conservative.
5. **The 20% committed-capacity discount is taken as given by the brief**, not derived, and is stated on the results page next to the number.
6. **Hours in this log are session length.** They are mine, not a rounded-up estimate.

## Day 2 — 2026-12-17

**Hours worked:** 3 (build session, AI-assisted)

**Shipped today:** The product became a product rather than a calculator. A Postgres schema (reports, leads, and a call log), a repository interface with a Postgres implementation and an in-memory one so tests and local runs need no database, and a migration script that has been applied to the real Neon instance. Three API routes: intake (rate limited per IP per hour and per day, a daily request budget counted in Postgres so serverless cold starts cannot each get their own allowance, and every failure mapped to a sentence that offers a way forward), reports (validated with zod, then **recomputed on the server** before storing, so a tampered payload cannot become a stored figure), and leads (stores the lead, sends the email, records what happened to it). The plain-English panel with a review step that marks every guessed field, the save-and-share panel, a public `/r/[id]` page that renders from the stored row, and a generated Open Graph image so a pasted link shows the number.

**Learned:** Two design decisions turned out to matter more than the code. First, leads are a separate table from reports rather than columns on them, which makes the public report safe by construction: there is no email on the report to strip, and the payload is a whitelist rather than a redaction. Second, the report id alphabet has no vowels and no look-alikes, because these ids get read out loud and typed from screenshots.

**Also learned, from a live end-to-end run rather than a test:** the whole path works against the real services. Intake read the paragraph in 25 seconds and marked four fields as guesses. The report showed $2,440 a month. Saving produced a real row in Neon and a share page with a 200 and a working OG image. Then the email failed, with a 403 from Resend.

**Stuck on:** Nothing, in the end, but worth writing down properly. I spent part of the afternoon convinced Resend was refusing to deliver from this key: every send returned 403, "you can only send testing emails to your own email address", naming an address that looked right. It was right. The address I was typing into my own test was not: one letter out, an a where an o belongs. Sending to the correct address returned 200 and the report email arrived, link and all. The lesson is not "check the provider", it is "diff the two strings instead of reading them", and I only found it because someone else read the error message I had quoted and spotted the letter. The real constraint is narrower and now documented: on the shared `resend.dev` sender, Resend delivers only to the account owner's own address until a sending domain is verified.

**Tomorrow:** Deploy to Vercel and measure Lighthouse on the live URL, earlier than planned, because the product is now end-to-end and the scores are the thing most likely to need a fix. Then the written deliverables that carry the entrepreneurial score.

## Day 3 — 2026-12-18

**Hours worked:** 2 (build session, AI-assisted)

**Shipped today:** It is live. https://burnline-teal.vercel.app, deployed to Vercel with the environment set through the CLI rather than committed anywhere, and the same Neon database the local runs used. Verified on the deployed URL rather than locally: a report saved through the API came back with `storage: "postgres"`, the share page returned the right Open Graph tags, the generated image served as a PNG, the plain-English intake read a real paragraph in 6.6 seconds and extracted exactly the right line (GPT-6.1 Terra, 120k requests, 900 in, 5 out, classification, cheapest that works), and the lead form sent a real email with the report link in it.

**Lighthouse, mobile, on the deployed URL:** home 100 / 100 / 100 / 100, `/build` 99 / 100 / 100 / 100, a shared report 99 / 100 / 100 / 100. Performance, accessibility, best practices and SEO, in that order. The first pass had best practices at 96 on every page, which turned out to be one 404 in the console: no favicon. An SVG icon and a redeploy took it to 100.

**Learned:** The gap between "works locally" and "works deployed" was three things, all small and all invisible from a test suite: an environment variable that has to exist before the first build (the site URL, used for absolute Open Graph paths), a favicon that only shows up as a Lighthouse deduction, and the fact that a serverless function with a cold start makes the free model look slow in a way that has nothing to do with the model. Also learned to measure rather than assume: I expected the deployed build to score worse than local, and it scored better, because the edge cache and image optimisation do more than my local server does.

**Stuck on:** Nothing. The only open item is the email's reach: on the shared `resend.dev` sender it delivers to the owner's address only, which is fine for the demo and documented in the README.

**Tomorrow:** The five written deliverables that carry the entrepreneurial score: GTM, unit economics, metrics, landing copy, and the retro. Then a final pass over the README and the screenshots.

## Day 4 — 2026-12-19

**Hours worked:** 2 (writing session, AI-assisted)

**Shipped today:** The five documents that carry the entrepreneurial score, each written against the artefact it describes rather than in the abstract. `GTM.md`: the buyer as a job title at a company stage, the trigger that sends them searching, the five places they already are, a thirty-day plan to a hundred users with no budget, and the one channel only Meterline can run because it owns a routing gateway and the telemetry that comes with it. `UNIT_ECONOMICS.md`: a worked model from contract size to lifetime gross profit, a CAC table per channel priced in founder hours, the conversion rates the funnel needs, and the arithmetic for a million dollars of ARR in eighteen months with the five things that would have to be true. `METRICS.md`: qualified reports per week as the North Star, with the argument for why reports and daily actives are both the wrong number for a tool used a few times a year. `LANDING_COPY.md`: hero, subheadline inside the brief's word limits, both calls to action, a social proof block labelled as mocked and deliberately not on the live page, and five FAQs including the two the brief names. `RETRO.md`: the five questions at length, including the Resend afternoon and the recommendation I reversed.

**Also fixed:** the landing subheadline was 30 words against a 25-word limit, so it was rewritten and the page redeployed. The README claimed 44 tests; it has had 67 since the intake and repository suites landed. Every screenshot was regenerated from the deployed site rather than a local build, so the README cannot show a version that no longer exists.

**Also fixed, and the more interesting one:** the share page dropped to 90 on Lighthouse's SEO score, complaining there was no meta description, when the description was plainly in the HTML. It was in the head for a browser and in the body for a crawler: Next streams metadata when it comes from a database read, so the tags arrived after `</head>` and a script moved them into place. Blocking metadata for every user agent (`htmlLimitedBots`) puts them in the head of the first response. Checked both ways afterwards, a normal request and a Googlebot request, and both now carry the description inside the head.

**Also changed, because a live run proved it was wrong:** the intake's 25 second ceiling timed out a real extraction at 25.6 seconds, so a visitor got "that took too long" for an answer that was already arriving. Raised to 40 seconds, the function's own limit set to 60 so the timeout is ours to report rather than the platform's to kill, and the copy under the button now says forty. The next live run came back in 11.7 seconds.

**Learned:** Writing the unit economics forced the number I had been avoiding all week, which is Meterline's gross margin. Twenty percent off list is the discount, not the margin, and the whole model turns on the eight or ten points between what Meterline pays for committed capacity and what it charges. Assuming 15% makes the funnel forgiving and the CAC payback 22 days; assuming 5% makes the same tool a much weaker business. Writing it down as an assumption is more useful than picking a number that flatters it.

Also learned that the word limits are the useful part of the brief. The first draft of GTM was 900 words and most of the excess was describing the audience instead of planning how to reach them.

**Stuck on:** `CUSTOMER_CONVERSATIONS.md` is still empty and stays that way until there are three real conversations to put in it. Nothing else is blocked.

**Tomorrow:** Final pass. Read the whole repo once as a stranger would, record the demo video, and fill the submission form. `CUSTOMER_CONVERSATIONS.md` still needs his three conversations before it goes anywhere.
