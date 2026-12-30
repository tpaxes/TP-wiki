(function () {
  const COOKIE = "tp_vote";
  const items = (window.TP_PAGES || []).filter(p => p.cat === "TP Movements").sort((a, b) => a.url < b.url ? -1 : 1);
  if (items.length < 2) return;

  const css = `
  #tpv,#tpvOpen{position:fixed;right:12px;z-index:90;font-family:var(--font-family)}
  #tpvOpen{bottom:12px;border:0;border-radius:999px;padding:.6rem 1rem;background:var(--accent);color:var(--bg-card);cursor:pointer;font:inherit}
  #tpv{bottom:64px;width:260px;height:390px;max-height:calc(100vh - 130px);overflow:auto;padding:.7rem;background:var(--bg-card);color:var(--text);border:1px solid var(--border);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.2);text-align:center;font-size:.85rem}
  #tpv[hidden]{display:none}
  #tpv .pair{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin:.6rem 0}
  #tpv .pick{display:flex;flex-direction:column;align-items:center;gap:.4rem;min-width:0;height:200px;padding:.5rem;border:2px solid var(--border);border-radius:10px;background:var(--bg-sidebar);color:var(--text);cursor:pointer;font:inherit;overflow:hidden;overflow-wrap:anywhere;transition:transform .15s}
  #tpv .pick:hover{transform:scale(1.04);border-color:var(--accent)}
  #tpv img,#tpv .ph{width:80px;height:80px;object-fit:contain;flex-shrink:0}
  #tpv .ph{display:flex;align-items:center;justify-content:center;font-size:1.6rem;border:1px dashed var(--border);border-radius:8px}
  #tpv .small{background:none;border:0;color:var(--link);cursor:pointer;font:inherit;margin:0 .4rem}
  #tpv ol{text-align:left;padding-left:2.2rem}
  #tpv progress{width:100%}`;
  document.head.appendChild(document.createElement("style")).textContent = css;

  const open = document.body.appendChild(document.createElement("button"));
  open.id = "tpvOpen"; open.type = "button"; open.textContent = "⚔️ Party Duel";
  const box = document.body.appendChild(document.createElement("div"));
  box.id = "tpv";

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
        const b = el("button", "", "pick notranslate", pair);
        b.type = "button";
        logo(p, el("span", "🏳️", "ph", b));
        el("span", p.title, "", b);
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
    button("Close", () => toggle(false));
  }

  function toggle(show) {
    box.hidden = !show;
    if (show) draw();
    try { localStorage.setItem("tp-vote-open", show ? "1" : "0"); } catch (e) {}
  }
  open.onclick = () => toggle(box.hidden);

  // Opens by itself only when the margin is wide enough to hold it
  let saved = null;
  try { saved = localStorage.getItem("tp-vote-open"); } catch (e) {}
  toggle(saved !== "0" && window.innerWidth >= 1820);
})();
