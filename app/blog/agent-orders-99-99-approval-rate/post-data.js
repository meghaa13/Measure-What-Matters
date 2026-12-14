// Everything the post page shows. Copy of final.md (approved 11 Dec 2026), split into blocks.
// Text markup: [n] links to source n, `code` is <code>, {{text|url}} is an external link.
// Only additions to the approved wording: [n] citation markers, and the leading word "Opinion:" moved into callout titles.
// ACI figures are ACI's own claims, shown as "as reported". They are never stated as fact.

export const SITE_URL = "https://measure-what-matter.netlify.app";

const B = "/blog/agent-orders-99-99-approval-rate/";

export const post = {
  slug: "agent-orders-99-99-approval-rate",
  title: "Agent orders: what a 99.99% approval rate hides",
  description:
    "ACI says its fraud screening approves 99.99% of AI agent orders. That is not a fraud rate. What to record, and when agents earn more exposure.",
  author: "Megha Karnwal",
  publishedAt: "2026-12-11",
  lastChecked: "2026-12-11",
  readMinutes: 6,
  headlineStat: { value: "99.99%", label: "approval rate ACI reports for agent orders. Its own figure, not a fraud rate.", cite: [1] },
  shareImage: `${B}share-card.png`,
  updates: [],
};

export const heroImage = `${B}hero-bg.svg`;

export const lead =
  "On 9 Dec 2026 payments company ACI Worldwide said its fraud screening has a 99.99% approval rate on agent-initiated transactions, meaning orders placed by an AI shopping assistant for a customer. [1] It is a vendor's own figure, and an approval rate is not a fraud rate: it counts orders let through, and says nothing about how many of them turn into chargebacks later. If you sell online, the number to track is your own chargeback rate for agent orders, next to your human orders.";

export const sections = [
  {
    id: "what-aci-said",
    heading: "What ACI actually said",
    blocks: [
      { type: "p", text: "ACI launched ACI Agentic Commerce on 9 Dec 2026. Three parts: Protocol Orchestrator for payment processing; Agentic Fraud Services; and an MCP server (a standard way for AI assistants to call a system's tools) that lets operations staff handle transaction enquiries, reporting, refunds and chargebacks in plain language. [1][2] The release also says 40% of ACI's largest merchant customers are engaging with it on agentic commerce. [1]" },
      {
        type: "callout", kind: "unknown", title: "One caveat on sourcing",
        paragraphs: ["ACI's own release page returned an access error when I tried to open it, so I read the release text as republished on Finviz (distributed by Business Wire) and PPC Land's coverage of 10 Dec. [1][2] Treat the wording here as \"as reported\", not as checked against ACI's site."],
      },
      { type: "p", text: "The republished text I read gives no time period or sample size for the 99.99% and no formal definition of \"agent-initiated\". [1] PPC Land lists further gaps: it says the release does not show whether approved orders were later disputed or found fraudulent, and does not define \"largest\" merchants or what \"engaging\" means (live payments, pilots or talks). [2] I do not know how ACI calculates its rate, and I will not guess." },
      { type: "p", text: "Who this applies to: the figure comes from ACI's own screening. If you do not use ACI, it does not describe your orders; apply the same test to whatever approval or fraud-screened number your own provider quotes." },
    ],
  },
  {
    id: "approval-vs-fraud",
    heading: "What an approval rate measures, and what it does not",
    blocks: [
      { type: "p", text: "An approval rate is taken when the decision is made. A chargeback is a dispute a cardholder raises with their bank after the order, so it arrives later. [2] A system could approve 99.99% of orders and the share that end in chargebacks could be low or high. The first number cannot tell you which." },
      {
        type: "figure",
        src: `${B}approval-vs-chargeback-timeline.svg`, width: 800, height: 365,
        alt: "Timeline of an agent order: order placed, screening decision, dispute window, chargeback arrives. ACI's approval rate is taken at the screening decision. A chargeback rate can only be read after the dispute window, whose length your provider can tell you.",
        caption: "The two numbers are taken at different moments. The 99.99% is ACI's own claim; the one-in-10,000 reading is PPC Land's. The diagram shows when each is measured, not any chargeback data.",
        cites: [1, 2],
      },
      { type: "p", text: "PPC Land turns the claim around: 99.99% approved means about one decline in every 10,000 agent transactions. [2] That shows what the number is. It counts declines, not losses." },
      {
        type: "callout", kind: "opinion", title: "My opinion",
        paragraphs: ["An approval rate is a fair measure of friction, since it shows how often good customers get turned away, and merchants should care about that. It is not evidence about fraud loss, and it should not be read as such."],
      },
    ],
  },
  {
    id: "what-to-record",
    heading: "What to record today",
    blocks: [
      { type: "p", text: "You do not need new tools. You need an order-level label that survives until a chargeback lands." },
      { type: "p", text: "Add a source field to the order record: agent or human, plus the agent's name if your checkout knows it. How you detect an agent depends on your checkout and payment provider, and I have not tested detection on any of them. Where you cannot tell, record \"unknown\"." },
      { type: "p", text: "Send the same value on your purchase event as a parameter and register it in GA4 as an event-scoped custom dimension, so you can split revenue and conversion by it. This is how I would set it up. I have not checked it against Google's documentation for this post, so confirm the steps in GA4's help before you rely on them. If you have not separated agent visits from your conversion rate yet, the {{Google-Agent piece|/blog/google-agent-allow-then-measure}} covers that step. [3]" },
      { type: "p", text: "Then join your provider's dispute export to the source field. Check whether yours carries an order or transaction reference. If it does not, match on amount and date instead and say so in your notes. Do the same for refunds and returns." },
      { type: "p", text: "Keep the cohorts comparable: the same date range for agent and human orders, and only orders old enough for disputes to have arrived." },
    ],
  },
  {
    id: "decision-rule",
    heading: "The decision rule",
    blocks: [
      {
        type: "callout", kind: "opinion", title: "My opinion, from how I would run this",
        paragraphs: ["Widen exposure to agent channels (more catalogue feeds, more products offered to agents) only when the agent chargeback rate is shown to be lower than the human rate, or when the top of its range sits at or below a limit you set yourself from your human rate and your provider's limits. If you cannot tell the two apart, keep exposure as it is and gather more orders. \"Cannot tell\" is not evidence that agents are no worse. Returns and repeat purchases are two more things I would compare by source. That is my suggestion, not a tested method, and I have no source on which way the numbers go."],
      },
      { type: "p", text: "The hard part is small counts. A new channel might have a few hundred orders and a handful of chargebacks, and a gap that size can be noise. The calculator here takes your agent and human order and chargeback counts. It shows each chargeback rate with a 95% range and the ratio of the two rates with its own interval. It says \"agent rate looks higher\" or \"looks lower\" only when the interval for the ratio excludes 1, and \"cannot tell yet\" otherwise. It compares chargeback rate, not ACI's approval rate, and says nothing about how ACI computes its figure." },
      { type: "helper" },
    ],
  },
  {
    id: "still-unknown",
    heading: "What is still unknown",
    blocks: [
      { type: "p", text: "How card networks and payment providers label agent orders, who carries dispute liability, and what evidence a merchant can show in a dispute are not things I could confirm from the release or PPC Land's report. PPC Land lists how spending limits and consent records reach merchants as open. [2] Ask your payment provider for these in writing before you scale an agent channel." },
      {
        type: "callout", kind: "unknown", title: "Note, 11 Dec 2026",
        paragraphs: ["The 99.99% and 40% figures are ACI's own claims as of 9 Dec. I found no independent confirmation. If that changes, this post will carry an \"Updated\" note. [1]"],
      },
    ],
  },
  {
    id: "what-to-do",
    heading: "What to do with this",
    blocks: [
      {
        type: "ol",
        items: [
          "Add an order-source field this week, with \"unknown\" as a valid value.",
          "Send it to GA4 as a purchase-event parameter and register the event-scoped custom dimension (see the note above).",
          "Join your provider's dispute export to it by order reference, or by amount and date.",
          "Once your payment provider's dispute window for those orders has closed (ask them what it is), compare chargeback rate by source with the calculator. Only then decide about exposure.",
          "If a vendor quotes you an approval rate, ask for the chargeback rate on the same orders, the period, and the count.",
        ],
      },
    ],
  },
];

