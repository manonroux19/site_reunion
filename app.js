"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const IC = { today: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z", plan: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  acts: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z", map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01", sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  sunset: "M17 18a5 5 0 0 0-10 0M12 9V2M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M16 5l-4 4-4-4", moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
  go: "M3 11l19-9-9 19-2-8-8-2z", check: "M5 13l4 4L19 7", search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3", img: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01" };
const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const TABS = [["home", "today", "Jour"], ["plan", "plan", "Planning"], ["acts", "acts", "Activités"], ["map", "map", "Carte"], ["info", "info", "Infos"]];
const ZN = { 1: "Sud", 2: "Cilaos", 3: "Ouest", 4: "Est" }, BASE = { 1: "Saint-Pierre", 2: "Cilaos", 3: "Saint-Gilles", 4: "Saint-Benoît" };
const MOIS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"], JOURS = ["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("reu_" + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem("reu_" + k, JSON.stringify(v)); } catch (e) {} } };
const A = Object.fromEntries(DATA.acts.map(a => [a.id, a])), DAYS = DATA.days, LIVE = DATA.acts.filter(a => !a.ec);
let done = new Set(store.get("done", [])), packed = new Set(store.get("pack2", []));
const ds = d => new Date(d + "T12:00:00"), wd = d => JOURS[ds(d).getDay()], short = d => `${ds(d).getDate()} ${MOIS[ds(d).getMonth()].slice(0, 4)}.`;
const maps = q => "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" + encodeURIComponent(q);
const now = new URLSearchParams(location.search).get("date") || new Date().toLocaleDateString("sv");
const first = DAYS[0].date, last = DAYS[DAYS.length - 1].date, inTrip = now >= first && now <= last;
const zb = b => b.includes("Pierre") ? 1 : b.includes("Cilaos") ? 2 : b.includes("Gilles") ? 3 : b.includes("Beno") ? 4 : 0;
let S = { tab: "home", day: Math.max(0, DAYS.findIndex(d => d.date === now)), vi: 0, zone: 0, flt: "", q: "", mz: 0, it: 0 };
// où chaque activité est prévue
const PLAN = {};
DAYS.forEach(d => d.v.forEach(v => { v.ids.forEach(i => (PLAN[i] = PLAN[i] || []).push([d.date, v.lab, 0])); v.opt.forEach(i => (PLAN[i] = PLAN[i] || []).push([d.date, v.lab, 1])); }));
const lgOf = d => DATA.logs.find(l => d.date >= l.du && d.date < l.au);
const chips = (ids, o) => ids.length ? `<div class="chips">${ids.map(i => `<button class="chip ${o ? "o" : ""} ${done.has(i) ? "dn" : ""}" data-act="${i}"><i>${done.has(i) ? ic("check", 14) : i}</i>${esc(A[i].nom.split(/[:(]/)[0].trim())}</button>`).join("")}</div>` : "";

function viewHome() {
  const d = DAYS[S.day], v = d.v[Math.min(S.vi, d.v.length - 1)], lg = lgOf(d), t = ds(d.date), z = zb(d.base);
  const j = Math.round((ds(first) - ds(now)) / 864e5);
  const steps = [["sun", "Matin", v.matin], ["sunset", "Après-midi", v.apm], ["moon", "Soir", v.soir]].filter(s => s[2]);
  return `${!inTrip && now < first ? `<div class="tag" style="background:var(--ox);color:#F9DFC6;margin:0 0 10px">J-${j} avant le départ</div>` : ""}
  <section class="hero z${z}"><div class="hrow"><button class="nb" data-nav="-1" aria-label="Jour précédent" ${S.day === 0 ? "disabled" : ""}>‹</button><span class="eyebrow">${wd(d.date)}${d.date === now ? " · aujourd'hui" : ""}</span><button class="nb" data-nav="1" aria-label="Jour suivant" ${S.day === DAYS.length - 1 ? "disabled" : ""}>›</button></div>
  <div class="big">${t.getDate()}</div><div class="mon">${MOIS[t.getMonth()]} 2027</div><span class="tag">${esc(d.base)}</span><span class="tag g">Jour ${S.day + 1} / ${DAYS.length}</span></section>
  ${d.v.length > 1 ? `<div class="seg">${d.v.map((x, i) => `<button class="${i === S.vi ? "on" : ""}" data-vi="${i}">${esc(x.lab)}<small>${esc(x.sub)}</small></button>`).join("")}</div>` : ""}
  <div class="card"><div class="tl">${steps.map(s => `<div class="step"><span class="dot">${ic(s[0], 20)}</span><b>${s[1]}</b>${esc(s[2])}</div>`).join("")}</div></div>
  ${v.ids.length ? `<h3>Au programme</h3>${chips(v.ids)}` : ""}${v.opt.length ? `<h3>Facultatif</h3>${chips(v.opt, 1)}` : ""}
  ${v.route ? `<h3>Route</h3><div class="card">${esc(v.route)}</div>` : ""}${v.plan ? `<h3>À prévoir · plan B</h3><div class="card">${esc(v.plan)}</div>` : ""}
  ${lg ? `<h3>Logement</h3><div class="card"><b>${esc(lg.nom)}</b><br>${esc(lg.adr)}<br><a class="btn" href="${maps(lg.adr)}" target="_blank" rel="noopener">${ic("go", 16)}Itinéraire</a></div>` : ""}`;
}
function viewPlan() {
  return `<h1>Planning</h1>` + DAYS.map((d, i) => {
    const v = d.v[0], n = d.v.reduce((s, x) => s + x.ids.length, 0), t = ds(d.date), tx = v.matin || v.soir || "";
    return `<button class="dcard ${d.date === now ? "today" : ""}" data-day="${i}"><span class="dd z${zb(d.base)}"><b>${t.getDate()}</b><small>${wd(d.date).slice(0, 3)}</small></span>
    <span><span class="t">${esc(d.base)}</span><br><span class="m">${n ? n + " activité" + (n > 1 ? "s" : "") : "Transport"}${d.v.length > 1 ? " · 2 programmes" : ""}</span><br><span class="m">${esc(tx.length > 80 ? tx.slice(0, 78) + "…" : tx)}</span></span></button>`;
  }).join("");
}
function listHtml() {
  const q = S.q.trim().toLowerCase();
  const L = DATA.acts.filter(a => (S.flt === "ecart" ? a.ec : !a.ec) && (!S.zone || a.z === S.zone) && (S.flt !== "inc" || a.prio === "Incontournable") && (S.flt !== "todo" || !done.has(a.id)) && (S.flt !== "opt" || (PLAN[a.id] || []).every(p => p[2])) && (!q || (a.nom + " " + a.com).toLowerCase().includes(q)));
  return L.map(a => { const p = (PLAN[a.id] || [])[0]; return `<div class="acard z${a.z} ${done.has(a.id) ? "done" : ""} ${a.ec ? "ec" : ""}" role="button" tabindex="0" data-act="${a.id}"><span class="num">${a.id}</span>
  <div><div class="t">${esc(a.nom)}</div><div class="m">${esc(a.com)}${a.min ? " · " + a.min + " min" : ""}</div><div class="m">${esc(a.prix)}</div>
  ${a.prio === "Incontournable" ? `<span class="pill inc">Incontournable</span>` : ""}${p ? `<span class="pill pl">${short(p[0])}${p[2] ? " · facultatif" : ""}</span>` : ""}</div>
  <button class="tick ${done.has(a.id) ? "on" : ""}" data-done="${a.id}" aria-label="Marquer comme fait">${done.has(a.id) ? ic("check", 16) : ""}</button></div>`; }).join("") || `<div class="card">Aucune activité avec ces filtres.</div>`;
}
function viewActs() {
  const n = LIVE.filter(a => done.has(a.id)).length, p = LIVE.length ? n / LIVE.length : 0;
  const zs = [[0, "Toutes"], [1, "Sud"], [2, "Cilaos"], [3, "Ouest"], [4, "Est"]], fl = [["inc", "Incontournables"], ["todo", "À faire"], ["opt", "Facultatives"], ["ecart", "Écartées"]];
  return `<div class="top"><h1>Activités</h1><div class="ring"><svg width="66" height="66" viewBox="0 0 66 66"><circle cx="33" cy="33" r="27" fill="none" stroke="var(--bg2)" stroke-width="8"/><circle cx="33" cy="33" r="27" fill="none" stroke="var(--or)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(169.6 * p).toFixed(1)} 170" transform="rotate(-90 33 33)"/></svg><b>${n}/${LIVE.length}</b></div></div>
  <label class="search">${ic("search", 18)}<input id="q" type="search" placeholder="Rechercher une activité" value="${esc(S.q)}"></label>
  <div class="filters">${zs.map(z => `<button class="fc ${S.zone === z[0] ? "on" : ""}" data-zone="${z[0]}">${z[1]}</button>`).join("")}${fl.map(f => `<button class="fc ${S.flt === f[0] ? "on" : ""}" data-flt="${f[0]}">${f[1]}</button>`).join("")}</div><div id="list">${listHtml()}</div>`;
}
function viewInfo() {
  const seg = `<div class="seg">${["Infos", "À emporter", "Conseils"].map((x, i) => `<button class="${S.it === i ? "on" : ""}" data-it="${i}">${x}</button>`).join("")}</div>`;
  if (S.it === 1) {
    const by = {}; DATA.pack.forEach((p, i) => (by[p.c] = by[p.c] || []).push([p, i]));
    const key = p => p.c + "|" + p.a, np = DATA.pack.filter(p => packed.has(key(p))).length, pc = Math.round(100 * np / DATA.pack.length);
    return `<h1>Infos</h1>${seg}<div class="card"><b>${np} / ${DATA.pack.length} articles dans la valise</b><div class="bar"><i style="width:${pc}%"></i></div></div>` +
      Object.entries(by).map(([c, L]) => `<h3>${esc(c)}</h3><div class="card" style="padding:4px 16px">${L.map(([p, i]) => `<label class="ck"><input type="checkbox" data-pk="${i}" ${packed.has(key(p)) ? "checked" : ""}><span><b>${esc(p.a)}</b><small>${esc(p.q)}${p.w ? " · " + esc(p.w) : ""}</small></span></label>`).join("")}</div>`).join("");
  }
  if (S.it === 2) return `<h1>Infos</h1>${seg}${DATA.tips.map(t => `<details><summary>${esc(t.t)}</summary><p>${esc(t.x)}</p></details>`).join("")}`;
  const fl = [["Aller", "Paris → La Réunion : samedi 16 janvier, 19h55 (heure de Paris). Arrivée dimanche 17 à 9h55 (heure locale)."], ["Retour", "La Réunion → Paris : vendredi 29 janvier, 23h00 (heure locale). Arrivée samedi 30 à 7h55."], ["Décalage", "+3 h par rapport à la France : avance ta montre de 3 h."], ["Voiture", "Prise le 17/01 à 10h30, rendue le 29/01 avant 20h00, aéroport de Saint-Denis (Gillot)."]];
  return `<h1>Infos</h1>${seg}${fl.map(f => `<div class="card"><b>${f[0]}</b><br>${esc(f[1])}</div>`).join("")}<h3>Logements</h3>` +
    DATA.logs.map(l => `<div class="card"><b>${esc(l.nom)}</b><br>${short(l.du)} → ${short(l.au)}<br>${esc(l.adr)}<br><a class="btn" href="${maps(l.adr)}" target="_blank" rel="noopener">${ic("go", 16)}Itinéraire</a><a class="btn alt" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.adr)}" target="_blank" rel="noopener">Voir sur la carte</a></div>`).join("");
}
// ---- carte schématique (hors-ligne)
const ISL = [[55.40,-20.89],[55.48,-20.87],[55.55,-20.88],[55.62,-20.91],[55.66,-20.94],[55.68,-20.99],[55.72,-21.03],[55.80,-21.12],[55.83,-21.19],[55.78,-21.30],[55.72,-21.37],[55.64,-21.38],[55.58,-21.37],[55.50,-21.35],[55.42,-21.30],[55.36,-21.28],[55.30,-21.20],[55.25,-21.12],[55.21,-21.06],[55.26,-21.00],[55.30,-20.95],[55.34,-20.92]];
const LOGPT = [["Saint-Pierre", -21.3419, 55.4778], ["Cilaos", -21.1337, 55.4713], ["Saint-Gilles", -21.0570, 55.2250], ["Saint-Benoît", -21.0340, 55.7127]], AIR = [55.5103, -20.8871];
const ZB = [[55.17, 55.88, -21.43, -20.84], [55.38, 55.85, -21.42, -21.15], [55.36, 55.58, -21.22, -21.03], [55.17, 55.42, -21.30, -20.92], [55.45, 55.88, -21.24, -20.90]];
const PX = ([lo, la]) => [(lo - 55.15) * 934, (-20.84 - la) * 1000], ZC = { 1: ["#FF8400", "#0B0829"], 2: ["#8FA0D8", "#0B0829"], 3: ["#4A46B5", "#fff"], 4: ["#2A9D8F", "#fff"] };
function viewMap() {
  const b = ZB[S.mz]; let [x0, y0] = PX([b[0], b[3]]); const [x1, y1] = PX([b[1], b[2]]); let w = x1 - x0, h = y1 - y0; const R = 710 / 600;
  if (w / h < R) { const nw = h * R; x0 -= (nw - w) / 2; w = nw } else { const nh = w / R; y0 -= (nh - h) / 2; h = nh }
  const k = w / 710, pl = [], th = 16 * k;
  const pins = LIVE.filter(a => a.lat != null).map(a => {
    const [x, y] = PX([a.lon, a.lat]); let i = 0, px = x, py = y;
    while (pl.some(p => Math.hypot(px - p[0], py - p[1]) < th) && i < 40) { i++; const r = th * (.8 + .4 * Math.floor(i / 6)); px = x + r * Math.cos(i * 2.4); py = y + r * Math.sin(i * 2.4) }
    pl.push([px, py]); const c = ZC[a.z];
    return `<g class="pin" data-act="${a.id}" ${done.has(a.id) ? 'opacity=".45"' : ""}><circle cx="${px}" cy="${py}" r="${11.5 * k}" fill="${c[0]}" stroke="#fff" stroke-width="${2 * k}" filter="url(#sh)"/><text x="${px}" y="${py}" fill="${c[1]}" style="font-size:${11 * k}px">${a.id}</text></g>`;
  }).join("");
  const lg = LOGPT.map(l => { const [x, y] = PX([l[2], l[1]]); return `<rect x="${x - 6.5 * k}" y="${y - 6.5 * k}" width="${13 * k}" height="${13 * k}" rx="${3 * k}" fill="#0B0829" stroke="#FF8400" stroke-width="${2.5 * k}"/><text class="lbl" x="${x + 10 * k}" y="${y + 19 * k}" style="font-size:${11.5 * k}px">${l[0]}</text>` }).join("");
  const [ax, ay] = PX(AIR), zs = ["Île", "Sud", "Cilaos", "Ouest", "Est"];
  return `<h1>Carte</h1><div class="filters">${zs.map((z, i) => `<button class="fc ${S.mz === i ? "on" : ""}" data-mz="${i}">${z}</button>`).join("")}</div>
  <div class="map"><svg viewBox="${x0} ${y0} ${w} ${h}" role="img" aria-label="Carte schématique de La Réunion"><defs><filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="${1.5 * k}" stdDeviation="${1.5 * k}" flood-opacity=".4"/></filter></defs>
  <polygon class="land" points="${ISL.map(p => PX(p).join(",")).join(" ")}" stroke-width="${1.6 * k}"/>${lg}<polygon points="${ax},${ay - 8 * k} ${ax + 8 * k},${ay + 6 * k} ${ax - 8 * k},${ay + 6 * k}" fill="#FF8400"/>${pins}</svg></div>
  <p class="m" style="margin:12px 4px">Carte schématique, positions approximatives. Touche un numéro pour la fiche, puis « Itinéraire » pour la position exacte dans Google Maps. Carré = logement, triangle = aéroport.</p>`;
}
// ---- fiche activité
function openAct(id) {
  const a = A[id], P = (PLAN[id] || []).map(p => `${wd(p[0])} ${short(p[0])}${p[1] ? " (" + p[1].toLowerCase() + ")" : ""}${p[2] ? " · facultatif" : ""}`);
  $("#sheet").innerHTML = `<div class="grip"></div><span class="pill z${a.z}" style="background:var(--zc);color:var(--zt)">${ZN[a.z]}</span>${a.prio ? `<span class="pill ${a.prio === "Incontournable" ? "inc" : ""}">${esc(a.prio)}</span>` : ""}${a.ec ? `<span class="pill">Écartée</span>` : ""}${done.has(id) ? `<span class="pill pl">Fait</span>` : ""}
  <h2>${a.id}. ${esc(a.nom)}</h2><div class="m">${esc(a.com)}</div><p>${esc(a.desc)}</p>
  <div class="tiles"><div class="tile"><small>Trajet</small><b>${a.min ? a.min + " min" : "?"}</b></div><div class="tile"><small>Durée</small><b>${esc(a.dur)}</b></div><div class="tile"><small>Prix</small><b>${esc(a.prix)}</b></div></div>
  <div class="kv"><p><small>Horaires</small>${esc(a.hor)}</p><p><small>À savoir</small>${esc(a.cond)}</p>${P.length ? `<p><small>Au planning</small>${esc(P.join(" ; "))}</p>` : ""}</div>
  <a class="btn" href="${maps(a.q)}" target="_blank" rel="noopener">${ic("go", 16)}Itinéraire</a><a class="btn alt" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(a.q)}" target="_blank" rel="noopener">${ic("img", 16)}Photos</a>
  <button class="btn gh" data-done="${id}" data-close="1">${done.has(id) ? "Remettre à faire" : "Marquer comme fait"}</button>`;
  $("#sheet").hidden = $("#scrim").hidden = false; $("#sheet").scrollTop = 0;
}
const closeSheet = () => { $("#sheet").hidden = $("#scrim").hidden = true };
function render() {
  $("#view").innerHTML = { home: viewHome, plan: viewPlan, acts: viewActs, map: viewMap, info: viewInfo }[S.tab]();
  $("#tabs").innerHTML = TABS.map(t => `<button data-tab="${t[0]}" class="${S.tab === t[0] ? "on" : ""}" aria-label="${t[2]}">${ic(t[1], 22)}${t[2]}</button>`).join("");
}
const go = t => { S.tab = t; closeSheet(); render(); scrollTo(0, 0) };
document.addEventListener("click", e => {
  const t = e.target.closest("button,[data-act],[data-day],.pin"); if (!t) { if (e.target.id === "scrim") closeSheet(); return }
  const D = t.dataset;
  if (D.done) { const i = +D.done; done.has(i) ? done.delete(i) : done.add(i); store.set("done", [...done]); e.stopPropagation(); if (D.close) closeSheet(); render(); return }
  if (D.tab) return go(D.tab);
  if (D.nav) { S.day += +D.nav; S.vi = 0; return render() }
  if (D.vi) { S.vi = +D.vi; return render() }
  if (D.day) { S.day = +D.day; S.vi = 0; return go("home") }
  if (D.zone) { S.zone = +D.zone; return render() }
  if (D.flt) { S.flt = S.flt === D.flt ? "" : D.flt; return render() }
  if (D.mz) { S.mz = +D.mz; return render() }
  if (D.it) { S.it = +D.it; return render() }
  if (D.act) return openAct(+D.act);
});
document.addEventListener("change", e => { const i = e.target.dataset.pk; if (i == null) return; const p = DATA.pack[+i], k = p.c + "|" + p.a; e.target.checked ? packed.add(k) : packed.delete(k); store.set("pack2", [...packed]); render() });
document.addEventListener("input", e => { if (e.target.id === "q") { S.q = e.target.value; $("#list").innerHTML = listHtml() } });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); if ((e.key === "Enter" || e.key === " ") && e.target.matches(".acard")) { e.preventDefault(); openAct(+e.target.dataset.act) } });
let tx = 0, ty = 0;
document.addEventListener("touchstart", e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY }, { passive: true });
document.addEventListener("touchend", e => { if (S.tab !== "home" || !$("#sheet").hidden) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (Math.abs(dx) > 70 && Math.abs(dy) < 40) { const n = S.day + (dx < 0 ? 1 : -1); if (n >= 0 && n < DAYS.length) { S.day = n; S.vi = 0; render() } } }, { passive: true });
render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
