# Pricing sources

Every rate the engine uses, the page it was read from, and the date it was read. Nothing here is remembered or estimated: each row was taken off the provider's own pricing page on the date in its section.

**Conventions, applied to every row:**

- **Standard tier, short context.** Long-context surcharges, priority/fast modes, regional or data-residency premiums and FedRAMP premiums are excluded, so the baseline is the cheapest published rate for normal traffic.
- **Per million tokens, USD.** Input and output are priced separately, exactly as the providers bill them.
- **Cache read** is what a cache hit costs. **Cache write** is the premium for writing the entry, where the provider charges one. Google caches implicitly and charges no write premium, so that column says implicit.
- **DeepSeek is recorded at peak.** Off-peak is half price, so a DeepSeek bill will be at or below what Burnline says.
- **Batch** is the discount for traffic that can wait. Where a provider has no batch tier the column says none, and the batch lever is zero for that model.

Checked on **2026-12-16** for every provider below.

## OpenAI

Source: <https://platform.openai.com/docs/pricing> (read 2026-12-16)

| Model | API id | Input $/M | Output $/M | Cache read $/M | Cache write $/M | Batch |
| --- | --- | --- | --- | --- | --- | --- |
| GPT-6.3 Astra | `gpt-6.3-astra` | $8.00 | $40.00 | $0.40 | $10.00 | 50% off |
| GPT-6.2 Sol | `gpt-6.2-sol` | $2.00 | $10.00 | $0.10 | $2.50 | 50% off |
| GPT-6.1 Terra | `gpt-6.1-terra` | $1.00 | $5.00 | $0.05 | $1.25 | 50% off |
| GPT-6 Luna | `gpt-6-luna` | $0.10 | $0.50 | $0.01 | $0.125 | 50% off |

## Anthropic

Source: <https://www.anthropic.com/pricing> (read 2026-12-16)

| Model | API id | Input $/M | Output $/M | Cache read $/M | Cache write $/M | Batch |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Fable 5.2 | `claude-fable-5.2` | $8.00 | $40.00 | $0.20 | $10.00 | 50% off |
| Claude Opus 5.5 | `claude-opus-5.5` | $4.00 | $20.00 | $0.20 | $5.00 | 50% off |
| Claude Sonnet 5.5 | `claude-sonnet-5.5` | $2.00 | $10.00 | $0.10 | $2.50 | 50% off |
| Claude Haiku 5.5 | `claude-haiku-5.5` | $0.10 | $0.50 | $0.01 | $0.125 | 50% off |

## Google Gemini

Source: <https://ai.google.dev/gemini-api/docs/pricing> (read 2026-12-16)

| Model | API id | Input $/M | Output $/M | Cache read $/M | Cache write $/M | Batch |
| --- | --- | --- | --- | --- | --- | --- |
| Gemini 4 Carbon | `gemini-4-carbon` | $4.00 | $20.00 | $0.20 | none (implicit) | 50% off |
| Gemini 4 Neon | `gemini-4-neon` | $3.00 | $15.00 | $0.15 | none (implicit) | 50% off |
| Gemini 4 Hydrogen | `gemini-4-hydrogen` | $1.50 | $7.50 | $0.075 | none (implicit) | 50% off |
| Gemini 3.8 Flash | `gemini-3.8-flash` | $0.75 | $3.75 | $0.075 | none (implicit) | 50% off |
| Gemini 3.5 Flash-Lite | `gemini-3.5-flash-lite` | $0.30 | $2.50 | $0.03 | none (implicit) | 50% off |

## Mistral

Source: <https://docs.mistral.ai/inference/pricing> (read 2026-12-16)

| Model | API id | Input $/M | Output $/M | Cache read $/M | Cache write $/M | Batch |
| --- | --- | --- | --- | --- | --- | --- |
| Mistral Large 4 | `mistral-large-4-0` | $0.70 | $2.10 | $0.07 | n/a | 50% off |
| Mistral Small 4 | `mistral-small-4` | $0.15 | $0.60 | n/a | n/a | 50% off |
| Ministral 3 (8B) | `ministral-3-8b` | $0.15 | $0.15 | n/a | n/a | 50% off |

