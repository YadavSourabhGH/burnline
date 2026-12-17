-- Burnline schema. Small on purpose: reports, the leads that point at them,
-- and the log the LLM budget and the per-IP limits are counted from.

create table if not exists reports (
  id          text primary key,
  created_at  timestamptz not null default now(),
  source      text not null default 'manual',
  workload    jsonb not null,
  snapshot    jsonb not null
);

-- Leads are a separate row, not columns on reports. That is what makes the
-- public report safe: there is no email on the report to strip.
create table if not exists leads (
  id            bigserial primary key,
  report_id     text references reports(id) on delete cascade,
  email         text not null,
  company       text,
  role          text,
  spend_band    text,
  email_status  text not null default 'pending',
  created_at    timestamptz not null default now()
);

create index if not exists leads_report_idx on leads (report_id);

-- One row per attempt against the LLM, written before the call is made. The
-- daily budget and the per-IP limits are both counts over this table.
create table if not exists llm_calls (
  id          bigserial primary key,
  created_at  timestamptz not null default now(),
  day         date not null default (now() at time zone 'utc')::date,
  ip_hash     text not null,
  outcome     text not null
);

create index if not exists llm_calls_day_idx on llm_calls (day);
create index if not exists llm_calls_ip_idx on llm_calls (ip_hash, created_at);
