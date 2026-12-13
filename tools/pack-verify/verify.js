// Pack Verify logic notes. Browser implementation lives inline in index.html
// (self-contained, no imports) so the tool runs from a single static file.
// Canonical text must match apps/main/pack-core.js canonicalPackText.
export const CANONICAL_FIELDS = ["pack:createdAtISO", "deposit:depositPaidCents", "total:totalDeductedCents", "label|amountCents|grade|clauseSection|photoHash per finding"];
export const GRADES = ["ALLOW", "CAUTION", "CONTEST"];
