import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder';

// 🧪 MULTI-SESSION TESTING LOGIC
// Allows testing two different users in the same browser via ?session=1 or ?session=2
const params = new URLSearchParams(window.location.search);
let sessionSuffix = params.get('session');

// If we have it in URL, save it to sessionStorage for this tab
if (sessionSuffix) {
    sessionStorage.setItem('sb-session-suffix', sessionSuffix);
} else {
    // Otherwise try to get it from sessionStorage
    sessionSuffix = sessionStorage.getItem('sb-session-suffix') || 'default';
}

const storageKey = `sb-${sessionSuffix}-auth-token`;

// Check if URL is a placeholder or invalid
const finalUrl = (supabaseUrl && supabaseUrl.startsWith('http')) ? supabaseUrl : 'https://placeholder.supabase.co';

export const supabase = createClient(finalUrl, supabaseAnonKey, {
    auth: {
        storageKey: storageKey,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});

if (sessionSuffix !== 'default') {
    console.log(`🧪 B2G Testing Mode: Active Session [${sessionSuffix}]`);
}
