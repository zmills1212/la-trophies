import { toast } from './ui.js';

/* ---------- catalog ---------- */
export const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’.]/g, '').replace(/\$/g, 's').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const tight = (s) => norm(s).replace(/ /g, '');

export const db = { tracks: [], albums: [], artists: [], asOf: '' };
export const byId = new Map();
export const artistById = new Map();
export const albumById = new Map();
export const albumOf = new Map(); // track id -> first album containing it

export async function loadCatalog() {
  const res = await fetch('catalog.json');
  if (!res.ok) throw new Error('catalog');
  Object.assign(db, await res.json());
  const asOf = Date.parse(`${db.asOf}T12:00:00`);
  db.artists.forEach((a) => artistById.set(a.id, a));
  db.albums.forEach((a) => {
    albumById.set(a.id, a);
    a.tracks.forEach((id) => { if (!albumOf.has(id)) albumOf.set(id, a); });
  });
  db.tracks.forEach((t) => {
    byId.set(t.id, t);
    t.key = tight(t.song);
    t.names = [...t.feat, t.channel].map(tight);
    t.fields = {
      song: norm(t.song),
      title: norm(t.title),
      rest: norm([...t.feat, t.channel, ...t.artists.flatMap((a) => [artistById.get(a).name, artistById.get(a).aka]), albumOf.get(t.id)?.title || ''].join(' ')),
    };
    t.all = tight([t.title, t.song, t.fields.rest].join(' '));
    // Views per day since release: a fair way to rank an old hit against a new drop.
    const age = t.date ? Math.max(7, (asOf - Date.parse(`${t.date}T12:00:00`)) / 864e5) : 2000;
    t.heat = t.views / age ** 0.9;
  });
}

