import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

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
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        -- Check if table is already in publication
        IF NOT EXISTS (
          SELECT 1 FROM pg_publication_tables 
          WHERE pubname = 'supabase_realtime' 
          AND schemaname = 'public' 
          AND tablename = 'messages'
        ) THEN
          ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
        END IF;
      END IF;
    END $$;
  `;

    try {
        // Note: This relies on an RPC named 'admin_run_sql' being present. 
        // If not, we'll suggest using the SQL editor.
        const { error } = await supabase.rpc('admin_run_sql', { sql_query: sql });

        if (error) {
            console.log('--- MANUAL ACTION REQUIRED ---');
            console.log('Your Supabase project does not have the "admin_run_sql" RPC enabled.');
            console.log('Please copy and paste the following SQL into your Supabase SQL Editor:');
            console.log('----------------------------------------------------');
            console.log(sql);
            console.log('----------------------------------------------------');
        } else {
            console.log('✅ Database setup successfully updated!');
        }
    } catch (err) {
        console.error('Error applying SQL:', err);
    }
}

runFix();
