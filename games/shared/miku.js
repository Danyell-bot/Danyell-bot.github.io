/* Fan art, drawn for this site: Hatsune Miku in five outfits (one per difficulty) and Kasane Teto. Credits are on the Terms page.
   miku(mood, stage) and teto(mood) return an <svg> string. Moods: happy, smug, laugh, shock, cry, glasses, dead */
const Mascot = (() => {
  const K = "#140d0a", ln = (w = 5, c = K) => `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`, flip = s => `<g transform="matrix(-1 0 0 1 320 0)">${s}</g>`, both = s => s + flip(s);
  const SKIN = "#ffe9d9", BLUSH = "#ff8f8f";
  // hair, hair shade, hair shine, eye dark, eye light, trim, top, sleeve
  const LOOK = [
    { h: "#3dd1cb", d: "#1c97a3", l: "#b8fff4", e: "#0c6f80", i: "#62f2e4", t: "#27c4be", top: "#d5dde2", sl: "#23252e" },
    { h: "#d3efff", d: "#86bdea", l: "#ffffff", e: "#2a63c4", i: "#8fdcff", t: "#4b9cf0", top: "#ffffff", sl: "#dfeefb" },
    { h: "#ffa63d", d: "#d9641c", l: "#ffe6ab", e: "#7a3fb0", i: "#d9a2ff", t: "#7c43b8", top: "#3a2352", sl: "#2a183d" },
    { h: "#ffb5d6", d: "#e472ab", l: "#fff0f7", e: "#c2246e", i: "#ff9ccb", t: "#f0569b", top: "#fff3f8", sl: "#f7c3da" },
    { h: "#3a2c3d", d: "#1d1420", l: "#ff5563", e: "#a50f22", i: "#ff6a5e", t: "#e0243a", top: "#241a22", sl: "#150e14" }];
  const TETO = { h: "#e8475c", d: "#a81f3c", l: "#ffb3b0", e: "#8f1230", i: "#ff7d86", t: "#c22a48", top: "#5a5f6e", sl: "#5a5f6e" };

  /* eyes are drawn round 0,0 with the outer corner on the left */
  const at = (x, m, s) => `<g transform="translate(${x} 158) scale(${m} 1)">${s}</g>`, pair = (s, shine = "") => at(117, 1, s) + at(203, -1, s) + at(117, 1, shine) + at(203, 1, shine);
  const iris = o => `<path d="M-24 0Q-20-32 2-32 24-30 23 2 20 26 0 26-20 25-24 0z" fill="#fff"/><ellipse cy="-2" rx="17" ry="25" fill="${o.e}"/><path d="M-15 6a15 17 0 0 0 30 0Q0-6-15 6z" fill="${o.i}"/><ellipse cy="-4" rx="7" ry="11" fill="${K}"/>`;
  const shine = `<ellipse cx="-6" cy="-14" rx="6.500" ry="8" fill="#fff"/><circle cx="7" cy="11" r="3.600" fill="#fff"/>`;
  const lash = `<path d="M-30-2Q-22-34 4-34 22-33 25-16 10-27-6-24-20-20-22-6z" fill="${K}"/><path d="M-26-8l-9-5M-23-16l-8-8" ${ln(4)}/><path d="M-13 27q13 5 25-1" ${ln(3)} fill="none"/>`, brow = (a, b, y = -46) => `<path d="M-20 ${y + a}Q0 ${y - 8} 18 ${y + b}" ${ln(4.500)} fill="none"/>`;
  const FACE = {
    happy: o => pair(iris(o) + lash + brow(2, 0), shine) + `<path d="M143 192q17 7 34 0-2 21-17 21t-17-21z" fill="#b52f4a" ${ln(4.500)}/><path d="M151 208q9-7 18 0-9 8-18 0z" fill="#ff8a94"/>`,
    smug: o => pair(iris(o) + `<path d="M-26-4Q-21-33 2-33 25-31 25-9 0-14-26-4z" fill="${SKIN}"/><path d="M-32-1Q-8-15 26-9" ${ln(8)} fill="none"/><path d="M-13 27q13 5 25-1" ${ln(3)} fill="none"/>`, `<ellipse cx="-6" cy="-3" rx="5" ry="5" fill="#fff"/><circle cx="7" cy="12" r="3.200" fill="#fff"/>`) + `<path d="M98 122q18-10 36 0M184 112q18-10 38 4" ${ln(4.500)} fill="none"/><path d="M142 196q18 12 38-6" ${ln(5)} fill="none"/><path d="M168 197l5 9 4-13z" fill="#fff" ${ln(3)}/>`,
    laugh: () => pair(`<path d="M-24 8Q-2-30 22 6" ${ln(8)} fill="none"/>` + brow(0, 4, -40)) + `<path d="M134 188h52q-2 34-26 34t-26-34z" fill="#8d1f33" ${ln(4.500)}/><path d="M139 190h42l-2 7h-38z" fill="#fff"/><path d="M145 213q15-11 30 0-15 9-30 0z" fill="#ff8a94"/><path d="M86 172q-12 10-6 20 13-2 6-20zM234 172q12 10 6 20-13-2-6-20z" fill="#8edcff" ${ln(3)}/>`,
    shock: () => pair(`<ellipse cy="-2" rx="23" ry="27" fill="#fff" ${ln(5)}/><circle cy="-2" r="5" fill="${K}"/>` + brow(-4, -6, -44)) + `<path d="M148 196q12-9 24 0l5 20q-17 9-34 0z" fill="#8d1f33" ${ln(4.500)}/><path d="M212 188v14M224 186v18M236 188v12" ${ln(3, "#5b7fc4")}/>`,
    cry: o => pair(iris(o) + lash + brow(8, -6, -44) + `<path d="M-19 16h34v52q-16 12-34 0z" fill="#8edcff" opacity=".9"/>`, shine + `<path d="M-8 24v36M8 24v34" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`) + `<path d="M140 206q6-14 12-5t9 0 9 0 9 6" ${ln(5)} fill="none"/>`,
    glasses: o => `<path d="M84 136h62v26q0 20-20 20h-22q-20 0-20-20zM174 136h62v26q0 20-20 20h-22q-20 0-20-20zM146 146q14-7 28 0" fill="#fff" ${ln(6)}/><path d="M94 176l34-38h14l-36 42zM184 176l34-38h14l-36 42z" fill="${o.h}" opacity=".6"/><path d="M98 122l34 5M222 122l-34 5" ${ln(4.500)}/><path d="M146 200q16 5 30-6" ${ln(5)} fill="none"/>`,
    dead: () => pair(`<path d="M-15-14l28 30M13-14l-28 30" ${ln(8)}/>`) + `<path d="M138 200h42" ${ln(5)}/><path d="M160 201v14q9 9 17 0v-14z" fill="#ff8a94" ${ln(4)}/>`
  };
  /* long twin tails, lock lines and a lighter edge. Tips can fade to another colour */
  const tail = o => `<path d="M72 66C30 30-12 88 6 158 18 206 0 250-26 300H78C98 254 92 206 80 166 70 128 74 98 90 82z" fill="${o.h}" ${ln(6)}/><path d="M50 74C18 104 34 160 46 200 56 240 44 274 32 300H78C98 254 92 206 80 166 70 128 74 98 90 82z" fill="${o.d}"/><path d="M34 82C10 116 24 160 32 196 38 236 26 268 8 298M62 92C48 130 62 176 66 212 68 248 62 276 54 298" ${ln(3)} fill="none" opacity=".55"/><path d="M20 98q-10 24-2 54M24 176q6 22 2 42" ${ln(7, o.l)} fill="none" opacity=".85"/>`;
  /* tight coils that taper to a point */
  const drill = o => { let s = ""; for (let i = 6; i >= 0; i--) { const w = [44, 47, 44, 38, 30, 21, 12][i], y = 92 + i * 27, x = 40 - i * 1.500; s += `<path d="M${x - w} ${y}Q${x - w - 6} ${y + 20} ${x} ${y + 25} ${x + w + 6} ${y + 12} ${x + w} ${y - 12} ${x} ${y - 32} ${x - w} ${y}z" fill="${o.h}" ${ln(5)}/><path d="M${x - w * .5} ${y + 17}Q${x + w * .7} ${y + 19} ${x + w * .92} ${y - 7}L${x + w * .5} ${y + 2}z" fill="${o.d}"/><path d="M${x - w * .7} ${y + 1}q${w * .1} ${-10} ${w * .55} ${-12}" ${ln(5, o.l)} fill="none"/>` } return s };
  const TOPS = `<path d="M54 300Q60 246 134 228h52q74 18 80 72z" fill="${SKIN}" ${ln(5)}/>`;
  const body = (o, k) => k == 1 ? `<path d="M44 300Q50 240 134 226h52q84 14 90 74z" fill="#fff" ${ln(5)}/><path d="M160 250v50" ${ln(4, o.t)}/><circle cx="172" cy="282" r="5" fill="${o.t}"/><path d="M104 226q56 34 112 0l10 24q-66 38-132 0z" fill="${o.t}" ${ln(5)}/><path d="M110 244q50 26 100 0" ${ln(4, "#cfe8ff")} fill="none"/><path d="M186 254l28-6 8 52h-30z" fill="${o.t}" ${ln(5)}/><path d="M194 288h28" ${ln(4, "#cfe8ff")}/>`
    : TOPS + `<path d="M98 300Q92 250 130 230l30 20 30-20q38 20 32 70z" fill="${o.top}" ${ln(5)}/><path d="M130 228l30 24-22 18-20-30zM190 228l-30 24 22 18 20-30z" fill="${k == 0 ? "#f3f7f9" : o.top}" ${ln(4.500)}/><path d="M121 243l17 21 17-14M199 243l-17 21-17-14" ${ln(4, o.t)} fill="none"/>` + (k == 2 ? `<path d="M160 252l-22-9v20zM160 252l22-9v20z" fill="${o.h}" ${ln(4)}/>` : k == 3 ? `<path d="M160 256q-30-22-34 0t34 4q30 18 34-4t-34 0z" fill="${o.t}" ${ln(4)}/><path d="M156 262l-10 34M164 262l10 34" ${ln(6, o.t)}/>` : `<path d="M151 250h18l-4 12 11 38h-32l11-38z" fill="${o.t}" ${ln(4.500)}/>`) + (k == 0 ? `<text x="238" y="284" font-size="20" text-anchor="middle" style="fill:#e0457b">01</text>` : "");
  const fringe = o => `<path d="M58 170C38 66 92 14 160 14s122 52 102 156c-10-14-16-30-20-48-2 14-7 26-15 36-4-22-12-40-24-56 0 22-6 40-18 56-2-22-9-42-20-60-6 24-14 42-32 60-4-16-6-34-4-52-14 14-26 32-34 54-7-12-10-26-10-40-8 18-17 36-27 44z" fill="${o.h}" ${ln(6)}/><path d="M203 102c4 20 0 38-12 50-2-20-10-40-24-58M129 106c-2 14 0 28 4 42M95 118c0 10 2 22 6 32M242 122q-2-20-10-34" ${ln(4, o.d)} fill="none"/><path d="M82 82Q108 50 146 46M172 46q36 4 60 34" ${ln(10, o.l)} fill="none" opacity=".9"/><path d="M160 16q-6 22 2 46" ${ln(3)} fill="none" opacity=".45"/>`;
  const lock = o => `<path d="M72 112C52 150 54 196 74 232 84 204 92 172 90 128z" fill="${o.h}" ${ln(5)}/><path d="M80 134q-2 38-7 74" ${ln(4, o.d)} fill="none"/>`;
  const phones = (c, glow) => `<path d="M58 130C54 40 104 4 160 4s106 36 102 126" ${ln(13)} fill="none"/><path d="M58 128C54 42 104 5 160 5s106 37 102 123" ${ln(5, glow)} fill="none"/>` + both(`<rect x="42" y="122" width="30" height="50" rx="13" fill="${c}" ${ln(5)}/><rect x="49" y="133" width="11" height="28" rx="5.500" fill="${glow}"/>`) + `<path d="M58 170q8 30 46 32" ${ln(5)} fill="none"/><circle cx="108" cy="202" r="6" fill="${glow}" ${ln(4)}/>`;
  const tie = (a, b) => `<path d="M58 52l34 10-6 38-36-14z" fill="${a}" ${ln(5)}/><path d="M66 60l17 5-3 23-19-7z" fill="none" ${ln(4, b)}/>`;
  const flake = (x, y, r, c = "#fff") => [0, 60, 120].map(a => `<path d="M${x - r} ${y}h${2 * r}M${x - r * .55} ${y - r * .3}l${-r * .2} ${r * .3} ${r * .2} ${r * .3}M${x + r * .55} ${y - r * .3}l${r * .2} ${r * .3} ${-r * .2} ${r * .3}" transform="rotate(${a} ${x} ${y})" ${ln(4.500, c)} fill="none"/>`).join("");
  const EXTRA = [
    o => phones("#23252e", "#ff4f94") + both(tie("#23252e", "#ff4f94")),
    o => phones("#fff", "#4b9cf0") + both(`<circle cx="70" cy="74" r="25" fill="#4b9cf0" ${ln(5)}/>` + flake(70, 74, 17)),
    o => both(tie("#2a183d", "#ffd23f")) + `<path d="M46 74Q160 26 274 74q14 8 4 18Q160 48 42 92q-10-10 4-18z" fill="#4a2a6b" ${ln(6)}/><path d="M92 62Q118-2 128-34q30-34 78-30-28 16-28 34 34 40 50 90-68-26-136 2z" fill="#4a2a6b" ${ln(6)}/><path d="M95 55q64-24 128-2l5 13q-68-26-136 0z" fill="#ffd23f" ${ln(4.500)}/><path d="M160 22c16-10 34 0 32 16-2 14-16 18-32 18s-30-4-32-18c-2-16 16-26 32-16z" fill="#ff8a2b" ${ln(4.500)}/><path d="M144 34l5 6h-10zM176 34l5 6h-10zM144 46q16 8 32 0" ${ln(3)} fill="${K}"/>`,
    o => phones("#fff", "#f0569b") + both(`<path d="M70 70q-4 24-18 30M72 70q8 20 14 26" ${ln(5, "#5a8a3c")} fill="none"/><path d="M70 72q10-26 32-22-6 24-32 22z" fill="#8ccf5a" ${ln(4)}/><circle cx="50" cy="104" r="15" fill="#e8264f" ${ln(5)}/><circle cx="88" cy="100" r="15" fill="#e8264f" ${ln(5)}/><circle cx="45" cy="99" r="4" fill="#fff"/><circle cx="83" cy="95" r="4" fill="#fff"/>`),
    o => phones("#150e14", "#ff3d4f") + both(tie("#150e14", "#ff3d4f") + `<path d="M104 36Q74 8 84-34q14 30 48 46z" fill="#e0243a" ${ln(5.500)}/><path d="M92 0q10 16 28 24" ${ln(4, "#ff9a90")} fill="none"/>`)];
  const tips = `<path d="M8 214l8 26 10-34 10 36 14-40 10 38 10-32 8 26 10-22q6 48-12 86H-22Q2 256 8 214z" fill="#e0243a"/><path d="M88 212q4 48-10 88M8 214Q2 256-26 300" ${ln(6)} fill="none"/>`;
  const draw = (o, k, mood, back, extra) => `<svg viewBox="-30 -72 380 372" width="100%" aria-hidden="true">${both(back)}${both(`<path d="M76 120Q50 210 84 300h50V120z" fill="${o.d}"/>`)}${body(o, k)}<path d="M140 206h40v24q-20 16-40 0z" fill="#f3c4ab"/>
<path d="M76 108C72 160 92 196 132 214q28 14 56 0c40-18 60-54 56-106Q160 60 76 108z" fill="${SKIN}" ${ln(5)}/><path d="M80 112Q160 62 240 112l-2 22Q160 96 82 134z" fill="#f3c4ab" opacity=".7"/>
<g fill="${BLUSH}" opacity=".5"><ellipse cx="100" cy="190" rx="13" ry="7"/><ellipse cx="220" cy="190" rx="13" ry="7"/></g>${both(lock(o))}${fringe(o)}${FACE[mood](o)}${extra}</svg>`;
  /* someone leans in from the edge (game results) or a bottom corner (menus) and leaves again. Never blocks a tap */
  const visit = (art, side = "right", low = false, ms = 3000) => {
    document.querySelectorAll(".visit").forEach(e => e.remove()); const d = document.createElement("div"), x = side == "right" ? 1 : -1; d.className = "visit"; d.innerHTML = art;
    d.style.cssText = `position:fixed;z-index:4;pointer-events:none;width:${low ? "clamp(108px,20vmin,190px)" : "clamp(108px,22vmin,230px)"};${side}:${low ? "4%" : 0};${low ? "bottom:0" : "top:16%"}`;
    const off = low ? "translateY(105%)" : `translateX(${105 * x}%) rotate(${-10 * x}deg)`, on = low ? "none" : `translateX(${16 * x}%) rotate(${-10 * x}deg)`;
    document.body.append(d); d.animate([{ transform: off }, { transform: on, offset: .12 }, { transform: low ? "rotate(3deg)" : on, offset: .4 }, { transform: low ? "rotate(-3deg)" : on, offset: .7 }, { transform: on, offset: .88 }, { transform: off }], { duration: ms, easing: "ease-in-out", fill: "both" }).onfinish = () => d.remove();
  };
  const any = a => a[Math.floor(Math.random() * a.length)];
  const api = {
    visit,
    miku: (mood = "happy", k = 0) => { const o = LOOK[k] || LOOK[0]; return draw(o, k, mood, tail(o) + (k == 4 ? tips : ""), EXTRA[k](o)) },
    teto: (mood = "happy") => draw(TETO, 5, mood, drill(TETO), phones("#3a3d49", "#ff5a78") + both(tie("#3a3d49", "#ff5a78"))),
    loaf: `<svg viewBox="0 0 300 90" width="100%" aria-hidden="true"><path d="M10 60Q4 30 40 24L240 8q44 0 50 24t-34 32L56 82Q18 86 10 60z" fill="#e0a052" ${ln(6)}/><path d="M22 58Q24 40 52 38L238 22q30 0 38 12" ${ln(6, "#f6cf8e")} fill="none"/><path d="M70 34l22 30M120 29l22 30M170 25l22 30M220 20l20 28" ${ln(9, "#fbe6bb")}/><path d="M70 34l22 30M120 29l22 30M170 25l22 30M220 20l20 28" ${ln(2, "#a9692a")}/></svg>`
  };
  if (typeof document != "undefined") {
    document.querySelectorAll("[data-miku]").forEach(e => e.innerHTML = api.miku("happy", Math.floor(Math.random() * 5)));
    /* Teto drops by on the menus */
    const drop = () => { const v = document.body.dataset.view; if (!document.hidden && (!v || v == "setup") && !document.body.classList.contains("sheet") && !document.querySelector("dialog[open]")) visit(api.teto(any(["happy", "smug", "laugh"])), any(["left", "right"]), true, 3400) };
    setTimeout(drop, 9000); setInterval(drop, 32000);
  }
  return api;
})();
if (typeof module != "undefined") module.exports = Mascot;
