-- ============================================================================
-- Stock Mate — Supabase schema
-- Run this once in the Supabase SQL editor (Project > SQL Editor > New query)
-- on a fresh project. Safe to re-run: guarded with IF NOT EXISTS where useful.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extensions
-- ----------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 2. Core tables
-- ----------------------------------------------------------------------------

-- A "shop" is one micro-retail store. Each shop has one owner.
create table if not exists public.shops (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  owner_id    uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

-- Every auth.users row gets a matching profile with a role.
-- role: 'admin'  -> system administrator, sees every shop
--       'owner'  -> shop owner, full access to their own shop
--       'cashier'-> staff, operational access to their shop (no deletes)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  role        text not null default 'owner' check (role in ('admin', 'owner', 'cashier')),
  shop_id     uuid references public.shops (id) on delete set null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.products (
  id                  uuid primary key default gen_random_uuid(),
  shop_id             uuid not null references public.shops (id) on delete cascade,
  name                text not null,
  sku                 text,
  purchase_price      numeric(12, 2) not null default 0,
  selling_price       numeric(12, 2) not null default 0,
  quantity            integer not null default 0,
  low_stock_threshold integer not null default 5,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table if not exists public.sales (
  id           uuid primary key default gen_random_uuid(),
  shop_id      uuid not null references public.shops (id) on delete cascade,
  product_id   uuid not null references public.products (id) on delete restrict,
  quantity     integer not null check (quantity > 0),
  sale_price   numeric(12, 2) not null,
  total_amount numeric(12, 2) not null,
  sold_at      timestamptz not null default now(),
  created_by   uuid not null references auth.users (id)
);

create table if not exists public.stock_movements (
  id               uuid primary key default gen_random_uuid(),
  shop_id          uuid not null references public.shops (id) on delete cascade,
  product_id       uuid not null references public.products (id) on delete cascade,
  movement_type    text not null check (movement_type in ('restock', 'sale', 'adjustment')),
  quantity_change  integer not null,
  note             text default '',
  created_at       timestamptz not null default now(),
  created_by       uuid not null references auth.users (id)
);

-- Daily financial ledger: cash in hand and operating expenses.
create table if not exists public.ledger_entries (
  id          uuid primary key default gen_random_uuid(),
  shop_id     uuid not null references public.shops (id) on delete cascade,
  entry_type  text not null check (entry_type in ('cash_in', 'expense')),
  amount      numeric(12, 2) not null check (amount > 0),
  description text not null default '',
  entry_date  date not null default current_date,
  created_at  timestamptz not null default now(),
  created_by  uuid not null references auth.users (id)
);

-- Customer credit book (Khata).
create table if not exists public.khata_entries (
  id             uuid primary key default gen_random_uuid(),
  shop_id        uuid not null references public.shops (id) on delete cascade,
  customer_name  text not null,
  phone          text default '',
  amount         numeric(12, 2) not null check (amount > 0),
  entry_type     text not null check (entry_type in ('credit_given', 'payment_received')),
  note           text default '',
  entry_date     date not null default current_date,
  created_at     timestamptz not null default now(),
  created_by     uuid not null references auth.users (id)
);

-- System-wide audit trail, mainly for admin actions (user management,
-- role changes, manual backup checkpoints).
create table if not exists public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references auth.users (id),
  action      text not null,
  target_table text,
  target_id   uuid,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists idx_products_shop on public.products (shop_id);
create index if not exists idx_sales_shop on public.sales (shop_id, sold_at desc);
create index if not exists idx_stock_movements_shop on public.stock_movements (shop_id, created_at desc);
create index if not exists idx_ledger_shop_date on public.ledger_entries (shop_id, entry_date desc);
create index if not exists idx_khata_shop_date on public.khata_entries (shop_id, entry_date desc);

-- ----------------------------------------------------------------------------
-- 3. Helper functions (used by RLS policies)
-- ----------------------------------------------------------------------------

create or replace function public.current_role_name()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_shop_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select shop_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

-- ----------------------------------------------------------------------------
-- 4. New-user bootstrap
-- A trigger creates a matching profiles row whenever someone signs up.
-- Default role is 'owner'; promote to 'admin' manually from the SQL editor
-- or via the admin dashboard once at least one admin exists.
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'owner')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 5. RPC functions — atomic stock operations
-- These are called from the app via supabase.rpc(...) so a sale or a
-- restock updates `products.quantity` and writes the audit trail in a
-- single, atomic server-side transaction.
-- ----------------------------------------------------------------------------

create or replace function public.record_sale(
  p_product_id uuid,
  p_quantity   integer,
  p_sale_price numeric
)
returns public.sales
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id   uuid;
  v_available integer;
  v_sale      public.sales;
begin
  select shop_id, quantity into v_shop_id, v_available
  from public.products where id = p_product_id for update;

  if v_shop_id is null then
    raise exception 'Product not found';
  end if;

  if v_shop_id <> public.current_shop_id() and not public.is_admin() then
    raise exception 'Not authorized for this shop';
  end if;

  if v_available < p_quantity then
    raise exception 'Insufficient stock: only % left', v_available;
  end if;

  update public.products
     set quantity = quantity - p_quantity, updated_at = now()
   where id = p_product_id;

  insert into public.stock_movements (shop_id, product_id, movement_type, quantity_change, note, created_by)
  values (v_shop_id, p_product_id, 'sale', -p_quantity, 'Sold', auth.uid());

  insert into public.sales (shop_id, product_id, quantity, sale_price, total_amount, created_by)
  values (v_shop_id, p_product_id, p_quantity, p_sale_price, p_quantity * p_sale_price, auth.uid())
  returning * into v_sale;

  return v_sale;
end;
$$;

create or replace function public.restock_product(
  p_product_id uuid,
  p_quantity   integer,
  p_note       text default 'Restock'
)
returns public.products
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id uuid;
  v_product public.products;
begin
  if p_quantity <= 0 then
    raise exception 'Restock quantity must be positive';
  end if;

  select shop_id into v_shop_id from public.products where id = p_product_id for update;

  if v_shop_id is null then
    raise exception 'Product not found';
  end if;

  if v_shop_id <> public.current_shop_id() and not public.is_admin() then
    raise exception 'Not authorized for this shop';
  end if;

  update public.products
     set quantity = quantity + p_quantity, updated_at = now()
   where id = p_product_id
   returning * into v_product;

  insert into public.stock_movements (shop_id, product_id, movement_type, quantity_change, note, created_by)
  values (v_shop_id, p_product_id, 'restock', p_quantity, p_note, auth.uid());

  return v_product;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Row Level Security
-- ----------------------------------------------------------------------------

alter table public.shops           enable row level security;
alter table public.profiles        enable row level security;
alter table public.products        enable row level security;
alter table public.sales           enable row level security;
alter table public.stock_movements enable row level security;
alter table public.ledger_entries  enable row level security;
alter table public.khata_entries   enable row level security;
alter table public.audit_logs      enable row level security;

-- profiles: a user can read/update their own profile; admins read & update all.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_admin" on public.profiles;
create policy "profiles_insert_admin" on public.profiles
  for insert with check (public.is_admin() or id = auth.uid());

-- shops: owner sees their own shop; admins see all.
drop policy if exists "shops_select" on public.shops;
create policy "shops_select" on public.shops
  for select using (owner_id = auth.uid() or id = public.current_shop_id() or public.is_admin());

drop policy if exists "shops_insert_admin" on public.shops;
create policy "shops_insert_admin" on public.shops
  for insert with check (public.is_admin() or owner_id = auth.uid());

drop policy if exists "shops_update_admin" on public.shops;
create policy "shops_update_admin" on public.shops
  for update using (public.is_admin() or owner_id = auth.uid());

-- Generic per-shop policy, reused for products / sales / stock_movements /
-- ledger_entries / khata_entries: members of a shop (owner or cashier) can
-- read & write their own shop's rows; admins can read & write every shop.
drop policy if exists "products_all" on public.products;
create policy "products_all" on public.products
  for all using (shop_id = public.current_shop_id() or public.is_admin())
  with check (shop_id = public.current_shop_id() or public.is_admin());

drop policy if exists "sales_select" on public.sales;
create policy "sales_select" on public.sales
  for select using (shop_id = public.current_shop_id() or public.is_admin());

drop policy if exists "sales_insert" on public.sales;
create policy "sales_insert" on public.sales
  for insert with check (shop_id = public.current_shop_id() or public.is_admin());

drop policy if exists "stock_movements_select" on public.stock_movements;
create policy "stock_movements_select" on public.stock_movements
  for select using (shop_id = public.current_shop_id() or public.is_admin());

drop policy if exists "stock_movements_insert" on public.stock_movements;
create policy "stock_movements_insert" on public.stock_movements
  for insert with check (shop_id = public.current_shop_id() or public.is_admin());

drop policy if exists "ledger_all" on public.ledger_entries;
create policy "ledger_all" on public.ledger_entries
  for all using (shop_id = public.current_shop_id() or public.is_admin())
  with check (shop_id = public.current_shop_id() or public.is_admin());

drop policy if exists "khata_all" on public.khata_entries;
create policy "khata_all" on public.khata_entries
  for all using (shop_id = public.current_shop_id() or public.is_admin())
  with check (shop_id = public.current_shop_id() or public.is_admin());

-- audit_logs: admins only.
drop policy if exists "audit_logs_admin_select" on public.audit_logs;
create policy "audit_logs_admin_select" on public.audit_logs
  for select using (public.is_admin());

drop policy if exists "audit_logs_admin_insert" on public.audit_logs;
create policy "audit_logs_admin_insert" on public.audit_logs
  for insert with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. Bootstrap your first admin (run manually, once)
-- ----------------------------------------------------------------------------
-- 1. Sign up a user from /login/admin (it will fail to enter the dashboard —
--    that's expected, it is created as 'owner' by the trigger above).
-- 2. Then run, with that user's email:
--
--    update public.profiles set role = 'admin', shop_id = null
--    where id = (select id from auth.users where email = 'admin@example.com');
--
-- From then on, that admin can promote/demote other users from /admin/users.
