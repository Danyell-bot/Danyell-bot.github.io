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
