const SERVER = 'mc.ktens.me';
const $ = id => document.getElementById(id);

$('copy').onclick = async () => {
  let said = 'Copied. See you in there.';
  try { await navigator.clipboard.writeText(SERVER); } catch { said = SERVER; }
  $('copy').textContent = said;
  setTimeout(() => ($('copy').textContent = 'Copy ' + SERVER), 1800);
};

// live player count (mcstatus.io); says nothing if the lookup itself fails
fetch(`https://api.mcstatus.io/v2/status/java/${SERVER}`).then(r => r.json()).then(d => {
  $('status').textContent = d.online ? `${d.players.online} of ${d.players.max} online` : 'Offline right now';
}).catch(() => {});

document.querySelectorAll('[data-next]').forEach(a => a.addEventListener('click', () => {
  $('nextText').textContent = a.dataset.next;
  $('next').hidden = false;
}));
$('nextX').onclick = () => ($('next').hidden = true);
