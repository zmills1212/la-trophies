/* The decoder box: type a line, get plain English. Used on its own page and under each song. */
import { h, icon } from './ui.js';
import { decode, dictionary } from './decode.js';
import { TOPICS } from './slang.js';

const EXAMPLES = ['Free the homies from the can', 'It’s time to bounce out on they block, you better not choke', 'He slid on the opps then went on the run'];
let typed = ''; // kept while moving between pages

const same = (a, b) => a.toLowerCase().replace(/\W/g, '') === b.toLowerCase().replace(/\W/g, '');
function answer(text) {
  if (!text.trim()) return [];
  const { lines, cards } = decode(text);
  if (!cards.length) {
    const changed = lines.some((l) => !same(l.plain, l.parts.map((p) => p.text).join('')));
    return [changed && h('p', { class: 'plain' }, lines.map((l) => h('span', {}, l.plain))),
      h('p', { class: 'muted' }, 'No slang I know in that. It may mean just what it says, or use a word I haven’t learned yet. Try spelling it the way it sounds.')];
  }
  return [
    h('h2', { class: 'muted small' }, 'In plain English'),
    h('p', { class: 'plain' }, lines.map((l) => h('span', {}, l.plain))),
    h('dl', { class: 'meanings' }, cards.map((c) => h('div', {},
      h('dt', {}, h('mark', {}, c.says), h('b', {}, c.means)),
      h('dd', {}, c.note, c.alt && h('span', { class: 'muted' }, ` Can also mean: ${c.alt.replace(/\.$/, '')}.`))))),
  ];
}

export function decoderBox({ examples } = {}) {
  const out = h('div', { class: 'decoded', 'aria-live': 'polite' });
  let wait;
  const show = () => { typed = input.value; out.replaceChildren(...answer(typed).filter(Boolean)); };
  const input = h('textarea', { rows: '2', maxlength: '1500', placeholder: 'Type the line you heard…', 'aria-label': 'A line from a song', autocomplete: 'off', spellcheck: 'false', oninput: () => { clearTimeout(wait); wait = setTimeout(show, 200); } });
  input.value = typed;
  show();
  return h('div', { class: 'decoder' }, input,
    examples && h('div', { class: 'row tries' }, h('span', { class: 'muted' }, 'Try:'), EXAMPLES.map((x) => h('button', { type: 'button', class: 'try', onclick: () => { input.value = x; show(); } }, x))),
    out);
}

export function decoderPage() {
  const words = dictionary();
  return {
    title: 'Decoder',
    node: h('div', { class: 'narrow decode-page' },
      h('h1', {}, 'What did they just say?'),
      h('p', { class: 'muted' }, 'Type a line the way you hear it and get it in plain English.'),
      decoderBox({ examples: true }),
      h('section', {}, h('h2', {}, 'Slang list'),
        Object.entries(TOPICS).map(([id, name]) => h('details', {}, h('summary', {}, name, h('span', { class: 'muted' }, words[id].length)),
          h('dl', { class: 'meanings' }, words[id].map((w) => h('div', {}, h('dt', {}, w.says.slice(0, 5).join(', ')), h('dd', {}, w.note))))))),
      h('p', { class: 'muted small' }, 'Slang changes with who’s talking, so treat this as a guide. It explains words, not what anyone really did.')),
  };
}
export const decodeHere = () => h('details', { class: 'info decode-here' }, h('summary', {}, icon('decode'), 'Decode a line'), decoderBox());
