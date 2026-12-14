import { test } from "node:test";
import assert from "node:assert/strict";
import { parseClauses, parseLedger, parseDeductions, gradeDeductions, sealPack, canonicalPackText, sha256Hex } from "../pack-core.js";
import { App, DEMO } from "../app.js";
import { SiteActions } from "../site-actions.js";
import { AssistantMount } from "../site.js";

function registered() {
  const map = new Map();
  SiteActions.registerActions({ register: (d) => map.set(d.name, d) });
  return map;
}

test("clauses, ledger, deductions parse from demo text", () => {
  assert.deepEqual(parseClauses(DEMO.leaseText).map((c) => c.section), ["1", "4", "7", "9", "11"]);
  assert.equal(parseLedger(DEMO.ledgerText)[0].amountCents, 150000);
  assert.equal(parseDeductions(DEMO.deductionsText).length, 3);
});

test("grades: ALLOW with clause+photo, CONTEST without clause, CAUTION without photo", async () => {
  App.page.useDemo();
  const r = await App.page.checkDeductions();
  assert.equal(r.ok, true);
  const byLabel = Object.fromEntries(r.findings.map((f) => [f.label, f.grade]));
  assert.equal(byLabel["Professional cleaning"], "ALLOW");
  assert.equal(byLabel["Wall paint touch-up"], "CONTEST");
  assert.equal(byLabel["Key replacement"], "CAUTION");
  assert.equal(r.depositPaidCents, 150000);
  assert.equal(r.totalDeductedCents, 47000);
  assert.equal(r.refundDueCents, 103000);
});

test("pack seals and re-hashes stably", async () => {
  App.page.useDemo();
  await App.page.buildPack();
  const pack = App.page.state.pack;
  assert.match(pack.packHash, /^[a-f0-9]{64}$/);
  assert.equal(await sha256Hex(canonicalPackText(pack)), pack.packHash);
  const tampered = structuredClone(pack);
  tampered.findings[0].amountCents += 1;
  assert.notEqual(await sha256Hex(canonicalPackText(tampered)), pack.packHash);
});

test("export after build returns markdown with pack hash (no re-collect wipe)", async () => {
  App.page.useDemo();
  await App.page.buildPack();
  const r = App.page.exportPack();
  assert.equal(r.ok, true);
  assert.ok(r.text.includes("BondBack deposit pack"));
  assert.ok(r.text.includes(App.page.state.pack.packHash));
});

test("prepare_send refuses stale version and wrong total, prepares without sending", async () => {
  App.page.useDemo();
  await App.page.buildPack();
  const v = App.page.state.version;
  assert.equal(App.page.prepareSend({ expectedVersion: v - 1, expectedTotalCents: 47000 }).ok, false);
  assert.equal(App.page.prepareSend({ expectedVersion: v, expectedTotalCents: 1 }).ok, false);
  const good = App.page.prepareSend({ expectedVersion: v, expectedTotalCents: 47000 });
  assert.equal(good.ok, true);
  assert.equal(good.sent, false);
});

test("every manifest action is registered with an effect", () => {
  const m = registered();
  for (const n of ["get_bondback_state", "read_lease", "check_deductions", "build_pack", "export_pack", "get_pack_spec", "prepare_send"]) {
    assert.ok(m.has(n), n);
    assert.ok(["read", "write", "irreversible"].includes(m.get(n).effect), n);
  }
  assert.equal(m.get("prepare_send").effect, "irreversible");
});

test("state never leaks lease text to the model-facing read", () => {
  App.page.useDemo();
  const s = JSON.stringify(App.page.getState());
  assert.ok(!s.includes("Apartown"), "lease body must not appear in state summary");
  assert.ok(!s.includes("kitchen-moveout.jpg") || s.includes("photoNames"));
});

test("dialog words name the action and refusal blocks stale prepare", async () => {
  App.page.useDemo();
  await App.page.buildPack();
  const c = AssistantMount.dialogContent({ action: "prepare_send", origin: "https://bondback-main.pages.dev", effect: "irreversible", arguments: { expectedVersion: 999, expectedTotalCents: 47000 } });
  assert.match(c.title, /Prepare/);
  assert.ok(c.refusal, "stale version must refuse before dialog");
});
