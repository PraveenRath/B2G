-- ==========================================
-- 🟢 B2G CHAT INFRASTRUCTURE SETUP
-- Run this in your Supabase SQL Editor
-- ==========================================

-- 1. CREATE MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  need_id UUID REFERENCES public.village_needs(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 3. VIEWER POLICY (Sender or Receiver can see messages)
DROP POLICY IF EXISTS "Users can view their own messages" ON public.messages;
CREATE POLICY "Users can view their own messages"
  ON public.messages FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- 4. SENDER POLICY (Users can only send as themselves)
DROP POLICY IF EXISTS "Users can send messages" ON public.messages;
CREATE POLICY "Users can send messages"
  ON public.messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

-- 5. ENABLE REALTIME FOR MESSAGES
-- This ensures the chat "pops" without reloading
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables 
      WHERE pubname = 'supabase_realtime' 
      AND schemaname = 'public' 
      AND tablename = 'messages'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    END IF;
  ELSE
    CREATE PUBLICATION supabase_realtime FOR TABLE public.messages;
  END IF;
END $$;

-- 6. INDEX FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_messages_need_id ON public.messages(need_id);
CREATE INDEX IF NOT EXISTS idx_messages_participants ON public.messages(sender_id, receiver_id);

-- ✅ CHAT INFRASTRUCTURE READY!
