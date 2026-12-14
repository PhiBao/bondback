# BondBack

**The deposit you get back because your agent kept the receipts.**

Live app: https://bondback-main.pages.dev/
Peer guide: https://bondback-peer.pages.dev/
Try it in 60 seconds:
1. Open the live app and tap **Use demo file** (labeled fixture), then **Build my pack** — deterministic checks need no AI key.
2. Open a deduction row: each grade cites its lease clause, photo hash, and math.
3. Ask the assistant about deadlines (AI is provided by default via Otari — no key needed) and allow the BondGuide consent card. Bring your own key any time in settings.

Proof: [manifest](https://bondback-main.pages.dev/agent-manifest.json) · [network](https://bondback-main.pages.dev/bondback.network.json) · [peer manifest](https://bondback-peer.pages.dev/agent-manifest.json) · validator output and consent traces in `spike/PEER_LOG.md` · receipt re-verification at https://bondback-main.pages.dev/receipt.html

### How it works

![BondBack architecture: visitor browser calls the funded Otari proxy by default or Otari directly with a visitor key, calls BondGuide peer only after consent; NANDA Index provides discovery](docs/diagrams/architecture.svg)

*Architecture — funded by default (proxy holds the secret), BYOK optional, peer by consent. [Open full diagram](docs/diagrams/architecture.html)*

![BondBack flow: evidence to code checks to sealed pack to peer verify to export](docs/diagrams/user-flow.svg)

*Flow — scattered evidence becomes one sealed, checkable pack. Grading needs no key. [Open full diagram](docs/diagrams/user-flow.html)*

![BondBack trust model: request text and situation category may cross after consent; keys, lease bulk, names and emails never cross](docs/diagrams/trust-model.svg)

*Trust — only a short consented request + situation category leaves the tab. [Open full diagram](docs/diagrams/trust-model.html)*

## Product

BondBack is a rental-deposit recovery pack builder for urban renters with $800–$2,500 at risk and no lawyer. Lease text, uploaded photo bytes, and a payment ledger never leave the tab except as a situation category; deterministic code grades each landlord deduction (ALLOW/CAUTION/CONTEST evidence grades), cites clause + photo hash + math, and seals a SHA-256 pack you export and send yourself. The assistant runs in your browser; AI is provided by default through a publisher-funded Otari proxy (visitor key never exposed), and visitors may bring their own key instead. Grades reflect provided evidence, not legal advice. Interface design adapted from a Juice-1 generation (`design-reference/juice-bondback.html`); logic and data are BondBack's own.

## User Experience

File-first guided flow: evidence rail → dossier rows (expand for clause quote, photo hash, law sources) → optional BondGuide peer verification after a consent card → sealed export + receipt check. First cited row appears in under 90 seconds with the demo file and no key. Chat answers follow-ups only from tool results.

## Innovation

What was previously hard: assembling a citable, cross-site-verifiable claim without surrendering documents to a platform or paying inference for every visitor. BondBack combines a portable Neuro SAN network, validated `website_*` actions, consent-gated peer calling, deny-by-default private context, and WebCrypto seals — all static, all browser-run. Code decides grades/math/hashes; the model only words tool results.

## Hackathon Relevance

Open Agentic Web Challenge, single main pool (target First Prize). Sponsor map (winner = file to open):

- Spec conformance — `apps/main/agent-manifest.json`, `apps/main/bondback.network.json`, `apps/main/links.json`, `apps/main/bridge/` (build-generated bridge; do not hand-edit). Stage One: pass/fail manifest+network+runtime+CORS+consent.
- Neuro SAN (HOCON→JSON) — `apps/main/bondback.hocon` (front `bondback_guide` + `clause_checker` + `pack_drafter`), `apps/peer/guide.hocon`. Build: `node vendor/agentic-web/skills/agentify-website/scripts/build_network.mjs apps/main/bondback.hocon --manifest apps/main/agent-manifest.json --check`
- Otari (funded default + BYOK) — `apps/main/agent-manifest.json` `llm_router` (`publisher_funded: true`, proxy base URL, `byok_router` direct Otari); proxy in `proxy/src/index.js` (Origin + model allowlist, token cap, rate limit; key is a Worker secret). Model hint `alibaba/qwen3.8-flash` in `bondback.hocon`. Visitors chat with no key by default; adding a key switches to BYOK direct.
- NANDA Index — **listed (discovery only)**: identifier `urn:air:host39.org:personal:kiter0211gmailcom@inkboxmail.com`, org `inkbox-kiter0211gmailcom`, status active, card https://bondback-main.pages.dev/.well-known/agent-card.json. Verified via public resolve/search APIs. In-product peer resolution still uses spec named links — listing is discoverability, not runtime discovery. Details: `docs/NANDA.md`.
- MCP/site actions — `apps/main/site-actions.js` (incl. irreversible `prepare_send` with version/total guards), `apps/main/bridge/bridge-actions.js` (public `get_pack_spec` only), `apps/peer/bridge/bridge-actions.js` (public reads `*`).
- Provenance — `apps/main/pack-core.js` (grades, canonical text, SHA-256), `apps/main/receipt.html`, `tools/pack-verify/`.
- Hosting — Cloudflare Pages x2 with `_headers` CORS `*` on public agent files + sandbox CSP.

Criteria: Technological Implementation (conformance + peer + consent + fail-closed) · Design (tenant file-folder dossier, complete flow) · Potential Impact (named renter pain + shared Pack Verify tool) · Quality of Idea (photo+clause+hash chain, code-decides pattern in a new domain).

## Provenance

Built during the hackathon: BondBack/peer pages, networks, actions, deterministic core, verifier, docs/diagrams. Reused unchanged: skill browser runtime copies in `apps/*/runtime/` and skill build/check scripts (pinned in `VENDOR.md`, Apache-2.0); Otari router and NANDA discovery as external services. AI tools assisted spec/steering/build inside this repo; no prior project-specific code. Demo lease/photos/ledger are labeled fixtures; grading, sealing, consent, and peer fetching run for real.

## Architecture

Frontend-only static + providers. No app backend: the only server piece is the inference proxy (`proxy/`, Cloudflare Worker, spec §4 publisher-funded) holding the Otari secret; no persistence (packs export as files), no webhooks/jobs (tab-scoped by spec). Main and peer are separate origins so the peer call is real. See diagrams above. Assistant sends your messages and page data it reads to the LLM provider in use (funded proxy or your BYOK provider) — the page says so plainly.

## Running

Prerequisites: Node 22+. Copy `.env.example` names to local `.env` only for your own testing (never commit values). Fetch pinned skill scripts per `VENDOR.md` into `vendor/agentic-web/`.

- Check: `npm run check`
- Test: `npm test`
- Serve main: `npm run serve:main` (127.0.0.1:8080) · Serve peer: `npm run serve:peer` (localhost:8081) — different host names so local keys stay apart; use a low-limit key locally, then Delete setup and close the tab.

## Demo

Live app above. Try demo file → build → expand a CONTEST row (Wall paint touch-up: no clause 8 in demo lease) → export → paste into receipt check. Chat works with no key (funded default): ask about grades or deadlines; peer questions show a BondGuide consent card first. Live-loop trace (consent + peer answer) recorded in `spike/PEER_LOG.md`.

## Verification

- Implemented & live: manifest/network/runtime, dossier grading/sealing/export, real photo-byte hashing (uploads hashed in tab), peer fetching + bridge reads, funded-default chat + BYOK override, receipt re-verification. Externally verifiable: validator/`check_partner` outputs (`spike/PEER_LOG.md`), public JSON + CORS headers (curl them), hash recomputation on receipt page, live consent trace.
- Mocked/fixture (labeled): demo lease/photos/ledger. Uploaded photo hashes cover file bytes; demo photo hashes cover names+notes.
- Deterministic no-key path: intake → grades → seal → export all work without any LLM call.

Other sites calling BondBack get only the public `get_pack_spec` bridge read; visitors of calling sites also get a consent card if BondBack asks BondGuide. BondGuide shares only public checklist/source reads.

Linked site: BondGuide network `https://bondback-peer.pages.dev/guide`. Consent card shows origin + first 140 chars; Always allow covers that host until reload. Requests contain only the situation category + short question — never names/emails/codes (you check the card; runtime does not filter). Peer runs in this browser on your key; calls cost more than the card estimate.

## Security and Reliability

See `SECURITY_NOTES.md`. Key stays in origin storage, never in URLs/prompts/logs/peer requests; strict minimal scripts + sandbox CSP; irreversible prepare is human-confirmed and sends nothing; failures report honestly (unknown outcomes never auto-retried).

## Limitations and Roadmap

Jurisdiction breadth is scoped (demo lease + cite-what-you-provided honesty); lease intake is pasted/file text (no PDF parsing); NANDA web listing is a founder step (live discovery files + checks ship now). Funded proxy must keep a hard Otari key budget. Next: PDF parsing, more city templates with tenant-union pilots, MCP facade, keep sites live beyond judging. Licence: Apache-2.0. Design reference: Juice generation in `design-reference/` (layout/tokens adapted; mock citations not used).
