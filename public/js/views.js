import { h, icon, iconButton, number, plural, duration, ago, day, longDate, toast, confirmDialog, dialog } from './ui.js';
import * as store from './store.js';
import { db, byId, artistById, albumById, albumOf, me } from './store.js';
import * as act from './actions.js';
import { now } from './player.js';

/* ---------- pieces ---------- */
const watchUrl = (id, list) => `/watch?v=${id}${list ? `&list=${encodeURIComponent(list)}` : ''}`;
const youtubeUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
// YouTube takes up to 50 songs in a queue link. noapp=1 keeps it in the browser on
// iPhones, because the YouTube app isn't documented to open this kind of link.
const queueUrl = (ids) => (ids.length === 1 ? youtubeUrl(ids[0]) : `https://www.youtube.com/watch_videos?video_ids=${ids.slice(0, 50).join(',')}&noapp=1`);
const playLink = (t, list) => (store.onYouTube()
  ? { href: youtubeUrl(t.id), onclick: () => store.recordWatch(t.id, me.history.find((x) => x.id === t.id)?.position || 0) }
  : { href: watchUrl(t.id, list) });
const thumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const names = (t) => t.artists.map((a) => artistById.get(a).name).join(' & ');
const KINDS = { audio: 'Audio', visualizer: 'Visualizer', live: 'Live', mixtape: 'Mixtape' };
const channelLine = (t) => (t.source === 'channel' || t.source === 'release' ? names(t) : t.channel);
const stats = (t) => [plural(t.views, 'view'), t.date && ago(day(t.date))].filter(Boolean).join(' • ');

function thumbLink(t, list, props = {}) {
  const seen = me.history.find((x) => x.id === t.id);
  return h('a', { class: 'thumb', ...playLink(t, list), tabindex: '-1', 'aria-hidden': 'true', ...props },
    h('img', { src: thumb(t.id), alt: '', loading: 'lazy', decoding: 'async', width: 480, height: 270 }),
    KINDS[t.kind] && h('span', { class: 'kind' }, KINDS[t.kind]),
    h('span', { class: 'time' }, duration(t.duration)),
    seen && seen.position > 0 && h('span', { class: 'progress' }, h('i', { style: `width:${Math.min(100, (seen.position / t.duration) * 100)}%` })));
}
const details = (t) => ({ icon: 'album', label: 'Song details', run: () => navigate(watchUrl(t.id)) });
const more = (t, extra = []) => iconButton('more', `More options for ${t.song}`, (e) => act.trackMenu(e.currentTarget, t.id, [store.onYouTube() && details(t), ...extra]), { 'aria-haspopup': 'menu', 'aria-expanded': 'false' });

function card(t, list) {
  return h('article', { class: 'card' }, thumbLink(t, list),
    h('div', { class: 'card-row' },
      h('a', { class: 'avatar', href: `/channel/${t.artists[0]}`, 'aria-label': artistById.get(t.artists[0]).name }, h('img', { src: artistById.get(t.artists[0]).avatar, alt: '', width: 36, height: 36 })),
      h('div', { class: 'card-text' },
        h('h3', {}, h('a', { ...playLink(t, list), title: t.title }, t.title)),
        h('p', { class: 'muted' }, channelLine(t)),
        h('p', { class: 'muted' }, stats(t))),
      more(t)));
}
function row(t, { list, index, extra, big } = {}) {
  return h('article', { class: `row-card${big ? ' big' : ''}${now.id === t.id ? ' current' : ''}` },
    index != null && h('span', { class: 'index' }, now.id === t.id ? '▶' : index + 1),
    thumbLink(t, list),
    h('div', { class: 'card-text' },
      h('h3', {}, h('a', { ...playLink(t, list), title: t.title }, t.title)),
      h('p', { class: 'muted' }, channelLine(t)),
      h('p', { class: 'muted' }, stats(t))),
    more(t, extra));
}

/* Adds more items as the person nears the end of the list. */
let first = 0;
export const startWith = (n) => { first = n; };
function lazy(className, items, render, size = 24) {
  const box = h('div', { class: `${className} lazy` });
  const end = h('div', { class: 'sentinel' });
  let i = 0;
  const add = (n = size) => { box.append(...items.slice(i, i + n).map(render)); i += n; if (i >= items.length) { seen.disconnect(); end.remove(); } };
  const seen = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) add(); }, { rootMargin: '900px' });
  seen.observe(end);
  add(Math.max(size, first));
  return i < items.length ? [box, end] : box;
}
const grid = (tracks, list) => lazy('grid', tracks, (t) => card(t, list));

