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
