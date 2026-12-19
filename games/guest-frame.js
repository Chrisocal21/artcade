// Runs a guest (open-source) game inside Ourcade, full screen, under the
// Ourcade pause button. The guest keeps its own saving inside its frame.
export default function createGuest({ root, meta }) {
  let state = { plays: 0 };
  let frame = null;
  return {
    start(saved) {
      if (saved) state = { ...state, ...saved };
      state.plays++;
      root.innerHTML = '';
      frame = document.createElement('iframe');
      frame.src = meta.guest;
      frame.title = meta.name;
      frame.className = 'guest-frame';
      frame.allow = 'fullscreen';
      root.appendChild(frame);
      frame.addEventListener('load', () => frame.contentWindow?.focus());
    },
    pause() { frame?.blur(); },
    resume() { frame?.contentWindow?.focus(); },
    getState() { return state; },
    getSummary() { return 'Played'; },
    destroy() { root.innerHTML = ''; frame = null; }
  };
}
