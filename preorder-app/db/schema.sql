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

-- Added with delivery tracking and the pause switch.
alter table orders add column if not exists delivered_at timestamptz;  -- kitchen_status also takes: delivered | left_with_guard
create table if not exists settings (
  key   text primary key,
  value jsonb not null
);

-- Added with coupon codes.
alter table orders add column if not exists coupon_code text;
alter table orders add column if not exists discount integer not null default 0;

-- Added with staff logins and roles.
create table if not exists staff (
  id            serial primary key,
  name          text        not null,
  phone         text        not null unique,             -- 10-digit mobile
  role          text        not null check (role in ('owner', 'manager', 'kitchen', 'rider')),
  pin_hash      text,                                    -- scrypt; null until the person sets a PIN
  setup_hash    text,                                    -- one-time setup code, scrypt
  setup_expires timestamptz,
  active        boolean     not null default true,
  failed        integer     not null default 0,          -- wrong tries in a row
  locked_until  timestamptz,
  created_at    timestamptz not null default now()
);
create table if not exists staff_sessions (
  token_hash text primary key,                           -- sha-256 of the cookie value
  staff_id   integer     not null references staff (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create table if not exists audit_log (
  id         bigserial primary key,
  at         timestamptz not null default now(),
  staff_id   integer,
  staff_name text        not null,
  action     text        not null,
  detail     jsonb       not null default '{}'::jsonb
);
create index if not exists audit_log_at_idx on audit_log (at desc);

-- Added with the security fixes: safe concurrent edits of settings, and request limits.
alter table settings add column if not exists version integer not null default 0;
create table if not exists rate_limits (
  key      text primary key,
  count    integer     not null,
  reset_at timestamptz not null
);