function chips(options, active, pick, label) {
  return h('div', { class: 'chips', role: 'group', 'aria-label': label }, options.map(([id, text]) => h('button', {
    type: 'button', class: 'chip', 'aria-pressed': String(id === active), onclick: () => pick(id),
  }, text)));
}
function empty(name, title, body, action) {
  return h('div', { class: 'empty' }, icon(name), h('h2', {}, title), h('p', { class: 'muted' }, body), action);
}
const link = (href, text) => h('a', { class: 'btn', href }, text);

const isVideo = (t) => t.kind === 'video';
const isFeature = (t) => t.source === 'feature';
const newest = (a, b) => (b.date || '').localeCompare(a.date || '') || b.views - a.views;
const popular = (a, b) => b.views - a.views;
const SORTS = { newest, popular, oldest: (a, b) => -newest(a, b) };

/* ---------- home ---------- */
const HOME = [['all', 'All'], ['stoneda5th', 'Stoneda5th'], ['day3', 'Day3'], ['features', 'Features'], ['videos', 'Music videos'], ['audio', 'Audio'], ['live', 'Live & freestyles'], ['new', 'Recently uploaded'], ['popular', 'Most viewed']];
export function home(params, go) {
  const pick = HOME.some(([id]) => id === params.get('filter')) ? params.get('filter') : 'all';
  const seed = new Date().toDateString();
  const mixed = (list) => list.map((t) => ({ t, s: Math.log10(t.heat + 1) + store.jitter(seed + t.id) * 1.8 + (isVideo(t) ? 0.4 : 0) })).sort((a, b) => b.s - a.s).map((x) => x.t);
  // Alternate artists so the bigger channel doesn't fill the whole first screen.
  const balanced = (list) => {
    const [a, b] = db.artists.map((artist) => mixed(list.filter((t) => t.artists[0] === artist.id)));
    return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean);
  };
  const lists = {
    all: () => balanced(db.tracks),
    stoneda5th: () => mixed(db.tracks.filter((t) => t.artists.includes('stoneda5th'))),
    day3: () => mixed(db.tracks.filter((t) => t.artists.includes('day3'))),
    features: () => balanced(db.tracks.filter(isFeature)),
    videos: () => balanced(db.tracks.filter(isVideo)),
    audio: () => balanced(db.tracks.filter((t) => t.kind === 'audio' || t.kind === 'visualizer')),
    live: () => db.tracks.filter((t) => t.kind === 'live').sort(popular),
    new: () => [...db.tracks].sort(newest),
    popular: () => [...db.tracks].sort(popular),
  };
  const url = pick === 'all' ? '/' : `/?filter=${pick}`;
  const list = lists[pick]();
  const label = HOME.find(([id]) => id === pick)[1];
  return {
    title: '',
    node: [h('h1', { class: 'sr' }, 'Home'), chips(HOME, pick, (id) => go(id === 'all' ? '/' : `/?filter=${id}`), 'Filter songs'),
      shuffleButton('btn primary shuffle-all', store.oneVersionEach(list), pick === 'all' ? 'All songs' : label, url, pick === 'all' ? 'Shuffle all songs' : `Shuffle ${label}`),
      grid(list)],
  };
}

export function trending() {
  const list = db.tracks.filter((t) => t.date).sort((a, b) => b.heat - a.heat).slice(0, 50);
  return {
    title: 'Trending',
    node: h('div', { class: 'narrow' }, h('h1', {}, 'Trending'),
      h('p', { class: 'muted' }, 'The 50 songs pulling the most views for their age.'),
      list.map((t, index) => row(t, { index, big: true }))),
  };
}

