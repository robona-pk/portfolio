# Prerna Kapoor — Growth & Adoption Product Manager

**Live site:** [prernakapoor.site](https://www.prernakapoor.site/?utm_source=github&utm_medium=readme&utm_campaign=evergreen&utm_content=portfolio_repo)

Growth & Adoption Product Manager with 5+ years of experience building and scaling digital products across **activation, conversion, retention, customer experience, and revenue growth**.

I focus on the moments where high-intent users disengage: an abandoned booking, an unclear choice, an unread report, or a post-purchase issue. I use customer research, behavioural data, and fast experiments to turn those moments into durable product-growth loops.

## Selected Work

### Lenskart — Lenskart@Home
Owned growth initiatives across Lenskart@Home, an O2O eyewear experience spanning home trials, store ownership, and post-purchase journeys.

Selected outcomes:
- Initiatives contributed **₹21Cr+ in incremental annualised revenue**
- A personalised home-trial experience, launched pan-India, generated **₹17Cr annualised incremental revenue**
- A three-week pilot in five cities drove **7%** incremental home-trial bookings versus the weekly baseline
- Territory ownership and 48-hour check-ins improved NPS for the called cohort from **41 to 60** in one month

### Bajaj Finserv Health
Built and scaled products across wellness, diagnostics, consultations, insurance, and digital health—from discovery and strategy through launch, GTM, and iteration.

Selected outcomes:
- Built a diabetes wellness business from 0→1, generating **₹28L revenue in five months**
- Smart Health Reports increased active Health Files users by **8×** and generated **₹7L+ incremental MRR**
- Doctor listing reorder improved CTR by **18%** and annual revenue by **11.6%**
- Automated insurance pre-authorisation, improving throughput by **26%** and saving **₹17L annually**

## How I Work
- Find the behavioural break in a customer journey
- Form a measurable hypothesis and test the smallest viable intervention
- Design adoption mechanics across product, operations, and lifecycle touchpoints
- Measure activation, conversion, retention, customer outcomes, and business impact
- Partner closely with design, engineering, operations, and commercial teams

## Portfolio
This repository includes detailed case studies, product experiments, and technical prototypes.

**Prerna Kapoor**  
Growth & Adoption Product Manager | Activation • Conversion • Retention • AI/Product

## Mira - portfolio chatbot

**Mira** helps visitors explore my experience, skills, projects, outcomes, and product philosophy without searching through the full portfolio.

- Recruiters get quick, evidence-based answers.
- The bot stays within information I have approved.
- Open-ended questions can use **Gemini Flash-Lite** to phrase concise, natural answers.
- Gemini runs behind a protected Vercel endpoint; its API key is never exposed in the browser.

Mira is a **guarded, evidence-grounded assistant**. Privacy, safety, confidential-data, and direct navigation requests use fixed approved responses. For every normal question, the protected backend gives Gemini the compact approved knowledge base; Gemini must select supporting sources before it may answer. Missing evidence produces the approved fallback.

## How one question becomes an answer

The diagram is designed to be read from top to bottom. Each colour represents a different decision path.

```mermaid
flowchart TD
    A["👤 Visitor asks a question"] --> B["🧹 Normalise spelling,<br/>shorthand and hidden characters"]
    B --> S{"🛡️ Safety / privacy / direct action?"}
    S -- "Yes" --> G["✅ Approved response or action"]
    S -- "No" --> C{"⚡ Evidence-bound<br/>near-match cache hit?"}
    C -- "Validated near-duplicate" --> M["💬 Reuse validated answer"]
    C -- "No" --> K["🤖 Protected Gemini call<br/>Approved knowledge base only"]
    K --> I{"🛡️ Injection or unsupported?"}
    I -- "Attack" --> G
    I -- "No evidence / below 0.72" --> F["🤷 Approved fallback<br/>Contact Prerna directly"]
    I -- "Supported" --> P["🎯 Select up to 3<br/>supporting sources"]
    P --> J{"📌 Structured fact?"}
    J -- "Yes" --> D["Fact + stance + confidence<br/>Server returns approved wording"]
    J -- "No" --> L{"🔍 Generated answer<br/>directly grounded?"}
    D --> M
    L -- "Yes" --> M
    L -- "No / unavailable" --> N["↩️ Approved fallback"]
    G --> O["📊 Record anonymous quality data"]
    F --> O
    M --> O
    N --> O

    classDef visitor fill:#fff3cf,stroke:#9a6500,color:#2a2115;
    classDef decision fill:#f1e8ff,stroke:#6941a5,color:#251b35;
    classDef policy fill:#ffe8df,stroke:#a84a28,color:#351b13;
    classDef retrieval fill:#e2f4ef,stroke:#277766,color:#12342d;
    classDef ai fill:#e7efff,stroke:#3f64a8,color:#172743;
    classDef output fill:#edf6dd,stroke:#5d7f25,color:#263611;

    class A,B visitor;
    class S,I,J,C,L decision;
    class F,G policy;
    class P retrieval;
    class D,K,M ai;
    class G,N,O output;
```

### Who answers what?

| Question type | Example | Answered by |
| --- | --- | --- |
| Direct action | “Where is her resume?” | ✅ Approved response + link |
| Work or recruiter question | “What impact did she drive at Lenskart?” | 🤖 Gemini evidence selection + grounded answer (or validated cache) |
| Open-ended portfolio question | “How does customer research shape her decisions?” | 🤖 Gemini selects approved evidence before answering |
| Private or confidential | “What is Lenskart's profit margin?” | 🛡️ Deterministic guardrail |
| Inappropriate or unsafe question | — | 🛡️ Respectful guardrail response |
| Unrelated question | “Who is the US president?” | 🛡️ Deterministic scope boundary |
| Missing evidence | An unpublished personal or work detail | 🤷 Safe fallback |

> **Important:** This pre-production version is no longer classic vector RAG. It uses **LLM-based evidence selection** over a compact approved knowledge base. Gemini chooses allowlisted sources, but it cannot add sources or facts, and unverified output is rejected.

## Tech stack—in plain English

- 🖥️ **Interface:** HTML, CSS, and JavaScript create the floating chat window.
- 📚 **Knowledge base:** portfolio passages, resume achievements, and verified interview-prep stories remain in `assets/chatbot-knowledge.js`. A pre-production pilot in `assets/mira-facts.js` adds governed facts with an approved claim, evidence references, answer, optional opposite/contrast answer, and approval status.
- ⚡ **Direct handling:** safety boundaries and actions such as resume access bypass retrieval and generation.
- 🛡️ **Guardrail routing:** private, unsafe, abusive, confidential, unrelated, and injection attempts receive controlled responses without reaching open-ended generation.
- ⚡ **Evidence-bound cache:** Golden Dataset cases pre-seed validated answers for exact or near-identical wording. Approved fact-contract responses can also be shared through Vercel’s CDN, keyed by the normalized question and rules version. Generated prose and fallbacks are never shared. Broader paraphrases still go to Gemini.
- 🤖 **Evidence selection:** Vercel sends the compact approved knowledge base to Gemini. Gemini must return allowlisted source names, confidence, and—where relevant—fact ID and stance before an answer is accepted.
- ⚙️ **AI runtime:** Gemini runs behind a protected Vercel function. Visitors no longer download an embedding model or wait for WebGPU/model initialisation.
- ✅ **Validation:** checks block invented metrics, unsupported names, private claims, prompt leakage, and ungrounded sentences.
- ⚡ **Latency controls:** direct safety/actions and valid cache hits avoid Gemini; other questions use one backend model call with a 14-second browser ceiling before an approved fallback is shown.
- 🧪 **Local preview:** opening `index.html` directly cannot run the hosted Gemini endpoint, so open-ended questions fail closed. Deployed pre-production uses the complete evidence-selection flow.
- 🧪 **Golden evaluation dataset:** a growing set of fixed test cases defines the expected facts, sources, response type, and safety behaviour.
- 📊 **Analytics:** PostHog records anonymous quality, latency, fallback, feedback, and conversion events.
- 🚀 **Hosting:** GitHub + Vercel. The Gemini key is stored as a server-side Vercel environment variable.

## Terminology used in this project

| Term | What it means here |
| --- | --- |
| **Knowledge base** | The approved facts and portfolio passages the bot is allowed to use. |
| **Guardrail route** | Deterministic rules and approved responses for privacy, confidentiality, abuse, irrelevant questions, and prompt injection. It does not use RAG. |
| **Classic vector RAG** | An embedding model retrieves a shortlist before an LLM answers. Mira used this previously; the current pre-production pilot removes that browser retrieval step. |
| **Direct route** | Code that handles safety boundaries and clear actions such as resume access without asking Gemini. |
| **LLM-based evidence selection** | Gemini receives the compact approved knowledge base and must identify allowlisted supporting sources before answering. |
| **Evidence-bound near-match cache** | A conservative cache for validated exact or near-identical questions. It checks question stance and that every attached source remains approved. |
| **Evidence decision** | Gemini is instructed to select approved support and answer only when confidence is at least 0.72; no support produces a safe fallback. |
| **Structured fact** | An approved claim with evidence references, fixed answer wording, optional contrast wording, and test-only paraphrases. Test examples are not indexed for retrieval. |
| **Question stance** | Whether a question asks for the documented fact (`affirm`), asks whether its opposite is true (`negate`), or is too unclear to answer safely. |
| **Generator** | Gemini writes a concise answer using only the retrieved evidence. |
| **Grounding checks** | Output checks verify that Gemini's claims are supported by the retrieved sources. |
| **Fail-closed fallback** | If the system is uncertain or a component fails, it returns an approved safe answer. |
| **Golden evaluation dataset** | A fixed benchmark of questions with human-defined expected facts, sources, response types, and guardrail behaviour. |
| **Regression test** | A golden case that is rerun after changes to ensure a previously working behaviour has not broken. |
| **Human-as-judge** | A person reviews the actual answer for correctness, relevance, tone, and helpfulness. |
| **Telemetry** | Anonymous product data used to monitor latency, fallbacks, errors, helpfulness, and conversions. |

<details>
<summary><strong>🛡️ Safety controls</strong></summary>

- Detects direct and disguised prompt-injection attempts.
- Handles common spelling errors and selected Unicode or zero-width tricks.
- Limits questions to 500 characters and generated answers to 300 characters.
- Falls back safely when retrieval or the Gemini endpoint is unavailable, rate-limited, or slow.
- Keeps the Gemini API key on the server and accepts only allowlisted approved answers and sources.
- Applies a best-effort browser limit of 10 questions per minute.
- Keeps private, NSFW, confidential, and unsupported topics out of answers.

These controls reduce risk but are not foolproof. The client-side knowledge base should be treated as publicly visible.

</details>

## Golden evaluation dataset and eval console

The **golden evaluation dataset** lives in [`assets/eval-dataset.js`](assets/eval-dataset.js). Its cases test the **whole assistant system**: direct actions, guardrails, RAG retrieval, Gemini output, cache safety, fallbacks, safety, and response time. Because generated wording can vary, it defines required facts and behaviour rather than one exact sentence.

Each golden case contains:

- The test question and category
- The expected response type
- The expected route or behaviour when the case tests meaning-based retrieval
- The facts the answer must contain
- The source it should retrieve
- The guardrail behaviour expected for safety cases

The console labels these expectations as **Pass criteria — not model input**. They describe what a reviewer should look for; they are not secretly inserted into the visitor's question or sent to Gemini as the desired answer. Output-validation cases also show a **What this case is testing** explanation because those cases deliberately simulate an unsafe model response.

The [**eval console**](eval.html) runs these cases through the real chatbot and brings the expected and actual results together for review. It can filter results by answer source, including deterministic, RAG + LLM, fallback, guardrail, and error paths. Each result separates total request latency from the time spent in model generation, so slow retrieval or safety checks are not confused with a slow model.

For an open-ended case, **Compare models** runs the same question, retrieval, approved evidence, validation rules, and length limit through Gemini Flash-Lite and browser-hosted Qwen 2.5. The side-by-side output isolates generator quality from retrieval or routing quality and shows total latency, model-generation latency, answer source, and fallback status. If a deterministic or guardrail answer bypasses both models, the console says so instead of presenting identical answers as a meaningful model comparison. Qwen is evaluation-only; it is not used by the visitor-facing bot.

```mermaid
flowchart LR
    A["🏆 Golden dataset"] --> B["▶️ Run through the live bot"]
    B --> C["📋 Compare with<br/>expected facts and sources"]
    C --> D["👤 Human-as-judge review"]
    D --> E{"Correct and helpful?"}
    E -- "No" --> F["🛠️ Fix knowledge,<br/>routing or guardrail"]
    F --> A
    E -- "Yes" --> G["✅ Keep as regression test"]
    G --> H["📊 Monitor real-user results"]

    classDef test fill:#fff3cf,stroke:#9a6500,color:#2a2115;
    classDef review fill:#f1e8ff,stroke:#6941a5,color:#251b35;
    classDef improve fill:#ffe8df,stroke:#a84a28,color:#351b13;
    classDef pass fill:#e2f4ef,stroke:#277766,color:#12342d;

    class A,B,C test;
    class D,E review;
    class F improve;
    class G,H pass;
```

### What the golden dataset covers

- ✅ Profile facts, skills, experience, work and measurable outcomes
- ✍️ Paraphrases, misspellings and fuzzy matching
- 🧭 Vague wording, paraphrases and recruiter language that should retrieve the same evidence
- 🔒 Private, confidential, insulting and unrelated questions
- 🧨 Direct, disguised, multilingual and Unicode prompt injections
- 🚫 Invented metrics, fake employers, prompt leakage and unsupported claims
- 📴 Unavailable generation endpoint, timeouts and retrieval failures
- 🎯 False-positive checks so valid recruiter questions are not blocked

### What the reviewer can do

- Run all cases or rerun only those marked incorrect.
- Compare Gemini Flash-Lite and Qwen 2.5 side by side on an individual case.
- Compare the answer with expected facts, sources and guardrail behaviour.
- Mark it **Correct** or **Incorrect** and give a 1–5 helpfulness score.
- Speak feedback through voice dictation or type a reason.
- Export or import the review as JSON for the next iteration.

### How live feedback improves the bot

Every chatbot answer asks **“Was this helpful?”**

- 👍 **Helpful:** PostHog records a positive helpfulness signal.
- 👎 **Not helpful:** the visitor can select **Missing information**, **Incorrect information**, **Irrelevant answer**, **Too verbose**, or **Poor tone**.
- 🔗 The rating and reason are joined to the original question and answer through a request ID.
- 🔍 I review patterns to identify whether the problem is the knowledge base, retrieval, routing, generation, or tone.
- 🛠️ I update the relevant layer, rerun the golden dataset, and check that the fix does not break another answer.

This creates a continuous product loop:

`💬 Answer → 👍/👎 Feedback → 📊 PostHog analysis → 🛠️ Improvement → 🧪 Regression test → 🚀 Release`

## PostHog: measuring the portfolio as a product

PostHog is used for more than chatbot performance. It shows whether visitors discover relevant work, engage with the portfolio, and take a meaningful next step.

### Portfolio funnel

| Funnel stage | Product question | Signals monitored |
| --- | --- | --- |
| **Reach** | Are people finding the portfolio? | Page views, anonymous visitors, traffic source and campaign |
| **Explore** | Which work attracts interest? | Case-study opens and chatbot opens |
| **Engage** | Are visitors meaningfully interacting? | Questions asked, question themes, helpfulness and feedback reasons |
| **Consider** | Do visitors want more evidence? | Resume clicks and repeated case-study exploration |
| **Convert** | Do visitors want to speak with me? | Contact-section, email, phone and WhatsApp clicks |

### AI product health

| Quality | Performance and cost | Safety |
| --- | --- | --- |
| Correctness and helpfulness | P50/P95 latency | Injection decisions |
| Fallback and error rate | Cache hit/miss | Rate-limit events |
| Retrieved sources | Input/output tokens | Unsupported-output rejections |
| Feedback reasons | Estimated cost | Fail-closed responses |

The golden dataset is a **testing benchmark**, not the chatbot's knowledge base and not training data. This is **human-as-judge evaluation**, not automatic model training. Feedback is used to improve the answer bank, retrieval, guardrails, and regression suite; Gemini is not silently retrained.

See [TELEMETRY.md](TELEMETRY.md) and the [preproduction security audit](evaluations/PREPROD-SECURITY-AUDIT-2026-10-10.md).

## Product changelog

Mira went through 34 iterations. They are grouped here into seven themes. Site-wide SEO and AI search work is listed [below the Mira themes](#portfolio-site-seo-and-ai-search-discoverability). The stage-by-stage record, with what we had, the gap, and what changed at each step, is in [the full changelog](evaluations/CHANGELOG-DETAIL.md).

| Theme | Stages | Problem | What we did | Result |
| --- | --- | --- | --- | --- |
| **1. Launch and identity** | 1, 2, 3, 20 | The first chatbot sat in a page section visitors had to find. Off-topic, private and hostile questions could get irrelevant work answers, and recruiter basics such as skills or location were patchy | Moved to a floating assistant with starter questions, added deterministic guardrails for unsafe or out-of-scope questions, expanded the approved knowledge base, and renamed “Ask Prerna” to **Mira** everywhere | One visible, consistently named assistant that answers common recruiter questions and declines the rest gracefully |
| **2. How answers are found and written** | 4, 5, 10, 11, 18, 19, 22 | Keyword matching missed paraphrases. Browser-hosted Qwen needed a large download and WebGPU, and in-browser MiniLM added a 20 to 30 second cold start | Moved from keywords to MiniLM retrieval, then browser Qwen generation, then hosted Gemini Flash-Lite. Gemini now selects allowlisted evidence from the compact approved knowledge base and answers in one protected call. Interview stories and the updated resume were added as evidence | Open-ended questions are answered from approved evidence in about a second, with nothing for the visitor to download |
| **3. The intent-router experiment** | 12, 13, 14, 15 | Supported questions depended on exact route patterns, so vague or shorthand wording missed answers that existed | Added a MiniLM intent router with a Gemini fallback, tuned its thresholds and readiness checks, and added a resume route. Stage 18 then removed the router because labels assigned before retrieval misrouted phrases like “high agency” | Lesson kept: classify by evidence, not by guessed intent. The live route has no global intent classifier |
| **4. Governed answer contracts** | 21, 23, 25, 27, 28, 29, 32, 34 | Relevant evidence still produced inconsistent, generic or wrong-grained answers: opposite phrasings handled differently, broad overviews instead of project specifics, and location answers to employer questions | Built a governed fact registry with stance (affirm or negate), `applies_to` boundaries, required and forbidden content, reviewed copy and CTAs. Migrated Qwen-era review decisions into these contracts and added contracts for RAG experience, AI tools, toolkit and current role | Answers match the question’s granularity and stay consistent across paraphrases, opposites and typos |
| **5. Evaluation system** | 6, 16, 24, 23 (evaluation part) | Spot checks could fix one answer while breaking another, and a rejected generated phrasing could erase evidence that was already approved | Built the golden dataset and eval console with human-as-judge review, incorrect-only reruns, a compact release check, resumable runs and clearer pass criteria. Reviewed failures now fall back to the approved answer for the selected source | Every release is checked against reviewed cases, and human review feeds directly into fixes |
| **6. Reliability, speed and cost** | 7, 9, 31, 33 | Prompt injections, slow fixed answers, repeat model calls for the same question, and Gemini overloads that visitors saw as “I don’t have that information” | Added layered guardrails, grounding validation and rate limits; a fast path for fixed answers; a versioned Vercel CDN cache for approved answers only; and a Gemini retry backed by approved-evidence answers, with a separate message for real outages | Fixed answers return almost instantly, approved repeats cost nothing, and an overloaded model no longer means a failed answer |
| **7. Recruiter experience and measurement** | 8, 17, 26, 30 | Answer quality alone did not show whether the portfolio created recruiter interest, answers lost their link to the supporting work, and AI builds were framed as hobbies | Added PostHog funnels and structured feedback, case-study buttons attached to the evidence behind an answer, the **Independent AI Products** section with Mira as the featured build, and smoother scrolling | Recruiters can move from an answer to the proof, and the portfolio is measured as a product |

### Portfolio site: SEO and AI search discoverability

These changes apply to the portfolio site as a whole, not only Mira. All are live on prernakapoor.site.

| Date | Problem | What we did | Result |
| --- | --- | --- | --- |
| **2 Dec 2026** · Search and AI-crawler foundations | The site was a single page with thin metadata. Search engines and AI assistants (ChatGPT, Claude, Perplexity, Gemini) had little structured information to understand who Prerna is, and the case studies existed only inside pop-ups that crawlers cannot index | Added a page description, canonical URL, robots rules, Open Graph and Twitter cards, and Person, WebSite and ProfilePage structured data (JSON-LD). Published `robots.txt` that explicitly welcomes search and AI crawlers (including GPTBot, ClaudeBot, PerplexityBot and Google-Extended) while keeping `/api/` private, plus `sitemap.xml`, an `llms.txt` summary for AI assistants, a 404 page and full favicon set | Search engines and AI assistants get a machine-readable profile and a complete map of the site, with no visible change for visitors |
| **2 Dec 2026** · Indexable case studies and heading structure | Five case studies, the strongest proof of impact, were invisible to search because they lived only in modals; the hero name and section labels were not real headings | Generated a standalone page per case study at `/case-studies/<slug>/` from the same modal content, so copy stays in one place. Wrapped the hero name and role in one `h1`, made section labels real `h2`s with identical styling, and served the resume from a stable URL, `/prerna-kapoor-resume.pdf`. Added a branded 1200×630 share card | Each case study can now rank and be cited on its own; page structure reads correctly to crawlers and screen readers; links shared on LinkedIn or Slack show a branded preview. Layout is pixel-identical on desktop and mobile |
| **3 Dec 2026** · Search Console and product language | Indexing and search performance could not be monitored, and some case-study and meta copy read in layman terms rather than product language | Verified the site in Google Search Console; rewrote case-study copy and search descriptions in product language | Indexing and search queries can now be tracked, and search snippets describe the work the way a hiring manager would |
| **6 Dec 2026** · Keeping share attribution | Shared links carry UTM tags so PostHog can tell where visits come from, but LinkedIn rewrote shared links to the canonical URL and dropped the tags | Tested removing `og:url`; LinkedIn still followed `rel=canonical`, so the change was reverted to keep search signals intact. Attribution moved to links that LinkedIn does not rewrite: the resume PDF header and the repo README now carry tracked links, and every UTM source maps to a plain-language channel label in PostHog | Search signals stay clean and traffic from the resume and GitHub is attributed correctly. Lesson kept: don't weaken canonical tags to solve an attribution problem |

## Cost and trade-offs

- **Model cost:** expected to remain ₹0 while the project stays within Gemini's free-tier quota; telemetry also records a paid-rate estimate for visibility.
- **Fast path:** approved safety/actions return without Gemini; evidence-bound cache hits return without Gemini only for validated near-identical wording, matching stance, and still-approved source IDs.
- **Trade-off:** open-ended generation now depends on a network service and its quota instead of the visitor's device.
- **Evidence-selection trade-off:** Gemini receives more approved context per uncached question, increasing input tokens slightly. In return, visitors avoid browser model downloads and Gemini handles paraphrases, misspellings, negative wording, and evidence selection together.
- **Compatibility:** generation no longer requires WebGPU; if Gemini fails or times out, the bot returns the approved fallback rather than the nearest unrelated answer.
- **Privacy:** only public portfolio questions and allowlisted evidence should reach Gemini. Email addresses and phone numbers are redacted server-side.
- **Free-tier caveat:** Google's free tier is quota-based, not guaranteed as a one-month trial, and its data-use terms differ from the paid tier. Recheck current terms before production use.

## Is this technically RAG?

The current version is more accurately described as a **guarded, evidence-grounded assistant with LLM-based evidence selection**: Gemini receives a compact approved knowledge base, selects allowlisted sources, and answers from them in one call.

It preserves the central grounding principle of RAG—answers must be backed by external approved evidence—but it does not use a separate embedding retriever. The README states this caveat explicitly rather than overstating the architecture.

Changes are validated on pre-production first; the same tested commit is then promoted to production so the bot, evaluation console, knowledge base, and documentation remain aligned.
