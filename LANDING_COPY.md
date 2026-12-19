# Landing copy

## Hero

**Headline (7 words):** See what your LLM stack should cost.

**Subheadline (25 words):** Describe your traffic. Burnline prices it across 23 models from 7 providers, shows which cheaper ones hold up, and finds the levers you are missing.

**Primary call to action:** Check my spend

**Secondary call to action:** Describe it in plain English

Under the buttons, the three claims the product actually keeps: no login and no card, the model reads your description but never touches the maths, and the report says so when your stack is already lean.

## Social proof

**Mocked for this submission.** There are no real customers yet, so this block is written to show the shape it takes, with the kind of thing people say, and it is not on the live page. It goes up when there are quotes to put in it and not before.

> "We were about to sign a bigger commit. Burnline showed us we were paying for a model two tiers above what our classification job needed. We moved one workload and the bill fell by 61%."
> **R. K., Head of Engineering, Series B logistics company**

> "I ran it on a hunch after our invoice doubled. It found the caching lever in about four minutes, which is four minutes more than we had spent on it in a year."
> **A. M., AI Platform Lead, Series A fintech**

> "The part I trust is that it told me my stack was fine. Every other tool I tried found $4,000 of savings that did not exist."
> **S. N., CTO, seed-stage developer tools company**

## FAQ

**Is my data stored?**

The report is: the numbers you confirm are saved so the link works, and your email and company name are kept in a separate row that never appears on the public page. The paragraph you type into the plain-English box is sent to a model provider to be parsed and is not stored by us; that provider handles it under its own policy. No API keys, ever, and no prompt contents.

**How accurate is this?**

Every price in the report was read off the provider's own pricing page on 2026-12-16, and each one is listed with its source and check date in the repo. The arithmetic is deterministic code you can read, not a model's estimate. What is uncertain is your traffic shape, not the prices: cache hit rate, the share of work that can wait for batch, and the split you would use for routing are assumptions, and the report shows every one of them next to the number it affects. If a saving depends on a guess, the guess is on the page.

**Do you need my API keys?**

No. Nothing here connects to your provider account. You type the traffic you already know from your invoice or your logs. That is also why the tool works in ninety seconds instead of a fifteen-minute OAuth flow.

**Why would a cheaper model be good enough for me?**

Often it is not, and the report says so. Models are grouped into quality tiers per task type, with a public source for each placement, and the recommendation is the cheapest model that clears the tier your task needs. When the recommendation drops two tiers, the report flags it and tells you which knob to turn if the quality bar was a loose answer rather than a decision. Extraction and classification jobs usually survive a drop. Agentic work usually does not.

**Who is behind this, and how do you make money?**

Meterline, which sells committed model capacity at a discount and runs a routing gateway. The tool is free and there is no upsell until the savings are real: above $1,000 a month the report offers a call about committed capacity, and below that it offers to tell you when prices change for your stack. That is the whole business model, and it is why the tool is honest about the boring cases.