/* ---------- search ---------- */
export function results(params, go) {
  const q = params.get('search_query')?.trim() || '';
  const type = params.get('type') || 'all';
  const sort = params.get('sort') || 'relevance';
  const url = (over) => {
    const p = new URLSearchParams({ search_query: q, type, sort, ...over });
    if (p.get('type') === 'all') p.delete('type');
    if (p.get('sort') === 'relevance') p.delete('sort');
    return `/results?${p}`;
  };
  const tests = { all: () => true, video: isVideo, audio: (t) => t.kind === 'audio' || t.kind === 'visualizer', live: (t) => t.kind === 'live', features: isFeature };
  let found = store.search(q).filter(tests[type] || tests.all);
  if (SORTS[sort]) found = found.sort(SORTS[sort]);
  const nq = store.norm(q).replace(/ /g, '');
  const artist = nq && type === 'all' && db.artists.find((a) => [a.name, a.aka].some((n) => store.norm(n).replace(/ /g, '') === nq));
  const albums = nq.length > 1 && type === 'all' ? db.albums.filter((a) => store.norm(a.title).replace(/ /g, '').includes(nq)) : [];
  return {
    live: true,
    title: q ? `${q} - Search` : 'Search',
    query: q,
    node: h('div', { class: 'narrow' }, h('h1', { class: 'sr' }, q ? `Results for ${q}` : 'Search'),
      h('div', { class: 'toolbar' },
        chips([['all', 'All'], ['video', 'Music videos'], ['audio', 'Audio'], ['live', 'Live'], ['features', 'Features']], type, (id) => go(url({ type: id })), 'Filter results'),
        sortSelect([['relevance', 'Relevance'], ['popular', 'Most viewed'], ['newest', 'Newest'], ['oldest', 'Oldest']], sort, (id) => go(url({ sort: id })))),
      artist && h('div', { class: 'artist-hit' }, h('a', { href: `/channel/${artist.id}` }, h('img', { src: artist.avatar, alt: '', width: 96, height: 96 })),
        h('div', {}, h('h2', {}, h('a', { href: `/channel/${artist.id}` }, artist.name)), h('p', { class: 'muted' }, `${artist.handle} • ${db.tracks.filter((t) => t.artists.includes(artist.id)).length} songs`)), act.subscribeButton(artist)),
      albums.length > 0 && h('div', { class: 'shelf' }, albums.map(albumCard)),
      found.length ? lazy('rows', found, (t) => row(t, { big: true }))
        : !albums.length && empty('search', q ? `Nothing found for “${q}”` : 'Search the catalog', q ? 'Check the spelling, or search for a song, album or guest artist.' : 'Look up a song, an album or a guest artist.')),
  };
}
function sortSelect(options, value, pick) {
  return h('label', { class: 'sort' }, 'Sort by ', h('select', { onchange: (e) => pick(e.target.value) }, options.map(([id, text]) => h('option', { value: id, selected: id === value }, text))));
}

/* ---------- channel ---------- */
function albumCard(a) {
  return h('article', { class: 'album-card' }, h('a', { class: 'cover', href: `/album/${a.id}`, tabindex: '-1', 'aria-hidden': 'true' }, h('img', { src: a.cover, alt: '', loading: 'lazy', width: 180, height: 180 }), h('span', { class: 'count' }, icon('playlist'), a.tracks.length)),
    h('h3', {}, h('a', { href: `/album/${a.id}` }, a.title)), h('p', { class: 'muted' }, `${a.type} • ${a.year}`));
}
export function channel(id, params, go) {
  const artist = artistById.get(id);
  if (!artist) return notFound();
  const all = db.tracks.filter((t) => t.artists.includes(id));
  const tab = params.get('tab') || 'home';
  const sort = SORTS[params.get('sort')] ? params.get('sort') : 'newest';
  const albums = db.albums.filter((a) => a.artist === id);
  const sets = { videos: all.filter((t) => t.source === 'channel'), features: all.filter(isFeature), songs: all };
  const url = (t, s = sort) => `/channel/${id}?tab=${t}${s !== 'newest' ? `&sort=${s}` : ''}`;
  const shelf = (title, list, href) => h('section', {}, h('div', { class: 'shelf-head' }, h('h2', {}, title), h('a', { class: 'link', href }, 'View all')), h('div', { class: 'grid one-line' }, list.slice(0, 5).map((t) => card(t))));
  let body;
  if (sets[tab]) {
    body = [h('div', { class: 'toolbar' }, h('p', { class: 'muted' }, `${sets[tab].length} songs`), sortSelect([['newest', 'Newest'], ['popular', 'Most viewed'], ['oldest', 'Oldest']], sort, (s) => go(url(tab, s)))),
      grid([...sets[tab]].sort(SORTS[sort]), `${tab}-${sort}-${id}`)];
  } else if (tab === 'albums') body = h('div', { class: 'album-grid' }, albums.map(albumCard));
  else {
    body = [shelf('Popular', [...all].sort(popular), url('songs', 'popular')), shelf('Latest', [...sets.videos].sort(newest), url('videos')),
      h('section', {}, h('div', { class: 'shelf-head' }, h('h2', {}, 'Albums & EPs'), h('a', { class: 'link', href: url('albums') }, 'View all')), h('div', { class: 'shelf' }, albums.map(albumCard))),
      shelf('Features on other channels', [...sets.features].sort(popular), url('features'))];
  }
  return {
    live: true,
    title: artist.name,
    node: h('div', { class: 'channel' }, h('div', { class: 'banner' }, h('img', { src: artist.banner, alt: '' })),
      h('header', { class: 'channel-head' }, h('img', { class: 'big-avatar', src: artist.avatar, alt: '', width: 144, height: 144 }),
        h('div', {}, h('h1', {}, artist.name),
          h('p', { class: 'muted' }, `${artist.handle} • ${artist.aka} • ${artist.from}`),
          h('p', { class: 'muted' }, `${all.length} songs, ${sets.features.length} on other channels`),
          h('div', { class: 'row' }, act.subscribeButton(artist), playButtons(all.map((t) => t.id), `songs-popular-${id}`), h('a', { class: 'btn', href: artist.url, target: '_blank', rel: 'noopener' }, icon('external'), 'YouTube channel')))),
      h('nav', { class: 'tabbar', 'aria-label': `${artist.name} sections` }, [['home', 'Home'], ['videos', 'Uploads'], ['features', 'Features'], ['albums', 'Albums'], ['songs', 'All songs']].map(([t, label]) => h('a', { href: t === 'home' ? `/channel/${id}` : url(t, 'newest'), 'aria-current': t === tab ? 'page' : null }, label))),
      body),
  };
}

