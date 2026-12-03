/* The standalone replay reports its content height to avoid nested scrolling. */
(() => {
  const frame = document.getElementById('mapping-replay-frame');
  if (!frame) return;
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.type !== 'mapping-replay-height') return;
    const height = Number(event.data.height);
    if (Number.isFinite(height) && height >= 400 && height <= 5000) frame.style.height = `${Math.ceil(height)}px`;
  });
  const overview = document.querySelector('.overview-details');
  overview?.addEventListener('toggle', () => { if (!overview.open) document.getElementById('task-overview')?.pause(); });
})();
