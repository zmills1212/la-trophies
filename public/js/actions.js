/* Things a person does from more than one page: save, share, subscribe. */
import { h, icon, dialog, menu, toast } from './ui.js';
import * as store from './store.js';
import { controls, now } from './player.js';

export const queue = []; // "Play next" picks, first in line

export function toggleWatchLater(id) {
  const on = !store.me.watchLater.includes(id);
  store.watchLater(id, on);
  toast(on ? 'Saved to Watch later.' : 'Removed from Watch later.');
}

export function saveDialog(id) {
  dialog('Save to playlist', (close) => {
    const row = (label, checked, set) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked, onchange: (e) => set(e.target.checked) }), label);
    const input = h('input', { name: 'title', required: true, maxlength: '80', placeholder: 'New playlist name', 'aria-label': 'New playlist name' });
    return [
      h('div', { class: 'checks' },
        row('Watch later', store.me.watchLater.includes(id), (on) => store.watchLater(id, on)),
        store.me.playlists.map((p) => row(p.title, p.items.includes(id), (on) => store.setInPlaylist(p.id, id, on)))),
      h('form', {
        class: 'row',
        onsubmit: (e) => {
          e.preventDefault();
          const title = input.value.trim();
          if (!title) return;
          store.createPlaylist(title, [id]);
          close();
          toast(`Saved to ${title}.`);
        },
      }, input, h('button', { class: 'btn', type: 'submit' }, 'Create')),
    ];
  });
}

export function shareDialog(id) {
  const at = now.id === id ? controls.time() : 0;
  dialog('Share', () => {
    const field = h('input', { readOnly: true, 'aria-label': 'Link', onfocus: (e) => e.target.select() });
    const stamp = h('input', { type: 'checkbox', onchange: () => update() });
    const update = () => { field.value = `https://www.youtube.com/watch?v=${id}${stamp.checked ? `&t=${at}s` : ''}`; };
    update();
    return [
      h('p', { class: 'muted' }, 'This is the YouTube link, so it works for anyone you send it to.'),
      h('div', { class: 'row' }, field, h('button', {
        type: 'button',
        class: 'btn primary',
        onclick: async () => {
          try { await navigator.clipboard.writeText(field.value); toast('Link copied.'); } catch { field.focus(); toast('Press ⌘C or Ctrl+C to copy the selected link.'); }
        },
      }, 'Copy')),
      at > 0 && h('label', { class: 'check' }, stamp, `Start at ${Math.floor(at / 60)}:${String(at % 60).padStart(2, '0')}`),
    ];
  });
}

export function trackMenu(anchor, id, extra = []) {
  menu(anchor, [
    !store.onYouTube() && { icon: 'next', label: 'Play next', run: () => { queue.push(id); toast('Added. It plays after the current song.'); } },
    { icon: 'clock', label: store.me.watchLater.includes(id) ? 'Remove from Watch later' : 'Save to Watch later', run: () => toggleWatchLater(id) },
    { icon: 'save', label: 'Save to playlist', run: () => saveDialog(id) },
    { icon: 'share', label: 'Share', run: () => shareDialog(id) },
    ...extra,
  ]);
}

export function subscribeButton(artist) {
  const on = store.me.subscriptions.has(artist.id);
  return h('button', {
    type: 'button',
    class: on ? 'btn subscribed' : 'btn invert',
    'aria-pressed': String(on),
    'aria-label': on ? `Unsubscribe from ${artist.name}` : `Subscribe to ${artist.name}`,
    onclick: () => {
      const next = !store.me.subscriptions.has(artist.id);
      store.subscribe(artist.id, next);
      toast(next ? `Subscribed to ${artist.name}.` : `Unsubscribed from ${artist.name}.`);
    },
  }, on && icon('check'), on ? 'Subscribed' : 'Subscribe');
}

export function shortcutsDialog() {
  dialog('Keyboard shortcuts', () => h('dl', { class: 'keys' }, [
    ['Space or K', 'Play or pause'], ['J / L', 'Back or forward 10 seconds'], ['← / →', 'Back or forward 5 seconds'],
    ['↑ / ↓', 'Volume'], ['0 to 9', 'Jump to a point in the song'], ['M', 'Mute'], ['F', 'Full screen'], ['T', 'Theater mode'],
    ['Shift + N', 'Next song'], ['/', 'Search'], ['?', 'Show this list'],
  ].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])));
}
