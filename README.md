# Meridian — Agentic Banking-Policy Copilot (Angular)

**▶ Live demo:** https://aptsalt.github.io/meridian/ · **🖥 Slide deck:** https://aptsalt.github.io/meridian/presentation.html


![Meridian console: a cited answer about a CAD 25,000 wire held for advisor approval, with the agent trace on the right](assets/console.png)

> A **zoneless, signals-first Angular 22** front-end demo of a bank's
> generative-AI policy assistant as a transparent,
> governable **agentic RAG** copilot: answers with citations, MCP-style tool
> calls, a **human-in-the-loop approval** step, a hash-chained audit list, and a
> **FAPI 2.0 / DPoP** security walkthrough.
>
> It is a **simulation that runs entirely in the browser**. There is no LLM,
> vector store, MCP server, authorization server or backend.

Built as a showcase of current Angular and of the UX around a governed agent.

---

## What it does

Ask a banking-policy question (wire limits, KYC/AML, FAPI security, mortgage
stress test, AI governance…). Meridian runs a transparent agent loop:

```
plan → retrieve → grade (retry if weak) → MCP tool calls →
stream a grounded, cited draft → output guardrails →
HUMAN-IN-THE-LOOP approval → hash-chained audit
```

Every step is visible in a live **agent trace**, every answer shows its
**citations** and a **groundedness** score, MCP-style tools (`policy_search`,
`compliance_check`, `portfolio_scan`, `rate_lookup`) appear as they fire, and
each answer is held for **advisor sign-off** before it is marked released.

The whole agent runs **client-side and deterministically** (no API keys) so the
pattern is fully inspectable. A real deployment would swap the mock steps for a
model (for example Azure OpenAI) and a vector store behind the same signals.

## Architecture

```
ConsoleComponent / AgentTraceComponent   (OnPush, read signals)
        |
CopilotEngine  (signal state: messages, run, audit, feedback)
        |-- keyword retrieval (core/retrieval.ts) over POLICY_CORPUS (core/policy-corpus.ts)
        |-- canned tool results and templated answer
        |-- approve / reject -> in-memory hash-chained audit list
SessionService (mock token, scopes) -> authGuard, scopeGuard, dpopInterceptor
```

## Does the retrieval work?

`npm test` asks the copilot 44 labelled questions about the 10 bundled policies and asserts
the exact counts below. "Before" is the previous matcher, which looked for substrings and padded
weak queries with generic policy words, so "Write me a poem about autumn leaves" came back
as a grounded answer citing three policies.

**Development set** (28 questions, used while writing the matching rules)

- Right policy cited first: 18 of 20 (before: 17)
- Out-of-scope questions declined: 8 of 8 (before: 5)
- Citations shown across the 20 answers: 24 (before: 56), with the right policy always among them

**Held-out set** (16 questions, written afterwards; rules not changed to fit)

- Right policy cited first: 9 of 10 (before: 9)
- Out-of-scope questions declined: 3 of 6 (before: 2)
- Citations shown across the 10 answers: 11 (before: 26), with the right policy always among them

The held-out misses show the limit of keyword search: "What is the interest rate on a savings
account?" still cites wire, mortgage and sanctions policies because the words overlap. These are
small sets written for this repo, so read them as a regression check rather than a benchmark. The questions
are in [`retrieval-eval.ts`](src/app/core/retrieval-eval.ts), the matching in
[`retrieval.ts`](src/app/core/retrieval.ts).

## What is simulated

- **Retrieval** is rarity-weighted keyword matching over a bundled synthetic corpus, not vector or hybrid search.
- **Drafting** is assembled from policy sentences; **tool results** are fixed strings.
- **Groundedness and "Evaluate" scores** are formulas over the citation count, not a model judge.
- **Citations** open the source policy and highlight the sentence the answer quotes:
  the one sharing the most rarity-weighted words with the question.
- **Approval** changes the answer's status; the draft text is already visible while it is pending.
- **Audit chain** uses a 32-bit FNV-1a hash in memory and is verified in the console. It detects
  altered, removed or reordered entries, but not entries dropped from the end, and it is not
  cryptographic.
- **DPoP** uses an unsigned placeholder proof. The interceptor is registered, but the app
  makes no HTTP requests. `/security` explains the real flow.
- The in-app `/guardrails` page marks each control as in the repo, simulated or not built. The
  micro-frontend section on `/architecture` is a design sketch.

## Pages

| Route | What it shows |
|-------|---------------|
| `/` | **Copilot console** — the agentic RAG chat with trace, tools, citations, approval gate, audit |
| `/policies` | **Policy library** — the RAG corpus, searched/filtered with pure signals + a `computed` |
| `/security` | **Security architecture** — OAuth2 Auth-Code + PKCE + PAR + **DPoP**, OIDC, BFF, token handling, defense-in-depth |
| `/guardrails` | **AI guardrails** — dev-time (anti-drift/anti-hallucination) **and** run-time (grounding, eval, HITL) |
| `/architecture` | **Angular architecture** — every modern Angular primitive mapped to where Meridian uses it, plus micro-frontends |

## Modern Angular on display

- **Zoneless** change detection (`provideZonelessChangeDetection`) — no zone.js
- **Signals** everywhere: `signal` / `computed` / `effect`, signal **`input()`** in `AgentTrace`
- **Standalone** components, **OnPush** throughout
- **New control flow** `@if` / `@for` / `@switch` and **`@defer`** (audit panel)
- **Functional HTTP interceptor** (`dpopInterceptor`) — shows how `Authorization: DPoP …` and a proof header would be attached (FAPI 2.0)
- **Functional route guards** — `authGuard` + `scopeGuard('advice.draft')`
- **Lazy routes** + `PreloadAllModules`, `withComponentInputBinding()`
- Signal-based **state service** (`CopilotEngine`) as the data layer

## Stack

Angular 22.3, TypeScript 6.0, RxJS 7.8, Vitest 5, ESLint 10 with angular-eslint 22.

## Run it

Needs Node 22.22.3+, 24.15+ or 26 (`.nvmrc` pins 26).

```bash
npm ci
npm start                     # ng serve → http://localhost:4200
npm run lint
npm run typecheck
npm test -- --watch=false
npm run build                 # production bundle in dist/meridian/browser
```

## Deploy

GitHub Pages serves the committed `docs/` folder on `master`. To publish a new build:

```bash
npm run build -- --base-href /meridian/
rm docs/*.js docs/*.css
cp dist/meridian/browser/* docs/
cp docs/index.html docs/404.html
cp presentation.html docs/presentation.html
```

## 90-second demo script

1. **Console** — click a suggested question. Narrate the **agent trace** lighting
   up: plan → retrieve → grade → tools → draft. Point out streaming + **citations**.
2. **Approval gate** — "answers are held for **human sign-off** (AI-601)."
   Click **Approve** → verdict + **audit** entry (hash-chained).
3. **/security** — step through the **PKCE + PAR + DPoP** flow; "stolen Bearer tokens
   work anywhere; **DPoP** binds the token to a client key."
4. **/guardrails** — toggle the **hallucination guard** bad→good; "this is how we ship
   AI safely — and faster, because reviewers trust the output."
5. **/architecture** — the concept→usage table; "fully zoneless, signals-first,
   micro-frontend ready."

## Disclaimer

All policy content is **synthetic** (no real institution's data). Meridian is a
portfolio/interview demonstration, not financial advice.
