/* One YouTube embed for the whole app. It is never moved in the DOM (that would
   reload it); it floats over a placeholder on the watch page and docks as a
   mini player everywhere else. */
import { byId, recordWatch, resumeAt } from './store.js';
import { h } from './ui.js';

const stage = document.getElementById('stage');
const errorBox = document.getElementById('stage-error');
const ERRORS = {
  2: 'YouTube did not recognize this video.',
  5: 'The player hit a problem with this video.',
  100: 'This video was removed or made private on YouTube.',
  101: 'YouTube isn’t letting this song play here.',
  150: 'YouTube isn’t letting this song play here.',
  153: 'YouTube could not verify this page, so it blocked playback.',
};

let yt = null;
let ready = false;
let pending = null;
let slot = null;
let ticker = null;
let lastSaved = 0;
let startAt = 0;
let retried = false;
const hooks = { ended: () => {}, failed: () => {}, state: () => {} };
export const now = { id: null, playing: false };
export const on = (name, fn) => { hooks[name] = fn; };

let apiPromise = null;
function loadApi() {
  apiPromise ||= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = resolve;
    const s = h('script', { src: 'https://www.youtube.com/iframe_api' });
    s.onerror = () => { apiPromise = null; s.remove(); reject(new Error('offline')); };
    document.head.append(s);
  });
  return apiPromise;
}

function showError(message) {
  const id = now.id;
  errorBox.hidden = !message;
  errorBox.replaceChildren(...(message ? [
    h('p', {}, message),
    h('a', { class: 'btn', href: `https://www.youtube.com/watch?v=${id}`, target: '_blank', rel: 'noopener' }, 'Watch on YouTube'),
  ] : []));
}

/* YouTube sometimes refuses a song once and then plays it, so try again before giving up. */
function failed(code) {
  const id = now.id;
  if (!id) return;
  if (!retried) {
    retried = true;
    setTimeout(() => { if (now.id === id) yt.loadVideoById({ videoId: id, startSeconds: startAt }); }, 1500);
    return;
  }
  showError(ERRORS[code] || 'This video could not be played.');
  hooks.failed();
}

function savePosition(force) {
  if (!ready || !now.id || (!force && Date.now() - lastSaved < 10000)) return;
  const url = yt.getVideoUrl?.() || '';
  if (!url.includes(now.id)) return; // still switching videos
  lastSaved = Date.now();
  recordWatch(now.id, yt.getCurrentTime() || 0);
}

export async function play(id, start) {
  if (now.id === id && start == null) return;
  if (now.id && now.id !== id) savePosition(true);
  const from = start ?? resumeAt(id);
  now.id = id;
  startAt = from;
  retried = false;
  lastSaved = 0;
  stage.hidden = false;
  showError(null);
  if (ready) { yt.loadVideoById({ videoId: id, startSeconds: from }); return; }
  pending = { id, from };
  if (yt) return;
  try { await loadApi(); } catch {
    showError('Could not reach YouTube. Check your connection, then try again.');
    return;
  }
  if (yt || !pending) return;
  const first = pending;
  yt = new window.YT.Player('yt', {
    width: '100%',
    height: '100%',
    videoId: first.id,
    playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: first.from, origin: location.origin },
    events: {
      onReady: () => {
        ready = true;
        if (pending && pending.id !== first.id) yt.loadVideoById({ videoId: pending.id, startSeconds: pending.from });
        pending = null;
        if (!now.id) yt.stopVideo();
      },
      onStateChange: ({ data }) => {
        now.playing = data === 1;
        clearInterval(ticker);
        if (data === 1) {
          showError(null);
          savePosition(true);
          ticker = setInterval(savePosition, 2000);
        }
        if (data === 2) savePosition(true);
        if (data === 0 && now.id) {
          recordWatch(now.id, byId.get(now.id)?.duration || 0);
          hooks.ended();
        }
        hooks.state();
      },
      onError: ({ data }) => failed(data),
    },
  });
}

export function stop() {
  savePosition(true);
  clearInterval(ticker);
  now.id = null;
  now.playing = false;
  pending = null;
  if (ready) yt.stopVideo();
  stage.hidden = true;
  showError(null);
  hooks.state();
}

/* ---------- placement ---------- */
export function dock(placeholder) {
  slot = placeholder;
  stage.classList.toggle('mini', !slot);
  observer.disconnect();
  if (slot) { observer.observe(slot); observer.observe(document.body); }
  place();
}
function place() {
  if (!slot) { stage.removeAttribute('style'); return; }
  const r = slot.getBoundingClientRect();
  Object.assign(stage.style, {
    left: `${r.left + scrollX}px`, top: `${r.top + scrollY}px`, width: `${r.width}px`, height: `${r.height}px`,
  });
}
const observer = new ResizeObserver(place);
addEventListener('resize', place);

/* ---------- controls for keyboard shortcuts ---------- */
export const controls = {
  toggle() { if (ready) (now.playing ? yt.pauseVideo() : yt.playVideo()); },
  seek(by) { if (ready) yt.seekTo(Math.max(0, yt.getCurrentTime() + by), true); },
  seekTo(fraction) { if (ready) yt.seekTo(yt.getDuration() * fraction, true); },
  mute() { if (ready) (yt.isMuted() ? yt.unMute() : yt.mute()); },
  volume(by) { if (ready) yt.setVolume(Math.max(0, Math.min(100, yt.getVolume() + by))); },
  fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.getElementById('frame').requestFullscreen?.();
  },
  time: () => (ready && now.id ? Math.floor(yt.getCurrentTime() || 0) : 0),
};
addEventListener('pagehide', () => savePosition(true));