/* ---------- lists: albums, playlists, liked, watch later ---------- */
export function resolveList(id) {
  if (!id) return null;
  const [kind, ...rest] = id.split('-');
  const arg = rest.join('-');
  if (kind === 'album' && albumById.has(arg)) { const a = albumById.get(arg); return { title: a.title, href: `/album/${arg}`, ids: a.tracks }; }
  if (kind === 'pl') { const p = me.playlists.find((x) => x.id === arg); return p && { title: p.title, href: `/playlist/${arg}`, ids: p.items }; }
  if (id === 'later') return { title: 'Watch later', href: '/watch-later', ids: me.watchLater };
  if (id === 'liked') return { title: 'Liked songs', href: '/liked', ids: liked() };
  if (kind === 'mix') { try { const m = JSON.parse(sessionStorage.getItem(id)); return m && { ...m, ids: m.ids.filter((x) => byId.has(x)) }; } catch { return null; } }
  if (['songs', 'videos', 'features'].includes(kind)) {
    const [sort, artist] = rest;
    if (!artistById.has(artist) || !SORTS[sort]) return null;
    const ids = db.tracks.filter((t) => t.artists.includes(artist) && (kind === 'songs' || (kind === 'videos' ? t.source === 'channel' : isFeature(t)))).sort(SORTS[sort]).map((t) => t.id);
    return { title: `${artistById.get(artist).name}: ${{ songs: 'all songs', videos: 'uploads', features: 'features' }[kind]}`, href: `/channel/${artist}?tab=${kind}`, ids };
  }
  return null;
}
const liked = () => [...me.reactions].filter(([id, v]) => v === 1 && byId.has(id)).map(([id]) => id);