export const sources = [
  {
    n: 1, title: "ACI Worldwide Launches ACI Agentic Commerce to Help Merchants Capture the AI Shopping Opportunity",
    outlet: "ACI Worldwide release, republished on Finviz (Business Wire)", date: "2026-12-09", dateLabel: "9 Dec 2026",
    url: "https://finviz.com/news/431587/aci-worldwide-launches-aci-agentic-commerce-to-help-merchants-capture-the-ai-shopping-opportunity",
    supports: "Launch on 9 Dec; the 99.99% approval rate on agent-initiated transactions; 40% of largest merchants engaging; the MCP server. It gives no period, sample size or definition of \"agent-initiated\".",
    verified: false, status: "Vendor claim; read on Finviz, ACI's own page not opened",
  },
  {
    n: 2, title: "Helper or hustler? ACI says fraud checks approve 99.99% of AI agent orders",
    outlet: "PPC Land (Luis Rijo)", date: "2026-12-10", dateLabel: "10 Dec 2026",
    url: "https://ppc.land/helper-or-hustler-aci-says-fraud-checks-approve-99-99-of-ai-agent-orders/",
    supports: "The three named services; the gaps it lists in the release; the one decline in 10,000 reading; what a chargeback is.",
    verified: true, status: "Opened 11 Dec 2026; the gaps are confirmed only by this report",
  },
  {
    n: 3, title: "Google-Agent: allow it, then measure it in analytics",
    outlet: "This site, Megha Karnwal", date: "2026-11-25", dateLabel: "last checked 25 Nov 2026",
    url: "/blog/google-agent-allow-then-measure",
    supports: "Internal link only: how to separate agent visits from your conversion rate.",
    verified: true, status: "Own piece",
  },
];

export const disclosure = {
  heading: "How this was made",
  body: [
    "AI agents researched and drafted this post and checked it against the sources above. I, Megha Karnwal, review it and publish it. I have not tested the GA4 and detection steps, and the opinion boxes are my view.",
    "If a figure here is wrong or has changed, tell me and I will fix it with a dated note, not a silent edit.",
  ],
};

export const related = [
  { href: "/blog/google-agent-allow-then-measure", title: "Google-Agent: allow it, then measure it", note: "Separate agent visits from your conversion rate first." },
  { href: "/blog/ai-agent-traffic-how-much-to-plan-for", title: "4 Uber rides from AI agents in Halloween week: what to plan for", note: "How much agent traffic to plan for." },
  { href: "/blog/gemini-4-neon-vs-gpt-6-2-astra-cost-per-task", title: "Neon or Astra? Cost your own task before you pick", note: "Another calculator that works from your own numbers." },
];
