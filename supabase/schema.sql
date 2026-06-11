-- ============================================================
-- QUIZZLER - Supabase schema
-- Run this in your Supabase project: SQL Editor -> New query -> paste -> Run
-- ============================================================

-- ---------- PROFILES ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (char_length(username) between 3 and 20),
  country text default '',
  xp integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "profiles are viewable by everyone" on public.profiles for select using (true);
create policy "users can insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "users can update own profile" on public.profiles for update using (auth.uid() = id);

-- ---------- CUSTOM QUIZZES ----------
create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 60),
  emoji text not null default '❓',
  description text default '',
  is_public boolean not null default true,
  plays integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  position integer not null default 0,
  question text not null,
  correct text not null,
  wrong1 text not null,
  wrong2 text not null,
  wrong3 text not null
);

alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
create policy "public quizzes viewable" on public.quizzes for select using (is_public or owner = auth.uid());
create policy "create own quizzes" on public.quizzes for insert with check (owner = auth.uid());
create policy "update own quizzes" on public.quizzes for update using (owner = auth.uid());
create policy "delete own quizzes" on public.quizzes for delete using (owner = auth.uid());
create policy "questions of visible quizzes" on public.quiz_questions for select
  using (exists (select 1 from public.quizzes q where q.id = quiz_id and (q.is_public or q.owner = auth.uid())));
create policy "manage own quiz questions" on public.quiz_questions for all
  using (exists (select 1 from public.quizzes q where q.id = quiz_id and q.owner = auth.uid()))
  with check (exists (select 1 from public.quizzes q where q.id = quiz_id and q.owner = auth.uid()));

-- ---------- RATINGS (per topic ELO) ----------
create table public.ratings (
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic_key text not null,          -- 'otdb:<categoryId>' or 'quiz:<uuid>'
  topic_name text not null default '',
  rating integer not null default 1200,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  primary key (user_id, topic_key)
);

alter table public.ratings enable row level security;
create policy "ratings viewable by everyone" on public.ratings for select using (true);

-- ---------- MATCHES ----------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  topic_key text not null,
  topic_name text not null default '',
  player1 uuid not null references public.profiles(id),
  player2 uuid not null references public.profiles(id),
  questions jsonb not null,         -- [{q, answers[4], correct_index}]
  status text not null default 'active',  -- active | finished
  p1_score integer,
  p2_score integer,
  winner uuid,
  created_at timestamptz not null default now()
);

alter table public.matches enable row level security;
create policy "participants see their matches" on public.matches for select
  using (auth.uid() in (player1, player2));

-- ---------- MATCHMAKING QUEUE ----------
create table public.matchmaking_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic_key text not null,
  topic_name text not null default '',
  match_id uuid,                    -- set when matched; waiting client listens for this
  created_at timestamptz not null default now()
);

alter table public.matchmaking_queue enable row level security;
create policy "see own queue rows" on public.matchmaking_queue for select using (user_id = auth.uid());
create policy "delete own queue rows" on public.matchmaking_queue for delete using (user_id = auth.uid());

