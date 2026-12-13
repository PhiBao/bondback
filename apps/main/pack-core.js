// Deterministic core shared by main app, receipt page and pack-verify tool.
// No DOM, no network. Code decides grades/math/hashes; the model only words them.

export function toCents(v) {
  const n = typeof v === "string" ? Number(v.replace(/[^0-9.\-]/g, "")) : Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}

export function fmtMoney(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256BytesHex(bytes) {
  const buf = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function parseClauses(leaseText) {
  const clauses = [];
  const lines = String(leaseText || "").split(/\r?\n/);
  let cur = null;
  for (const line of lines) {
    const m = line.match(/^\s*(?:clause\s*)?(\d+(?:\.\d+)?)\s*[.:—-]\s*(.*)$/i);
    if (m) {
      if (cur) clauses.push(cur);
      cur = { section: m[1], title: (m[2] || "").trim().slice(0, 120), text: line.trim() };
    } else if (cur && line.trim()) {
      cur.text += ` ${line.trim()}`.slice(0, 600);
    }
  }
  if (cur) clauses.push(cur);
  return clauses;
}

export function parseLedger(text) {
  const rows = [];
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/[|,\t]/).map((s) => s.trim());
    // Accepted: YYYY-MM-DD | amount | memo   (also comma separated)
    const cents = parts.length >= 2 ? toCents(parts[1]) : null;
    if (parts.length >= 3 && /^\d{4}-\d{2}-\d{2}$/.test(parts[0]) && cents !== null) {
      rows.push({ date: parts[0], amountCents: cents, memo: parts.slice(2).join(" | ").slice(0, 160) });
    }
  }
  return rows;
}

export function parseDeductions(text) {
  const out = [];
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split("|").map((s) => s.trim());
    // label | amount | clauseSection | photoName(optional)
    if (parts.length >= 3) {
      const cents = toCents(parts[1]);
      if (cents !== null) out.push({
        label: parts[0].slice(0, 120),
        amountCents: cents,
        clauseSection: parts[2],
        photoName: parts[3] || "",
      });
    }
  }
  return out;
}

export async function gradeDeductions({ leaseText, photoTexts, ledger, deductions }) {
  const clauses = parseClauses(leaseText);
  const bySection = new Map(clauses.map((c) => [String(c.section), c]));
  const photos = [];
  for (const p of photoTexts || []) {
    photos.push({ name: p.name, hash: p.bytesHash || (await sha256Hex(`${p.name}\n${p.text || ""}`)), takenNote: p.takenNote || "" });
  }
  const depositPaid = (ledger || []).reduce((s, r) => (/deposit/i.test(r.memo) ? s + r.amountCents : s), 0);
  const findings = [];
  let totalDeducted = 0;
  for (const d of deductions || []) {
    totalDeducted += d.amountCents;
    const clause = bySection.get(String(d.clauseSection)) || null;
    const photo = d.photoName ? photos.find((p) => p.name === d.photoName) || null : null;
    let grade = "CAUTION";
    let why = [];
    if (!clause) { grade = "CONTEST"; why.push(`No lease clause ${d.clauseSection} found in the text you provided.`); }
    else if (!photo) { grade = "CAUTION"; why.push(`Clause ${d.clauseSection} exists but no matching photo was provided.`); }
    else { grade = "ALLOW"; why.push(`Clause ${d.clauseSection} and photo ${photo.name} both provided.`); }
    if (why.length === 0) why.push("Evidence provided.");
    findings.push({
      label: d.label, amountCents: d.amountCents, grade,
      clauseRef: clause ? { section: clause.section, title: clause.title, quote: clause.text.slice(0, 400) } : null,
      photoRef: photo ? { name: photo.name, hash: photo.hash } : null,
      math: { basis: `Deduction ${fmtMoney(d.amountCents)}`, resultCents: d.amountCents },
      why,
    });
  }
  const refundDueCents = depositPaid ? depositPaid - totalDeducted : null;
  return { clauses, photos, depositPaidCents: depositPaid, totalDeductedCents: totalDeducted, refundDueCents, findings };
}

export function canonicalPackText(pack) {
  const lines = [`pack:${pack.createdAtISO}`, `deposit:${pack.depositPaidCents}`, `total:${pack.totalDeductedCents}`];
  for (const f of pack.findings || []) {
    lines.push([f.label, f.amountCents, f.grade, f.clauseRef?.section || "-", f.photoRef?.hash || "-"].join("|"));
  }
  return lines.join("\n");
}

export async function sealPack(graded, extra = {}) {
  const pack = {
    kind: "bondback-pack-v1",
    createdAtISO: new Date().toISOString(),
    depositPaidCents: graded.depositPaidCents,
    totalDeductedCents: graded.totalDeductedCents,
    refundDueCents: graded.refundDueCents,
    findings: graded.findings,
    sources: extra.sources || [],
    situationCategory: extra.situationCategory || "deposit_review",
  };
  pack.packHash = await sha256Hex(canonicalPackText(pack));
  return pack;
}

export function packToMarkdown(pack) {
  const head = [
    `# BondBack deposit pack`,
    ``,
    `Created: ${pack.createdAtISO}`,
    `Pack hash (SHA-256): ${pack.packHash}`,
    `Deposit paid (from your ledger): ${fmtMoney(pack.depositPaidCents || 0)}`,
    `Total deducted: ${fmtMoney(pack.totalDeductedCents || 0)}`,
    `Refund due by this math: ${pack.refundDueCents === null ? "unknown (no deposit line in ledger)" : fmtMoney(pack.refundDueCents)}`,
    ``,
    `Grades are evidence grades (what you provided), not legal advice.`,
    ``,
  ].join("\n");
  const rows = (pack.findings || []).map((f, i) => [
    `## ${i + 1}. ${f.label} — ${fmtMoney(f.amountCents)} [${f.grade}]`,
    `- Why: ${f.why.join(" ")}`,
    `- Lease: ${f.clauseRef ? `Clause ${f.clauseRef.section} — ${f.clauseRef.quote}` : "no clause found"}`,
    `- Photo: ${f.photoRef ? `${f.photoRef.name} sha256:${f.photoRef.hash}` : "none provided"}`,
    ``,
  ].join("\n"));
  const src = (pack.sources || []).map((s) => `- ${s.title}: ${s.url}`).join("\n");
  const json = `\n\`\`\`json\n${JSON.stringify(pack, null, 2)}\n\`\`\`\n`;
  return [head, ...rows, `## Sources`, src || "- (none attached)", ``, `## Structured pack (for receipt re-verification)`, json].join("\n");
}
