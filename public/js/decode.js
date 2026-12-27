/* Turns a line of lyrics into plain English. No page code in here, so it can also run from the command line. */
import { SLANG, SMALL, EVERYDAY, DANGER } from './slang.js';

const SOUNDS_LIKE = { tha: 'the', da: 'the', dat: 'that', dis: 'this', dem: 'them', em: 'them', dey: 'they', wit: 'with', im: 'i’m', 'e’z': 'e’s', duece: 'deuce', dueces: 'deuces', thru: 'through', ya: 'your', yo: 'your', op: 'opp', ops: 'opps', opts: 'opps', cuzz: 'cuz', cuh: 'cuz', homey: 'homie', homeboy: 'homie', homeboys: 'homies', homeys: 'homies', blicker: 'blicky', glizz: 'glizzy', wok: 'wock', wocc: 'wock', whats: 'what’s', wats: 'what’s', its: 'it’s', thats: 'that’s', aint: 'ain’t', dont: 'don’t', lit: 'lit' };
const KEEP_Z = new Set(['benz', 'blitz', 'jazz', 'spazz', 'spaz', 'cuz', 'quiz', 'buzz']);

/* One spelling for every way a word gets written: Sticc, stick; slidin', sliding; homiez, homies. */
export function word(raw) {
  let w = raw.toLowerCase().replace(/['`]/g, '’').replace(/^’+|’+$/g, '');
  if (/^n[i1]+[gc]+(a+h?|u+h?|er)[sz]?$/.test(w)) return /[sz]$/.test(w) ? 'ngas' : 'nga';
  w = SOUNDS_LIKE[w] || w;
  w = w.replace(/cc/g, 'ck');
  if (w.length > 4 && w.endsWith('ing')) w = w.slice(0, -1);
  if (w.length > 3 && w.endsWith('z') && !KEEP_Z.has(w)) w = `${w.slice(0, -1)}s`;
  return SOUNDS_LIKE[w] || w;
}

const options = (s) => new Set(s.split('|').map(word));
function compile(pattern, plain, entry) {
  const p = { plain, entry, steps: [], start: false, before: null, after: null, notBefore: null, notAfter: null };
  for (const bit of pattern.split(' ')) {
    const guard = bit.match(/^(!?)\((.+)\)$/);
    if (bit === '^') p.start = true;
    else if (guard) p[(guard[1] ? 'not' : '') + (p.steps.length ? (guard[1] ? 'After' : 'after') : (guard[1] ? 'Before' : 'before'))] = guard[2] === '_' ? 'any' : options(guard[2]);
    else p.steps.push({ any: /^_\??$/.test(bit), maybe: bit.endsWith('?'), words: options(bit.replace(/\?$/, '')) });
  }
  return p;
}
const forms = [
  ...SLANG.flatMap(([topic, note, says, { when, alt, means } = {}]) => {
    const entry = { topic, note, when, alt, means };
    return Object.entries(says).map(([pattern, plain]) => compile(pattern, plain, entry));
  }),
  ...Object.entries(SMALL).map(([pattern, plain]) => compile(pattern, plain, null)),
];
const everyday = EVERYDAY.map((pattern) => compile(pattern, '', null));

const fits = (guard, w) => (guard === 'any' ? !!w : guard.has(w));
/* Where the pattern ends if it starts at word i, plus the words its blanks stood for. */
function match(p, words, i) {
  if (p.start && i !== 0) return null;
  if (p.before && !(i > 0 && fits(p.before, words[i - 1].w))) return null;
  if (p.notBefore && i > 0 && fits(p.notBefore, words[i - 1].w)) return null;
  const walk = (s, at, blanks) => {
    if (s === p.steps.length) {
      const next = words[at]?.w;
      if (at === i || (p.after && !(next && fits(p.after, next))) || (p.notAfter && next && fits(p.notAfter, next))) return null;
      return { end: at, blanks };
    }
    const step = p.steps[s];
    const here = words[at];
    if (here && (step.any || step.words.has(here.w))) {
      const found = walk(s + 1, at + 1, step.any ? [...blanks, here.raw] : blanks);
      if (found) return found;
    }
    return step.maybe ? walk(s + 1, at, blanks) : null;
  };
  return walk(0, i, []);
}

function scan(words, danger) {
  const found = [];
  const plainly = words.flatMap((_, i) => everyday.flatMap((p) => { const m = match(p, words, i); return m ? [{ from: i, to: m.end }] : []; }));
  // Slang can't use a word from an everyday phrase, unless the slang is the longer phrase and holds all of it.
  const ordinary = (from, to) => plainly.some((e) => from < e.to && to > e.from && !(from <= e.from && to >= e.to && to - from > e.to - e.from));
  for (let i = 0; i < words.length;) {
    let best = null;
    for (const p of forms) {
      if (p.entry?.when === 'danger' && !danger) continue;
      const m = match(p, words, i);
      if (!m || (p.entry && ordinary(i, m.end))) continue;
      // The longest phrase wins, then the one that fits the mood, then the one with the stricter rule.
      const score = (m.end - i) * 100 + (p.entry?.when ? 10 : 0) + (p.before || p.after || p.start ? 1 : 0);
      if (!best || score > best.score) best = { ...m, start: i, score, entry: p.entry, plain: p.plain.replace(/\$(\d)/g, (_, n) => (n === '0' ? words.slice(i, m.end).map((x) => x.raw).join(' ') : m.blanks[n - 1])) };
    }
    if (best) { found.push(best); i = best.end; } else i += 1;
  }
  return found;
}

const tidy = (s) => {
  const t = s.replace(/\s+/g, ' ').replace(/\b(a|an) (?=(the|my|an?) )/gi, '').replace(/\b(a|an|the) (?=someone)/gi, '').replace(/\bsome (?=thousands)/gi, '').replace(/\b(the|my) (?=\1 )/gi, '').replace(/\ba (?=[aeiou])(?!us[eu]|uni(?!n)|eu|one\b|once\b)/gi, (m) => (m === 'A ' ? 'An ' : 'an ')).replace(/\bim\b/gi, 'I’m').replace(/\b(i)ts (?=(time|a|the|on|up|not|about|going)\b)/gi, '$1t’s ').replace(/\bi\b(?!\.)/g, 'I').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/* text -> { lines: [{ parts, plain }], cards }. A part with a card is slang; the rest is said as is. */
export function decode(text) {
  const lines = text.split(/\n+/).filter((l) => l.trim()).map((line) => {
    const words = [...line.matchAll(/[\p{L}\p{N}]+(?:['’`][\p{L}\p{N}]+)*['’`]?/gu)].map((m) => ({ raw: m[0].replace(/['’`]$/, ''), w: /\p{Ll}{2}K$/u.test(m[0]) ? 'name-k' : word(m[0]), from: m.index, to: m.index + m[0].length }));
    return { line, words, risky: scan(words, false).some((f) => DANGER.includes(f.entry?.topic)) };
  });
  const cards = [];
  const out = lines.map(({ line, words }, n) => {
    const danger = lines.slice(Math.max(0, n - 1), n + 2).some((l) => l.risky);
    const parts = [];
    let plain = '';
    let at = 0;
    for (const f of scan(words, danger)) {
      const from = words[f.start].from;
      const to = words[f.end - 1].to;
      if (from > at) parts.push({ text: line.slice(at, from) });
      plain += line.slice(at, from) + f.plain;
      const says = line.slice(from, to);
      let card = null;
      if (f.entry) {
        card = cards.find((c) => c.entry === f.entry && c.means === (f.entry.means || f.plain));
        if (!card) cards.push(card = { says, means: f.entry.means || f.plain, note: f.entry.note, alt: f.entry.alt, topic: f.entry.topic, entry: f.entry });
      }
      parts.push({ text: says, card });
      at = to;
    }
    parts.push({ text: line.slice(at) });
    return { parts: parts.filter((p) => p.text), plain: tidy(plain + line.slice(at)) };
  });
  return { lines: out, cards };
}

/* The whole dictionary, for browsing: { topic: [{ says, means, note }] } */
export function dictionary() {
  const by = {};
  for (const [topic, note, says, { alt } = {}] of SLANG) {
    const list = [...new Set(Object.keys(says).map((p) => p.split(' ').filter((b) => !/^!?\(|^\^$/.test(b)).map((b) => (b === '_' ? '…' : b.replace(/\?$/, '').split('|')[0])).join(' ')))];
    (by[topic] ||= []).push({ says: list, note, alt });
  }
  return by;
}
