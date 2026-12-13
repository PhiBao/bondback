import { App } from "./peer.js";

export class SiteActions {
  static registerActions(actions) {
    actions.register({ name: "get_guide_state", description: "Read guide scope and the BondBack link. Call before answering about this guide.", effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => App.page.getState() });
    actions.register({ name: "get_deposit_checklist", description: "Return the public deposit checklist steps. Call when the visitor asks what to do or what passes.", effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => App.page.getChecklist() });
    actions.register({ name: "get_law_sources", description: "Return official starting-point law sources with links. Call when the visitor asks about rules or deadlines.", effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => App.page.getLawSources() });
  }
}
export const registerActions = SiteActions.registerActions;