-- ---------- RPC: join_queue ----------
-- Atomically: if someone is waiting on this topic, create the match and notify them.
-- Otherwise enqueue the caller. Returns {match_id, queue_id}.
create or replace function public.join_queue(p_topic_key text, p_topic_name text, p_questions jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_waiting record;
  v_match_id uuid;
  v_queue_id uuid;
begin
  -- clean stale queue entries (older than 2 min)
  delete from matchmaking_queue where created_at < now() - interval '2 minutes' and match_id is null;

  select * into v_waiting from matchmaking_queue
    where topic_key = p_topic_key and user_id <> auth.uid() and match_id is null
    order by created_at asc limit 1
    for update skip locked;

  if found then
    insert into matches (topic_key, topic_name, player1, player2, questions)
      values (p_topic_key, p_topic_name, v_waiting.user_id, auth.uid(), p_questions)
      returning id into v_match_id;
    update matchmaking_queue set match_id = v_match_id where id = v_waiting.id;
    return json_build_object('match_id', v_match_id, 'queue_id', null);
  else
    -- remove any previous queue rows of mine, then enqueue
    delete from matchmaking_queue where user_id = auth.uid();
    insert into matchmaking_queue (user_id, topic_key, topic_name)
      values (auth.uid(), p_topic_key, p_topic_name)
      returning id into v_queue_id;
    return json_build_object('match_id', null, 'queue_id', v_queue_id);
  end if;
end $$;

-- ---------- RPC: submit_score ----------
-- Each player submits their own score; when both are in, winner + ELO are settled.
create or replace function public.submit_score(p_match_id uuid, p_score integer)
returns json language plpgsql security definer set search_path = public as $$
declare
  m record;
  v_winner uuid;
  r1 integer; r2 integer;
  e1 numeric; k constant numeric := 32;
  s1 numeric;
begin
  select * into m from matches where id = p_match_id and auth.uid() in (player1, player2) for update;
  if not found then return json_build_object('error', 'match not found'); end if;

  if auth.uid() = m.player1 then
    update matches set p1_score = p_score where id = p_match_id;
  else
    update matches set p2_score = p_score where id = p_match_id;
  end if;

  select * into m from matches where id = p_match_id;
  if m.p1_score is null or m.p2_score is null or m.status = 'finished' then
    return json_build_object('status', m.status);
  end if;

  -- both scores in: settle
  if m.p1_score > m.p2_score then v_winner := m.player1; s1 := 1;
  elsif m.p2_score > m.p1_score then v_winner := m.player2; s1 := 0;
  else v_winner := null; s1 := 0.5; end if;

  insert into ratings (user_id, topic_key, topic_name) values
    (m.player1, m.topic_key, m.topic_name), (m.player2, m.topic_key, m.topic_name)
    on conflict (user_id, topic_key) do nothing;

  select rating into r1 from ratings where user_id = m.player1 and topic_key = m.topic_key;
  select rating into r2 from ratings where user_id = m.player2 and topic_key = m.topic_key;
  e1 := 1 / (1 + power(10, (r2 - r1) / 400.0));

  update ratings set
    rating = round(rating + k * (s1 - e1)),
    wins   = wins   + (case when v_winner = m.player1 then 1 else 0 end),
    losses = losses + (case when v_winner = m.player2 then 1 else 0 end),
    draws  = draws  + (case when v_winner is null then 1 else 0 end)
    where user_id = m.player1 and topic_key = m.topic_key;
  update ratings set
    rating = round(rating + k * ((1 - s1) - (1 - e1))),
    wins   = wins   + (case when v_winner = m.player2 then 1 else 0 end),
    losses = losses + (case when v_winner = m.player1 then 1 else 0 end),
    draws  = draws  + (case when v_winner is null then 1 else 0 end)
    where user_id = m.player2 and topic_key = m.topic_key;

  update matches set status = 'finished', winner = v_winner where id = p_match_id;
  update profiles set xp = xp + m.p1_score + (case when v_winner = m.player1 then 50 else 0 end) where id = m.player1;
  update profiles set xp = xp + m.p2_score + (case when v_winner = m.player2 then 50 else 0 end) where id = m.player2;

  return json_build_object('status', 'finished', 'winner', v_winner);
end $$;

-- ---------- LEADERBOARD VIEW ----------
create or replace view public.leaderboard as
  select r.topic_key, r.topic_name, r.rating, r.wins, r.losses, r.draws,
         p.username, p.country, p.id as user_id
  from public.ratings r join public.profiles p on p.id = r.user_id;

create or replace view public.global_leaderboard as
  select p.id as user_id, p.username, p.country, p.xp,
         coalesce(sum(r.wins), 0) as total_wins
  from public.profiles p left join public.ratings r on r.user_id = p.id
  group by p.id order by p.xp desc;

-- ---------- REALTIME ----------
alter publication supabase_realtime add table public.matchmaking_queue;
alter publication supabase_realtime add table public.matches;