export function search(query) {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const whole = tight(query);
  // Searching an artist by name: their songs, biggest first.
  const artist = db.artists.find((a) => [a.name, a.aka].some((n) => tight(n) === whole));
  if (artist) return db.tracks.filter((t) => t.artists.includes(artist.id)).sort((a, b) => b.views - a.views);
  return db.tracks.map((t) => {
    if (!words.every((w) => t.all.includes(w)) && !t.all.includes(whole)) return null;
    let score = Math.log10(t.views + 10);
    if (t.key === whole) score += 60;
    else if (t.key.startsWith(whole)) score += 35;
    else if (t.key.includes(whole)) score += 22;
    for (const w of words) {
      if (t.fields.song.split(' ').includes(w)) score += 8;
      else if (t.fields.song.includes(w)) score += 4;
      if (t.fields.title.includes(w)) score += 2;
    }
    if (t.kind === 'video') score += 1.5;
    return { t, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).map((r) => r.t);
}

export function suggest(query) {
  const q = tight(query);
  if (!q) return [];
  const seen = new Set();
  const out = [];
  const push = (label) => {
    const k = tight(label);
    if (k && !seen.has(k)) { seen.add(k); out.push(label); }
  };
  db.artists.forEach((a) => { if (tight(a.name).startsWith(q) || tight(a.aka).startsWith(q)) push(a.name); });
  db.albums.forEach((a) => { if (tight(a.title).startsWith(q)) push(a.title); });
  const guests = new Map();
  db.tracks.forEach((t) => t.feat.forEach((f) => {
    const k = tight(f);
    if (k.startsWith(q)) guests.set(k, { name: f, n: (guests.get(k)?.n || 0) + 1 });
  }));
  [...guests.values()].sort((a, b) => b.n - a.n).slice(0, 3).forEach((g) => push(g.name));
  const songs = search(query);
  songs.filter((t) => t.key.includes(q)).forEach((t) => push(t.song));
  if (norm(query).includes(' ')) songs.slice(0, 6).forEach((t) => push(`${artistById.get(t.artists[0]).name} ${t.song}`));
  return out.slice(0, 9);
}

/* Up next: same album, shared guests, same artist, then popularity. */
export function related(track, limit = 30) {
  const album = albumOf.get(track.id);
  const guests = new Set(track.names);
  const seen = new Set([track.key]);
  return db.tracks.filter((t) => t.id !== track.id && t.kind !== 'mixtape').map((t) => ({
    t,
    score: t.artists.filter((a) => track.artists.includes(a)).length * 2
      + t.names.filter((n) => guests.has(n)).length * 0.8
      + (album && album.tracks.includes(t.id) ? 1.5 : 0)
      + Math.log10(t.views + 10) * 0.6
      + jitter(track.id + t.id) * 1.6,
  })).sort((a, b) => b.score - a.score).map((r) => r.t)
    .filter((t) => !seen.has(t.key) && seen.add(t.key)).slice(0, limit);
}
export function jitter(seed) {
  let x = 2166136261;
  for (let i = 0; i < seed.length; i += 1) x = Math.imul(x ^ seed.charCodeAt(i), 16777619);
  x ^= x >>> 15;
  return ((Math.imul(x, 2246822519) ^ (x >>> 13)) >>> 0) / 4294967296;
}
/* Ids for a mix: the most viewed version of each song, and no full-length mixtapes. */
export function oneVersionEach(tracks) {
  const seen = new Set();
  return [...tracks].sort((a, b) => b.views - a.views).filter((t) => {
    const k = t.artists.join() + t.key;
    return t.kind !== 'mixtape' && !seen.has(k) && seen.add(k);
  }).map((t) => t.id);
}
export function shuffled(ids) {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- likes, lists and history, kept in this browser ---------- */
export const me = { reactions: new Map(), subscriptions: new Set(), watchLater: [], playlists: [], history: [] };
export const listeners = new Set();
const changed = () => listeners.forEach((fn) => fn());

export function local(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
export function setLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; /* storage blocked or full */ }
}

/* Phones play on YouTube itself: Premium members are signed in there and get no
   ads, which phone browsers often block in a player on another site. */
const isPhone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700;
export const onYouTube = () => local('play-on-youtube', isPhone);

const array = (x) => (Array.isArray(x) ? x : []);
const known = (ids) => array(ids).filter((id) => byId.has(id));
function readLibrary() {
  const saved = local('library', null);
  if (!saved) return; // nothing stored, or storage is blocked: keep what is in memory
  me.reactions = new Map(array(saved.reactions).filter((r) => byId.has(r?.[0])));
  me.subscriptions = new Set(array(saved.subscriptions).filter((id) => artistById.has(id)));
  me.watchLater = known(saved.watchLater);
  me.playlists = array(saved.playlists).filter((p) => p?.id).map((p) => ({ id: p.id, title: String(p.title), items: known(p.items) }));
}
function readHistory() {
  me.history = array(local('history', me.history)).filter((x) => byId.has(x?.id));
}
export function loadMe() {
  readLibrary();
  readHistory();
}

/* Read first, so a change made in another tab is never overwritten. */
function update(change) {
  readLibrary();
  change();
  const saved = setLocal('library', {
    reactions: [...me.reactions], subscriptions: [...me.subscriptions], watchLater: me.watchLater, playlists: me.playlists,
  });
  if (!saved) toast('Not saved. This browser’s storage is full or blocked.');
  changed();
}
addEventListener('storage', (e) => { if (e.key === 'library') { readLibrary(); changed(); } });

export function react(id, value) {
  update(() => {
    me.reactions.delete(id);
    if (value) me.reactions = new Map([[id, value], ...me.reactions]);
  });
}
export function subscribe(artist, on) {
  update(() => (on ? me.subscriptions.add(artist) : me.subscriptions.delete(artist)));
}
export function watchLater(id, on) {
  update(() => { me.watchLater = [...(on ? [id] : []), ...me.watchLater.filter((x) => x !== id)]; });
}
const withPlaylist = (id, change) => update(() => { const p = me.playlists.find((x) => x.id === id); if (p) change(p); });
export function createPlaylist(title, items = []) {
  const id = Date.now().toString(36);
  update(() => me.playlists.unshift({ id, title, items }));
  return id;
}
export function renamePlaylist(id, title) {
  withPlaylist(id, (p) => { p.title = title; });
}
export function deletePlaylist(id) {
  update(() => { me.playlists = me.playlists.filter((p) => p.id !== id); });
}
export function setInPlaylist(id, track, on) {
  withPlaylist(id, (p) => { p.items = p.items.filter((x) => x !== track).concat(on ? track : []); });
}

export function recordWatch(id, position) {
  readHistory();
  me.history = [{ id, at: Date.now(), position }, ...me.history.filter((x) => x.id !== id)].slice(0, 500);
  setLocal('history', me.history);
}
export function forgetWatch(id) {
  readHistory();
  me.history = id ? me.history.filter((x) => x.id !== id) : [];
  setLocal('history', me.history);
  changed();
}
export function resumeAt(id) {
  const x = me.history.find((y) => y.id === id);
  const t = byId.get(id);
  return x && t && x.position > 8 && x.position < t.duration - 12 ? Math.floor(x.position) : 0;
}
