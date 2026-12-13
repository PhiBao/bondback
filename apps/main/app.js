// BondBack page object. Buttons and agent actions call the same methods.
// Guarded: importing under Node (tests) must not require a DOM.
import { gradeDeductions, sealPack, packToMarkdown, fmtMoney } from "./pack-core.js";

export const DEMO = {
  leaseText: [
    "1. Parties and premises. This lease covers 12 Maple Court, Unit 3, Aptown.",
    "4. Deposit. Tenant shall pay a security deposit of $1500.00. Landlord shall itemize deductions in writing within 21 days of possession.",
    "7. Cleaning and condition. Tenant shall return the unit professionally cleaned. Landlord may charge documented cleaning at cost.",
    "9. Keys. Tenant shall return all keys. A lost key may be charged at documented replacement cost.",
    "11. Wear and tear. Ordinary wear and tear is excluded from deductions.",
  ].join("\n"),
  photos: [
    { name: "kitchen-moveout.jpg", text: "LD_PREVIEW kitchen counter and sink after clean-out", takenNote: "move-out day" },
    { name: "wall-scrape.jpg", text: "LD_PREVIEW wall scuff near entry", takenNote: "move-out day" },
  ],
  ledgerText: [
    "2026-03-01 | 1500.00 | Security deposit paid",
    "2026-09-01 | 1200.00 | Rent September",
  ].join("\n"),
  deductionsText: [
    "Professional cleaning | 180 | 7 | kitchen-moveout.jpg",
    "Wall paint touch-up | 250 | 8 | wall-scrape.jpg",
    "Key replacement | 40 | 9 |",
  ].join("\n"),
  sources: [
    { title: "USA.gov — Tenant rights", url: "https://www.usa.gov/tenant-rights" },
    { title: "USA.gov — Housing", url: "https://www.usa.gov/housing" },
  ],
};

export class BondBackPage {
  constructor() {
    this.state = {
      version: 1,
      leaseText: "", photos: [], ledgerText: "", deductionsText: "",
      ledger: [], deductionsInput: [], findings: null, pack: null, prepared: null,
      situationCategory: "deposit_review",
    };
  }
  bump() { this.state.version += 1; return this.state.version; }
  today() {
    const d = new Date();
    const iso = d.toISOString().slice(0, 10);
    return { iso, label: d.toLocaleDateString("en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric" }) };
  }
  getState() {
    const s = this.state;
    return {
      version: s.version, today: this.today(),
      hasLease: Boolean(s.leaseText.trim()),
      photoNames: s.photos.map((p) => p.name),
      ledgerRows: s.ledger.length,
      findingGrades: s.findings ? s.findings.findings.map((f) => ({ label: f.label, grade: f.grade, amount: fmtMoney(f.amountCents) })) : null,
      packHash: s.pack?.packHash || null,
      peerGuideUrl: "https://bondback-peer.pages.dev/",
      peerNetworkUrl: "https://bondback-peer.pages.dev/guide",
    };
  }
  setEvidence({ leaseText, photos, ledgerText, deductionsText } = {}) {
    if (leaseText !== undefined) this.state.leaseText = String(leaseText);
    if (photos !== undefined) this.state.photos = Array.isArray(photos) ? photos : [];
    if (ledgerText !== undefined) this.state.ledgerText = String(ledgerText);
    if (deductionsText !== undefined) this.state.deductionsText = String(deductionsText);
    this.state.findings = null; this.state.pack = null; this.state.prepared = null;
    const v = this.bump();
    return { ok: true, version: v, state: this.getState() };
  }
  useDemo() {
    this.setEvidence({ leaseText: DEMO.leaseText, photos: DEMO.photos, ledgerText: DEMO.ledgerText, deductionsText: DEMO.deductionsText });
    return { ok: true, version: this.state.version, demo: true };
  }
  async readLease() {
    const { parseClauses } = await import("./pack-core.js");
    return { ok: true, clauses: parseClauses(this.state.leaseText), hasLease: Boolean(this.state.leaseText.trim()) };
  }
  async checkDeductions() {
    const { parseLedger, parseDeductions } = await import("./pack-core.js");
    this.state.ledger = parseLedger(this.state.ledgerText);
    this.state.deductionsInput = parseDeductions(this.state.deductionsText);
    if (!this.state.leaseText.trim() && !this.state.deductionsInput.length) {
      return { ok: false, reason: "Add a lease and at least one deduction line before checking." };
    }
    this.state.findings = await gradeDeductions({
      leaseText: this.state.leaseText, photoTexts: this.state.photos,
      ledger: this.state.ledger, deductions: this.state.deductionsInput,
    });
    this.bump();
    return { ok: true, version: this.state.version, ...this.state.findings };
  }
  async buildPack() {
    if (!this.state.findings) {
      const r = await this.checkDeductions();
      if (!r.ok) return r;
    }
    this.state.pack = await sealPack(this.state.findings, { sources: DEMO.sources, situationCategory: this.state.situationCategory });
    this.bump();
    return { ok: true, version: this.state.version, packHash: this.state.pack.packHash, findings: this.state.pack.findings };
  }
  getPackSpec() {
    return { ok: true, kind: "bondback-pack-v1", fields: ["label", "amountCents", "grade(ALLOW|CAUTION|CONTEST)", "clauseRef", "photoRef.hash", "why", "sources[]"], hash: "SHA-256 over canonical pack text", note: "Grades reflect provided evidence only, not legal advice." };
  }
  exportPack() {
    if (!this.state.pack) return { ok: false, reason: "Build a pack first (build_pack), then export it." };
    return { ok: true, format: "markdown", text: packToMarkdown(this.state.pack), packHash: this.state.pack.packHash };
  }
  checkPrepareSend(args = {}) {
    if (!this.state.pack) return { ok: false, reason: "Build a pack first; there is nothing to prepare." };
    if (args.expectedVersion !== this.state.version) return { ok: false, reason: `Stale version ${args.expectedVersion}; current version is ${this.state.version}. Re-read state first.` };
    if (args.expectedTotalCents !== this.state.pack.totalDeductedCents) return { ok: false, reason: `Total mismatch: you saw ${args.expectedTotalCents} cents but the pack totals ${this.state.pack.totalDeductedCents} cents.` };
    return { ok: true, packHash: this.state.pack.packHash, total: fmtMoney(this.state.pack.totalDeductedCents), version: this.state.version };
  }
  prepareSend(args = {}) {
    const c = this.checkPrepareSend(args);
    if (!c.ok) return c;
    this.state.prepared = { atISO: new Date().toISOString(), packHash: c.packHash, totalCents: this.state.pack.totalDeductedCents };
    this.bump();
    return {
      ok: true, prepared: true, sent: false,
      message: "Prepared a copy-ready pack text. Nothing was sent anywhere. Copy it from Export and send it yourself.",
      packHash: c.packHash, version: this.state.version,
    };
  }
}

