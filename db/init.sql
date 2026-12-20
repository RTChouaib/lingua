-- Lingua: initial schema. Run ONCE in your Postgres SQL editor (Neon: SQL Editor -> paste -> Run).
-- Safe to re-run: everything uses IF NOT EXISTS.

-- ---------- Better Auth ----------
create table if not exists "user" (
  id text primary key,
  name text not null,
  email text not null unique,
  email_verified boolean not null default false,
  image text,
  explanation_language text not null default 'en',
  target_language text not null default 'de',
  level text not null default 'B2',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists session (
  id text primary key,
  user_id text not null references "user"(id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists session_user_idx on session(user_id);

create table if not exists account (
  id text primary key,
  user_id text not null references "user"(id) on delete cascade,
  account_id text not null,
  provider_id text not null,
  access_token text,
  refresh_token text,
  id_token text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  scope text,
  password text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists account_user_idx on account(user_id);

create table if not exists verification (
  id text primary key,
  identifier text not null,
  value text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Better Auth's own rate limiter table
create table if not exists rate_limit (
  id text primary key,
  key text,
  count integer,
  last_request bigint
);

-- ---------- Product ----------
do $$ begin
  create type article_status as enum ('pending', 'ready', 'failed');
exception when duplicate_object then null; end $$;
do $$ begin
  create type lesson_status as enum ('queued', 'generating', 'ready', 'failed');
exception when duplicate_object then null; end $$;

create table if not exists article (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  title text not null,
  source_url text,
  source_name text,
  content jsonb not null,
  content_hash text not null,
  language text not null default 'de',
  word_count integer not null,
  status article_status not null default 'ready',
  created_at timestamptz not null default now()
);
create index if not exists article_user_idx on article(user_id, created_at);

create table if not exists lesson (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  article_id uuid not null references article(id) on delete cascade,
  level text not null,
  focus text not null default 'general',
  status lesson_status not null default 'queued',
  request_key text not null,
  stage text,
  analysis jsonb,
  expressions jsonb,
  attempts integer not null default 0,
  error text,
  score numeric(5,2),
  quota_counted boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists lesson_request_key_uq on lesson(user_id, request_key);
create index if not exists lesson_user_idx on lesson(user_id, created_at);

create table if not exists exercise (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references lesson(id) on delete cascade,
  section text not null,
  type text not null,
  position integer not null,
  prompt text not null,
  options jsonb,
  reference jsonb not null,
  explanation text not null
);
create unique index if not exists exercise_pos_uq on exercise(lesson_id, section, position);

create table if not exists user_answer (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  exercise_id uuid not null references exercise(id) on delete cascade,
  submitted text not null,
  correctness numeric(4,3) not null,
  feedback jsonb not null,
  created_at timestamptz not null default now()
);
create unique index if not exists answer_once_uq on user_answer(user_id, exercise_id);

create table if not exists vocabulary_item (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  article_id uuid references article(id) on delete set null,
  expression text not null,
  language text not null default 'de',
  meaning text not null,
  context text,
  example text,
  grammar text,
  register text,
  level text,
  topic text,
  notes text,
  mastered boolean not null default false,
  box integer not null default 0,
  lapses integer not null default 0,
  next_review_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists vocab_user_expr_uq on vocabulary_item(user_id, language, expression);
create index if not exists vocab_due_idx on vocabulary_item(user_id, next_review_at);

create table if not exists subscription (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  polar_customer_id text not null,
  polar_subscription_id text not null unique,
  product_id text not null,
  status text not null,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  provider_modified_at timestamptz not null,
  updated_at timestamptz not null default now()
);
create index if not exists subscription_user_idx on subscription(user_id);

create table if not exists usage_record (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  action text not null,
  quantity integer not null default 1,
  period text not null,
  lesson_id uuid,
  cost_micro_usd integer not null default 0,
  created_at timestamptz not null default now(),
  constraint usage_qty_pos check (quantity >= 0)
);
create index if not exists usage_user_period_idx on usage_record(user_id, action, period);
create unique index if not exists usage_lesson_once_uq on usage_record(lesson_id, action) where action = 'lesson';

create table if not exists polar_webhook_event (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

create table if not exists app_rate_limit (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);
