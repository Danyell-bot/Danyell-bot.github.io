// KTENS wiki: search box (search.json), mobile menu, enchant table filter.
(() => {
  const root = document.body.dataset.root || '';
  const $ = id => document.getElementById(id);
  $('wburger').onclick = () => $('wnav').classList.toggle('open');

  let idx = null, sel = -1;
  const load = () => idx || (idx = fetch(root + 'search.json').then(r => r.json()).catch(() => []));
  const box = $('ws'), res = $('wres');
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const show = async () => {
    const q = box.value.trim().toLowerCase();
    if (!q) { res.hidden = true; return; }
    const hits = (await load()).map(e => {
      const t = e.t.toLowerCase(), x = (e.x || '').toLowerCase();
      const s = t === q ? 0 : t.startsWith(q) ? 1 : t.includes(q) ? 2 : x.includes(q) ? 3 : 9;
      return [s, e];
    }).filter(h => h[0] < 9).sort((a, b) => a[0] - b[0] || a[1].t.localeCompare(b[1].t)).slice(0, 12);
    sel = -1;
    res.innerHTML = hits.length ? hits.map(([, e]) => `<a href="${root}${e.u}">${esc(e.t)}<small>${esc(e.k)}</small></a>`).join('') : '<div class="none">Nothing found.</div>';
    res.hidden = false;
  };
  box.oninput = show;
  box.onfocus = () => { load(); if (box.value) show(); };
  box.onkeydown = e => {
    const a = [...res.querySelectorAll('a')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!a.length) return;
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length;
      a.forEach((x, i) => x.classList.toggle('sel', i === sel));
    } else if (e.key === 'Enter' && a.length) { location.href = (a[sel] || a[0]).href; }
    else if (e.key === 'Escape') { res.hidden = true; }
  };
  document.addEventListener('click', e => { if (!e.target.closest('.sbox')) res.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); box.focus(); } });

  // enchant index: group chips + text filter
  const t = document.querySelector('table.filt');
  if (t) {
    let g = '';
    const rows = [...t.tBodies[0].rows];
    const apply = () => {
      const q = ($('tf').value || '').toLowerCase();
      rows.forEach(r => { r.hidden = (g && !r.cells[3].textContent.toLowerCase().includes(g.toLowerCase().replace('dnt', 'dungeons'))) || (q && !r.textContent.toLowerCase().includes(q)); });
    };
    $('tf').oninput = apply;
    $('gchips').onclick = e => {
      if (!e.target.dataset || e.target.dataset.g === undefined) return;
      g = e.target.dataset.g;
      document.querySelectorAll('#gchips .chip').forEach(c => c.classList.toggle('on', c === e.target));
      apply();
    };
  }

  // crates: pick a crate, its drops show beside it
  const cb = document.querySelectorAll('.cbtn');
  if (cb.length) {
    const pick = b => {
      cb.forEach(x => x.classList.toggle('on', x === b));
      document.querySelectorAll('.cp').forEach(p => {
        p.hidden = p.id !== b.dataset.c;
        if (!p.hidden) $('cname').innerHTML = p.dataset.name + '<small>' + p.dataset.price + '</small>';
      });
    };
    cb.forEach(b => b.onclick = () => pick(b));
    pick(document.querySelector('.cbtn.on'));
  }

  // kits: pick a kit, its contents show beside the list
  const kb = document.querySelectorAll('.kbtn');
  kb.forEach(b => b.onclick = () => {
    kb.forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.kp').forEach(p => p.hidden = p.id !== b.dataset.k);
  });
})();
