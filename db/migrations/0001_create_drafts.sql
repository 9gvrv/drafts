create table if not exists drafts (
  id integer generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 200),
  body text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists drafts_created_at_idx
  on drafts (created_at desc);
