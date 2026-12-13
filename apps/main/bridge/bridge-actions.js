import { CHECKLIST, LAW_SOURCES } from "../peer.js";

// Public spec only — no visitor data. Returned only as manifest-declared read.
export class BridgeActions {
  static registerActions(actions) {
    actions.register({
      name: "get_pack_spec",
      description: "Return the public BondBack pack spec and hash method. Changes nothing.",
      effect: "read", availability: "bridge", callerOrigins: ["*"],
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({ ok: true, kind: "bondback-pack-v1", fields: ["label", "amountCents", "grade", "clauseRef", "photoRef.hash", "why", "sources[]"], hash: "SHA-256 over canonical pack text" }),
    });
  }
}
export const registerActions = BridgeActions.registerActions;
