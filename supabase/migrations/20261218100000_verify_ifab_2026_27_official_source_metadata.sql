-- Verify IFAB 2026/27 source metadata against the official document index.
-- The full Laws are copyrighted; do not bulk-copy or activate passages without authorization.
-- Keep these sources inactive until an authorized, auditable legal-text ingestion process exists.
update public.official_sources
set publisher = 'The International Football Association Board (IFAB)',
    edition = '2026/27',
    title = case
      when slug = 'ifab-laws-2026-27-en-single'
        then 'Laws of the Game 2026/27 (English - official IFAB PDF)'
      when slug = 'ifab-laws-2026-27-ar-single'
        then 'قوانين اللعبة 2026/2027 (النسخة العربية - PDF رسمي من IFAB)'
      else title
    end,
    canonical_url = case
      when slug = 'ifab-laws-2026-27-en-single'
        then 'https://downloads.theifab.com/downloads/laws-of-the-game-202627-double-pages?l=en'
      when slug = 'ifab-laws-2026-27-ar-single'
        then 'https://downloads.theifab.com/downloads/laws-of-the-game-202627-arabic-double-pages'
      else canonical_url
    end,
    verified_at = now(),
    is_active = false
where slug in ('ifab-laws-2026-27-en-single', 'ifab-laws-2026-27-ar-single');
