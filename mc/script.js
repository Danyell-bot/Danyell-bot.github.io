const SERVER = 'mc.ktens.me';
const $ = id => document.getElementById(id);

$('copy').onclick = async e => {
  try { await navigator.clipboard.writeText(SERVER); e.target.textContent = 'copied'; } catch { e.target.textContent = SERVER; }
  setTimeout(() => (e.target.textContent = 'copy'), 1500);
};
$('burger').onclick = () => $('burger').setAttribute('aria-expanded', $('links').classList.toggle('open'));
$('links').onclick = () => { $('links').classList.remove('open'); $('burger').setAttribute('aria-expanded', 'false'); };

// live status (mcstatus.io)
(async () => {
  try {
    const d = await (await fetch(`https://api.mcstatus.io/v2/status/java/${SERVER}`)).json();
    if (!d.online) throw 0;
    $('dot').classList.add('ok'); $('stText').textContent = 'online';
    $('pl').textContent = `${d.players.online} / ${d.players.max}`;
    $('ver').textContent = d.version?.name_clean || '—';
  } catch { $('stText').textContent = 'offline'; }
})();

// particle network: drifting dots joined by lines when close, and joined to the cursor.
// Kept light on purpose: 30 fps, 1x pixel density, lines batched into 3 strokes, paused when the tab is hidden.
(() => {
  const cv = $('net'), ctx = cv.getContext('2d');
  if (!ctx) return;
  const LINK = 120, L2 = LINK * LINK, STEP = 1000 / 30, mouse = { x: -1e4, y: -1e4 };
  let w, h, dots = [], last = 0, raf = 0;
  const size = () => {
    w = innerWidth; h = innerHeight;
    cv.width = w; cv.height = h;
    const n = Math.min(70, Math.round(w * h / 22000));
    while (dots.length < n) dots.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .5, vy: (Math.random() - .5) * .5 });
    dots.length = n;
  };
  addEventListener('resize', size);
  addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('mouseout', () => { mouse.x = mouse.y = -1e4; });
  const frame = t => {
    raf = requestAnimationFrame(frame);
    if (t - last < STEP) return;
    last = t;
    ctx.clearRect(0, 0, w, h);
    for (const p of dots) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
    }
    const near = [[], [], []];                                    // three brightness buckets = three strokes instead of hundreds
    const add = (a, b, d2) => near[d2 < L2 * .33 ? 2 : d2 < L2 * .66 ? 1 : 0].push(a, b);
    for (let i = 0; i < dots.length; i++) {
      const a = dots[i];
      for (let j = i + 1; j < dots.length; j++) {
        const dx = a.x - dots[j].x, dy = a.y - dots[j].y, d2 = dx * dx + dy * dy;
        if (d2 < L2) add(a, dots[j], d2);
      }
      const mx = a.x - mouse.x, my = a.y - mouse.y, m2 = mx * mx + my * my;
      if (m2 < L2 * 2) add(a, mouse, m2 / 2);
    }
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = `rgba(152,164,247,${[.12, .22, .34][k]})`;
      ctx.beginPath();
      for (let q = 0; q < near[k].length; q += 2) { ctx.moveTo(near[k][q].x, near[k][q].y); ctx.lineTo(near[k][q + 1].x, near[k][q + 1].y); }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(180,190,255,.7)';
    ctx.beginPath();
    for (const p of dots) { ctx.moveTo(p.x + 1.6, p.y); ctx.arc(p.x, p.y, 1.6, 0, 6.283); }
    ctx.fill();
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else run(); });
  size(); run();
})();

// crates showcase: floating cubes, click one to see its top drops (crates.json is generated from the server's crates.yml)
(async () => {
  const row = $('crrow');
  if (!row) return;
  let list = [];
  try { list = await (await fetch('crates.json?v=13')).json(); } catch { return; }
  const shade = (hex, k) => '#' + hex.slice(1).match(/../g).map(x => Math.max(0, Math.min(255, Math.round(parseInt(x, 16) * k))).toString(16).padStart(2, '0')).join('');
  const cube = c => `<svg viewBox="0 0 100 110" aria-hidden="true"><polygon points="50,6 92,28 50,50 8,28" fill="${shade(c, 1.25)}"/><polygon points="8,28 50,50 50,100 8,78" fill="${c}"/><polygon points="92,28 50,50 50,100 92,78" fill="${shade(c, .6)}"/><path d="M8,28 50,50 92,28M50,50V100" stroke="rgba(0,0,0,.35)" stroke-width="2" fill="none"/><rect x="42" y="56" width="16" height="12" rx="2" fill="${shade(c, 1.5)}" transform="skewY(0)"/></svg>`;
  const pick = i => {
    const c = list[i];
    row.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
    $('crname').textContent = c.name;
    $('crname').style.color = c.color;
    $('crprice').textContent = c.price.toLocaleString() + ' souls';
    $('crdrops').innerHTML = c.drops.map(d => `<li class="d-${d.r}"><span>${d.n.replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]))}</span><b>${d.p}%</b></li>`).join('');
  };
  row.innerHTML = list.map((c, i) => `<button type="button" role="tab" aria-label="${c.name}" style="--d:${i * .35}s">${cube(c.color)}</button>`).join('');
  row.onclick = e => { const b = e.target.closest('button'); if (b) pick([...row.children].indexOf(b)); };
  pick(2);
})();