export const App = { page: new BondBackPage() };

// Browser wiring (skipped under Node tests where document is absent).
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const render = () => {
    const el = $("state-line"); if (el) el.textContent = JSON.stringify(App.page.getState());
    const d = $("dossier"); if (!d) return;
    const f = App.page.state.findings;
    if (!f) { d.innerHTML = `<p class="muted">No pack yet. Add evidence, then Build my pack. Deterministic checks run with no AI key needed.</p>`; return; }
    const rows = f.findings.map((x) => `<article class="row"><h3>${x.label} — ${fmtMoney(x.amountCents)} <span class="grade g-${x.grade}">${x.grade}</span></h3><p>${x.why.join(" ")}</p><p class="muted">${x.clauseRef ? `Clause ${x.clauseRef.section}: ${x.clauseRef.quote}` : "No clause found in provided text."}</p>${x.photoRef ? `<p class="hash">photo ${x.photoRef.name} sha256:${x.photoRef.hash.slice(0, 16)}…</p>` : ""}</article>`).join("");
    d.innerHTML = `<p><strong>Deposit ${fmtMoney(f.depositPaidCents)}</strong> · deducted ${fmtMoney(f.totalDeductedCents)} · refund math ${f.refundDueCents === null ? "unknown" : fmtMoney(f.refundDueCents)}</p>${rows}<p class="hash">pack ${App.page.state.pack?.packHash || "(build to seal)"}</p>`;
  };
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
  on("use-demo", "click", () => { App.page.useDemo(); syncInputs(); render(); });
  on("build-btn", "click", async () => { collect(); await App.page.buildPack(); render(); });
  on("export-btn", "click", () => { collect(); const r = App.page.exportPack(); const t = $("export-note"); if (t) t.textContent = r.ok ? r.text : r.reason; });
  function collect() {
    const photos = DEMO.photos; // demo photos stand in for uploads; typed names keep the flow honest in tests
    App.page.setEvidence({
      leaseText: $("lease")?.value ?? "", photos,
      ledgerText: $("ledger")?.value ?? "", deductionsText: $("deductions")?.value ?? "",
    });
  }
  function syncInputs() {
    if ($("lease")) $("lease").value = App.page.state.leaseText;
    if ($("ledger")) $("ledger").value = App.page.state.ledgerText;
    if ($("deductions")) $("deductions").value = App.page.state.deductionsText;
    if ($("photos-note")) $("photos-note").textContent = `Photos: ${App.page.state.photos.map((p) => p.name).join(", ") || "none (demo uses kitchen-moveout.jpg, wall-scrape.jpg)"}`;
  }
  render();
}
