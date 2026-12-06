// Supabase project credentials — paste yours from Project Settings → API.
// Until both fields are filled, auth is disabled and the site works fully offline (localStorage only).
export const SUPABASE_URL = "https://psnbxvwckdpimkivqjgr.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_SsX7kpBoh6v5oGaNDe-JBQ_KNv8otrw";
export function authEnabled() { return SUPABASE_URL.startsWith("https://") && SUPABASE_ANON_KEY.length > 20; }
