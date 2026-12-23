/* One YouTube embed for the whole app. It is never moved in the DOM (that would
   reload it); it floats over a placeholder on the watch page and docks as a
   mini player everywhere else. */
import { byId, recordWatch, resumeAt } from './store.js';
import { h } from './ui.js';

const stage = document.getElementById('stage');
const frame = document.getElementById('frame');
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
let lastTime = 0;
let lastMoved = 0;
let captionsOn = false;
let startedAt = 0;
let lastSaved = 0;
let startAt = 0;
let retried = false;
const hooks = { ended: () => {}, failed: () => {}, state: () => {}, tick: () => {} };
export const now = { id: null, playing: false };
export const on = (name, fn) => { hooks[name] = fn; };
/* With a mouse, YouTube's controls are off and hud.js draws ours. Touch screens keep YouTube's. */
export const ownControls = matchMedia('(hover: hover) and (pointer: fine)').matches;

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

/* Runs four times a second. Our controls step aside ("ours" comes off) whenever the
   song isn't moving, because that is when YouTube may be showing an ad with a Skip
   button, or waiting for a click before it is allowed to play. */
function tick() {
  if (!ready || !now.id) return;
  const at = yt.getCurrentTime() || 0;
  const length = yt.getDuration() || 0;
  const state = yt.getPlayerState();
  const isAd = length > 0 && length < 95 && Math.abs(length - (byId.get(now.id)?.duration || length)) > 5;
  if ((state === 1 && at !== lastTime && !isAd) || state === 2 || state === 0) lastMoved = Date.now();
  lastTime = at;
  const ours = ownControls && Date.now() - lastMoved < 1500;
  frame.classList.toggle('ours', ours);
  // YouTube shows its title for a few seconds whenever a song starts, so its edges are cut off.
  // Captions sit on the bottom edge, so with captions on that only lasts as long as the title does.
  frame.classList.toggle('cropped', ours && (!captionsOn || Date.now() - startedAt < 5000));
  if (now.playing) savePosition();
  hooks.tick();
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
  lastMoved = Date.now();
  clearInterval(ticker);
  ticker = setInterval(tick, 250);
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
    playerVars: {
      autoplay: 1, playsinline: 1, rel: 0, start: first.from, origin: location.origin,
      ...(ownControls ? { controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3 } : {}),
    },
    events: {
      onReady: () => {
        ready = true;
        if (pending && pending.id !== first.id) yt.loadVideoById({ videoId: pending.id, startSeconds: pending.from });
        pending = null;
        if (!now.id) yt.stopVideo();
      },
      onStateChange: ({ data }) => {
        now.playing = data === 1;
        if (data === 1) {
          startedAt = Date.now();
          showError(null);
          savePosition(true);
        }
        if (data === 2) savePosition(true);
        if (data === 0 && now.id) {
          recordWatch(now.id, byId.get(now.id)?.duration || 0);
          hooks.ended();
        }
        hooks.state();
        tick();
      },
      onApiChange: () => { if (ownControls) showCaptions(); }, // captions just became available for this song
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

const showCaptions = () => yt.setOption('captions', 'track', captionsOn ? { languageCode: 'en' } : {});

/* ---------- controls for hud.js and keyboard shortcuts ---------- */
export const controls = {
  toggle() { if (ready) (now.playing ? yt.pauseVideo() : yt.playVideo()); },
  seek(by) { if (ready) yt.seekTo(Math.max(0, yt.getCurrentTime() + by), true); },
  seekTo(fraction) { if (ready) yt.seekTo(yt.getDuration() * fraction, true); },
  mute() { if (ready) (yt.isMuted() ? yt.unMute() : yt.mute()); },
  volume(by) { if (ready) yt.setVolume(Math.max(0, Math.min(100, yt.getVolume() + by))); },
  fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else frame.requestFullscreen?.();
  },
  time: () => (ready ? yt.getCurrentTime() || 0 : 0),
  length: () => (ready && yt.getDuration()) || byId.get(now.id)?.duration || 0,
  muted: () => ready && yt.isMuted(),
  volumeNow: () => (ready ? yt.getVolume() : 100),
  setVolume(to) { if (!ready) return; yt.unMute(); yt.setVolume(to); },
  speed: () => (ready ? yt.getPlaybackRate() : 1),
  setSpeed(to) { if (ready) yt.setPlaybackRate(to); },
  hasCaptions: () => ready && yt.getOptions().includes('captions'),
  captionsOn: () => captionsOn,
  captions() { captionsOn = !captionsOn; showCaptions(); },
};
addEventListener('pagehide', () => savePosition(true));
