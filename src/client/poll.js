// Wait for the previous response before scheduling another poll. Room
// deadlines come from the server, so slow phases need no extra clock reads.
function pollDelay(s, unchanged, failures) {
  if (failures) return Math.min(16000, 2000 * 2 ** Math.min(failures - 1, 3));
  if (s.phase === 'lobby') return unchanged < 3 ? 1500 : unchanged < 6 ? 3000 : 5000;
  if (s.phase === 'end') return 5000;
  let delay;
  if (s.phase === 'show') {
    delay = s.drawLeft > 0 ? Math.min(5000, s.drawLeft + 50) : 1500;
  } else if (s.me === s.turn) {
    delay = 3500;
  } else {
    delay = unchanged < 3 ? 1100 : unchanged < 6 ? 1500 : 2100;
  }
  return s.leftMs > 0 ? Math.min(delay, s.leftMs + 50) : delay;
}

let pollTimer, unchanged = 0;
function planPoll() {
  clearTimeout(pollTimer);
  if (!link || !state || busy || polling || document.hidden) return;
  const wait = link.info.mode === 'cloud'
    ? Math.max(pollDelay(state, unchanged, errCount), retryAt.turn - Date.now()) : 780;
  pollTimer = setTimeout(sync, wait);
}
function resumePolling() {
  clearTimeout(pollTimer);
  if (!document.hidden && state && !busy && !polling) sync();
}