let navigate = () => {};
export const setNavigate = (fn) => { navigate = fn; };
function playButtons(ids, list) {
  if (!ids.length) return null;
  const src = resolveList(list);
  const order = src?.ids.length ? src.ids : ids;
  const play = store.onYouTube() ? { href: queueUrl(order) } : { href: watchUrl(order[0], list) };
  return [h('a', { class: 'btn primary', ...play }, icon('play', true), 'Play all'),
    shuffleButton('btn', ids, src?.title || 'Mix', src?.href || '/', 'Shuffle')];
}
function shuffleButton(className, ids, title, href, label) {
  if (!store.onYouTube()) return h('button', { type: 'button', class: className, onclick: () => playShuffled(ids, title, href) }, icon('shuffle'), label);
  const a = h('a', { class: className, onclick: () => setTimeout(deal, 500) }, icon('shuffle'), label);
  const deal = () => { a.href = queueUrl(store.shuffled(ids)); }; // a new order for the next tap
  deal();
  return a;
}
function playShuffled(ids, title, href) {
  const mix = `mix-${Date.now().toString(36)}`;
  const order = store.shuffled(ids);
  try { sessionStorage.setItem(mix, JSON.stringify({ title: `${title} (shuffled)`, href, ids: order })); } catch { /* storage blocked */ }
  navigate(watchUrl(order[0], mix));
}
function listPage({ title, sub, cover, ids, list, tools, onRemove, blank }) {
  const tracks = ids.map((id) => byId.get(id)).filter(Boolean);
  const total = tracks.reduce((s, t) => s + t.duration, 0);
  return h('div', { class: 'list-page' },
    h('aside', {}, (cover || tracks[0]) && h('img', { class: cover ? 'list-cover square' : 'list-cover', src: cover || thumb(tracks[0].id), alt: '' }),
      h('h1', {}, title), h('p', { class: 'muted' }, sub, sub && ' • ', `${plural(tracks.length, 'song')}${total ? ` • ${duration(total)}` : ''}`),
      h('div', { class: 'row' }, playButtons(ids, list), tools)),
    h('div', { class: 'rows' }, tracks.length ? tracks.map((t, index) => row(t, { list, index, extra: onRemove && [{ icon: 'trash', label: `Remove from ${title}`, run: () => onRemove(t.id) }] })) : blank));
}
export function album(id) {
  const a = albumById.get(id);
  if (!a) return notFound();
  const artist = artistById.get(a.artist);
  return { title: `${a.title} - ${artist.name}`, node: listPage({ title: a.title, cover: a.cover, sub: [h('a', { href: `/channel/${a.artist}` }, artist.name), ` • ${a.type} • ${a.year}`], ids: a.tracks, list: `album-${id}` }) };
}
export function playlist(id) {
  const p = me.playlists.find((x) => x.id === id);
  if (!p) return notFound();
  return {
    live: true,
    title: p.title,
    node: listPage({
      title: p.title, sub: 'Playlist', ids: p.items, list: `pl-${id}`,
      onRemove: (t) => store.setInPlaylist(id, t, false),
      tools: [iconButton('edit', 'Rename playlist', () => nameDialog('Rename playlist', p.title, 'Save', (title) => store.renamePlaylist(id, title))),
        iconButton('trash', 'Delete playlist', () => confirmDialog('Delete playlist?', `“${p.title}” will be deleted. This can't be undone.`, 'Delete', () => { navigate('/library'); store.deletePlaylist(id); toast('Playlist deleted.'); }))],
      blank: empty('playlist', 'This playlist is empty', 'Open the menu on any song and choose “Save to playlist”.', link('/', 'Find songs')),
    }),
  };
}
function nameDialog(title, value, label, run) {
  dialog(title, (close) => {
    const input = h('input', { value, required: true, maxlength: '80', 'aria-label': 'Playlist name', placeholder: 'Playlist name' });
    return h('form', { onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; run(input.value.trim()); close(); } }, input, h('button', { class: 'btn primary', type: 'submit' }, label));
  });
}
export function watchLaterPage() {
  return { live: true, title: 'Watch later', node: listPage({ title: 'Watch later', ids: me.watchLater, list: 'later', onRemove: (id) => store.watchLater(id, false), blank: empty('clock', 'Nothing saved yet', 'Open the menu on any song and choose “Save to Watch later”.', link('/', 'Find songs')) }) };
}
export function likedPage() {
  return { live: true, title: 'Liked songs', node: listPage({ title: 'Liked songs', ids: liked(), list: 'liked', onRemove: (id) => store.react(id, 0), blank: empty('like', 'No liked songs yet', 'Songs you like show up here.', link('/', 'Find songs')) }) };
}

export function history() {
  const groups = new Map();
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 864e5).toDateString();
  me.history.forEach((x) => {
    const d = new Date(x.at).toDateString();
    const label = d === today ? 'Today' : d === yesterday ? 'Yesterday' : new Date(x.at).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    groups.set(label, [...(groups.get(label) || []), byId.get(x.id)]);
  });
  return {
    live: true,
    title: 'History',
    node: h('div', { class: 'narrow' }, h('div', { class: 'toolbar' }, h('h1', {}, 'Watch history'), me.history.length > 0 && h('button', { type: 'button', class: 'btn', onclick: () => confirmDialog('Clear watch history?', 'Every song will be removed from your history, along with your place in it.', 'Clear history', () => store.forgetWatch()) }, icon('trash'), 'Clear history')),
      me.history.length ? [...groups].map(([label, list]) => h('section', {}, h('h2', {}, label), list.map((t) => row(t, { big: true, extra: [{ icon: 'trash', label: 'Remove from history', run: () => store.forgetWatch(t.id) }] }))))
        : empty('history', 'No history yet', 'Songs you play show up here.', link('/', 'Find something to play'))),
  };
}

