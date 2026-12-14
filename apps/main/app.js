// BondBack page object. Buttons and agent actions call the same methods.
// Guarded: importing under Node (tests) must not require a DOM.
import { gradeDeductions, sealPack, packToMarkdown, fmtMoney, sha256BytesHex } from "./pack-core.js";

export const DEMO = {
  leaseText: [
    "1. Parties and premises. This lease covers 12 Maple Court, Unit 3, Aptown.",
    "4. Deposit. Tenant shall pay a security deposit of $1500.00. Landlord shall itemize deductions in writing within 21 days of possession.",
    "7. Cleaning and condition. Tenant shall return the unit professionally cleaned. Landlord may charge documented cleaning at cost.",
    "9. Keys. Tenant shall return all keys. A lost key may be charged at documented replacement cost.",
    "11. Wear and tear. Ordinary wear and tear is excluded from deductions.",
  ].join("\n"),
  photos: [
    { name: "kitchen-moveout.jpg", text: "LD_PREVIEW kitchen counter and sink after clean-out", takenNote: "move-out day", thumbUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 120'%3E%3Crect width='200' height='120' fill='%23EFE9DC'/%3E%3Crect x='20' y='55' width='160' height='10' fill='%23B8AB8F'/%3E%3Crect x='30' y='30' width='55' height='25' fill='%23D8CFBC'/%3E%3Crect x='115' y='30' width='55' height='25' fill='%23D8CFBC'/%3E%3C/svg%3E" },
    { name: "wall-scrape.jpg", text: "LD_PREVIEW wall scuff near entry", takenNote: "move-out day", thumbUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 120'%3E%3Crect width='200' height='120' fill='%23EFE9DC'/%3E%3Cpath d='M30 90 L90 40 L120 75 L170 35' stroke='%23B3362B' stroke-width='4' fill='none'/%3E%3C/svg%3E" },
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
  async addPhotoFiles(files) {
    const added = [];
    for (const f of files || []) {
      const bytes = await f.arrayBuffer();
      const bytesHash = await sha256BytesHex(bytes);
      const entry = { name: f.name, text: "", bytesHash, takenNote: "uploaded in tab", thumbUrl: typeof URL !== "undefined" && URL.createObjectURL ? URL.createObjectURL(f) : null };
      this.state.photos.push(entry);
      added.push({ name: entry.name, hash: entry.bytesHash });
    }
    this.state.findings = null; this.state.pack = null;
    this.bump();
    return { ok: true, added, photoNames: this.state.photos.map((p) => p.name) };
  }
  removePhoto(name) {
    this.state.photos = this.state.photos.filter((p) => p.name !== name);
    this.state.findings = null; this.state.pack = null; this.bump();
    return { ok: true, photoNames: this.state.photos.map((p) => p.name) };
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
    const el = $("state-line");
    if (el) {
      const s = App.page.getState();
      const grades = s.findingGrades ? s.findingGrades.map((g) => `${g.label} ${g.grade}`).join(" · ") : "not checked";
      el.textContent = `${s.today.label} · lease ${s.hasLease ? "loaded" : "empty"} · photos ${s.photoNames.length} · ledger ${s.ledgerRows} rows · ${grades} · pack ${s.packHash ? s.packHash.slice(0, 12) + "…" : "not sealed"}`;
    }
    const d = $("dossier"); if (!d) return;
    const f = App.page.state.findings;
    if (!f) { d.innerHTML = `<p class="muted">No pack yet. Add evidence, then Build my pack. Deterministic checks run with no AI key needed.</p>`; return; }
    const rows = f.findings.map((x) => `<article class="deduction-row"><div class="deduction-trigger"><span class="deduction-name">${x.label}</span><span class="chip chip-${x.grade.toLowerCase()}">${x.grade}</span><span class="deduction-amount">${fmtMoney(x.amountCents)}</span></div><div class="deduction-detail"><p>${x.why.join(" ")}</p><p class="clause-quote">${x.clauseRef ? `Clause ${x.clauseRef.section}: ${x.clauseRef.quote}` : "No clause found in provided text."}</p>${x.photoRef ? `<p class="clause-hash">photo ${x.photoRef.name} sha256:${x.photoRef.hash}</p>` : `<p class="clause-math">no photo matched</p>`}</div></article>`).join("");
    d.innerHTML = `<div class="figures-grid"><div class="figure-item"><span class="figure-num">${fmtMoney(f.depositPaidCents)}</span><span class="figure-label">Deposit paid</span></div><div class="figure-item"><span class="figure-num">${fmtMoney(f.totalDeductedCents)}</span><span class="figure-label">Deducted</span></div><div class="figure-item"><span class="figure-num">${f.refundDueCents === null ? "—" : fmtMoney(f.refundDueCents)}</span><span class="figure-label">Refund math</span></div></div>${rows}<p class="clause-hash">pack ${App.page.state.pack?.packHash || "(build to seal)"}</p>`;
  };
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
  on("use-demo", "click", () => { App.page.useDemo(); syncInputs(); render(); });
  on("build-btn", "click", async () => { collect(); await App.page.buildPack(); render(); });
  on("export-btn", "click", () => { const r = App.page.exportPack(); const t = $("export-note"); if (t) t.textContent = r.ok ? r.text : r.reason; });
  function collect() {
    App.page.setEvidence({
      leaseText: $("lease")?.value ?? "",
      ledgerText: $("ledger")?.value ?? "", deductionsText: $("deductions")?.value ?? "",
    });
  }
  on("lease-file", "change", async (e) => { const f = e.target.files?.[0]; if (f && $("lease")) { $("lease").value = await f.text(); collect(); render(); } });
  on("photo-input", "change", async (e) => { await App.page.addPhotoFiles([...(e.target.files || [])]); syncInputs(); render(); });
  function syncInputs() {
    if ($("lease")) $("lease").value = App.page.state.leaseText;
    if ($("ledger")) $("ledger").value = App.page.state.ledgerText;
    if ($("deductions")) $("deductions").value = App.page.state.deductionsText;
    if ($("photos-note")) $("photos-note").textContent = `Photos in tab: ${App.page.state.photos.map((p) => p.name).join(", ") || "none yet — upload or Use demo file"}`;
    const tiles = $("photo-tiles");
    if (tiles) tiles.innerHTML = App.page.state.photos.map((p) => `<figure class="photo-tile">${p.thumbUrl ? `<div class="photo-thumb"><img src="${p.thumbUrl}" alt="${p.name}"></div>` : `<div class="photo-thumb"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#8A8175" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.5" r="1.5"/><polyline points="21 15 16 10 5 19"/></svg></div>`}<figcaption><span class="photo-tile-name">${p.name}</span><br><span class="photo-hash">${(p.bytesHash || "demo").slice(0, 12)}…</span> <button type="button" class="btn-remove" data-remove="${p.name}">Remove</button></figcaption></figure>`).join("");
    tiles?.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => { App.page.removePhoto(b.dataset.remove); syncInputs(); render(); }));
  }
  render();
}
