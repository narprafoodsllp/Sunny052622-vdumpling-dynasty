-- Run once on the Neon database for the pre-order app.
create table if not exists orders (
  id              text primary key,
  service_date    date        not null,
  drop_id         text        not null,
  name            text        not null,
  phone           text        not null,
  hostel          text        not null default '',
  items           jsonb       not null,
  subtotal        integer     not null,                 -- before GST, rupees
  amount          integer     not null,                 -- charged, rupees (subtotal + GST, rounded)
  status          text        not null default 'pending', -- payment: pending | paid | failed
  kitchen_status  text        not null default 'new',     -- kitchen: new | accepted | ready
  created_at      timestamptz not null default now(),
  paid_at         timestamptz,
  accepted_at     timestamptz,
  ready_at        timestamptz
);
create index if not exists orders_run_idx on orders (service_date, drop_id, status);
