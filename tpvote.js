(function () {
  const COOKIE = "tp_vote";
  const items = (window.TP_PAGES || []).filter(p => p.cat === "TP Movements").sort((a, b) => a.url < b.url ? -1 : 1);
  if (items.length < 2) return;

  const css = `
  #tpv{box-sizing:border-box;width:270px;height:410px;margin:1rem auto;overflow:auto;padding:.7rem;background:var(--bg-card);color:var(--text);border:1px solid var(--border);text-align:center;font-size:.85rem;font-family:var(--font-family)}
  #tpv::before{content:"Party Duel";display:block;font-size:.65rem;letter-spacing:.1em;text-transform:uppercase;color:var(--text-muted);margin-bottom:.4rem}
  #tpv{container-type:inline-size;max-width:calc(100% - 16px)}
  @media (min-width:641px){#tpv{position:fixed;z-index:90;top:80px;right:8px;margin:0;padding:.4rem;box-shadow:0 4px 16px rgba(0,0,0,.18);width:clamp(180px,calc((100vw - 1260px)/2 - 24px),270px);height:min(520px,calc(100vh - 95px))}#tpv.min{height:auto}}
  #tpv.min>:not(.hide){display:none}
  #tpv .hide{float:right;margin:0;font-size:1rem;line-height:1}
  @container (max-width:220px){#tpv .pair{grid-template-columns:1fr}#tpv .pick{min-height:115px;font-size:.78rem}#tpv img,#tpv .ph{width:56px;height:56px}#tpv ol{padding-left:1.6rem}}
  #tpv .col{display:flex;flex-direction:column;align-items:center;gap:.25rem;min-width:0}
  #tpv .info{font-size:.72rem;border:1px solid var(--border);border-radius:999px;padding:.05rem .6rem;text-decoration:none}
  #tpv .pair{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin:.6rem 0}
  #tpv .pick{display:flex;flex-direction:column;align-items:center;gap:.4rem;min-width:0;width:100%;flex:1;min-height:170px;line-height:1.25;hyphens:auto;padding:.5rem;border:2px solid var(--border);border-radius:10px;background:var(--bg-sidebar);color:var(--text);cursor:pointer;font:inherit;overflow:hidden;overflow-wrap:anywhere;transition:transform .15s}
  #tpv .pick:hover{transform:scale(1.04);border-color:var(--accent)}
  #tpv img,#tpv .ph{width:80px;height:80px;object-fit:contain;flex-shrink:0}
  #tpv .ph{display:flex;align-items:center;justify-content:center;font-size:1.6rem;border:1px dashed var(--border);border-radius:8px}
  #tpv .small{background:none;border:0;color:var(--link);cursor:pointer;font:inherit;margin:0 .4rem}
  #tpv ol{text-align:left;padding-left:2.2rem}
  #tpv progress{width:100%}`;
  document.head.appendChild(document.createElement("style")).textContent = css;

  const box = document.createElement("aside");
  box.id = "tpv";
  document.body.insertBefore(box, document.querySelector(".site-footer"));

  // Saved as: seed.count.picks (one character per vote)
  function load() {
    const m = document.cookie.match(new RegExp("(?:^|; )" + COOKIE + "=(\\d+)\\.(\\d+)\\.([01]*)"));
    if (m && +m[2] === items.length) return { seed: +m[1], picks: m[3] };
    return { seed: 1 + Math.floor(Math.random() * 2147483646), picks: "" };
  }
  function save() {
    document.cookie = COOKIE + "=" + state.seed + "." + items.length + "." + state.picks + "; max-age=31536000; path=/; SameSite=Lax";
  }
  let state = load();

  function replay() {
    let s = state.seed;
    const queue = items.map((_, i) => i);
    for (let i = queue.length - 1; i > 0; i--) {
      s = (s * 48271) % 2147483647;
      const j = s % (i + 1);
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    const out = [];
    for (const c of state.picks) {
      const a = queue.shift(), b = queue.shift();
      queue.push(c === "0" ? a : b);
      out.push(c === "0" ? b : a);
    }
    return { queue, out };
  }

  const logos = {};
  function logo(p, holder) {
    logos[p.url] = logos[p.url] || fetch(p.url).then(r => r.text()).then(t => {
      const img = new DOMParser().parseFromString(t, "text/html").querySelector(".infobox-logo img");
      return img ? new URL(img.getAttribute("src"), new URL(p.url, location.href)).href : "";
    }).catch(() => "");
    logos[p.url].then(src => {
      if (!src) return;
      const img = new Image();
      img.alt = "";
      img.onload = () => holder.replaceWith(img);
      img.src = src;
    });
  }

  function el(tag, text, cls, parent) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    (parent || box).appendChild(e);
    return e;
  }
  function button(text, action) {
    const b = el("button", text, "small");
    b.type = "button";
    b.onclick = action;
  }

  function draw() {
    const { queue, out } = replay();
    const total = items.length - 1, done = state.picks.length;
    box.textContent = "";
    if (queue.length > 1) {
      el("strong", "Which do you like more?");
      const pair = el("div", "", "pair");
      [0, 1].forEach(side => {
        const p = items[queue[side]];
        const col = el("div", "", "col", pair);
        const b = el("button", "", "pick notranslate", col);
        b.type = "button";
        logo(p, el("span", "🏳️", "ph", b));
        el("span", p.title, "", b).style.fontSize = p.title.length > 40 ? ".85em" : "";
        const info = el("a", "ⓘ Read about it", "info", col);
        info.href = p.url; info.target = "_blank"; info.rel = "noopener";
        b.onclick = () => { state.picks += side; save(); draw(); };
      });
      const bar = el("progress"); bar.max = total; bar.value = done;
      el("div", done + " of " + total + " duels");
      if (done) button("↩ Undo", () => { state.picks = state.picks.slice(0, -1); save(); draw(); });
    } else {
      el("strong", "🏆 Your ranking");
      const list = el("ol");
      [queue[0], ...out.slice().reverse()].forEach(i => {
        const a = el("a", items[i].title, "", el("li", "", "", list));
        a.href = items[i].url;
      });
    }
    button("Restart", () => {
      if (!confirm("Erase your votes and start again?")) return;
      state.seed = 1 + Math.floor(Math.random() * 2147483646); state.picks = ""; save(); draw();
    });
  }

  // Small button that folds the box away when it covers something
  const redraw = draw;
  let folded = false;
  try { folded = localStorage.getItem("tp-vote-min") === "1"; } catch (e) {}
  function fold() {
    box.classList.toggle("min", folded);
    const b = document.createElement("button");
    b.type = "button"; b.className = "small hide"; b.textContent = folded ? "+" : "–";
    b.setAttribute("aria-label", folded ? "Show game" : "Hide game");
    b.onclick = () => { folded = !folded; try { localStorage.setItem("tp-vote-min", folded ? "1" : "0"); } catch (e) {} draw(); };
    box.prepend(b);
  }
  draw = function () { redraw(); fold(); };
  draw();
})();
