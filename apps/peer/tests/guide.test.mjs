import { test } from "node:test";
import assert from "node:assert/strict";
import { App } from "../peer.js";
import { SiteActions } from "../site-actions.js";
import { BridgeActions } from "../bridge/bridge-actions.js";

function registered(reg) {
  const map = new Map();
  reg({ register: (d) => map.set(d.name, d) });
  return map;
}

test("peer local + bridge reads match and are public-only with *", () => {
  const local = registered(SiteActions.registerActions);
  const bridged = registered(BridgeActions.registerActions);
  for (const n of ["get_guide_state", "get_deposit_checklist", "get_law_sources"]) {
    assert.ok(local.has(n), n);
    assert.ok(bridged.has(n), n);
    assert.deepEqual(bridged.get(n).callerOrigins, ["*"]);
    assert.equal(bridged.get(n).effect, "read");
  }
});

test("checklist and sources are non-empty and linked", () => {
  const c = App.page.getChecklist();
  assert.ok(c.checklist.length >= 4);
  const s = App.page.getLawSources();
  assert.ok(s.sources.every((x) => x.url.startsWith("https://")));
  assert.match(s.caution, /not legal advice|starting points|govern/i);
});