export function subscriptions() {
  const on = db.artists.filter((a) => me.subscriptions.has(a.id));
  const list = db.tracks.filter((t) => t.artists.some((a) => me.subscriptions.has(a))).sort(newest);
  return {
    live: true,
    title: 'Subscriptions',
    node: [h('h1', {}, 'Subscriptions'), on.length ? grid(list) : h('div', {}, h('p', { class: 'muted' }, 'Subscribe to an artist and their newest songs show up here.'), db.artists.map((a) => h('div', { class: 'artist-hit' }, h('a', { href: `/channel/${a.id}` }, h('img', { src: a.avatar, alt: '', width: 96, height: 96 })), h('div', {}, h('h2', {}, h('a', { href: `/channel/${a.id}` }, a.name)), h('p', { class: 'muted' }, a.handle)), act.subscribeButton(a))))],
  };
}

export function library() {
  const shelf = (title, href, ids, list) => h('section', {}, h('div', { class: 'shelf-head' }, h('h2', {}, title), h('a', { class: 'link', href }, 'View all')),
    ids.length ? h('div', { class: 'grid one-line' }, ids.slice(0, 5).map((id) => card(byId.get(id), list))) : h('p', { class: 'muted' }, 'Nothing here yet.'));
  return {
    live: true,
    title: 'You',
    node: h('div', { class: 'library' }, h('h1', {}, 'You'),
      h('p', { class: 'muted' }, 'Your likes, playlists and history are saved in this browser.'),
      shelf('History', '/history', me.history.map((x) => x.id)),
      h('section', {}, h('div', { class: 'shelf-head' }, h('h2', {}, 'Playlists'), h('button', { type: 'button', class: 'btn', onclick: () => nameDialog('New playlist', '', 'Create', (t) => navigate(`/playlist/${store.createPlaylist(t)}`)) }, icon('plus'), 'New playlist')),
        me.playlists.length ? h('div', { class: 'shelf' }, me.playlists.map((p) => h('article', { class: 'album-card' }, h('a', { class: 'cover wide', href: `/playlist/${p.id}`, tabindex: '-1', 'aria-hidden': 'true' }, p.items[0] ? h('img', { src: thumb(p.items[0]), alt: '' }) : icon('playlist'), h('span', { class: 'count' }, icon('playlist'), p.items.length)), h('h3', {}, h('a', { href: `/playlist/${p.id}` }, p.title))))) : h('p', { class: 'muted' }, 'You have no playlists yet.')),
      shelf('Watch later', '/watch-later', me.watchLater, 'later'), shelf('Liked songs', '/liked', liked(), 'liked')),
  };
}

export function notFound() {
  return { title: 'Not found', node: empty('search', 'This page isn’t available', 'The link may be wrong, or the page was deleted.', link('/', 'Go home')) };
}

