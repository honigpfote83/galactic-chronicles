-- ============================================================================
--  GALACTIC CHRONICLES  —  Supabase database schema
-- ----------------------------------------------------------------------------
--  HOW TO USE:
--    1. Open your Supabase project.
--    2. In the left sidebar click "SQL Editor".
--    3. Click "New query", paste this ENTIRE file, and click "Run".
--  It creates all tables, opens up access for the app (no login system), turns
--  on live updates for the Live Tracker, and adds your 7 starting players.
--
--  Re-running this file is safe: it drops and recreates everything.
-- ============================================================================

-- Clean slate (safe to re-run) -------------------------------------------------
drop table if exists scoring_events cascade;
drop table if exists public_objectives cascade;
drop table if exists game_players cascade;
drop table if exists live_sessions cascade;
drop table if exists games cascade;
drop table if exists players cascade;

-- Players ----------------------------------------------------------------------
create table players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Games ------------------------------------------------------------------------
create table games (
  id               uuid primary key default gen_random_uuid(),
  date_played      date not null default current_date,
  vp_target        int  not null default 10,         -- 10 or 14
  uses_pok         boolean not null default true,    -- Prophecy of Kings
  uses_codex       boolean not null default false,   -- Codex
  duration_hours   numeric(4,1),                     -- estimated hours at the table
  winner_player_id uuid references players(id) on delete set null,
  session_notes    text,
  map_data         jsonb not null default '{}'::jsonb, -- { "position": "tileCode" }
  created_at       timestamptz not null default now()
);

-- One row per participating player per game ------------------------------------
create table game_players (
  id            uuid primary key default gen_random_uuid(),
  game_id       uuid not null references games(id) on delete cascade,
  player_id     uuid not null references players(id) on delete cascade,
  faction       text not null,
  seat_position int  not null,        -- turn order / table seat (1..N)
  final_vp      int  not null default 0,
  unique (game_id, player_id)
);

-- Public objectives revealed during a game -------------------------------------
create table public_objectives (
  id            uuid primary key default gen_random_uuid(),
  game_id       uuid not null references games(id) on delete cascade,
  round_number  int  not null,
  name          text not null,
  stage         int  not null default 1   -- 1 = Stage I, 2 = Stage II
);

-- Every VP-gaining event (powers running totals, charts & "Galaxy Brain") ------
create table scoring_events (
  id                  uuid primary key default gen_random_uuid(),
  game_id             uuid not null references games(id) on delete cascade,
  round_number        int  not null,
  player_id           uuid not null references players(id) on delete cascade,
  event_type          text not null,    -- 'public' | 'secret' | 'imperial' | 'other'
  points              int  not null default 1,
  public_objective_id uuid references public_objectives(id) on delete set null,
  note                text
);

-- Live in-progress sessions (Live Tracker, synced across phones) ---------------
create table live_sessions (
  id          uuid primary key default gen_random_uuid(),
  name        text,
  state       jsonb not null default '{}'::jsonb,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Helpful indexes --------------------------------------------------------------
create index idx_game_players_game   on game_players(game_id);
create index idx_game_players_player on game_players(player_id);
create index idx_scoring_game        on scoring_events(game_id);
create index idx_scoring_player      on scoring_events(player_id);
create index idx_pubobj_game         on public_objectives(game_id);

-- ============================================================================
--  ROW-LEVEL SECURITY
--  This app has no login system — it is a private app for one friend group.
--  We enable RLS (required by Supabase) but allow the public "anon" key to
--  read & write everything. Keep your app URL private. You can tighten this
--  later if you ever add accounts.
-- ============================================================================
alter table players           enable row level security;
alter table games             enable row level security;
alter table game_players      enable row level security;
alter table public_objectives enable row level security;
alter table scoring_events    enable row level security;
alter table live_sessions     enable row level security;

do $$
declare t text;
begin
  foreach t in array array[
    'players','games','game_players','public_objectives','scoring_events','live_sessions'
  ] loop
    execute format('drop policy if exists "allow_all" on %I;', t);
    execute format(
      'create policy "allow_all" on %I for all to anon, authenticated using (true) with check (true);',
      t
    );
  end loop;
end $$;

-- ============================================================================
--  REALTIME — let the Live Tracker broadcast VP changes to every device.
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'live_sessions'
  ) then
    alter publication supabase_realtime add table live_sessions;
  end if;
end $$;

-- ============================================================================
--  SEED — your 7 starting players. New ones can be added later at /admin.
-- ============================================================================
insert into players (name) values
  ('Chris'), ('Jan'), ('Mägge'), ('Nici'), ('Marino'), ('Pascal'), ('Alain')
on conflict (name) do nothing;
