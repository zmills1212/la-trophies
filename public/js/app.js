import { h, icon, iconButton, menu, closeMenu } from './ui.js';
import * as store from './store.js';
import { db, me } from './store.js';
import * as views from './views.js';
import * as player from './player.js';
import * as act from './actions.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
let page = {};

/* ---------- routing ---------- */
const scrolls = new Map(); // history entry -> { y, items } so long lists come back as they were
let entry = window.history.state?.entry || 0;
window.history.scrollRestoration = 'manual';

const here = () => (location.hash.startsWith('#/') ? location.hash.slice(1) : '/');
const herePath = () => here().split('?')[0];
const hereParams = () => new URLSearchParams(here().split('?')[1]);

function resolve() {
  const params = hereParams();
  const [, name = '', arg = ''] = herePath().split('/');
  switch (name) {
    case '': return views.home(params, go);
    case 'trending': return views.trending();
    case 'results': return views.results(params, go);
    case 'watch': return views.watch(params, go, go);
    case 'channel': return views.channel(arg, params, go);
    case 'album': return views.album(arg);
    case 'playlist': return views.playlist(arg);
    case 'subscriptions': return views.subscriptions();
    case 'history': return views.history();
    case 'watch-later': return views.watchLaterPage();
    case 'liked': return views.likedPage();
    case 'library': return views.library();
    default: return views.notFound();
  }
}

const place = () => ({ y: scrollY, items: document.querySelectorAll('.lazy > *').length });
function render({ from, focus = false } = {}) {
  closeMenu();
  views.startWith(from?.items || 0);
  page = resolve();
  document.body.classList.toggle('on-watch', !!page.track);
  document.body.classList.remove('drawer');
  $('view').replaceChildren(...[page.node].flat(Infinity).filter(Boolean));
  document.title = page.title ? `${page.title} - LA Trophies` : 'LA Trophies';
  drawSide();
  drawTop.query(page.query);
  player.dock(page.slot || null);
  if (page.slot) {
    const t = parseInt(hereParams().get('t'), 10);
    player.play(page.track.id, t > 0 ? t : undefined);
    miniFor(page.track);
  }
  scrollTo(0, from?.y || 0);
  if (focus) $('view').focus({ preventScroll: true });
}