/* ---------- watch ---------- */
export function watch(params, go, playNext) {
  const t = byId.get(params.get('v'));
  if (!t) return notFound();
  const listId = params.get('list');
  const list = resolveList(listId);
  const inList = list?.ids.includes(t.id) ? list : null;
  const away = store.onYouTube();
  const slot = h('div', { class: 'slot' }, away && h('a', { class: 'poster', ...playLink(t), 'aria-label': `Play ${t.song} on YouTube` }, h('img', { src: thumb(t.id), alt: '' }), h('span', {}, icon('play', true))));
  const actions = h('div', { class: 'actions' });
  const owner = h('div', { class: 'owners' });
  const drawActions = () => {
    const mine = me.reactions.get(t.id);
    const likes = t.likes + (mine === 1 ? 1 : 0);
    const press = (value) => store.react(t.id, mine === value ? 0 : value);
    actions.replaceChildren(...[
      h('div', { class: 'split' }, h('button', { type: 'button', class: 'btn', 'aria-pressed': String(mine === 1), 'aria-label': `Like, ${likes} likes`, onclick: () => press(1) }, icon('like', mine === 1), number(likes)),
        h('button', { type: 'button', class: 'btn', 'aria-pressed': String(mine === -1), 'aria-label': 'Dislike', onclick: () => press(-1) }, icon('dislike', mine === -1))),
      h('button', { type: 'button', class: 'btn', onclick: () => act.shareDialog(t.id) }, icon('share'), 'Share'),
      h('button', { type: 'button', class: 'btn', onclick: () => act.saveDialog(t.id) }, icon('save'), 'Save'),
      !away && iconButton('theater', 'Theater mode (T)', () => document.dispatchEvent(new CustomEvent('theater')), { class: 'icon-btn round desktop' })].filter(Boolean));
    owner.replaceChildren(...t.artists.map((id) => {
      const a = artistById.get(id);
      return h('div', { class: 'owner' }, h('a', { href: `/channel/${id}`, tabindex: '-1', 'aria-hidden': 'true' }, h('img', { src: a.avatar, alt: '', width: 40, height: 40 })),
        h('div', {}, h('a', { class: 'owner-name', href: `/channel/${id}` }, a.name), h('p', { class: 'muted small' }, t.source === 'feature' ? `Uploaded by ${t.channel}` : t.source === 'release' ? 'Official release' : a.handle)), act.subscribeButton(a));
    }));
  };
  drawActions();

  const alb = albumOf.get(t.id);
  const versions = db.tracks.filter((x) => x.id !== t.id && x.key === t.key && x.artists.some((a) => t.artists.includes(a)));
  const fact = (label, value) => value && [h('dt', {}, label), h('dd', {}, value)];
  const info = h('div', { class: 'info' },
    h('p', { class: 'info-top' }, `${t.views.toLocaleString('en-US')} views`, t.date && ` • ${longDate(t.date)}`),
    h('dl', {},
      fact('With', t.feat.length > 0 && t.feat.join(', ')),
      fact('Album', alb && h('a', { href: `/album/${alb.id}` }, alb.title)),
      fact('Also here', versions.length > 0 && versions.map((v, i) => [i > 0 && ', ', h('a', playLink(v), { video: 'music video', audio: 'audio', live: 'live version', visualizer: 'visualizer', mixtape: 'mixtape' }[v.kind])])),
      fact('Source', h('a', { href: `https://www.youtube.com/watch?v=${t.id}`, target: '_blank', rel: 'noopener' }, `${t.channel} on YouTube`))),
    h('p', { class: 'muted small' }, `View counts are from YouTube as of ${longDate(db.asOf)}.`));

  const upNext = h('div', { class: 'up-next' });
  const auto = store.local('autoplay', true);
  const next = inList ? null : store.related(t);
  if (inList) {
    const at = inList.ids.indexOf(t.id);
    const rows = h('div', { class: 'queue-rows' }, inList.ids.map((id, index) => row(byId.get(id), { list: listId, index })));
    upNext.append(h('section', { class: 'queue' }, h('header', {}, h('h2', {}, h('a', { href: inList.href }, inList.title)), h('p', { class: 'muted small' }, `${at + 1} of ${inList.ids.length}`)), rows));
    requestAnimationFrame(() => { rows.scrollTop = Math.max(0, (rows.children[at]?.offsetTop || 0) - rows.offsetTop - 60); });
  }
  upNext.append(h('div', { class: 'shelf-head' }, h('h2', {}, inList ? 'More like this' : 'Up next'),
    !away && h('label', { class: 'switch' }, 'Autoplay', h('input', { type: 'checkbox', role: 'switch', checked: auto, onchange: (e) => store.setLocal('autoplay', e.target.checked) }), h('i'))),
  ...(next || store.related(t, 15)).slice(0, 20).map((x) => row(x)));

  return {
    title: t.title,
    slot: away ? null : slot,
    track: t,
    refresh: drawActions,
    next: () => {
      if (act.queue.length) return playNext(watchUrl(act.queue.shift()));
      if (inList) {
        const id = inList.ids[inList.ids.indexOf(t.id) + 1];
        return id ? playNext(watchUrl(id, listId)) : null;
      }
      return next[0] ? playNext(watchUrl(next[0].id)) : null;
    },
    node: h('div', { class: 'watch' }, slot,
      h('div', { class: 'primary-col' }, h('h1', { class: 'watch-title' }, t.title), h('div', { class: 'watch-bar' }, owner, actions), info),
      upNext),
  };
}
