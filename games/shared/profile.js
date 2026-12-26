/* One player profile for every game: a username and scores, kept in this browser only and only after the player agrees.
   Games call Me.add("song", points, maximum) at the end of a run. */
const Me = (() => {
  const KEY = "kt_me", NO = "kt_me_no", ALSO = ["gts-hist", "gts_daily", "so1", KEY]; // ALSO: scores the games keep on their own, wiped together with the profile
  const GAMES = { song: "Guess the Song", saveone: "Save One", anime: "Guess the Anime" }, A = "Sleepy Turbo Cosmic Sneaky Fluffy Mighty Tiny Lucky Grumpy Neon Spicy Dizzy Golden Silent Jolly Pixel Rowdy Velvet Wobbly Sunny".split(" "), B = "Leek Baguette Senpai Onigiri Mecha Ramen Tanuki Kitsune Mochi Ronin Comet Encore Falsetto Karaoke Vinyl Tempo Dango Slime Shuriken Neko".split(" ");
  const get = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }, n = v => Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0, pick = a => a[Math.floor(Math.random() * a.length)];
  /* storage can be edited or half-written, so only take what makes sense */
  const load = () => { const p = get(KEY); if (!p || typeof p.name != "string" || !/^\w{3,30}$/.test(p.name)) return null; const g = {}; for (const k in GAMES) { const x = p.g && p.g[k]; if (x) g[k] = { runs: n(x.runs), total: n(x.total), best: n(x.best), of: n(x.of), won: typeof x.won == "string" ? x.won.slice(0, 120) : "" } } return { name: p.name, g } };
  const agree = () => { const p = load() || { name: pick(A) + pick(B) + (10 + Math.floor(Math.random() * 90)), g: {} }; if (!put(KEY, p)) return null; try { localStorage.removeItem(NO) } catch { } return p };
  const add = (game, points, max, won) => {
    const p = load(); if (!p || !GAMES[game]) return false; const x = p.g[game] ||= { runs: 0, total: 0, best: 0, of: 0, won: "" }; x.runs++; x.total += n(points);
    if (max && (!x.of || points / max > x.best / x.of || points / max == x.best / x.of && max > x.of)) { x.best = n(points); x.of = n(max) } if (won) x.won = String(won); return put(KEY, p) && (draw(), true); // best is the best share, so long runs don't always win
  };
  const wipe = () => { for (const k of ALSO) try { localStorage.removeItem(k) } catch { } put(NO, 1) };
  let draw = () => { }; const api = { load, agree, add, wipe, declined: () => !!get(NO), decline: () => put(NO, 1) };
  if (typeof document == "undefined") return api;

  /* ---------- the button, the question and the panel ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt() + ";"), num = v => v.toLocaleString("en-US"), W = 'style="width:20px;height:20px" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" viewBox="0 0 24 24" aria-hidden="true"';
  document.head.insertAdjacentHTML("beforeend", `<style>
.meb{margin-left:auto;display:inline-flex;align-items:center;gap:8px;height:40px;max-width:46vw;padding:0 12px;border-radius:12px;border:1px solid #ffffff1f;background:#1f1815;color:var(--fg);font-family:inherit;font-size:.88rem;font-weight:600;line-height:1;cursor:pointer}.meb:hover{background:#30261f}.meb svg{flex:none}.meb span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
body[data-view]:not([data-view=setup]) :is(.meb,.meq){display:none}
.meq,.med{color:var(--fg);background:linear-gradient(180deg,#261c18,#171110);border:1px solid #ffffff2b;border-radius:18px;font-family:inherit;font-size:15px;line-height:1.45;box-sizing:border-box}
.meq{position:fixed;z-index:6;right:max(20px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));width:min(390px,100vw - 24px);padding:18px;box-shadow:0 24px 70px #000c;animation:meq .4s cubic-bezier(.2,.9,.3,1) both}@keyframes meq{from{transform:translateY(30px);opacity:0}}
.meq b,.med h2{display:block;margin:0;font-size:1.12rem;font-weight:700}.meq p,.med p{margin:6px 0 14px;color:#cbbcae;font-size:.92rem}.mer{display:flex;gap:10px}.mer button{flex:1;height:44px;border-radius:12px;border:1px solid #ffffff24;background:#ffffff12;color:inherit;font-family:inherit;font-size:.94rem;font-weight:600;cursor:pointer}.mer button:hover{background:#ffffff20}.mer .y{border:0;background:linear-gradient(135deg,var(--t1,#ffb454),var(--t2,#ff6b57));color:#1b0f07}.mer .y:hover{filter:brightness(1.07)}
.med{width:min(440px,100vw - 24px);max-height:calc(100dvh - 24px);overflow:auto;padding:20px}.med::backdrop{background:#000b}.med h2{font-size:1.5rem;letter-spacing:-.02em;overflow-wrap:anywhere}.med dl{margin:14px 0 18px}.med dl>div{display:grid;grid-template-columns:1fr auto;gap:2px 14px;padding:11px 0;border-top:1px solid #ffffff17}.med dt{font-weight:600}.med dd{margin:0;text-align:right;font-weight:700;font-variant-numeric:tabular-nums}.med small{grid-column:1/-1;color:#b3a496;font-size:.84rem;overflow-wrap:anywhere}.meh{display:flex;align-items:center;gap:14px}.meh>div:first-child{width:92px;flex:none;margin:-8px 0 -4px -6px}.meh p{margin:2px 0 0}
@media(min-width:900px) and (min-height:521px){.meq{left:20px;right:20px;bottom:14px;width:min(900px,100vw - 40px);margin:auto;padding:12px 16px;display:flex;align-items:center;gap:20px}.meq p{flex:1;margin:0;font-size:.88rem;line-height:1.35}.meq b{flex:none}.meq .mer button{padding:0 16px;white-space:nowrap}}
@media(max-height:520px) and (min-width:541px){.meq{left:12px;right:auto;bottom:12px;width:min(390px,45vw);padding:14px}}
@media(max-width:540px){.meq{right:12px;left:12px;bottom:auto;top:calc(env(safe-area-inset-top) + 66px);width:auto}.meb span{display:none}.meb{padding:0 10px}.med .mer button{font-size:.88rem;padding:0 8px}}
</style>`);
  const btn = document.createElement("button"), dlg = document.createElement("dialog"); btn.className = "meb"; btn.type = "button"; dlg.className = "med"; dlg.setAttribute("aria-label", "Your scores"); document.querySelector(".top .brand").after(btn); document.body.append(dlg);
  const ASK = `<b>Save your scores?</b><p>You get a username, and your scores from every game stay in this browser. No sign-up. We never see them, and you can delete them any time.</p><div class="mer"><button type="button" data-me="yes" class="y">Save my scores</button><button type="button" data-me="no">No thanks</button></div>`;
  const row = (k, p) => {
    const x = p.g[k], r = [], yrs = k == "saveone" ? Object.keys(get("so1") || {}).length : 0, day = k == "song" ? get("gts_daily") : null;
    if (x && x.runs && k != "saveone") r.push(x.runs + (x.runs == 1 ? " game" : " games"), num(x.total) + " points in total"); if (yrs) r.push(yrs + (yrs == 1 ? " year saved" : " years saved")); if (x && x.won) r.push("1v1 winner: " + x.won); if (day && n(day.streak) > 1) r.push(n(day.streak) + "-day Daily streak");
    return `<div><dt>${GAMES[k]}</dt><dd>${x && x.of ? `${num(x.best)} / ${num(x.of)}` : ""}</dd><small>${esc(r.join(" · ")) || "Not played yet"}</small></div>`;
  };
  const panel = () => { const p = load(); dlg.innerHTML = p ? `<div class="meh">${typeof Mascot == "undefined" ? "" : `<div>${Mascot.miku("happy", Object.values(p.g).length % 5)}</div>`}<div><h2>${esc(p.name)}</h2><p>${num(Object.values(p.g).reduce((s, x) => s + x.total, 0))} points</p></div></div><dl>${Object.keys(GAMES).map(k => row(k, p)).join("")}</dl><div class="mer"><button type="button" data-me="close" class="y">Done</button><button type="button" data-me="del">Delete my scores</button></div>` : ASK };
  draw = () => { const p = load(); btn.innerHTML = `<svg ${W}><circle cx="12" cy="8" r="3.800"/><path d="M4.500 20c.6-4 3.600-6 7.500-6s6.900 2 7.500 6"/></svg><span>${p ? esc(p.name) : "Save scores"}</span>`; btn.setAttribute("aria-label", p ? `Your scores, ${p.name}` : "Save your scores") };
  btn.onclick = () => { document.querySelector(".meq")?.remove(); panel(); dlg.showModal() };
  const act = (e, box) => {
    const b = e.target.closest("[data-me]"), k = b && b.dataset.me; if (!k) { if (e.target == dlg) dlg.close(); return }
    if (k == "yes") { const p = agree(); draw(); if (!p) { box.querySelector("p").textContent = "This browser is blocking storage, so scores can't be saved here."; return } if (box == dlg) return panel(); box.innerHTML = `<b>You're ${esc(p.name)}</b>`; setTimeout(() => box.remove(), 2600) }
    if (k == "no") { api.decline(); box == dlg ? dlg.close() : box.remove() } if (k == "close") dlg.close();
    if (k == "del") { if (b.dataset.sure) { wipe(); location.reload() } else { b.dataset.sure = 1; b.textContent = "Really delete?"; dlg.querySelector("dl").innerHTML = `<div><dt>This deletes your username, scores, Daily streak and saved songs, and stops saving.</dt></div>` } }
  };
  dlg.onclick = e => act(e, dlg); draw();
  if (!load() && !api.declined()) { const q = document.createElement("div"); q.className = "meq"; q.setAttribute("role", "region"); q.setAttribute("aria-label", "Save your scores?"); q.innerHTML = ASK; q.onclick = e => act(e, q); document.body.append(q) }
  return api;
})();
if (typeof module != "undefined") module.exports = Me;
