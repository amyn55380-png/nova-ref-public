-- Register official IFAB 2026/27 source metadata only.
-- These records intentionally remain inactive until passages are independently verified.
insert into public.official_sources(slug,publisher,title,canonical_url,season,language,source_type,is_active)
values
('ifab-laws-2026-27-en-single','The IFAB','Laws of the Game 2026/27 (English - single pages)','https://www.theifab.com/downloads/laws-of-the-game-202627-single-pages?l=en','2026/27','en','law',false),
('ifab-laws-2026-27-ar-single','The IFAB','Laws of the Game 2026/27 (Arabic - single pages)','https://www.theifab.com/downloads/laws-of-the-game-202627-arabic-single-pages?l=en','2026/27','ar','law',false)
on conflict(slug) do update set publisher=excluded.publisher,title=excluded.title,canonical_url=excluded.canonical_url,season=excluded.season,language=excluded.language,is_active=false;
