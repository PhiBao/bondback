import { App } from "./app.js";

export class SiteActions {
  static registerActions(actions) {
    actions.register({ name: "get_bondback_state", description: "Read evidence presence, version, today, grades summary, pack hash, and peer guide URL. Call first each turn that needs state.", effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => App.page.getState() });
    actions.register({ name: "read_lease", description: "Parse lease clauses from provided text. Call before answering about clauses.", effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => App.page.readLease() });
    actions.register({ name: "check_deductions", description: "Run deterministic checks: clause, photo, and math per deduction with ALLOW/CAUTION/CONTEST evidence grades. Call before grading any deduction.", effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => App.page.checkDeductions() });
    actions.register({ name: "build_pack", description: "Seal findings into a SHA-256 pack. Call only when the visitor asks to build the pack. Reversible draft; nothing is sent.", effect: "write", inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => App.page.buildPack() });
    actions.register({ name: "export_pack", description: "Return the sealed pack as Markdown text only when the visitor asks to export or copy it. Nothing is sent.", effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => App.page.exportPack() });
    actions.register({ name: "get_pack_spec", description: "Return the public pack field spec and hash method. Changes nothing.", effect: "read", inputSchema: { type: "object", properties: {}, additionalProperties: false }, execute: () => App.page.getPackSpec() });
    actions.register({ name: "prepare_send", description: "Prepare copy-ready pack text after visitor confirmation. First call website_get_bondback_state and website_check_deductions in this turn, then pass current expectedVersion and expectedTotalCents. Nothing is sent anywhere; the visitor sends it themselves.", effect: "irreversible", inputSchema: { type: "object", properties: { expectedVersion: { type: "integer", minimum: 0, description: "Latest version from website_get_bondback_state this turn." }, expectedTotalCents: { type: "integer", minimum: 0, description: "Total deducted cents from website_check_deductions this turn." } }, required: ["expectedVersion", "expectedTotalCents"], additionalProperties: false }, execute: (a) => App.page.prepareSend(a) });
  }
}
export const registerActions = SiteActions.registerActions;
