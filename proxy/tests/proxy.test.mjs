import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const env = { OTARI_API_KEY: "test-secret-never-logged" };
function req(path, { method = "GET", origin = "https://bondback-main.pages.dev", body } = {}) {
  return new Request(`https://proxy.test${path}`, {
    method,
    headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.7" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

test("funded models lists only the pinned model", async () => {
  const r = await worker.fetch(req("/v1/models"), env);
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.deepEqual(d.data.map((m) => m.id), ["alibaba/qwen3.8-flash"]);
});

test("evil origin and unpinned model are refused without upstream call", async () => {
  const evil = await worker.fetch(req("/v1/models", { origin: "https://evil.example" }), env);
  assert.equal(evil.status, 403);
  const bad = await worker.fetch(req("/v1/chat/completions", { method: "POST", body: { model: "gpt-5", messages: [] } }), env);
  assert.equal(bad.status, 400);
});

test("chat forwards with secret server-side and caps tokens", async () => {
  const orig = globalThis.fetch;
  let seenAuth = null; let seenBody = null;
  globalThis.fetch = async (_url, init) => {
    seenAuth = init.headers.Authorization; seenBody = JSON.parse(init.body);
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const r = await worker.fetch(req("/v1/chat/completions", { method: "POST", body: { model: "alibaba/qwen3.8-flash", messages: [{ role: "user", content: "hi" }], max_tokens: 99999 } }), env);
    assert.equal(r.status, 200);
    assert.equal(seenAuth, "Bearer test-secret-never-logged");
    assert.equal(seenBody.max_tokens, 2000);
  } finally { globalThis.fetch = orig; }
});
