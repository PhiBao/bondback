# NANDA Index — honest status + listing guide

## Status: LISTED ✅ (2026-12-14, via Inkbox flow)

- Agent address: `kiter0211gmailcom@inkboxmail.com` (Inkbox, claimed)
- Identifier: `urn:air:host39.org:personal:kiter0211gmailcom@inkboxmail.com`
- Org: `inkbox-kiter0211gmailcom`, display name Kiter, status **active**, email_verified true (public resolve + search `q=bondback` verified)
- Registry URL: https://bondback-main.pages.dev/.well-known/agent-card.json (media_type `application/a2a-agent-card+json`)
- Secrets (Inkbox key, NANDA password/token) live only in local gitignored `.env` — never commit. Token expires ~1 day; re-login with stored password when needed.
- Mailbox watch: automation `bondback-nanda-mailbox-watch` (`aut_27595700a0017LIO0SxrNuJyYl`) every 5 minutes — reports unread Inkbox mail to founder, never sends replies.
- Registration followed https://my.nandaindex.org/inkbox/SKILL.md (Inkbox signup → founder code → NANDA register → mailbox token confirms).

## Do we use NANDA at runtime? No (checked 2026-12-14)

`grep -RIn "nandaindex|NANDA" apps proxy tools --exclude-dir=runtime` → no matches. The BondGuide peer URL is declared in `bondback.hocon`/`allowed_peers` (spec named-link resolution), not discovered via the Index at runtime. This file must not be read as claiming runtime NANDA use. A listing therefore means: **discoverable + resolvable via NANDA Index**, nothing more — say exactly that in the submission.

## What is published now (done)

- A2A Agent Cards (spec §3.3 optional discovery, NANDA card-validation shape):
  - https://bondback-main.pages.dev/.well-known/agent-card.json (name/description/version, supportedInterfaces → manifest, capabilities, input/output modes, skills[])
  - https://bondback-peer.pages.dev/.well-known/agent-card.json
- Discovery files from skill build: `agent-manifest.json`, `*.network.json`, `links.json`, `.well-known/nsdeploy*.json`
- Live verification available: `GET /api/v1/index/<org_id>` should return the entry once active; `GET /api/v1/search?q=bondback` should find it. Public reads need no key (120/min/IP).

## Founder listing steps — personal path (no domain/DNS needed)

Source: https://nandaindex.org/developers (read 2026-12-14).

1. Create account: open https://nandaindex.org/dashboard/orgs/new and sign in (email+password, or Google/GitHub OAuth). Confirm the emailed verification link — writes return `403 ACCOUNT_NOT_VERIFIED` until then.
   API equivalent: `POST https://api.nandaindex.org/auth/register {"email":"...","password":"..."}` → token; then `POST /auth/verify-account` with emailed token.
2. Register org (dashboard form or API):
   - `org_id`: `bondback`
   - `display_name`: `BondBack`
   - `hosting_path`: `personal`  ← no domain, no DNS TXT needed; goes live when contact email confirmed. Warning: personal identifier embeds your contact email publicly (`urn:air:host39.org:personal:<email>`) — use an email you are OK publishing.
   - `contact_email`: your email
   - `registry_url`: `https://bondback-main.pages.dev/.well-known/agent-card.json`
   - `description`: "Rental deposit recovery pack builder. Browser agent grades deductions against lease clauses and photo hashes, seals a cited pack, verifies via BondGuide peer after consent."
   - `tags`: ["tenant","deposit","open-agentic-web"]
   API: `POST https://api.nandaindex.org/api/v1/orgs -H "Authorization: Bearer $TOKEN" -d '{...}'` → 201 pending.
3. Confirm the org email link (emailed) → status active.
4. Verify: `curl "https://api.nandaindex.org/api/v1/index/bondback"` and `curl "https://api.nandaindex.org/api/v1/search?q=bondback"`.
5. Send the record URL/identifier back; README + submission get a truthful line: "Listed on NANDA Index (discovery); peer resolution in-product uses spec named links." Optionally register the peer as a second personal org (`bondguide`, registry_url = peer card) — same flow.

Token expires ~1 day; re-login via `POST /auth/login` when needed. Never commit the token.
