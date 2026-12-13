import { CHECKLIST, LAW_SOURCES } from "../peer.js";

export class BridgeActions {
  static registerActions(actions) {
    actions.register({ name: "get_guide_state", description: "Read guide scope and the BondBack link. Call before answering about this guide.", effect: "read", availability: "bridge", callerOrigins: ["*"], inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => ({ ok: true, kind: "bondguide", checklistSteps: CHECKLIST.length, sources: LAW_SOURCES.length, bondbackUrl: "https://bondback-main.pages.dev/" }) });
    actions.register({ name: "get_deposit_checklist", description: "Return the public deposit checklist steps. Call when the visitor asks what to do or what passes.", effect: "read", availability: "bridge", callerOrigins: ["*"], inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => ({ ok: true, checklist: CHECKLIST }) });
    actions.register({ name: "get_law_sources", description: "Return official starting-point law sources with links. Call when the visitor asks about rules or deadlines.", effect: "read", availability: "bridge", callerOrigins: ["*"], inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => ({ ok: true, sources: LAW_SOURCES, caution: "Starting points only. Your lease and local rules govern your deposit." }) });
  }
}
export const registerActions = BridgeActions.registerActions;
