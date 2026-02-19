import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌  Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
});

// All DDL statements in order
const statements = [

    // ── PROFILES ──────────────────────────────────────────────
    `create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text not null,
    name text,
    role text check (role in ('fundraiser', 'village')) not null,
    created_at timestamptz default now()
  )`,

    // ── VILLAGE NEEDS ─────────────────────────────────────────
    `create table if not exists public.village_needs (
    id uuid primary key default gen_random_uuid(),
    submitted_by uuid references public.profiles(id) on delete cascade,
    village_name text not null,
    location text not null,
    category text check (category in (
      'Water & Sanitation','Education','Healthcare',
      'Roads & Infrastructure','Agriculture','Electricity'
    )) not null,
    title text not null,
    description text not null,
    amount_needed numeric not null check (amount_needed > 0),
    amount_raised numeric default 0 check (amount_raised >= 0),
    status text default 'pending' check (status in ('pending','verified','funded')),
    created_at timestamptz default now(),
    updated_at timestamptz default now()
  )`,

    // ── DONATIONS ─────────────────────────────────────────────
    `create table if not exists public.donations (
    id uuid primary key default gen_random_uuid(),
    need_id uuid references public.village_needs(id) on delete cascade,
    donor_id uuid references public.profiles(id) on delete set null,
    amount numeric not null check (amount > 0),
    message text,
    created_at timestamptz default now()
  )`,

    // ── TRIGGER FUNCTION: updated_at ──────────────────────────
    `create or replace function public.handle_updated_at()
  returns trigger as $$
  begin
    new.updated_at = now();
    return new;
  end;
  $$ language plpgsql`,

    // ── TRIGGER: village_needs updated_at ─────────────────────
    `drop trigger if exists on_village_needs_updated on public.village_needs`,

    `create trigger on_village_needs_updated
    before update on public.village_needs
    for each row execute procedure public.handle_updated_at()`,

    // ── TRIGGER FUNCTION: auto-create profile on signup ───────
    `create or replace function public.handle_new_user()
  returns trigger as $$
  begin
    insert into public.profiles (id, email, name, role)
    values (
      new.id,
      new.email,
      coalesce(new.raw_user_meta_data->>'name', ''),
      coalesce(new.raw_user_meta_data->>'role', 'village')
    )
    on conflict (id) do nothing;
    return new;
  end;
  $$ language plpgsql security definer`,

    // ── TRIGGER: on auth signup ───────────────────────────────
    `drop trigger if exists on_auth_user_created on auth.users`,

    `create trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user()`,

    // ── ENABLE RLS ────────────────────────────────────────────
    `alter table public.profiles enable row level security`,
    `alter table public.village_needs enable row level security`,
    `alter table public.donations enable row level security`,

    // ── RLS: PROFILES ─────────────────────────────────────────
    `drop policy if exists "Users can view own profile" on public.profiles`,
    `create policy "Users can view own profile"
    on public.profiles for select
    using (auth.uid() = id)`,

    `drop policy if exists "Users can update own profile" on public.profiles`,
    `create policy "Users can update own profile"
    on public.profiles for update
    using (auth.uid() = id)`,

    // ── RLS: VILLAGE NEEDS ────────────────────────────────────
    `drop policy if exists "View verified needs or own" on public.village_needs`,
    `create policy "View verified needs or own"
    on public.village_needs for select
    using (
      auth.role() = 'authenticated' and (
        status in ('verified', 'funded')
        or submitted_by = auth.uid()
      )
    )`,

    `drop policy if exists "Village users can insert needs" on public.village_needs`,
    `create policy "Village users can insert needs"
    on public.village_needs for insert
    with check (auth.uid() = submitted_by)`,

    `drop policy if exists "Village users can update own needs" on public.village_needs`,
    `create policy "Village users can update own needs"
    on public.village_needs for update
    using (submitted_by = auth.uid())`,

    // ── RLS: DONATIONS ────────────────────────────────────────
    `drop policy if exists "Fundraisers can insert donations" on public.donations`,
    `create policy "Fundraisers can insert donations"
    on public.donations for insert
    with check (auth.uid() = donor_id)`,

    `drop policy if exists "Authenticated can view donations" on public.donations`,
    `create policy "Authenticated can view donations"
    on public.donations for select
    using (auth.role() = 'authenticated')`,
];

async function main() {
    console.log('\n🌱  B2G — Bridge to Growth');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📦  Running ${statements.length} statements...\n`);

    let passed = 0;
    let failed = 0;

    for (const stmt of statements) {
        const preview = stmt.trim().slice(0, 55).replace(/\s+/g, ' ');
        try {
            // Note: This requires the 'exec_sql' RPC to be enabled on Supabase,
            // which is often used in development scripts like this.
            const { error } = await supabase.rpc('exec_sql', { query: stmt });
            if (error) throw error;
            console.log(`✅  ${preview}...`);
            passed++;
        } catch (err) {
            const msg = String(err?.message ?? err);
            if (
                msg.includes('already exists') ||
                msg.includes('does not exist') ||
                msg.includes('Could not find')
            ) {
                console.log(`⚠️   (skip) ${preview}...`);
            } else {
                console.error(`❌  FAILED: ${preview}`);
                console.error(`    Reason: ${msg}\n`);
                failed++;
            }
        }
    }

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    if (failed === 0) {
        console.log('🎉  Database setup complete! All good.\n');
        console.log('    Next: npm run dev');
    } else {
        console.log(`⚠️   Done with ${failed} error(s). Check above.\n`);
    }
}

main();
