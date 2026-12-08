-- Run once on the Neon database for the pre-order app.
create table if not exists orders (
  id            text primary key,
  service_date  date        not null,
  drop_id       text        not null,
  name          text        not null,
  phone         text        not null,
  hostel        text        not null default '',
  items         jsonb       not null,
  amount        integer     not null,
  status        text        not null default 'pending',  -- pending | paid | failed
  created_at    timestamptz not null default now(),
  paid_at       timestamptz
);
create index if not exists orders_run_idx on orders (service_date, drop_id, status);
