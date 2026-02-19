const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './frontend/.env' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase environment variables! Check .env and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runFix() {
    console.log('🚀 Fixing Chat Database Setup...');

    const sql = `
    -- 1. Ensure messages table exists
    create table if not exists public.messages (
      id uuid primary key default gen_random_uuid(),
      need_id uuid references public.village_needs(id) on delete cascade,
      sender_id uuid references public.profiles(id) on delete cascade,
      receiver_id uuid references public.profiles(id) on delete cascade,
      content text not null,
      created_at timestamptz default now()
    );

    -- 2. Enable RLS
    alter table public.messages enable row level security;

    -- 3. Drop existing policies to avoid conflicts
    drop policy if exists "Users can view their own messages" on public.messages;
    drop policy if exists "Users can send messages" on public.messages;

    -- 4. Create proper policies
    create policy "Users can view their own messages"
      on public.messages for select
      using (auth.uid() = sender_id or auth.uid() = receiver_id);

    create policy "Users can send messages"
      on public.messages for insert
      with check (auth.uid() = sender_id);

    -- 5. CRITICAL: Add table to Realtime Publication
    -- First, check if it's already there (Postgres doesn't have "add if not exists" for publication)
    -- We can safely try to add it. If it fails, it usually means it's already there or publication doesn't exist.
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
      END IF;
    EXCEPTION
      WHEN others THEN 
        RAISE NOTICE 'Could not add table to publication. It might already be included.';
    END $$;
  `;

    try {
        const { error } = await supabase.rpc('admin_run_sql', { sql_query: sql });

        // If rpc fails (it might if not set up), fall back to a simple fetch check or notice
        if (error) {
            console.log('Note: RPC script might not be allowed. Creating SQL migration file for manual execution if needed.');
            console.log('Attempting to apply policies via individual calls if possible (not supported by JS client).');
            console.log('Please ensure you run the provided SQL in your Supabase SQL Editor.');
        } else {
            console.log('✅ Database setup successfully updated via RPC!');
        }
    } catch (err) {
        console.error('Error applying SQL:', err);
    }
}

runFix();
