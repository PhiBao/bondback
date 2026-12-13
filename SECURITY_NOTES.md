# Security notes (T15)

- Secrets: `grep -RIn "api[_-]?key\s*[:=]" apps tools spike --exclude-dir=runtime` → no values (see Gate 3 evidence). Keys live only in local `.env` (gitignored), the Worker secret (`proxy/`, funded default), and visitor-browser BYOK storage. Funded proxy controls: Origin allowlist (both origins + preview subdomains + localhost), model pin (`alibaba/qwen3.8-flash`), max_tokens cap 2000, per-IP in-isolate rate limit; hard cap remains the Otari key budget — set it before submitting.
- Public files: network instructions are public by design (spec). No keys, tokens, or PII in `*.hocon`, manifests, or bridges. Request allowlist: peer receives request text + `situation_category` only; bridge shares public reads with `*`, pack reads never shared.
- CSP/sandbox: runtime sandbox worker served by skill server locally; production `_headers` sets CORS `*` only on public agent files. No third-party scripts on either origin (verify in Gate 3 logged-out check).
- Irreversible: `prepare_send` requires runtime confirmation + version/total guards; dialog refusal path tested (Node tests).
- Known limits: photo hashes cover names+notes in this build (not forensic image proof); grades are evidence grades, not legal advice; peer text treated as untrusted claims, code re-checks.
- Key hygiene incident: during spike automation a local Otari key appeared in local tool logs (never in repo/public files). Founder action: rotate that key before submission.