## DeepSeek

Source: <https://api-docs.deepseek.com/quick_start/pricing> (read 2026-12-16)

| Model | API id | Input $/M | Output $/M | Cache read $/M | Cache write $/M | Batch |
| --- | --- | --- | --- | --- | --- | --- |
| DeepSeek V4 Pro | `deepseek-v4-pro` | $1.32 | $3.96 | $0.044 | n/a | none |
| DeepSeek V4.1 Flash | `deepseek-flash` | $0.30 | $1.20 | $0.006 | n/a | none |

## Groq

Source: <https://console.groq.com/docs/models> (read 2026-12-16)

| Model | API id | Input $/M | Output $/M | Cache read $/M | Cache write $/M | Batch |
| --- | --- | --- | --- | --- | --- | --- |
| GPT-OSS 120B on Groq | `openai/gpt-oss-120b` | $0.33 | $0.71 | n/a | n/a | none |
| GPT-OSS 20B on Groq | `openai/gpt-oss-20b` | $0.17 | $0.36 | n/a | n/a | none |

## Together AI

Source: <https://www.together.ai/pricing> (read 2026-12-16)

| Model | API id | Input $/M | Output $/M | Cache read $/M | Cache write $/M | Batch |
| --- | --- | --- | --- | --- | --- | --- |
| Muse Spark Open 816B | `meta-models/Muse-Spark-Open-816B-A42B` | $1.25 | $4.25 | $0.15 | n/a | none |
| Qwen3.8 Flash | `Qwen/Qwen3.8-Flash` | $0.15 | $0.47 | n/a | n/a | none |
| DeepSeek V4.1 Flash on Together | `deepseek-ai/DeepSeek-V4.1-Flash` | $0.30 | $1.20 | $0.006 | n/a | none |

## What is deliberately not modelled

- **Long-context rates.** OpenAI charges more above 272K input tokens and Anthropic multiplies Haiku's rates above 100K. Burnline prices everything at the short-context rate, which understates the bill for very long prompts and therefore understates savings. That direction of error is the one I want.
- **Off-peak pricing.** DeepSeek's table has peak and off-peak columns; the catalogue uses peak.
- **Cache storage.** Gemini charges per million tokens per hour for stored context in some tiers. Ignored, because the engine assumes the prefix is rewritten within the same conversation.
- **Fine-tuning, embeddings, image, audio, OCR and tool-call fees.** Out of scope for a first version.
- **Promotional rates.** Gemini 3.8 Flash is at a promotional $0.75/$3.75 until 2026-12-31 and doubles to $1.50/$7.50 on 2027-01-01. The catalogue uses the promotional rate and the model carries a note, so a report generated today is accurate today and the note explains what happens in two weeks.

## The intake model

The plain-English intake is the only place an LLM is used, and it is not in the catalogue above because it is not part of the cost calculation.

| What | Value | Source |
| --- | --- | --- |
| Provider | OpenRouter | <https://openrouter.ai> |
| Model | `nvidia/nemotron-3-ultra-550b-a55b:free` | <https://openrouter.ai/api/v1/models> (read 2026-12-16) |
| Price | $0.00 per token, prompt and completion | same |
| Ceiling | 50 requests per day per account | the provider's free-tier allowance on this key |

The engine never prices this model. Burnline's own inference cost is $0 because only `:free` model ids are accepted, enforced in code rather than in configuration, so the app cannot spend money even if someone points it at a paid id.

## How this file stays honest

The rates live in `src/lib/pricing/catalog.ts`, one object per model, each with `sourceUrl` and `checkedOn`. This file is generated from that catalogue rather than written beside it, so a price cannot drift away from its citation without the file changing.
