create schema if not exists jadoo;
set local search_path to jadoo, public;

-- Jadoo workspace data model. Apply only to the dedicated Jadoo database.
-- This file defines data storage structures; it does not migrate browser data.
create table if not exists jadoo_workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists jadoo_tables (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references jadoo_workspaces(id) on delete cascade,
  client_id text not null,
  definition jsonb not null,
  updated_at timestamptz not null default now(),
  unique (workspace_id, client_id)
);

create table if not exists jadoo_records (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references jadoo_tables(id) on delete cascade,
  client_id text not null,
  data jsonb not null,
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  unique (table_id, client_id)
);

create table if not exists jadoo_record_versions (
  record_id uuid not null references jadoo_records(id) on delete cascade,
  revision bigint not null check (revision > 0),
  data jsonb not null,
  recorded_at timestamptz not null default now(),
  primary key (record_id, revision)
);

create index if not exists jadoo_tables_workspace_idx on jadoo_tables(workspace_id);
create index if not exists jadoo_records_table_idx on jadoo_records(table_id);
