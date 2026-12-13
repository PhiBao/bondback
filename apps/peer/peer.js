// BondGuide page object (public guide data only; no visitor pack data here).
export const CHECKLIST = [
  { step: 1, title: "Photograph every room at move-out", detail: "Timestamped wide shots plus close-ups of damage. Keep originals; hashes in BondBack cover the files you name." },
  { step: 2, title: "Get the itemized deduction list in writing", detail: "Ask for amounts tied to lease clauses. Unitemized totals are harder to contest." },
  { step: 3, title: "Match each deduction to a clause", detail: "Clause exists + photo evidence = ALLOW grade in BondBack. Missing clause = CONTEST. Missing photo = CAUTION." },
  { step: 4, title: "Check the deadline in your lease", detail: "BondBack demo lease uses 21 days. Your lease and local rules govern — read yours, do not rely on the demo." },
  { step: 5, title: "Send a cited pack, keep receipts", detail: "Evidence grades are not legal advice. Keep the sealed pack and delivery proof of your own sending." },
];
export const LAW_SOURCES = [
  { title: "USA.gov — Tenant rights", url: "https://www.usa.gov/tenant-rights", note: "Federal starting point; state rules vary — check your state." },
  { title: "USA.gov — Housing", url: "https://www.usa.gov/housing", note: "Housing help and renter resources." },
  { title: "National Low Income Housing Coalition", url: "https://www.nlihc.org/", note: "State-by-state housing needs and policy context." },
];

export class GuidePage {
  getState() { return { kind: "bondguide", checklistSteps: CHECKLIST.length, sources: LAW_SOURCES.length, bondbackUrl: "https://bondback-main.pages.dev/" }; }
  getChecklist() { return { ok: true, checklist: CHECKLIST }; }
  getLawSources() { return { ok: true, sources: LAW_SOURCES, caution: "Starting points only. Your lease and local rules govern your deposit." }; }
}
export const App = { page: new GuidePage() };

if (typeof document !== "undefined") {
  const c = document.getElementById("checklist");
  if (c) c.innerHTML = CHECKLIST.map((s) => `<li><strong>${s.step}. ${s.title}</strong> — ${s.detail}</li>`).join("");
  const l = document.getElementById("law-sources");
  if (l) l.innerHTML = LAW_SOURCES.map((s) => `<li><a href="${s.url}">${s.title}</a> — ${s.note}</li>`).join("");
}
