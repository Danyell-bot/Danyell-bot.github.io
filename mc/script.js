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
let data = [], gear = '', mode = 'Enchants';   // mode: 'Enchants' or an item category ('' = all items)
const refresh = () => (mode === 'Enchants' ? render() : window.drawItems && window.drawItems());
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function render() {
  const q = $('q').value.trim().toLowerCase(), g = $('grp').value;
  const hits = data.filter(e =>
    (!g || e.grp === g) && (!gear || GEAR[gear].test(e.to)) &&
    (!q || (e.name + ' ' + e.desc + ' ' + e.to).toLowerCase().includes(q)));
  $('count').textContent = `${hits.length} of ${data.length} enchants`;
  $('rows').innerHTML = hits.length ? hits.map(e => `<tr class="pick" tabindex="0" data-name="${esc(e.name)}"><td class="n">${esc(e.name)}</td><td>${esc(e.desc.replace(/\s*\n\s*/g, ' '))}</td><td>${esc(e.to)}</td><td><span class="r r-${e.grp}">${LABEL[e.grp] || e.grp}</span></td><td class="m">${e.max}</td><td class="v">view &rsaquo;</td></tr>`).join('')
    : '<tr><td colspan="6" class="empty">No enchants match.</td></tr>';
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
  $('q').oninput = $('grp').onchange = refresh;
  render();
}).catch(() => { $('count').textContent = 'Could not load the enchant list.'; });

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

// item viewer (shared by the enchant table and the item grid). items.json is dumped from the server (/ae dumpitems), so names and lore match the game.
const SPR = i => i.sprite || i.item;
const sprStyle = i => `background-image:url(assets/items/${SPR(i)}.png)`;
const runs = (rs, base) => rs.length ? rs.map(r => `<span style="color:${r.c || base};${r.b ? 'font-weight:700;' : ''}${r.i ? 'font-style:italic;' : ''}${r.u ? 'text-decoration:underline;' : ''}">${esc(r.t)}</span>`).join('') : '&nbsp;';
const cell = n => `<div class="slot"><div class="spr" style="background-image:url(assets/items/${n}.png)"></div></div>`;

function viewer(root) {
  root.innerHTML = '<div class="stage"><div class="spr"></div></div><div class="mc"></div><div class="recipe"></div>';
  const stage = root.querySelector('.stage'), spr = root.querySelector('.spr'), mc = root.querySelector('.mc'), rec = root.querySelector('.recipe');
  stage.addEventListener('pointermove', e => { const b = stage.getBoundingClientRect(); stage.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 50 + 'deg'); stage.style.setProperty('--rx', (.5 - (e.clientY - b.top) / b.height) * 40 + 'deg'); });
  stage.addEventListener('pointerleave', () => { stage.style.setProperty('--ry', '0deg'); stage.style.setProperty('--rx', '0deg'); });
  return i => {
    spr.className = `spr ${i.sprite ? 'anim' : ''} ${i.glint ? 'glint' : ''}`;   // pack books are 8-frame animated strips
    spr.style.backgroundImage = `url(assets/items/${SPR(i)}.png)`;
    mc.innerHTML = `<div>${runs(i.name, '#ffffff')}</div>` + i.lore.map(l => `<div>${runs(l, '#aaaaaa')}</div>`).join('') + `<div style="color:#555">minecraft:${i.item}</div>`;
    const t = /^spawner-t([23])$/.exec(i.id || '');
    if (t) {
      const mid = t[1] === '2' ? 'diamond_block' : 'netherite_block', ring = t[1] === '2' ? 'Tier 1' : 'Tier 2';
      rec.innerHTML = `<h4>Crafting: 8 ${ring} spawners + ${mid.replace('_', ' ')}</h4><div class="rgrid">${[0, 1, 2, 3].map(() => cell('spawner')).join('')}${cell(mid)}${[0, 1, 2, 3].map(() => cell('spawner')).join('')}</div>`;
      rec.classList.add('on');
    } else rec.classList.remove('on');
  };
}

(async () => {
  const slots = $('slots');
  let items = [];
  try { items = await (await fetch('items.json?v=10')).json(); } catch { $('tabs').innerHTML = ''; return; }
  items.forEach((it, n) => { it.n = n; it.text = it.name.map(r => r.t).join(''); });
  const V = $('viewer');
  let showFn = null;
  const show = i => { if (!V.querySelector('.stage')) showFn = viewer(V); showFn(i); };

  // enchant books are reached from the enchant table, everything else from the item grid
  const books = new Map();
  items.filter(i => i.cat === 'Enchantment Books').forEach(i => { const k = i.text.replace(/\s+([IVXLCDM]+|\d+)$/, '').toLowerCase(); if (!books.has(k)) books.set(k, i); });
  const pickRow = e => {
    const tr = e.target.closest('tr.pick'); if (!tr) return;
    document.querySelectorAll('#rows tr.on').forEach(x => x.classList.remove('on'));
    tr.classList.add('on');
    const b = books.get(tr.dataset.name.toLowerCase());
    if (b) show(b); else V.innerHTML = '<div class="vempty">This enchant comes from the Dungeons and Taverns mod, so it has no AE book preview.</div>';
  };
  $('rows').addEventListener('click', pickRow);
  $('rows').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickRow(e); } });

  const list = items.filter(i => i.cat !== 'Enchantment Books');
  window.drawItems = () => {
    const q = $('q').value.trim().toLowerCase();
    const hits = list.filter(i => (mode === '' || i.cat === mode) && (!q || (i.text + ' ' + i.lore.map(l => l.map(r => r.t).join('')).join(' ')).toLowerCase().includes(q)));
    $('count').textContent = `${hits.length} of ${list.length} items`;
    slots.innerHTML = '';
    hits.forEach(i => {
      const b = document.createElement('button');
      b.className = 'slot'; b.type = 'button'; b.title = i.text; b.setAttribute('aria-label', i.text);
      b.innerHTML = `<div class="spr ${i.sprite ? 'anim' : ''} ${i.glint ? 'glint' : ''}" style="${sprStyle(i)}"></div>`;
      b.onmouseenter = b.onfocus = b.onclick = () => { slots.querySelectorAll('.slot.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); show(i); };
      slots.appendChild(b);
    });
    if (hits[0]) { slots.firstChild.classList.add('on'); show(hits[0]); }
  };

  // one tab bar: Enchants, then All items and each item category
  const tabs = $('tabs');
  const setMode = (m, btn) => {
    mode = m;
    tabs.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === btn));
    const enc = m === 'Enchants';
    $('enchtbl').hidden = !enc; slots.hidden = enc; $('chips').hidden = !enc; $('grp').hidden = !enc;
    $('q').placeholder = enc ? 'Search e.g. lifesteal, 3x3, bow, heal\u2026' : 'Search items, e.g. Koth, dust, tracker\u2026';
    if (enc) { V.innerHTML = '<div class="vempty">Click an enchant to view its item.</div>'; render(); } else drawItems();
  };
  [['Enchants', 'Enchants'], ['', 'All items'], ...[...new Set(list.map(i => i.cat))].map(c => [c, c])].forEach(([m, label], k) => {
    const c = document.createElement('button'); c.className = 'chip' + (k ? '' : ' on'); c.textContent = label; c.type = 'button';
    c.onclick = () => setMode(m, c);
    tabs.appendChild(c);
  });
})();