function go(url) {
  scrolls.set(entry, place());
  entry += 1;
  window.history.pushState({ entry }, '', `#${url}`);
  render({ focus: true });
}
views.setNavigate(go);
addEventListener('popstate', (e) => {
  scrolls.set(entry, place());
  entry = e.state?.entry || 0;
  render({ from: scrolls.get(entry) });
});
document.addEventListener('click', (e) => {
  const href = e.target.closest('a[href^="#"]')?.getAttribute('href');
  if (!href || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (href.startsWith('#/')) go(href.slice(1));
  else $(href.slice(1))?.focus(); // the skip link
});

/* ---------- top bar ---------- */
function drawTop() {
  let picked = -1;
  let options = [];
  const box = h('ul', { class: 'suggest', role: 'listbox', id: 'suggest', hidden: true });
  const input = h('input', {
    type: 'search', name: 'q', placeholder: 'Search', 'aria-label': 'Search', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search',
    role: 'combobox', 'aria-controls': 'suggest', 'aria-expanded': 'false', 'aria-autocomplete': 'list',
    oninput: () => list(), onfocus: () => list(), onblur: () => setTimeout(hide, 120),
    onkeydown: (e) => {
      if (e.key === 'Escape') { hide(); input.blur(); $('top').classList.remove('searching'); return; }
      if (!['ArrowDown', 'ArrowUp'].includes(e.key) || !options.length) return;
      e.preventDefault();
      picked = (picked + (e.key === 'ArrowDown' ? 1 : options.length + (picked < 0 ? 0 : -1))) % options.length;
      [...box.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === picked)));
      input.value = options[picked];
      input.setAttribute('aria-activedescendant', `s${picked}`);
    },
  });
  const hide = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); };
  const recent = () => store.local('searches', []);
  const list = () => {
    const q = input.value.trim();
    options = q ? store.suggest(q) : recent().slice(0, 8);
    picked = -1;
    input.removeAttribute('aria-activedescendant');
    box.replaceChildren(...options.map((text, i) => h('li', { role: 'option', id: `s${i}`, 'aria-selected': 'false', onpointerdown: (e) => { e.preventDefault(); input.value = text; submit(); } }, icon(q ? 'search' : 'history'), text)));
    box.hidden = !options.length || document.activeElement !== input;
    input.setAttribute('aria-expanded', String(!box.hidden));
  };
  const submit = () => {
    const q = input.value.trim();
    if (!q) return;
    store.setLocal('searches', [q, ...recent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 12));
    hide();
    input.blur();
    $('top').classList.remove('searching');
    go(`/results?search_query=${encodeURIComponent(q)}`);
  };
  drawTop.query = (q) => { if (document.activeElement !== input) input.value = q ?? ''; };
  drawTop.focus = () => { $('top').classList.add('searching'); input.focus(); input.select(); };

  const settings = iconButton('more', 'Settings', (e) => menu(e.currentTarget, [
    { icon: root.dataset.theme === 'dark' ? 'sun' : 'moon', label: root.dataset.theme === 'dark' ? 'Light theme' : 'Dark theme', run: toggleTheme },
    { icon: store.onYouTube() ? 'play' : 'external', label: store.onYouTube() ? 'Play songs on this page' : 'Play songs on YouTube', run: togglePlace },
    { icon: 'keyboard', label: 'Keyboard shortcuts', run: act.shortcutsDialog },
  ]), { 'aria-haspopup': 'menu', 'aria-expanded': 'false' });

  $('top').replaceChildren(
    h('div', { class: 'top-left' }, iconButton('menu', 'Menu', toggleSide, { class: 'icon-btn desktop' }),
      h('a', { class: 'logo', href: '/', 'aria-label': 'LA Trophies home' }, h('img', { src: 'icon.svg', alt: '', width: 30, height: 30 }), h('span', {}, h('b', {}, 'LA'), ' Trophies'))),
    h('form', { class: 'search', role: 'search', onsubmit: (e) => { e.preventDefault(); submit(); } },
      iconButton('back', 'Close search', () => $('top').classList.remove('searching'), { class: 'icon-btn search-back' }), h('div', { class: 'search-field' }, input, box), h('button', { type: 'submit', 'aria-label': 'Search' }, icon('search'))),
    h('div', { class: 'top-right' }, iconButton('search', 'Search', () => drawTop.focus(), { class: 'icon-btn search-open' }), settings));
}
function togglePlace() {
  store.setLocal('play-on-youtube', !store.onYouTube());
  player.stop();
  miniTrack = null;
  render({ from: place() });
}
function toggleTheme() {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* storage blocked */ }
  paintChrome();
}
const paintChrome = () => { document.querySelector('meta[name=theme-color]').content = root.dataset.theme === 'dark' ? '#0f0f0f' : '#ffffff'; };

/* ---------- side bar ---------- */
const at = (path) => herePath() === path;
const navLink = (href, name, label) => h('a', { href, 'aria-current': at(href) ? 'page' : null }, icon(name, at(href) && name === 'home'), h('span', {}, label));
function drawSide() {
  $('side').replaceChildren(
    h('div', { class: 'group' }, navLink('/', 'home', 'Home'), navLink('/trending', 'trending', 'Trending'), navLink('/subscriptions', 'subs', 'Subscriptions'), h('span', { class: 'only-mini' }, navLink('/library', 'you', 'You'))),
    h('div', { class: 'group wide' }, h('a', { class: 'heading', href: '/library' }, 'You'), navLink('/history', 'history', 'History'), navLink('/watch-later', 'clock', 'Watch later'), navLink('/liked', 'like', 'Liked songs'), me.playlists.map((p) => navLink(`/playlist/${p.id}`, 'playlist', p.title))),
    h('div', { class: 'group wide' }, h('p', { class: 'heading' }, 'Artists'), db.artists.map((a) => h('a', { href: `/channel/${a.id}`, 'aria-current': at(`/channel/${a.id}`) ? 'page' : null }, h('img', { src: a.avatar, alt: '', width: 24, height: 24 }), h('span', {}, a.name)))),
    h('div', { class: 'group wide' }, h('p', { class: 'heading' }, 'Latest albums'), [...db.albums].sort((a, b) => b.year - a.year).slice(0, 5).map((a) => navLink(`/album/${a.id}`, 'album', a.title))),
    h('p', { class: 'fine wide' }, 'A fan-made player. All songs stream from YouTube and belong to their owners.'));
  $('tabs').replaceChildren(navLink('/', 'home', 'Home'), navLink('/trending', 'trending', 'Trending'), navLink('/subscriptions', 'subs', 'Subscriptions'), navLink('/library', 'you', 'You'));
}
function toggleSide() {
  if (page.slot || innerWidth < 1200) document.body.classList.toggle('drawer');
  else { const mini = document.body.classList.toggle('side-mini'); store.setLocal('side-mini', mini); }
}
$('scrim').addEventListener('click', () => document.body.classList.remove('drawer'));

