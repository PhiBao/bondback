# Spike log (T04–T05)

## T04 — network builds
- Main + peer `build_network.mjs --check` exit 0 (after grounding fix).
- Runtime copied unchanged into both apps.

## T05 — peer + consent + CORS + Otari
- Live `check_partner.mjs https://bondback-peer.pages.dev/guide --origin https://bondback-main.pages.dev` → OK (bridge, manifest, network, links all 200; CORS * verified by curl on both origins).
- Otari: `/models` lists `alibaba/qwen3.8-flash`; minimal chat completion returned OK (key read from local `.env` only, never committed).
- Browser (headless Chromium, live main): demo dossier renders ALLOW + CONTEST rows with refund math $1030.00, no key needed; assistant mounts showing 7 website actions + BondGuide partner network.
- Consent: runtime consent card + `peer_rules` in network; Node tests cover dialog/refusal. Automated settings-panel key entry did not complete (panel visibility in headless automation); manual founder click-through is listed in Gate 3 checklist. No peer answer was faked.
- Fallback not needed: production peer URLs work live.

Security note (private): an Otari key was exposed in local automation error logs during this spike. Founder: rotate that key in Otari before submitting. It was never written to the repo or public files.

## T21–T28 improve loop (2026-12-13, later same day)
- Funded default live: assistant status "paid for by this site, no key needed"; chat endpoint = bondback-otari-proxy; cost logged by runtime trace.
- Live loop proven in Chromium: asked "Which law sources cover deposit deadlines? Please ask BondGuide." → consent card shown (bondback-peer.pages.dev, request preview) → Allow → BondGuide returned 3 law sources (usa.gov/tenant-rights, usa.gov/housing, nlihc.org) with caution; main cited grades ALLOW $180 / CONTEST $250 / CAUTION $40.
- Photo bytes: uploads hashed in tab (SHA-256 bytes); demo photos retain name+note hashes, labeled.
- Juice redesign live (design-reference/juice-bondback.html); mock RCRA citations NOT used.
- Proxy abuse checks: evil origin 403, unpinned model 400, token cap enforced (tests 12/12).
