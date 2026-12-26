/* The mascots: stickers in shared/art, picked by mood and by stage. Credits are on the Terms page. */
const Mascot = (() => {
  const BASE = typeof document == "undefined" ? "" : new URL("art/", document.currentScript.src).href;
  /* moods any stage can use */
  const ANY = {
    happy: "starry love peace headphones eating", smug: "smug smirk sideeye showoff scheming", laugh: "laugh poke bleh bonk", shock: "panic shy mesmerizer",
    cry: "cry coffee puppy", glasses: "racing rocker ninja judging pirate", dead: "sleepy sigh nope grumpy"
  };
  /* Easy to Brutal: outfits in the stage's colour */
  const STAGE = [
    { happy: "matcha mintchoco dino starry love peace", laugh: "matcha-fail laugh poke bleh" },
    { happy: "snow ocean cloud berry silver astronaut", smug: "snow-tease", laugh: "snow-tease laugh", dead: "neko bunny" },
    { happy: "gold honey lemonade autumn bee chocolate", smug: "gold-smug", laugh: "sunset sunset-tease", cry: "cry latte", dead: "potato onigiri", glasses: "rainy brazil racing" },
    { happy: "galaxy lavender neon cottoncandy sakura rainbow", smug: "galaxy-smug sakura-smug", laugh: "neon-bonk", dead: "lavender-judge", glasses: "witch" },
    { happy: "rose strawberry peach vampire", smug: "devil zatsune", laugh: "zatsune-laugh strawberry-laugh", dead: "zatsune-doll zatsune", glasses: "pirate ghost" }
  ];
  const TETO = { happy: "bread chimera box shark toast frog baker shrimp loaf pirate peace", smug: "smug sideeye scheming flip judging nope", laugh: "laugh bleh wink poke bonk", cry: "mesmerizer angry sigh grumpy" };
  /* movie rounds have their own pair: Cut the director (an outfit for every stage) and Pop the popcorn */
  const CUT = ["dino", "space", "west", "wizard", "devil"], POP = { happy: "wave throw", smug: "smug scheme glasses", laugh: "laugh throw", shock: "shock", cry: "cry angry" }, BOTH = "five argue ride steal hug", PRE = { t: "teto-", d: "duo-", c: "cut-", p: "pop-", b: "both-" };
  const DUO = "friends stolenleek stolenbread bonk hats bicker headpat piggyback leekbread";
  const any = a => a[Math.floor(Math.random() * a.length)];
  const visit = (art, side = "right", low = false, ms = 3000) => {
    document.querySelectorAll(".visit").forEach(e => e.remove()); const d = document.createElement("div"), x = side == "right" ? 1 : -1; d.className = "visit"; d.innerHTML = art;
    d.style.cssText = `position:fixed;z-index:4;pointer-events:none;width:${low ? "clamp(108px,20vmin,190px)" : "clamp(108px,22vmin,230px)"};${side}:${low ? "4%" : 0};${low ? "bottom:0" : "top:16%"}`;
    const off = low ? "translateY(105%)" : `translateX(${105 * x}%) rotate(${-10 * x}deg)`, on = low ? "none" : `translateX(${16 * x}%) rotate(${-10 * x}deg)`;
    document.body.append(d); d.animate([{ transform: off }, { transform: on, offset: .12 }, { transform: low ? "rotate(3deg)" : on, offset: .4 }, { transform: low ? "rotate(-3deg)" : on, offset: .7 }, { transform: on, offset: .88 }, { transform: off }], { duration: ms, easing: "ease-in-out", fill: "both" }).onfinish = () => d.remove();
  };
  /* the next sticker for each mood is fetched ahead, so a reaction never pops in blank; no repeats in a row */
  const ready = {}, last = {}, img = n => `<img src="${BASE}${n}.webp" alt="" draggable="false" style="display:block;width:100%;aspect-ratio:1;object-fit:contain;object-position:50% 100%">`;
  const queue = (key, names) => { const l = names.split(" "), n = any(l.length > 1 ? l.filter(x => x != last[key]) : l); last[key] = n; ready[key] = n; new Image().src = `${BASE}${PRE[key[0]] || ""}${n}.webp`; return n };
  const next = (key, names, pre = "") => { const n = ready[key] || queue(key, names); queue(key, names); return img(pre + n) };
  const pool = (m, k) => (STAGE[k] || STAGE[0])[m] || ANY[m] || ANY.happy;
  let warm = -1, warmC = -1;
  const api = {
    visit, STAGE, ANY, TETO, DUO, CUT, POP, BOTH, movie: 0,
    miku: (mood = "happy", k = 0) => { if (warm != k) { warm = k; for (const m in ANY) if (m != mood) ready["m" + k + m] || queue("m" + k + m, pool(m, k)) } return next("m" + k + mood, pool(mood, k)) },
    teto: (mood = "happy") => next("t" + mood, TETO[mood] || TETO.happy, "teto-"),
    duo: () => next("d", DUO, "duo-"),
    cut: (mood = "happy", k = 0) => { if (warmC != k) { warmC = k; for (const m in ANY) if (m != mood) queue("c" + k + m, CUT[k] + "-" + m) } return next("c" + k + mood, CUT[k] + "-" + mood, "cut-") },
    pop: (mood = "happy") => next("p" + mood, POP[mood] || POP.happy, "pop-"),
    both: () => next("b", BOTH, "both-"),
    loaf: `<svg viewBox="0 0 300 90" width="100%" aria-hidden="true"><path d="M10 60Q4 30 40 24L240 8q44 0 50 24t-34 32L56 82Q18 86 10 60z" fill="#e0a052" stroke="#140d0a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 58Q24 40 52 38L238 22q30 0 38 12" stroke="#f6cf8e" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M70 34l22 30M120 29l22 30M170 25l22 30M220 20l20 28" stroke="#fbe6bb" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 34l22 30M120 29l22 30M170 25l22 30M220 20l20 28" stroke="#a9692a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  };
  if (typeof document != "undefined") {
    document.querySelectorAll("[data-miku]").forEach(e => { const k = Math.floor(Math.random() * 5); e.innerHTML = img(any(STAGE[k].happy.split(" "))) });
    /* Teto drops by on the menus, sometimes with company */
    const off = () => { try { return JSON.parse(localStorage.gta_fx).fun === false } catch { return false } }; // the Distractions switch in Guess the Show
    const drop = () => { const v = document.body.dataset.view; if (!off() && !document.hidden && (!v || v == "setup") && !document.body.classList.contains("sheet") && !document.querySelector("dialog[open]")) visit(Math.random() < api.movie ? Math.random() < .5 ? api.both() : api.pop(any(["happy", "smug", "laugh"])) : Math.random() < .35 ? api.duo() : api.teto(any(["happy", "smug", "laugh"])), any(["left", "right"]), true, 3400) };
    setTimeout(drop, 9000); setInterval(drop, 32000);
  }
  return api;
})();
if (typeof module != "undefined") module.exports = Mascot;