/* ---------- mini player ---------- */
let miniTrack = null;
let miniUrl = '/';
function miniFor(track) {
  miniTrack = track;
  miniUrl = here();
  drawMini();
}
function drawMini() {
  if (!miniTrack) return;
  $('mini-bar').replaceChildren(h('a', { href: miniUrl }, h('b', {}, miniTrack.song), h('span', { class: 'muted small' }, miniTrack.artists.map((a) => store.artistById.get(a).name).join(' & '))),
    iconButton('expand', 'Open player', () => go(miniUrl)),
    iconButton('close', 'Close player', () => { player.stop(); miniTrack = null; }));
}

/* ---------- autoplay ---------- */
player.on('ended', () => {
  if (!store.local('autoplay', true) && !act.queue.length) return;
  advance();
});
let skipped = 0; // in a row, so a lost connection can't race through the whole list
player.on('state', () => { if (player.now.playing) skipped = 0; });
player.on('failed', () => {
  const { id } = player.now;
  if (skipped >= 5 || (!store.local('autoplay', true) && !act.queue.length)) return;
  setTimeout(() => { if (player.now.id === id && !player.now.playing) { skipped += 1; advance(); } }, 3000);
});
function advance() {
  if (page.slot) { page.next(); return; }
  // Playing in the mini player: load the next song without leaving this page.
  const params = new URLSearchParams(miniUrl.split('?')[1]);
  const w = views.watch(params, go, (url) => {
    const next = store.byId.get(new URLSearchParams(url.split('?')[1]).get('v'));
    miniTrack = next;
    miniUrl = url;
    drawMini();
    player.play(next.id, 0);
  });
  w.next?.();
}

/* ---------- keyboard ---------- */
function theater() { store.setLocal('theater', document.body.classList.toggle('theater')); dispatchEvent(new Event('resize')); }
document.addEventListener('theater', theater);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.body.classList.remove('drawer');
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest('input, textarea, select, [role=menu]')) return;
  if (e.key === '/') { e.preventDefault(); drawTop.focus(); return; }
  if (e.key === '?') { act.shortcutsDialog(); return; }
  if (!player.now.id) return;
  const c = player.controls;
  const onControl = e.target.closest('button, a');
  const keys = {
    k: c.toggle, ' ': onControl ? null : c.toggle, j: () => c.seek(-10), l: () => c.seek(10), m: c.mute, f: c.fullscreen, N: advance,
    ArrowLeft: () => c.seek(-5), ArrowRight: () => c.seek(5),
    ArrowUp: page.slot ? () => c.volume(5) : null, ArrowDown: page.slot ? () => c.volume(-5) : null,
    t: page.slot ? theater : null,
  };
  const run = /^\d$/.test(e.key) ? () => c.seekTo(e.key / 10) : keys[e.key] || (e.key.length === 1 && !e.shiftKey && keys[e.key.toLowerCase()]);
  if (!run) return;
  e.preventDefault();
  run();
});

/* ---------- start ---------- */
store.listeners.add(() => {
  // The watch page updates in place so the player is left alone.
  if (page.refresh) { drawSide(); page.refresh(); } else if (page.live) render({ from: place() });
  else if (page.node) drawSide();
});
async function start() {
  if (store.local('side-mini', false)) document.body.classList.add('side-mini');
  if (store.local('theater', false)) document.body.classList.add('theater');
  paintChrome();
  try {
    await store.loadCatalog();
  } catch {
    $('view').replaceChildren(h('div', { class: 'empty' }, h('h1', {}, 'The songs didn’t load'), h('p', { class: 'muted' }, 'Check your connection, then try again.'), h('button', { type: 'button', class: 'btn primary', onclick: () => location.reload() }, 'Try again')));
    return;
  }
  drawTop();
  store.loadMe();
  render();
}
start();
