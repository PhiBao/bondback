# Pack Verify (community tool)

BondBack's shared receipt validator. Paste an exported BondBack pack; it recomputes the canonical SHA-256 (`pack-core.js` rules), lists each finding's grade with clause/photo references, and reports missing sources. No AI key, no network — runs in your browser from `index.html`.

Run: open `index.html` directly or serve this folder statically. Example: use "Export pack text" on BondBack, paste here, choose Verify pack. A tampered amount flips the verdict to PACK HASH MISMATCH.

Limits: integrity of the pasted pack only — not truth of underlying documents, not legal validity.
