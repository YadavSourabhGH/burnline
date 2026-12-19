# Unit economics

Rough numbers, labelled as assumptions. The ones that break the model are named at the end.

## What a converted customer is worth

Meterline sells committed capacity at 20% off list. Assume a converting report belongs to a team spending $12,000 a month on model APIs, and that they move half of it onto a twelve-month commit: $6,000 a month, **$72,000 of contract value a year**.

Meterline has to buy that capacity and resell it. Assume cost of goods is 85% of the price charged, so gross margin is 15%: **$900 a month**, **$10,800 a year** of gross profit per customer. At a 24-month life, a twelve-month commit that renews once, that is **$21,600 of lifetime gross profit**.

Pessimistic case, and the one to plan against: the commit is $2,000 a month, so $24,000 ACV, $3,600 of gross profit a year, $7,200 lifetime.

## CAC per channel

Founder time at $40 an hour loaded. Every channel is content and community, no paid budget, so cost is hours rather than media.

| Channel | Hours | Cost | Reports | Calls | Customers | CAC |
| --- | --- | --- | --- | --- | --- | --- |
| Show HN launch | 12 | $480 | 90 | 6 | 1 | $480 |
| Cost teardowns (4 posts) | 24 | $960 | 60 | 4 | 1 | $960 |
| Newsletter pitches | 6 | $240 | 40 | 3 | 1 | $240 |
| Discord and Slack presence | 24 | $960 | 30 | 2 | 1 | $960 |
| Replying to public bills | 16 | $640 | 25 | 3 | 1 | $640 |
| **Blended** | **82** | **$3,280** | **245** | **18** | **5** | **$656** |

## Conversion rates needed

At $10,800 of gross profit a year, a $656 CAC pays back in **22 days**. At the pessimistic $3,600, payback is 66 days. The funnel behind that CAC: **2.0% of reports become paying customers**, 7.3% of reports book a call, and 28% of calls close.

The bar to clear is low, which is the honest read on this shape of tool. Profitability per customer holds as long as report-to-paying stays above roughly **0.5%** at the $24,000 contract size, or **0.15%** at $72,000. A free tool with a 15% margin on a five-figure contract does not need to convert well. It needs to reach companies that have the invoice.

## A million dollars of ARR in eighteen months

At $72,000 ACV that is **14 customers**. At $24,000 it is **42**. Working back through the 2% rate: 700 reports for the first case, 2,100 for the second, so between 39 and 117 reports a month by month 18, ramping.

What would have to be true:

1. The median converting report comes from a company spending $10,000 a month or more. Below that the commit is too small to carry the sales cost.
2. Report to call stays at 7% or better, which means the report has to be worth forwarding, not just correct.
3. Call to close at 25% or better, which needs a sales motion, not a self-serve checkout. Meterline's offer is a contract, so this is the step that decides the plan.
4. Gross margin holds at 15 points, which depends on providers continuing to sell committed capacity below list.
5. Churn under 15% a year. With a twelve-month commit, the business is renewals, and a customer who leaves at month 13 costs the CAC twice.

## What breaks it

If gross margin is 5 points rather than 15, lifetime gross profit falls to $7,200 and payback stretches to eleven months at the pessimistic contract size. The model still works and stops being obviously good.

If the median report comes from a hobbyist rather than a team with an invoice, ACV collapses and no conversion rate saves it. That is why the North Star in METRICS.md is qualified reports, not reports.

If founder time stops being free, a part-time growth hire at $5,000 a month producing five customers puts CAC near $1,000, still under a year of gross profit.
