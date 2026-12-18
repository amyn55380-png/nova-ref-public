-- Official IFAB source metadata is real; passage content remains empty until independently verified.
insert into public.official_sources (slug,publisher,title,canonical_url,edition,is_active)
values
('ifab-laws-2026-27-ar-single','The IFAB','Laws of the Game 2026/27 (Arabic - single pages)','https://www.theifab.com/downloads/laws-of-the-game-202627-arabic-single-pages?l=en','2026/27',false),
('ifab-laws-2026-27-en-single','The IFAB','Laws of the Game 2026/27 (English - single pages)','https://www.theifab.com/downloads/laws-of-the-game-202627-single-pages?l=en','2026/27',false)
on conflict (slug) do update set publisher=excluded.publisher,title=excluded.title,canonical_url=excluded.canonical_url,edition=excluded.edition;
create table public.official_source_passages (
 id uuid primary key default gen_random_uuid(),
 source_id uuid not null references public.official_sources(id) on delete cascade,
 law_number text not null,
 section_ref text not null,
 page_number integer,
 language text not null check(language in ('ar','en')),
 passage_text text not null check(char_length(passage_text) between 1 and 5000),
 passage_hash text not null,
 is_verified boolean not null default false,
 verified_at timestamptz,
 created_at timestamptz not null default now(),
 unique(source_id,law_number,section_ref,language)
);
create index official_source_passages_source_verified_idx on public.official_source_passages(source_id,is_verified);
alter table public.official_source_passages enable row level security;
create policy verified_official_passages_read on public.official_source_passages for select to authenticated using(is_verified=true and exists(select 1 from public.official_sources s where s.id=source_id and s.is_active=true));
