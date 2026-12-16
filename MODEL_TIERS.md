# Model tiers

Two different questions get answered here, and they are deliberately separate:

1. **What can this model do?** One capability tier per model, S to C.
2. **What does this task actually need?** A floor per task type, so a classification job is not held to an agentic bar.

The engine combines them: the user states a quality requirement, the requirement plus the task type produces a set of eligible tiers, and the cheapest model inside that set wins.

## Tier definitions

| Tier | Meaning |
| --- | --- |
| **S** | Frontier. Current top of the general leaderboards. You would use it because nothing else is good enough, not because it is cheap. |
| **A** | Strong. One rung down from frontier at a fraction of the price; clears almost everything except the hardest reasoning and long agentic runs. |
| **B** | Mid. Fine for structured, bounded work: chat, extraction, summarisation, clean RAG. |
| **C** | Small. Cheapest that plausibly works. Good for classification at volume and simple extraction, not for multi-step work. |

## What each task type requires

| Task type | Tiers that work | "must stay frontier" | "good enough" | "cheapest that works" |
| --- | --- | --- | --- | --- |
| chat | S, A, B | S | S, A, B | S, A, B |
| classification | S, A, B, C | S | S, A, B | S, A, B, C |
| summarisation | S, A, B, C | S | S, A, B | S, A, B, C |
| codegen | S, A, B | S | S, A, B | S, A, B |
| rag_qa | S, A, B, C | S | S, A, B | S, A, B, C |
| agentic | S, A | S | S, A | S, A |

Why the floors move: a small model that is fine at labelling support tickets is a liability in an agent loop, where one bad tool call costs more than a month of the tokens it saved. C is excluded from "good enough" because C is the answer to "cheapest that works", not to "I would rather not think about quality".

## Placements

| Model | Tier | Evidence |
| --- | --- | --- |

| GPT-6.3 Astra | S | LMArena Text Arena rank 1 at 1549 (2026-12-15 snapshot), 21 points clear of second. Artificial Analysis lists it among the highest-intelligence models. <https://lmarena.ai/leaderboard/text> <https://artificialanalysis.ai/models> |
| GPT-6.2 Sol | A | Not in the LMArena top 15 on the snapshot I read. Placed A on OpenAI's own line-up positioning and price ($2/$10): the tier between frontier and cheap. **Judgment call.** |
| GPT-6.1 Terra | B | B on price and position ($1/$5). No leaderboard evidence at the time of writing. **Judgment call.** |
| GPT-6 Luna | C | Artificial Analysis calls out GPT-6 Luna for the lowest time per task, which is what a C-tier model is for. <https://artificialanalysis.ai/models> |
| Claude Fable 5.2 | S | LMArena rank 6 at 1507; Artificial Analysis names it, with GPT-6.3 Astra, as the highest-intelligence model available. <https://lmarena.ai/leaderboard/text> |
| Claude Opus 5.5 | A | LMArena rank 7 at 1504, four points off the frontier and a fifth of the price. <https://lmarena.ai/leaderboard/text> |
| Claude Sonnet 5.5 | B | B. Anthropic positions Sonnet as the workhorse; no separate leaderboard entry in the snapshot. **Judgment call.** |
| Claude Haiku 5.5 | C | C. Anthropic's own description is "fastest, most cost-efficient model". <https://www.anthropic.com/pricing> |
| Gemini 4 Carbon | S | LMArena rank 2 at 1528, above every Anthropic model on the snapshot, at half the price of Astra. <https://lmarena.ai/leaderboard/text> |
| Gemini 4 Neon | A | LMArena rank 5 at 1511. <https://lmarena.ai/leaderboard/text> |
| Gemini 4 Hydrogen | B | LMArena rank 15 in the snapshot, roughly 30 points behind Neon, which is the gap between A and B. <https://lmarena.ai/leaderboard/text> |
| Gemini 3.8 Flash | B | LMArena rank 14 at 1495 and LMArena's own "Daily Driver" pick, described as near-frontier at a tenth of the price. B rather than A because Hydrogen sits above it on the same board at a similar price. <https://lmarena.ai/leaderboard/text> |
| Gemini 3.5 Flash-Lite | C | C. Cheapest Gemini with text output in the catalogue; no leaderboard entry read. **Judgment call.** |
| Mistral Large 4 | A | A. Mistral's own positioning is "for most tasks and coding", and its model card claims state of the art among open weights on cybersecurity, finance and manufacturing. No LMArena entry in the top 15 snapshot. **Judgment call, and the weakest A in the file.** <https://docs.mistral.ai/models/mistral-large-4-0> |
| Mistral Small 4 | B | B. Mistral recommends Small for cost-sensitive projects. <https://docs.mistral.ai/inference/pricing> |
| Ministral 3 (8B) | C | C. 8B parameter model at $0.15/$0.15. **Judgment call.** |
| DeepSeek V4 Pro | A | A. DeepSeek's larger model at $1.32/$3.96 peak; no leaderboard entry read. **Judgment call.** |
| DeepSeek V4.1 Flash | B | B. The cheap DeepSeek model at $0.30/$1.20 peak. **Judgment call.** |
| GPT-OSS 120B on Groq | B | B. Open-weight 120B MoE served on Groq at $0.33/$0.71. **Judgment call.** |
| GPT-OSS 20B on Groq | C | C. 20B variant of the same family. **Judgment call.** |
| Muse Spark Open 816B | A | A. LMArena shows the Muse Spark family at 1496 (rank 12, the 1.3 release); the 816B open variant on Together is placed one tier below it. **Judgment call.** <https://lmarena.ai/leaderboard/text> |
| Qwen3.8 Flash | C | C. Flash variant of the Qwen line at $0.15/$0.47. **Judgment call.** |
| DeepSeek V4.1 Flash on Together | C | B, matching the same model on DeepSeek's own API so a recommendation does not change tier by changing host. **Judgment call.** |

## Where judgment was used, plainly

Of 23 placements, 8 rest on a leaderboard I read on 2026-12-16 and 15 are judgment calls made from provider positioning, price and family relationship. I would rather say that than dress the judgment up as measurement.

The weakest evidence in the file:

- **Codegen.** I could not get a current per-model table out of SWE-bench's site (its leaderboard renders client-side), so codegen placements inherit the general-answer ranking. That is a proxy, not evidence, and the codegen floor is the placement most likely to be wrong.
- **Mistral Large 4 as A.** The claim comes from Mistral's own model card. Provider self-description is the least independent source in this file.
- **The C tier.** These models are rarely on leaderboards, because nobody benchmarks the cheap option. I placed them by parameter count and price, which is a heuristic.

What would fix it: run a small eval per task type against the user's own data. That is what a real product would do next, and it is why the tier table is data (`src/lib/engine/tiers.ts`) rather than prose.

## Routing assumptions

The routing lever assumes a share of each task's traffic is simple enough for the smallest model that works, and the rest stays on the recommended model.

| Task type | Share routed | Why |
| --- | --- | --- |
| chat | 35% | Long tail of greetings, follow-ups and formatting turns. |
| classification | 65% | Most labels are easy; the split leaves the ambiguous tail on the bigger model. |
| summarisation | 45% | Routine documents summarise to a template. |
| codegen | 20% | A wrong line is expensive; only short, low-risk edits move. |
| rag_qa | 50% | Retrieved answers are mostly extraction from clean context. |
| agentic | 15% | One bad tool call costs more than the tokens saved. |

These numbers are assumptions. The UI prints the share next to the saving so a reader can disagree with it and redo the arithmetic themselves.
