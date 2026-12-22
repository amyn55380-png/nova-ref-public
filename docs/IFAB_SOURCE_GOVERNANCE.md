# IFAB source governance and citation policy

Status: metadata verified; verbatim-text reuse is not authorized.

## Verified official editions

| Edition | Official reference | Effective date / use | Language rule | Current app state |
|---|---|---|---|---|
| 2023/24 | [IFAB document catalogue](https://www.theifab.com/laws-of-the-game-documents/) and [English PDF](https://downloads.theifab.com/downloads/laws-of-the-game-2023-24?l=en) | Effective 1 July 2023; use for matches played under this edition, including 8 March 2024 | IFAB notes say English is authoritative if wording differs. The official catalogue lists an Arabic 2023/24 edition. | Metadata only; no verbatim passage ingestion |
| 2026/27 | [IFAB document catalogue](https://www.theifab.com/laws-of-the-game-documents/) | Use only for matches governed by this edition; do not apply retroactively to 2023/24 matches | Check the edition-specific language notice; preserve English as controlling where IFAB says so. | Metadata only; no verbatim passage ingestion |

## Arabic knowledge guide

NOVA REF maintains an original explanatory Arabic guide at [NOVA_REF_ARABIC_REFEREEING_GUIDE_2026_27.md](./NOVA_REF_ARABIC_REFEREEING_GUIDE_2026_27.md). It is not an official IFAB translation and is not endorsed or certified by IFAB. It explains selected rules in original wording and links to official IFAB pages. It must not reproduce IFAB book text, page images, diagrams, or translations without documented permission.

IFAB's Notes on the Laws state that its published official languages are English, French, German and Spanish, and that English is authoritative where wording diverges. The IFAB document catalogue also lists an Arabic 2026/27 edition. The Arabic catalogue entry is a useful official-hosted reference for comparison, but it does not by itself grant NOVA REF permission to copy, store, translate, or redistribute that edition.

## Rights decision

The 2023/24 IFAB book states that the booklet may not be reproduced or translated, in whole or in part, without IFAB permission. IFAB Terms of Service clause 4.14 also says that linking to IFAB does not itself grant permission to reuse IFAB or third-party content, names, logos, pictures, or trademarks. Clause 4.15 grants a limited, non-transferable, royalty-free, non-exclusive licence for IFAB feeds/APIs on websites for non-commercial use, with attribution, no implication of endorsement, and a functional link back where possible.

Therefore NOVA REF must:

1. Store official source metadata and canonical links only unless written permission or a clearly applicable IFAB feed/API licence is documented.
2. Never copy full law text, PDF pages, logos, artwork, or third-party content into the app, database, reports, prompts, or training data without the required permission.
3. Keep source records inactive for legal grounding while rights status is `permission_required` and ingestion status is `metadata_only` or `awaiting_permission`.
4. Never treat an official URL alone as proof that a particular passage supports an analysis.
5. If/when permission is obtained, record the permission evidence, scope, permitted territories/products, duration, languages, redistribution rights, retrieval date, exact edition, page/section, and SHA-256 of the permitted source file before activating any passage.
6. For citations before permission, display a short bibliographic reference and an outbound link to IFAB. Do not display copied passage text. The model must not invent a pinpoint or claim that it consulted a passage it did not receive.
7. If no permitted verified passage is available, label legal reasoning as preliminary/editorial, set confidence to low, and do not claim an official-law-grounded conclusion.

## Match-date edition selection

- Determine the match date first.
- Select the default IFAB edition by the match date and stated effective date, but verify any competition-specific early adoption or delayed implementation before calling the edition definitive. IFAB Circular 28 (2024), issued on 21 March 2024, expressly allowed competitions that began before 1 July 2024 to implement the 2024/25 changes earlier or delay them until no later than the next competition start.
- Do not silently substitute the latest edition for an older match.
- For the 8 March 2024 Al Ahly v Zamalek Egypt Cup final, use the 2023/24 edition, not 2026/27. Treat 2023/24 as the date-based default and mark competition-specific early adoption as unverified unless an official Egypt Cup/FAF competition source confirms it.
- Preserve the edition and the reason for selecting it in the report's source snapshot.

## Citation acceptance contract

A legal citation may be displayed as a verified passage citation only if all conditions hold:

- source publisher is IFAB or another identified competent authority;
- exact edition and language are recorded;
- exact passage was obtained from a permitted source;
- source rights status is `licensed`, `public_domain`, or `authorized_api`;
- ingestion status is `ready`;
- passage verification flag is true and passage hash matches the stored text;
- the cited passage ID is present in the exact source snapshot used for that analysis.

Otherwise the report may show only a clearly labelled external reference link, not a verified passage citation.

## Audit trail

Every future source activation must be accompanied by:
- a reviewed rights/permission record;
- source URL, edition, language, effective date and retrieval timestamp;
- file hash and passage hashes where storage is authorized;
- reviewer identity/role and verification timestamp;
- a regression test proving the analysis engine rejects unlicensed or unverified passages.
