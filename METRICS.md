# Metrics

**North Star: qualified reports per week.** A qualified report is a completed report showing at least $1,000 a month of savings, generated from a company email domain.

Reports alone are a bad North Star because they are free to produce and easy to inflate with traffic. A qualified report means someone with a real bill described a real workload and the tool found something real. It is also the only event that has preceded a booked call. It fits a tool people use a few times a year because it counts moments of need rather than people: a team that uses Burnline twice this year, and again after a launch, shows up as qualified reports in two different weeks, and a daily-active metric would call both of them churned.

**Three input metrics.**

1. **Completion rate**, form started to report rendered. If this falls, the form is too long or the intake is failing, and both are fixable in a day.
2. **Intake success rate**, the share of plain-English submissions that reach the review step without falling back to the manual form. It is a product metric and a cost metric at once, because the fallback is what the free request budget pays for.
3. **Share rate**, the share of saved reports that get a public link or a copied one. The share page is the whole growth loop, and a loop that does not loop is a utility with no distribution.

**What to instrument first.** One row per report: savings bucket, number of lines, whether the LLM or the manual form produced it, time from landing to report, referrer, saved yes or no, lead yes or no, shared yes or no. Plus the LLM call log already in Postgres, which gives latency and failure reasons for free.

**What would make me change direction.** If share rate stays under 3% after 300 reports, the growth loop does not exist and the distribution plan in GTM.md is wrong. If fewer than 20% of reports clear $1,000 a month in savings, the audience is hobbyists and the fix is the promise on the landing page, not the engine. If report to call booked stays under 1% across 200 qualified reports, the offer is wrong rather than the funnel, and the next move is talking to the people who did not book.
