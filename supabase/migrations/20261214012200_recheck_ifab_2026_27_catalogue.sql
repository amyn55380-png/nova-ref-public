-- Reconfirm official IFAB document catalogue metadata.
-- Source records intentionally remain inactive; no copyrighted passages are copied.
update public.official_sources
set edition='2026/27', checked_at=now(), is_active=false
where slug in ('ifab-laws-2026-27-en-single','ifab-laws-2026-27-ar-single');
