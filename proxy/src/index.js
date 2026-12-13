// BondBack Otari proxy — publisher-funded default inference (spec §4).
// Holds the Otari key as a Worker secret; browsers never see it.
// Visitors may still BYOK: the runtime switches to byok_router (direct Otari)
// when a visitor key is saved. This proxy only serves the funded default.
const ALLOWED_ORIGINS = new Set([
  "https://bondback-main.pages.dev",
  "https://bondback-peer.pages.dev",
  "http://127.0.0.1:8080",
  "http://localhost:8080",
  "http://127.0.0.1:8081",
  "http://localhost:8081",
]);
const ALLOWED_MODELS = new Set(["alibaba/qwen3.8-flash"]);
const MAX_TOKENS_CAP = 2000;
// Best-effort per-isolate rate limiting (hard cap belongs on the Otari key budget).
const buckets = new Map();
function rateOk(ip) {
  const now = Date.now();
  const b = buckets.get(ip) || { n: 0, t: now };
  if (now - b.t > 60000) { b.n = 0; b.t = now; }
  b.n += 1; buckets.set(ip, b);
  return b.n <= 30;
}
function corsHeaders(origin) {
  const allowed = origin && (ALLOWED_ORIGINS.has(origin) || /\.bondback-(main|peer)\.pages\.dev$/.test(new URL(origin).hostname));
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "null",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);
    const allowed = headers["Access-Control-Allow-Origin"] !== "null";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: allowed ? 204 : 403, headers });
    }
    if (!allowed) return new Response("Origin not allowed for funded inference.", { status: 403, headers });
    if (!env.OTARI_API_KEY) return new Response("Funded inference is not configured.", { status: 503, headers });
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!rateOk(ip)) return new Response("Rate limit reached. Add your own key in AI model settings (BYOK) to keep going.", { status: 429, headers });

    if (request.method === "GET" && url.pathname.endsWith("/models")) {
      // Upstream /models rejects Worker egress; publish the funded allowlist only.
      const list = { object: "list", data: [...ALLOWED_MODELS].map((id) => ({ id, object: "model", owned_by: "bondback-proxy" })) };
      return new Response(JSON.stringify(list), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    if (request.method !== "POST" || !url.pathname.endsWith("/chat/completions")) {
      return new Response("Not found.", { status: 404, headers });
    }
    let body;
    try { body = await request.json(); } catch { return new Response("Invalid JSON.", { status: 400, headers }); }
    if (!ALLOWED_MODELS.has(body.model)) {
      return new Response(`Model ${body.model || ""} is not available on the funded default. Add your own key (BYOK) to use it.`, { status: 400, headers });
    }
    body.max_tokens = Math.min(body.max_tokens || MAX_TOKENS_CAP, MAX_TOKENS_CAP);
    // Never forward a browser Authorization header: funded path uses the secret only.
    const up = await fetch("https://api.otari.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.OTARI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const outHeaders = { ...headers, "Content-Type": up.headers.get("Content-Type") || "application/json" };
    return new Response(up.body, { status: up.status, headers: outHeaders });
  },
};
