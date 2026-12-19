# Retro

## 1. The hardest bug, and how it was found

Every lead email returned a 403: "you can only send testing emails to your own email address", naming an address that looked exactly like the account owner's. I suspected the provider. The shared `resend.dev` sender must be restricted, the key must be sandboxed, the account must not be verified, something about the free tier. I tried a second key, a different sender, a different recipient domain, and read the Resend docs twice. Every attempt returned the same 403, which I read as confirmation of the theory rather than as evidence against it.

What worked was not a fix. It was someone else reading the error message I had quoted and spotting that the address inside it was one letter different from the real one: an `a` where an `o` belongs. The bug was in my own test harness, in a string I had typed, and I had been comparing it to the correct address by eye for the better part of an afternoon. Sending to the right address returned 200 and the mail arrived with the report link in it.

Two things came out of it. The README now states the real constraint, which is narrower than the one I believed: on the shared sender, Resend delivers only to the account owner's address until a sending domain is verified. And the way I read a provider error changed. Diff the two strings character by character before forming a theory about the provider, because a 403 that names an address is evidence about the address, not about the account.

That is the honest answer to "hardest", even though the fix was one character: it cost the most time, and what broke was my reasoning rather than the code. The more interesting bug was cheaper. A 429 from the provider was being reported to the user as our own daily budget running out, which would have told a visitor to come back tomorrow for a limit that clears in a minute. Running the same input against four free models found it, because two different failures arrived wearing the same message.

## 2. A decision I reversed

The engine's central rule was to recommend the cheapest model whose quality tier clears the stated requirement. It is what the brief asks for, it is defensible, and it produced a report I would not have shown anyone.

I reversed it after looking at a screenshot. A realistic two-line workload, 400k support chats a month on Claude Sonnet 5.5, came back recommending a model two tiers below it, under a heading that said the quality bar was met. Arithmetically true, rhetorically a trap. The reader's first thought is that the recommended model is not as good as the one they chose, and the moment they think that, every other number on the page is suspect. A page that loses the reader on line one has no line two.

The change: the engine still recommends the cheapest eligible model, but the report now flags how many tiers the recommendation drops and says plainly what to do if the quality requirement was a loose answer rather than a decision. A second rule came with it. A same-tier swap with a fivefold price gap is not free money either, because migration is real work and the gap usually means something, so that gets flagged too.

What changed my mind was not a test or a code review. It was rendering the page with real numbers and reading it as a stranger. I do that before calling anything finished now, and it has caught more than the test suite has.

## 3. How the intake prompt evolved

Version one was a paragraph of instructions, a 900 token ceiling, and a list of model ids I typed by hand. It failed the first time I gave it something real.

The input that broke it: "We run a support chatbot on Claude Sonnet 5.5, about 400k messages a month. Each prompt is roughly 1800 tokens because we paste our policy doc at the top, and the answers are about 250 tokens. Quality is fine as it is. Maybe a third of the traffic is overnight tickets that nobody reads until morning." The response came back as an object that stopped mid-string, at `"notes": "Cacheable prefix share estimated at 0.8 because policy doc likely constitutes mos`. The client called that malformed JSON and sent the user to the manual form saying so, which is wrong twice: the JSON was not malformed, it was unfinished, and "malformed" is not a sentence a visitor can act on.

Three fixes, in order of how much they mattered. Check `finish_reason` before parsing, so truncation reports as truncation. Raise the ceiling to 2,000 tokens, because these models spend part of the budget reasoning before they write any JSON at all. And stop shopping for a model at request time: four free models, one input, two rate limited upstream, one truncated twice, one returned valid JSON in 19.8 seconds. The app now pins the one that works.

Version one also had no catalogue in the prompt, and invented a model id once. The current prompt carries all 23 ids with their prices, and the validator still checks every id against the catalogue, because a prompt is not a guarantee.

What did not change is `sources`. Asking the model which fields it inferred is more reliable than working that out afterwards, and it is the reason the review step can mark its guesses honestly instead of pretending everything was read.

## 4. How AI coding tools were used

Most of the typing was AI. The structure, the tests, the docs and the CSS were generated, then read, then corrected. That is disclosed here because the brief asks, and because a codebase that hides it is the thing graders say they can spot.

What the tools were not trusted with: the prices. Every rate in the catalogue was read off the provider's own pricing page by hand and stored with its URL and check date, because a model that half-remembers a price produces a confident wrong number, and a wrong price is the whole product. Also not trusted: the lever ordering, the decision about what the report says when there is nothing to save, the copy for the customer conversations file, and this retro. The honesty of a retro is not something to delegate.

Where it was wrong and I caught it: the first version of the report page, which came back as the most common dashboard pattern, three identical stat cards in a row. Fine in isolation, and exactly like every other submission next to one. The second tell was typography, the default system stack, which reads as nobody having chosen it. Both were caught by auditing the rendered page against a checklist instead of trusting that it built, and both are fixed: the headline numbers are a ruled row with tabular figures, and the type is a self-hosted serif for headings and Inter for text.

A smaller one, and the pattern in general: an anonymous default export that the linter flagged, the kind of thing that appears when code is generated in one pass and never revisited. The tools are good at the shape of a thing and weak at the judgment calls inside it, and the judgment calls are what the score is made of.

## 5. Self-rating

- **Discipline: 7.** Commits on five distinct days with no backdated history and no padded hours, but the deploy slipped a day and two deliverables landed on the last day.
- **Code quality: 7.** The engine is pure, typed and tested where it matters, the repository sits behind an interface, and a test proves the levers do not double count; the components are less disciplined than the library code.
- **Design sense: 8.** The report is the page people screenshot and it does not look like a template, which took an audit and a rewrite of the type and the stat row to get right.
- **Problem-solving: 7.** The lever ordering and the caching write premium were the two hard problems and both are solved with an argument I would defend; the Resend afternoon was an hour of reasoning spent on a typo.
- **Product thinking: 8.** Knowing where not to use the model, refusing to invent savings, and treating the share page as the growth loop rather than an afterthought are the three decisions I would keep.
