/* Small DOM helpers. Text always goes in as text nodes, never as HTML.
   Links to pages of the app are written as /watch?v=... and live after the # in
   the address, so the site works on any static host and in any folder. */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'href' && value.startsWith('/')) el.setAttribute('href', `#${value}`);
    else if (key in el && typeof value !== 'string') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}

const PATHS = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  trending: 'M4 17l6-6 4 4 6-8M15 7h5v5',
  subs: 'M5 8h14v11H5zM7 5h10M10.500 11v5l4-2.500z',
  history: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4M12 8v4.500l3 1.500',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.500l3 1.500',
  like: 'M7 11v9H4v-9zM7 11l4-7c1.500 0 2.500 1 2.500 2.500V10H19a1.500 1.500 0 0 1 1.500 1.800l-1.300 6.700a2 2 0 0 1-2 1.500H7',
  dislike: 'M17 13V4h3v9zM17 13l-4 7c-1.500 0-2.500-1-2.500-2.500V14H5a1.500 1.500 0 0 1-1.500-1.800l1.300-6.700a2 2 0 0 1 2-1.500H17',
  playlist: 'M4 6h12M4 11h12M4 16h7M15 14v6l5-3z',
  album: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  you: 'M12 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM5 20c.5-3.500 3.300-5 7-5s6.500 1.500 7 5',
  share: 'M14 5l6 6-6 6v-4c-5 0-8 1.500-10 5 .5-5.500 4-9 10-9z',
  save: 'M4 7h10M4 12h10M4 17h6M17 11v8M13 15h8',
  more: 'M12 6v.01M12 12v.01M12 18v.01',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  play: 'M8 5v14l11-7z',
  shuffle: 'M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 5l2 2-2 2M18 15l2 2-2 2',
  next: 'M6 5v14l9-7zM18 5v14',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  edit: 'M5 19h3l10-10-3-3L5 16z',
  plus: 'M12 5v14M5 12h14',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400',
  moon: 'M19 14.500A7.500 7.500 0 0 1 9.500 5 7.500 7.500 0 1 0 19 14.500z',
  external: 'M9 6H5v13h13v-4M13 5h6v6M19 5l-9 9',
  theater: 'M3 7h18v10H3z',
  expand: 'M5 10V5h5M19 14v5h-5M5 5l6 6M19 19l-6-6',
  keyboard: 'M3 7h18v10H3zM7 11v.01M11 11v.01M15 11v.01M8 14h8',
  back: 'M19 12H5M11 6l-6 6 6 6',
};
const SVG = 'http://www.w3.org/2000/svg';
export function icon(name, filled) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', filled ? 'icon filled' : 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

export function iconButton(name, label, onclick, props = {}) {
  return h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, title: label, onclick, ...props }, icon(name));
}

/* ---------- formatting ---------- */
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
export const number = (n) => compact.format(n);
export const plural = (n, word) => `${number(n)} ${word}${n === 1 ? '' : 's'}`;
export function duration(sec) {
  const s = Math.floor(sec % 60);
  const m = Math.floor(sec / 60) % 60;
  const hr = Math.floor(sec / 3600);
  return `${hr ? `${hr}:${String(m).padStart(2, '0')}` : m}:${String(s).padStart(2, '0')}`;
}
export function ago(when) {
  const secs = Math.max(0, (Date.now() - when) / 1000);
  for (const [size, word] of [[31557600, 'year'], [2629800, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']]) {
    const n = Math.floor(secs / size);
    if (n >= 1) return `${n} ${word}${n === 1 ? '' : 's'} ago`;
  }
  return 'just now';
}
export const day = (iso) => Date.parse(`${iso}T12:00:00`);
export const longDate = (iso) => new Date(day(iso)).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

/* ---------- toasts, dialogs, menus ---------- */
export function toast(message, action) {
  const el = h('div', { class: 'toast' }, message,
    action && h('button', { type: 'button', onclick: () => { action.run(); el.remove(); } }, action.label));
  document.getElementById('toasts').append(el);
  setTimeout(() => el.remove(), 4000);
}

export function dialog(title, build) {
  const el = h('dialog', { class: 'dialog', 'aria-label': title });
  const close = () => el.close();
  el.append(h('header', {}, h('h2', {}, title), iconButton('close', 'Close', close)), h('div', { class: 'dialog-body' }, build(close)));
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  el.addEventListener('close', () => el.remove());
  document.body.append(el);
  el.showModal();
  return el;
}

export function confirmDialog(title, body, label, run) {
  dialog(title, (close) => [
    h('p', {}, body),
    h('div', { class: 'row end' },
      h('button', { type: 'button', class: 'btn', onclick: close }, 'Cancel'),
      h('button', { type: 'button', class: 'btn danger', onclick: () => { close(); run(); } }, label)),
  ]);
}

let openMenu = null;
export function closeMenu(refocus) {
  if (!openMenu) return;
  const { el, anchor } = openMenu;
  openMenu = null;
  el.remove();
  anchor.setAttribute('aria-expanded', 'false');
  if (refocus) anchor.focus();
}
export function menu(anchor, items) {
  const again = openMenu?.anchor === anchor;
  closeMenu();
  if (again) return;
  const el = h('div', { class: 'menu', role: 'menu' }, items.filter(Boolean).map((it) => h('button', {
    type: 'button', role: 'menuitem', onclick: () => { closeMenu(true); it.run(); },
  }, icon(it.icon), it.label)));
  document.body.append(el);
  const a = anchor.getBoundingClientRect();
  el.style.left = `${Math.max(8, Math.min(a.right - el.offsetWidth, innerWidth - el.offsetWidth - 8))}px`;
  el.style.top = `${a.bottom + el.offsetHeight + 8 > innerHeight ? Math.max(8, a.top - el.offsetHeight - 4) : a.bottom + 4}px`;
  anchor.setAttribute('aria-expanded', 'true');
  openMenu = { el, anchor };
  el.firstElementChild.focus();
  el.addEventListener('keydown', (e) => {
    const list = [...el.children];
    const i = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') list[(i + 1) % list.length].focus();
    else if (e.key === 'ArrowUp') list[(i - 1 + list.length) % list.length].focus();
    else if (e.key === 'Escape' || e.key === 'Tab') closeMenu(true);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
}
document.addEventListener('pointerdown', (e) => {
  if (openMenu && !openMenu.el.contains(e.target) && !openMenu.anchor.contains(e.target)) closeMenu();
});
addEventListener('scroll', () => closeMenu(), { passive: true });
