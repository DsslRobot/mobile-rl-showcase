/* Observed map samples, rendered locally without external libraries. */
(() => {
  'use strict';
  const canvas = document.querySelector('#mapping-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const status = document.querySelector('#mapping-status');
  if (!ctx) { status.textContent = 'Interactive view unavailable. Open Reconstruction data or Study & results below.'; return; }
  const names = { gantry: 'Low gantry', baffle: 'Side baffle', thermal: 'Thermal array' };
  const tabs = [...document.querySelectorAll('[data-map-scene]')];
  const views = [...document.querySelectorAll('[data-map-view]')];
  const cache = new Map();
  const colors = Array.from({length: 48}, (_, i) => {
    const stops = [[56,90,136],[69,155,204],[112,222,196],[227,243,181]];
    const t = i / 47 * 3, j = Math.min(2, Math.floor(t)), f = t - j;
    return `rgb(${stops[j].map((v,k) => Math.round(v+(stops[j+1][k]-v)*f)).join(',')})`;
  });
  let model = null, scene = 'gantry', request = 0, yaw = -.56, pitch = .36, zoom = 1;
  let width = 0, height = 0, frame = 0, drag = null;
  function schedule() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); }); }
  function projection(x, y, z) {
    // Long apparatus axis (world y) runs horizontally in the default view.
    const a = y + .3, b = x;
    const horizontal = a * Math.cos(yaw) - b * Math.sin(yaw);
    const depth = a * Math.sin(yaw) + b * Math.cos(yaw);
    const scale = Math.min((width - 70) / 3.55, (height - 65) / 2.4) * zoom;
    return [width * .49 + horizontal * scale, height * .55 - ((z - 1) * Math.cos(pitch) + depth * Math.sin(pitch)) * scale, depth * Math.cos(pitch) - (z - 1) * Math.sin(pitch)];
  }
  function line(a, b, color) {
    const p = projection(...a), q = projection(...b);
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = color; ctx.lineWidth = .65; ctx.stroke();
  }
  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    for (let x = -1.5; x <= 1.5; x += .5) line([x,-2,0],[x,1.5,0], '#28424f');
    for (let y = -2; y <= 1.5; y += .5) line([-1.5,y,0],[1.5,y,0], '#28424f');
    if (!model) return;
    const points = model.points.map(p => {
      const projected = projection(...p);
      return [projected[0], projected[1], projected[2], Math.max(0, Math.min(47, Math.round(p[2] / 2.2 * 47)))];
    }).sort((a,b) => a[2] - b[2]);
    const size = Math.max(.9, Math.min(1.7, width / 340)) * Math.sqrt(zoom);
    ctx.globalAlpha = .83;
    for (const p of points) { ctx.fillStyle = colors[p[3]]; ctx.fillRect(p[0], p[1], size, size); }
    ctx.globalAlpha = 1;
    // Orientation key uses the same projection as the reconstruction.
    const origin = projection(0, 0, 0);
    [['x',[.45,0,0],'#78b2db'],['y',[0,.45,0],'#76dec0'],['z',[0,0,.45],'#e0eab1']].forEach(([label,p,color]) => {
      const end = projection(...p), dx = end[0]-origin[0], dy = end[1]-origin[1];
      ctx.beginPath(); ctx.moveTo(35,height-49); ctx.lineTo(35+dx, height-49+dy); ctx.strokeStyle=color; ctx.lineWidth=1.2; ctx.stroke();
      ctx.fillStyle=color; ctx.font='10px Arial'; ctx.fillText(label, 37+dx, height-47+dy);
    });
  }
  function setView(view) {
    [yaw,pitch] = view === 'top' ? [0,Math.PI/2] : view === 'front' ? [0,0] : [-.56,.36];
    zoom = 1;
    views.forEach(b => { const on = b.dataset.mapView === view; b.classList.toggle('active',on); b.setAttribute('aria-pressed',String(on)); });
    schedule();
  }
  function customView() { views.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed','false'); }); }
  async function selectScene(id) {
    const token = ++request; scene = id; model = null;
    tabs.forEach(b => { const on = b.dataset.mapScene === id; b.setAttribute('aria-selected',String(on)); b.tabIndex = on ? 0 : -1; });
    document.querySelector('#mapping-panel').setAttribute('aria-labelledby', 'map-tab-'+id);
    document.querySelector('#mapping-scene-label').textContent = names[id];
    canvas.setAttribute('aria-label', `${names[id]} reconstructed surface. Drag or use arrow keys to rotate. Use plus and minus to zoom.`);
    document.querySelector('#mapping-source').href = `data/mapping/${id}.json`;
    ['poses','resolution','points'].forEach(key => document.querySelector('#mapping-'+key).textContent = '—');
    status.hidden = false; status.textContent = 'Loading reconstruction…'; setView('orbit');
    try {
      if (!cache.has(id)) {
        const response = await fetch(`data/mapping/${id}.json?v=mapping-20261203`);
        if (!response.ok) throw new Error('Map download failed');
        const data = await response.json();
        if (!Array.isArray(data.points) || !data.points.length) throw new Error('Map is empty');
        cache.set(id,data);
      }
      if (token !== request) return;
      model = cache.get(id); status.hidden = true;
      document.querySelector('#mapping-poses').textContent = model.survey_poses;
      document.querySelector('#mapping-resolution').textContent = `${Math.round(model.resolution_m*1000)} mm`;
      document.querySelector('#mapping-points').textContent = `${(model.displayed_points/1000).toFixed(1)}k`;
      schedule();
    } catch (_) {
      if (token !== request) return;
      status.textContent = 'Reconstruction unavailable. Select a scene to retry, or view Study & results below.';
    }
  }
  tabs.forEach((b,i) => {
    b.addEventListener('click', () => selectScene(b.dataset.mapScene));
    b.addEventListener('keydown', e => {
      const n = e.key === 'ArrowRight' ? (i+1)%3 : e.key === 'ArrowLeft' ? (i+2)%3 : e.key === 'Home' ? 0 : e.key === 'End' ? 2 : null;
      if (n === null) return; e.preventDefault(); tabs[n].focus(); selectScene(tabs[n].dataset.mapScene);
    });
  });
  views.forEach(b => b.addEventListener('click', () => setView(b.dataset.mapView)));
  document.querySelector('#mapping-reset').addEventListener('click', () => setView('orbit'));
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { x:e.clientX,y:e.clientY,yaw,pitch }; canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    yaw = drag.yaw + (e.clientX-drag.x)*.008; pitch = Math.max(-.35, Math.min(Math.PI/2,drag.pitch+(e.clientY-drag.y)*.007)); customView(); schedule();
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(name => canvas.addEventListener(name, () => drag = null));
  canvas.addEventListener('keydown', e => {
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault(); yaw += e.key === 'ArrowLeft' ? -.12 : e.key === 'ArrowRight' ? .12 : 0;
      pitch = Math.max(-.35,Math.min(Math.PI/2,pitch+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0))); customView();
    } else if (['+','=','-'].includes(e.key)) { e.preventDefault(); zoom = Math.max(.6,Math.min(1.8,zoom+(e.key==='-'?-.1:.1))); }
    else if (e.key.toLowerCase() === 'r') setView('orbit'); else return;
    schedule();
  });
  new ResizeObserver(entries => {
    const rect = entries[0].contentRect; width = rect.width; height = rect.height;
    const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); schedule();
  }).observe(canvas);
  selectScene(scene);
})();
