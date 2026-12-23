/* Things a person does from more than one page. */
import { h, icon, dialog, menu, toast } from './ui.js';
import * as store from './store.js';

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

export function trackMenu(anchor, id, extra = []) {
  menu(anchor, [
    !store.onYouTube() && { icon: 'next', label: 'Play next', run: () => { queue.push(id); toast('Added. It plays after the current song.'); } },
    { icon: 'clock', label: store.me.watchLater.includes(id) ? 'Remove from Watch later' : 'Save to Watch later', run: () => toggleWatchLater(id) },
    { icon: 'save', label: 'Save to playlist', run: () => saveDialog(id) },
    ...extra,
  ]);
}

export function shortcutsDialog() {
  dialog('Keyboard shortcuts', () => h('dl', { class: 'keys' }, [
    ['Space or K', 'Play or pause'], ['J / L', 'Back or forward 10 seconds'], ['← / →', 'Back or forward 5 seconds'],
    ['↑ / ↓', 'Volume'], ['0 to 9', 'Jump to a point in the song'], ['M', 'Mute'], ['F', 'Full screen'], ['T', 'Theater mode'],
    ['Shift + N', 'Next song'], ['/', 'Search'], ['?', 'Show this list'],
  ].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])));
}
