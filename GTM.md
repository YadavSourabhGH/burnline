# Go to market

## The person

An **AI Platform Lead** at a 30 to 150 person company, or the **Head of Engineering** at a company too small to have that title, who inherited the model API bill along with the on-call rota. Series A or B. One LLM feature in production with real users. A monthly API line between $3,000 and $40,000. Nobody in the building whose job is to watch it.

That is narrower than "AI startups" on purpose. The qualifier is not that the company uses models, it is that the invoice exists and has no owner. A seed team spending $400 a month has the same problem and cannot buy anything, so they are users, not a market. Enterprises are wrong for the opposite reason: procurement, a FinOps function, and a security review before a free tool is allowed to see a number.

## The moment

The bill arrives, or the usage graph bends. The specific trigger is a launch that doubles traffic: a feature ships, the monthly invoice crosses the point where it is bigger than a junior engineer's salary, and someone asks in Slack why it is $9,000. That week the same person searches "reduce OpenAI costs", "prompt caching savings", "is Gemini 4 cheaper than GPT-6", "LLM API cost calculator". They are not shopping for a vendor. They want an answer before the next invoice and they will take it from a free tool in ninety seconds.

## Where they already are

- **Hacker News**, in the comments on any "we cut our inference bill" thread more than on the front page.
- **r/LocalLLaMA** for the open-weight half of the audience, **r/MachineLearning** for the rest.
- **Discords and Slacks**: Latent Space, LangChain, Weights & Biases, the MLOps Community. These are where someone posts a bill and asks what to do about it.
- **X lists**: the inference and AI-infra crowd, the people who quote-tweet a screenshot of an invoice. Not the prompt-engineering accounts.
- **Newsletters**: Latent Space, TLDR AI, Ben's Bites, Import AI, Simon Willison's blog. Free coverage, not sponsorship.

## The first hundred users, thirty days, no budget

Week 1: a Show HN on the honest version of the pitch, posted with the tool already live and a real report linked in the first comment. Week 2: four cost teardowns on the blog, each taking a public company's published stack and pricing it, then posting the teardown rather than the tool to r/LocalLLaMA and r/MachineLearning. Week 3: pitch twenty AI newsletters with a teardown as the pitch, expect two yeses. Week 4: answer the cost questions in those four Discords daily, with the tool as the answer where it fits, never as a link drop. Running underneath all of it, a standing search for people publicly posting an API bill, and an offer to price it for them in public with their permission.

A hundred users is about 25 reports a week, which is a good Show HN and three teardowns.

## The channel only Meterline has

Meterline runs a routing gateway. It sees, in aggregate, which models real teams route which tasks to, and what that actually costs per task. Nobody else can assemble that, not a content marketer and not a competitor. A monthly public index of what inference actually costs, built from gateway telemetry, anonymised and bucketed by task type, is the one piece of content that would make an AI Platform Lead open the tool to check their own line against it. The smaller version of the same asset: every committed-capacity renewal is a meeting where the customer has to justify the number, and the report is the justification.

## What a good week one looks like

Targets, not results, because it has not launched: 250 reports, 40% of them from company email domains, 12 calls booked, 3 at companies spending more than $10,000 a month. If the reports arrive and the calls do not, the problem is the offer, not the traffic.
