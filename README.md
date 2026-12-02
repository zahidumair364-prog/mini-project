# Stock Mate — Smart Stock and Money Manager

A full-stack inventory, sales, and cash-management app built for micro-retail
shops (kirana stores, small pharmacies, general stores). Built with Next.js
14 (App Router, TypeScript, Tailwind CSS) and Supabase (PostgreSQL + Auth).

## Features

- **Two separate sign-ins**: `/login/shop` for owners/cashiers and
  `/login/admin` for system administrators, each rejecting the other
  account type.
- **Shop dashboard** (`/dashboard`): inventory (up to 25 products per shop),
  purchase/selling prices, recording sales, receiving stock, a financial
  ledger (cash in / expenses), a customer credit book (Khata), and a
  printable end-of-day summary.
- **Automated stock tracking**: every sale atomically deducts stock and logs
  a stock movement via a Postgres RPC function (`record_sale`), so levels
  never drift out of sync. Products under 5 units are flagged automatically.
- **Admin dashboard** (`/admin`): create/disable user accounts and change
  roles, global analytics across every shop, a system-wide inventory audit
  trail, and a backup-checkpoint log.
- **Row Level Security**: every table is protected so a shop's data is only
  ever visible to that shop's own users, or to an administrator.

## Tech stack

| Layer      | Choice                                             |
| ---------- | --------------------------------------------------- |
| Frontend   | Next.js 14 (App Router), React 18, TypeScript       |
| Styling    | Tailwind CSS (slate / emerald palette)              |
| Backend    | Next.js Server Actions + Route middleware           |
| Database   | Supabase (PostgreSQL), Row Level Security           |
| Auth       | Supabase Auth (email + password)                    |

## Project structure

```
src/
  app/
    login/shop/              Shop sign-in + registration
    login/admin/             Admin sign-in
    dashboard/                Shop owner / cashier area (protected)
    admin/                     Administrator area (protected)
    layout.tsx, page.tsx      Root layout and landing page
    globals.css
    middleware.ts             Route protection (session check + redirects)
  components/
    ui/                        Design-system primitives (Button, Card, Table…)
    layout/                    Sidebar, topbar, mobile nav
    dashboard/                 Inventory, sales, ledger, khata components
    admin/                     User management, backups components
  lib/
    supabase/                  Browser client, server client, middleware helper
    data/                      Server-side data-fetching functions
    auth.ts                    requireRole() route guard
    auth-actions.ts             Sign in / sign up / sign out server actions
    types.ts, constants.ts, utils.ts
supabase/
  schema.sql                   Full database schema, RLS policies, RPCs
```

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, paste the contents of `supabase/schema.sql` and run
   it. This creates every table, the `profiles` auto-creation trigger, the
   `record_sale` / `restock_product` RPC functions, and all RLS policies.
3. In **Project Settings → API**, copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (keep this secret —
     it's only used server-side, to create user accounts from `/admin/users`)
4. In **Authentication → Providers → Email**, you can turn off "Confirm
   email" while developing, so new sign-ups can sign in immediately.

## 2. Configure the app

```bash
cp .env.local.example .env.local
```

Fill in the three values from step 1 above.

## 3. Install and run

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.

## 4. Create your first administrator

There's no public admin sign-up — that's intentional. Bootstrap one admin
account directly in Supabase:

1. Go to `/login/shop/register` and create a normal account (this also
   works from `/login/admin` once you've created *some* account — the
   trigger always creates a `profiles` row with role `owner` first).
2. In the Supabase SQL Editor, promote that user:

   ```sql
   update public.profiles set role = 'admin', shop_id = null
   where id = (select id from auth.users where email = 'admin@example.com');
   ```

3. Sign in at `/login/admin`. From there you can create every other
   administrator, shop owner, and cashier account through the UI.

## 5. Build for production

```bash
npm run build
npm run start
```

Deploy to any Node.js host (Vercel is the simplest fit for Next.js). Set the
same three environment variables in your hosting provider's dashboard.

## Notes on specific features

- **Stock accuracy**: sales and restocks go through Postgres functions
  (`record_sale`, `restock_product` in `schema.sql`) rather than plain
  inserts, so the quantity update, the stock-movement log entry, and (for
  sales) the sale record all happen in one atomic transaction — including a
  server-side check that you can't sell more than what's in stock.
- **Backups**: Supabase's paid plans include automatic daily backups and
  Point-in-Time Recovery out of the box. The `/admin/backups` page gives
  admins an audited "checkpoint" log for risky changes (e.g. before a bulk
  price update); it intentionally does not run `pg_dump` from the web app.
  For real automated backups beyond Supabase's built-in ones, call the
  Supabase Management API from a scheduled job (e.g. a Supabase Edge
  Function on a cron trigger) using an organization-level token kept out of
  this codebase.
- **Product limit**: the shop dashboard enforces 25 products per shop
  (`MAX_PRODUCTS_PER_SHOP` in `src/lib/constants.ts`) to match the brief.
  Raise or remove it there if you need more.
- **Currency**: amounts are formatted in INR (`₹`) by default — change the
  locale/currency in `src/lib/utils.ts` (`formatCurrency`) if needed.
- **Fonts**: the UI uses Google Fonts (Inter + Source Serif 4) via
  `next/font/google`, fetched at build time. If you're building somewhere
  without outbound internet access, switch `src/app/layout.tsx` to local
  fonts or system font stacks.

## Security checklist before going live

- Re-enable "Confirm email" in Supabase Auth.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser — it's only read
  in `src/lib/supabase/server.ts`, in server-only code.
- Review and tighten the RLS policies in `schema.sql` if you add new tables.
- Put the app behind HTTPS in production (handled automatically on Vercel).
