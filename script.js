const SERVER = 'mc.ktens.me';

// copy IP buttons
for (const id of ['copy', 'copy2']) {
  const b = document.getElementById(id);
  b.addEventListener('click', async () => {
    const old = b.textContent;
    try { await navigator.clipboard.writeText(SERVER); b.textContent = 'Copied!'; }
    catch { b.textContent = SERVER; }
    setTimeout(() => (b.textContent = old), 1600);
  });
}

// mobile menu
const burger = document.getElementById('burger'), links = document.getElementById('links');
burger.addEventListener('click', () => burger.setAttribute('aria-expanded', links.classList.toggle('open')));
links.addEventListener('click', () => { links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); });

// scroll reveal
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.rv').forEach(el => io.observe(el));

// live status via mcstatus.io (public API; falls back to "offline" text on any failure)
(async () => {
  const dot = document.getElementById('dot'), t = document.getElementById('stText'), v = document.getElementById('stVer'), n = document.getElementById('online');
  try {
    const r = await fetch(`https://api.mcstatus.io/v2/status/java/${SERVER}`);
    const d = await r.json();
    if (!d.online) throw 0;
    dot.classList.add('ok');
    t.textContent = `Online · ${d.players.online}/${d.players.max} players`;
    v.textContent = d.version?.name_clean || '';
    n.textContent = d.players.online;
  } catch {
    t.textContent = 'Server offline or unreachable';
    n.textContent = '0';
  }
})();
