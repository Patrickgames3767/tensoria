// Supabase auth + progress sync. Loads supabase-js v2 from CDN on first use.
// Works gracefully without keys: everything stays in localStorage.
import { SUPABASE_URL, SUPABASE_ANON_KEY, authEnabled } from "./config.js?v=32";
import { S, save } from "./store.js?v=34";

const CDNS = [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm",
  "https://fastly.jsdelivr.net/npm/@supabase/supabase-js@2/+esm",
  "https://gcore.jsdelivr.net/npm/@supabase/supabase-js@2/+esm",
  "https://esm.sh/@supabase/supabase-js@2",
  "https://unpkg.com/@supabase/supabase-js@2?module"
];
let sb = null;
let sbP = null;
let curUser = null;   // последний известный пользователь (или null) — для меню аккаунта
const listeners = [];

export function onAuthChange(fn) { listeners.push(fn); }
export function getUser() { return curUser; }
function setUser(u) {
  curUser = u;
  // вошедший через Google/Discord получает имя из профиля провайдера, пока не задал своё
  const meta = (u && u.user_metadata) || {};
  const full = [meta.full_name, meta.name, meta.global_name].find((x) => typeof x === "string" && x.trim());
  if (full && !S.name) { S.name = full.trim().slice(0, 40); save(); }
  // фото из профиля провайдера (Google/Discord) — пока пользователь не задал своё
  const pic = meta.avatar_url || meta.picture;
  if (pic && !S.avatar) { S.avatar = pic; save(); }
  emit(u);
}
function emit(user) { listeners.forEach((fn) => { try { fn(user); } catch (e) {} }); }

export function authAvailable() { return authEnabled(); }
async function loadLib() {
  let lastErr;
  for (const url of CDNS) {
    try { return await import(url); } catch (e) { lastErr = e; }
  }
  throw lastErr;
}
export async function getClient() {
  if (sb) return sb;
  if (!authEnabled()) return null;
  if (!sbP) sbP = loadLib().then((m) => {
    sb = m.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    sb.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null);
      if (event === "SIGNED_IN") pullProgress();
    });
    return sb;
  }).catch((e) => { sbP = null; throw e; });
  return sbP;
}

export async function currentUser() {
  const c = await getClient();
  if (!c) return null;
  const { data } = await c.auth.getUser();
  curUser = data.user || null;
  return curUser;
}
// смена пароля: текущий пароль проверяется настоящим входом, потом ставится новый
export async function changePassword(current, next) {
  const c = await getClient();
  const user = await currentUser();
  if (!c || !user || !user.email) throw new Error("noaccount");
  const chk = await c.auth.signInWithPassword({ email: user.email, password: current });
  if (chk.error) throw new Error("wrongpass");
  const { error } = await c.auth.updateUser({ password: next });
  if (error) throw error;
}

// ---- Sign in / up / out ----
export async function signUp(email, password, name) {
  const c = await getClient();
  const { data, error } = await c.auth.signUp({ email, password, data: name ? { full_name: name } : {} });
  if (error) throw error;
  if (data.user) setUser(data.user);
  return data; // may need email confirmation depending on project settings
}
export async function signIn(email, password) {
  const c = await getClient();
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  setUser(data.user);
  return data.user;
}
export async function signInMagic(email) {
  const c = await getClient();
  const { error } = await c.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + location.pathname }
  });
  if (error) throw error;
}
// вход через внешнего провайдера (google, discord, …) — браузер уходит на его страницу согласия
export async function signInProvider(provider) {
  const c = await getClient();
  const { error } = await c.auth.signInWithOAuth({
    provider,
    options: { redirectTo: location.origin + location.pathname }
  });
  if (error) throw error; // the browser redirects to the provider from here
}
export async function signOut() {
  const c = await getClient();
  if (!c) return;
  await c.auth.signOut();
  setUser(null);
}

// ---- Progress sync ----
// Row per user in table "progress" (see schema.sql): { user_id, data jsonb, updated_at }
let pushTimer = 0;
export function pushProgressSoon() {
  if (!authEnabled()) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushProgress, 1200); // debounce: bursty XP events collapse into one write
}
export async function pushProgress() {
  const c = await getClient();
  const user = await currentUser();
  if (!c || !user) return;
  await c.from("progress").upsert({
    user_id: user.id,
    data: { done: S.done, xp: S.xp, streak: S.streak, last: S.last, badges: S.badges, name: S.name },
    updated_at: new Date().toISOString()
  });
}
export async function pullProgress() {
  const c = await getClient();
  const user = await currentUser();
  if (!c || !user) return;
  const { data, error } = await c.from("progress").select("data").eq("user_id", user.id).maybeSingle();
  if (error || !data || !data.data) return;
  const remote = data.data;
  // Merge: union of done parts, max of counters — nothing is lost on either side
  const merged = {
    done: { ...remote.done, ...S.done },
    xp: Math.max(Number(remote.xp) || 0, S.xp),
    streak: Math.max(Number(remote.streak) || 0, S.streak),
    last: [remote.last, S.last].sort().pop() || "",
    badges: [...new Set([...(remote.badges || []), ...(S.badges || [])])],
    name: S.name || (typeof remote.name === "string" ? remote.name : "")
  };
  Object.assign(S, merged);
  save();
  emit(user); // let the UI repaint with the merged state
}
