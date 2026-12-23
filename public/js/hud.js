/* The site's own video controls, for computers. YouTube's stay up for seconds after
   the mouse leaves and can't be told to go, so they are switched off (see player.js)
   and these show only while the mouse is over the video. */
import { byId } from './store.js';
import { h, icon, iconButton, duration } from './ui.js';
import { controls, now, on } from './player.js';

const frame = document.getElementById('frame');
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const speedName = (s) => (s === 1 ? 'Normal' : `${s}×`);

export function start() {
  const button = (name, label, run) => iconButton(name, label, run, { title: null });
  const relabel = (el, name, label) => {
    if (el.getAttribute('aria-label') === label) return;
    el.setAttribute('aria-label', label);
    el.replaceChildren(icon(name));
  };

  const title = h('b');
  const channel = h('span');
  const speeds = h('div', { class: 'hud-menu', role: 'group', 'aria-label': 'Speed', hidden: true });
  const settings = button('settings', 'Settings', () => {
    speeds.hidden = !speeds.hidden;
    settings.setAttribute('aria-expanded', String(!speeds.hidden));
    drawSpeeds();
  });
  const drawSpeeds = () => speeds.replaceChildren(h('p', {}, 'Speed'), ...SPEEDS.map((s) => h('button', {
    type: 'button', 'aria-pressed': String(controls.speed() === s), onclick: () => { controls.setSpeed(s); closeSpeeds(); },
  }, speedName(s))));
  const closeSpeeds = () => { speeds.hidden = true; settings.setAttribute('aria-expanded', 'false'); };

  const play = button('pause', 'Pause', () => controls.toggle());
  const clock = h('span', { class: 'hud-time' });
  let dragging = false;
  const seek = h('input', {
    type: 'range', min: '0', max: '1000', value: '0', class: 'hud-seek', 'aria-label': 'Seek',
    oninput: () => { dragging = true; paintClock((seek.value / 1000) * controls.length()); },
    onchange: () => { dragging = false; controls.seekTo(seek.value / 1000); },
  });
  const mute = button('volume', 'Mute', () => controls.mute());
  const volume = h('input', { type: 'range', min: '0', max: '100', value: '100', class: 'hud-volume', 'aria-label': 'Volume', oninput: () => controls.setVolume(Number(volume.value)) });
  const captions = button('captions', 'Captions', () => controls.captions());
  const source = h('a', { class: 'icon-btn', target: '_blank', rel: 'noopener', 'aria-label': 'Watch on YouTube' }, icon('external'));
  const full = button('expand', 'Full screen', () => controls.fullscreen());

  const paintClock = (at) => {
    clock.textContent = `${duration(at)} / ${duration(controls.length())}`;
    const share = controls.length() ? at / controls.length() : 0;
    if (!dragging) seek.value = String(Math.round(share * 1000));
    seek.style.setProperty('--at', `${share * 100}%`);
    seek.setAttribute('aria-valuetext', clock.textContent);
  };

  const hud = h('div', { id: 'hud' },
    h('div', { class: 'hud-top' }, h('div', { class: 'hud-title' }, title, channel), settings, speeds),
    h('div', { class: 'hud-bottom' }, seek, h('div', { class: 'hud-row' }, play, clock, h('i'), mute, volume, captions, source, full)));
  hud.addEventListener('click', (e) => {
    if (e.detail) document.activeElement?.blur(); // a mouse click must not leave the controls "in use"
    if (e.target.closest('button, a, input, .hud-menu')) return;
    if (speeds.hidden) controls.toggle(); else closeSpeeds();
  });
  hud.addEventListener('dblclick', (e) => { if (!e.target.closest('button, a, input, .hud-menu')) controls.fullscreen(); });
  frame.append(hud);

  // In full screen the mouse can't leave the video, so also hide when it stops moving.
  let still = null;
  const moved = () => {
    frame.classList.remove('idle');
    clearTimeout(still);
    still = setTimeout(() => { if (now.playing && speeds.hidden && !dragging) frame.classList.add('idle'); }, 2500);
  };
  frame.addEventListener('pointermove', moved);
  frame.addEventListener('pointerleave', () => { clearTimeout(still); closeSpeeds(); });

  on('tick', () => {
    const t = byId.get(now.id);
    if (!t) return;
    title.textContent = t.title;
    channel.textContent = t.channel;
    source.href = `https://www.youtube.com/watch?v=${t.id}`;
    relabel(play, now.playing ? 'pause' : 'play', now.playing ? 'Pause' : 'Play');
    relabel(mute, controls.muted() ? 'muted' : 'volume', controls.muted() ? 'Unmute' : 'Mute');
    if (document.activeElement !== volume) volume.value = String(controls.muted() ? 0 : controls.volumeNow());
    volume.style.setProperty('--at', `${volume.value}%`);
    captions.hidden = !controls.hasCaptions();
    captions.setAttribute('aria-pressed', String(controls.captionsOn()));
    if (!dragging) paintClock(controls.time());
  });
}
