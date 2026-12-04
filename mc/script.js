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

// enchant explorer: data comes from AdvancedEnchantments' enchantments.yml (enchants.json)
const GEAR = {
  Armor: /armor|helmet|chestplate|leggings|boots|elytra/i,
  Weapons: /sword|axe|weapon|trident/i,
  Bows: /bow|trident/i,
  Tools: /pickaxe|shovel|hoe|tool|fishing/i,
};
const ORDER = ['SIMPLE', 'UNIQUE', 'ELITE', 'ULTIMATE', 'LEGENDARY', 'FABLED', 'DNT'];
const LABEL = { DNT: 'Dungeons & Taverns' };
const lab = o => LABEL[o] || o[0] + o.slice(1).toLowerCase();
let data = [], gear = '';
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function render() {
  const q = $('q').value.trim().toLowerCase(), g = $('grp').value;
  const hits = data.filter(e =>
    (!g || e.grp === g) && (!gear || GEAR[gear].test(e.to)) &&
    (!q || (e.name + ' ' + e.desc + ' ' + e.to).toLowerCase().includes(q)));
  $('count').textContent = `${hits.length} of ${data.length} enchants`;
  $('rows').innerHTML = hits.length ? hits.map(e => `<tr><td class="n">${esc(e.name)}</td><td>${esc(e.desc.replace(/\s*\n\s*/g, ' '))}</td><td>${esc(e.to)}</td><td><span class="r r-${e.grp}">${LABEL[e.grp] || e.grp}</span></td><td class="m">${e.max}</td></tr>`).join('')
    : '<tr><td colspan="5" class="empty">No enchants match.</td></tr>';
}

fetch('enchants.json').then(r => r.json()).then(d => {
  data = d.sort((a, b) => ORDER.indexOf(a.grp) - ORDER.indexOf(b.grp) || a.name.localeCompare(b.name));
  for (const o of ORDER) $('grp').add(new Option(`${lab(o)} (${data.filter(e => e.grp === o).length})`, o));
  $('chips').innerHTML = ['All', ...Object.keys(GEAR)].map((k, i) => `<button class="chip${i ? '' : ' on'}" data-k="${i ? k : ''}">${k}</button>`).join('');
  $('chips').onclick = e => {
    if (!e.target.dataset) return;
    gear = e.target.dataset.k ?? gear;
    document.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === e.target));
    render();
  };
  $('q').oninput = $('grp').onchange = render;
  render();
}).catch(() => { $('count').textContent = 'Could not load the enchant list.'; });

// particle network: drifting dots joined by lines when close, and joined to the cursor
(() => {
  const cv = $('net'), ctx = cv.getContext('2d');
  if (!ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;      // reduced motion: draw it once, no movement
  const LINK = 130, mouse = { x: -1e4, y: -1e4 };
  let w, h, dots = [];
  const size = () => {
    const r = devicePixelRatio || 1;
    w = innerWidth; h = innerHeight;
    cv.width = w * r; cv.height = h * r; ctx.setTransform(r, 0, 0, r, 0, 0);
    const n = Math.min(110, Math.round(w * h / 16000));
    while (dots.length < n) dots.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 });
    dots.length = n;
  };
  addEventListener('resize', size);
  addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('mouseout', () => { mouse.x = mouse.y = -1e4; });
  const line = (a, b, d) => {
    ctx.strokeStyle = `rgba(152,164,247,${(1 - d / LINK) * .35})`;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  const frame = () => {
    ctx.clearRect(0, 0, w, h);
    for (const p of dots) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
    }
    ctx.fillStyle = 'rgba(180,190,255,.7)';
    for (let i = 0; i < dots.length; i++) {
      const a = dots[i];
      ctx.beginPath(); ctx.arc(a.x, a.y, 1.6, 0, 6.283); ctx.fill();
      for (let j = i + 1; j < dots.length; j++) {
        const d = Math.hypot(a.x - dots[j].x, a.y - dots[j].y);
        if (d < LINK) line(a, dots[j], d);
      }
      const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (dm < LINK * 1.4) line(a, mouse, dm * LINK / (LINK * 1.4));
    }
    if (!still) requestAnimationFrame(frame);
  };
  addEventListener('resize', () => { if (still) frame(); });
  size(); frame();
})();
