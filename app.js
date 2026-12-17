"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ZN = { 1: "Sud", 2: "Cilaos", 3: "Ouest", 4: "Est" };
const BASE = { 1: "Saint-Pierre", 2: "Cilaos", 3: "Saint-Gilles", 4: "Saint-Benoît" };
const MOIS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("reu_" + k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("reu_" + k, JSON.stringify(v)); } catch (e) {} }
};
const A = Object.fromEntries(DATA.acts.map(a => [a.id, a]));
let done = new Set(store.get("done", [])), checks = new Set(store.get("checks", []));
const ds = d => new Date(d + "T12:00:00");
const fmt = d => { const x = ds(d); return `${x.getDate()} ${MOIS[x.getMonth()]}`; };
const maps = q => "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" + encodeURIComponent(q);
const mapsPlace = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);

// jour courant (?date=2027-01-21 pour tester)
const now = new URLSearchParams(location.search).get("date") || new Date().toLocaleDateString("sv");
const first = DATA.days[0].date, last = DATA.days[DATA.days.length - 1].date;
const inTrip = now >= first && now <= last;
let state = { tab: "home", day: Math.max(0, DATA.days.findIndex(d => d.date === now)), zone: 0, inc: false, todo: false, mz: 0 };

function baseOf(d) { return DATA.logs.find(l => d.date >= l.du && d.date < l.au) || null; }
function chips(ids) { return ids.length ? `<div class="chips">${ids.map(i => `<button class="chip" data-act="${i}">${i} · ${esc(A[i].nom.split(/[:(]/)[0].trim())}</button>`).join("")}</div>` : ""; }

function viewHome() {
  const d = DATA.days[state.day], lg = baseOf(d), n = DATA.days.length;
  let head = "";
  if (!inTrip && now < first) {
    const j = Math.round((ds(first) - ds(now)) / 864e5);
    head = `<div class="hero"><small>Départ le 16 janvier</small><div class="count">J-${j}</div><div>Plus que ${j} jours avant La Réunion.</div></div>`;
  }
  const dl = ds(d.date);
  return head + `<div class="hero"><small>${esc(d.jour)}${d.date === now ? " · aujourd'hui" : ""}</small><div class="d">${dl.getDate()} ${MOIS[dl.getMonth()]}</div><div>${esc(d.base)}</div></div>
  <div class="row" style="margin-bottom:10px"><button class="btn ghost" data-nav="-1" ${state.day === 0 ? "disabled" : ""}>Veille</button><button class="btn ghost" data-nav="1" ${state.day === n - 1 ? "disabled" : ""}>Lendemain</button></div>
  ${[["Matin", d.matin], ["Après-midi", d.apm], ["Soir", d.soir]].filter(b => b[1]).map(b => `<div class="blk"><b>${b[0]}</b>${esc(b[1])}</div>`).join("")}
  ${chips(d.ids)}
  ${d.route ? `<h3>Route</h3><div class="card">${esc(d.route)}</div>` : ""}
  ${d.plan ? `<h3>À prévoir / plan B</h3><div class="card">${esc(d.plan)}</div>` : ""}
  ${lg ? `<h3>Logement</h3><div class="card"><b>${esc(lg.nom)}</b><br>${esc(lg.adr)}<br><a class="btn" href="${maps(lg.adr)}" target="_blank" rel="noopener">Itinéraire</a></div>` : ""}`;
}
function viewPlan() {
  return `<h2>Planning</h2>` + DATA.days.map((d, i) => {
    const t = d.matin || d.soir || "";
    return `<button class="day ${d.date === now ? "today" : ""}" data-day="${i}"><b>${esc(d.jour)} ${fmt(d.date)}</b><span>${esc(d.base)}${d.ids.length ? " · " + d.ids.length + " activité" + (d.ids.length > 1 ? "s" : "") : ""}</span><span>${esc(t.length > 90 ? t.slice(0, 88) + "…" : t)}</span></button>`;
  }).join("");
}
function viewActs() {
  const zs = [[0, "Toutes"], [1, "Sud"], [2, "Cilaos"], [3, "Ouest"], [4, "Est"]];
  const list = DATA.acts.filter(a => (!state.zone || a.z === state.zone) && (!state.inc || a.prio === "Incontournable") && (!state.todo || !done.has(a.id)));
  return `<h2>Activités <small style="font-weight:600;color:var(--mute)">${done.size}/${DATA.acts.length} faites</small></h2>
  <div class="filters">${zs.map(z => `<button class="chip ${state.zone === z[0] ? "on" : ""}" data-zone="${z[0]}">${z[1]}</button>`).join("")}
  <button class="chip ${state.inc ? "on" : ""}" data-flt="inc">Incontournables</button><button class="chip ${state.todo ? "on" : ""}" data-flt="todo">À faire</button></div>` +
    (list.map(a => `<div class="act ${done.has(a.id) ? "done" : ""}" role="button" tabindex="0" data-act="${a.id}"><span class="num z${a.z}">${a.id}</span>
    <div style="flex:1"><div class="t">${esc(a.nom)}</div><div class="m">${esc(a.com)}${a.min ? " · " + a.min + " min" : ""} · ${esc(a.prix)}</div>${a.prio ? `<span class="pill ${a.prio === "Incontournable" ? "inc" : ""}" style="margin-top:6px">${esc(a.prio)}</span>` : ""}</div>
    <button class="tick ${done.has(a.id) ? "on" : ""}" data-done="${a.id}" aria-label="Marquer comme fait">${done.has(a.id) ? "✓" : ""}</button></div>`).join("") || `<div class="card">Aucune activité avec ces filtres.</div>`);
}
function viewInfo() {
  const fl = [["Paris → La Réunion", "Samedi 16 janvier, 19h55 (heure de Paris). Arrivée dimanche 17 à 9h55 (heure locale)."], ["La Réunion → Paris", "Vendredi 29 janvier, 23h00 (heure locale). Arrivée samedi 30 à 7h55."], ["Décalage", "+3 h par rapport à la France : avance ta montre de 3 h."], ["Voiture", "Prise le 17/01 à 10h30, rendue le 29/01 avant 20h00, aéroport de Saint-Denis (Gillot)."]];
  const ck = ["Lunettes de plongée", "Pochette téléphone étanche", "Lampe frontale", "Chaussures de rando à bonne adhérence", "Vêtements chauds pour les sommets"];
  return `<h2>Infos</h2>${fl.map(f => `<div class="card"><b>${f[0]}</b><br>${esc(f[1])}</div>`).join("")}
  <h3>Logements</h3>${DATA.logs.map(l => `<div class="card"><b>${esc(l.nom)}</b><br>${fmt(l.du)} → ${fmt(l.au)}<br>${esc(l.adr)}<br><a class="btn" href="${maps(l.adr)}" target="_blank" rel="noopener">Itinéraire</a><a class="btn alt" href="${mapsPlace(l.adr)}" target="_blank" rel="noopener">Voir sur la carte</a></div>`).join("")}
  <h3>À ne pas oublier</h3><div class="card">${ck.map((c, i) => `<label class="ck"><input type="checkbox" data-ck="${i}" ${checks.has(i) ? "checked" : ""}>${esc(c)}</label>`).join("")}</div>
  <h3>Conseils</h3><div class="card">${DATA.tips.map(t => `<div class="tip"><b>${esc(t.t)}</b>${esc(t.x)}</div>`).join("")}</div>`;
}

// ---- carte schématique (fonctionne sans réseau)
const ISL = [[55.40,-20.89],[55.48,-20.87],[55.55,-20.88],[55.62,-20.91],[55.66,-20.94],[55.68,-20.99],[55.72,-21.03],[55.80,-21.12],[55.83,-21.19],[55.78,-21.30],[55.72,-21.37],[55.64,-21.38],[55.58,-21.37],[55.50,-21.35],[55.42,-21.30],[55.36,-21.28],[55.30,-21.20],[55.25,-21.12],[55.21,-21.06],[55.26,-21.00],[55.30,-20.95],[55.34,-20.92]];
const LOGPT = [["Saint-Pierre", -21.3419, 55.4778], ["Cilaos", -21.1337, 55.4713], ["Saint-Gilles", -21.0570, 55.2250], ["Saint-Benoît", -21.0340, 55.7127]];
const AIR = [55.5103, -20.8871];
const ZB = { 0: [55.17, 55.88, -21.43, -20.84], 1: [55.38, 55.85, -21.42, -21.15], 2: [55.36, 55.58, -21.22, -21.03], 3: [55.17, 55.42, -21.25, -20.92], 4: [55.45, 55.88, -21.24, -20.90] };
const PX = ([lo, la]) => [(lo - 55.15) * 934, (-20.84 - la) * 1000];
const ZCOL = { 1: ["#FF8400", "#0B0829"], 2: ["#8FA0D8", "#0B0829"], 3: ["#0B0829", "#fff"], 4: ["#7A5C9E", "#fff"] };
function viewMap() {
  const b = ZB[state.mz]; let [x0, y0] = PX([b[0], b[3]]); const [x1, y1] = PX([b[1], b[2]]);
  let w = x1 - x0, h = y1 - y0; const R = 710 / 600;
  if (w / h < R) { const nw = h * R; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / R; y0 -= (nh - h) / 2; h = nh; }
  const k = w / 710, placed = [], th = 15 * k;
  const pins = DATA.acts.filter(a => a.lat != null).map(a => {
    let [x, y] = PX([a.lon, a.lat]), i = 0, px = x, py = y;
    while (placed.some(p => Math.hypot(px - p[0], py - p[1]) < th) && i < 30) { i++; const r = th * (0.8 + 0.4 * Math.floor(i / 6)); px = x + r * Math.cos(i * 2.4); py = y + r * Math.sin(i * 2.4); }
    placed.push([px, py]);
    const c = ZCOL[a.z], r = 11 * k;
    return `<g class="pin" data-act="${a.id}"><circle cx="${px}" cy="${py}" r="${r}" fill="${c[0]}" stroke="#fff" stroke-width="${1.5 * k}"/><text x="${px}" y="${py}" fill="${c[1]}" style="font-size:${11 * k}px">${a.id}</text></g>`;
  }).join("");
  const lg = LOGPT.map(l => { const [x, y] = PX([l[2], l[1]]); return `<rect x="${x - 6 * k}" y="${y - 6 * k}" width="${12 * k}" height="${12 * k}" fill="#0B0829" stroke="#FF8400" stroke-width="${2 * k}"/><text x="${x + 9 * k}" y="${y + 18 * k}" style="font-size:${11 * k}px;font-weight:800" fill="#0B0829">${l[0]}</text>`; }).join("");
  const [ax, ay] = PX(AIR);
  const zs = [[0, "Île"], [1, "Sud"], [2, "Cilaos"], [3, "Ouest"], [4, "Est"]];
  return `<h2>Carte</h2><div class="filters">${zs.map(z => `<button class="chip ${state.mz === z[0] ? "on" : ""}" data-mz="${z[0]}">${z[1]}</button>`).join("")}</div>
  <div class="mapbox"><svg viewBox="${x0} ${y0} ${w} ${h}" role="img" aria-label="Carte schématique de La Réunion"><polygon points="${ISL.map(p => PX(p).join(",")).join(" ")}" fill="#F9DFC6" stroke="#0B0829" stroke-width="${1.5 * k}" stroke-linejoin="round"/>
  ${lg}<polygon points="${ax},${ay - 7 * k} ${ax + 7 * k},${ay + 6 * k} ${ax - 7 * k},${ay + 6 * k}" fill="#FF8400"/>${pins}</svg></div>
  <p class="m" style="color:var(--mute);font-size:13.5px;margin:10px 2px">Carte schématique, positions approximatives. Touche un numéro pour voir l'activité, puis « Itinéraire » pour la position exacte dans Google Maps. Carré = logement, triangle = aéroport.</p>`;
}

// ---- fiche activité
function openAct(id) {
  const a = A[id], lgn = BASE[a.z];
  $("#sheet").innerHTML = `<div class="grip"></div><span class="pill z${a.z}">${ZN[a.z]}</span>${a.prio ? `<span class="pill ${a.prio === "Incontournable" ? "inc" : ""}">${esc(a.prio)}</span>` : ""}${done.has(id) ? `<span class="pill ok">Fait</span>` : ""}
  <h2 style="margin-top:8px">${a.id}. ${esc(a.nom)}</h2><div class="m" style="color:var(--mute)">${esc(a.com)}</div><p>${esc(a.desc)}</p>
  <div class="kv"><b>Trajet</b><span>${a.min ? a.min + " min depuis " + lgn : "à chercher"}</span><b>Durée</b><span>${esc(a.dur)}</span><b>Horaires</b><span>${esc(a.hor)}</span><b>À savoir</b><span>${esc(a.cond)}</span><b>Prix</b><span>${esc(a.prix)}</span></div>
  <a class="btn" href="${maps(a.q)}" target="_blank" rel="noopener">Itinéraire</a><a class="btn alt" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(a.q)}" target="_blank" rel="noopener">Photos</a>
  <button class="btn ghost" data-done="${id}" data-close="1">${done.has(id) ? "Marquer à faire" : "Marquer comme fait"}</button>`;
  $("#sheet").hidden = $("#scrim").hidden = false; $("#sheet").scrollTop = 0;
}
const closeSheet = () => { $("#sheet").hidden = $("#scrim").hidden = true; };

function render() {
  const V = { home: viewHome, plan: viewPlan, acts: viewActs, info: viewInfo, map: viewMap }[state.tab];
  $("#view").innerHTML = V();
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === state.tab));
  $("#sub").textContent = inTrip ? "en voyage" : "16 au 30 janvier 2027";
}
const go = t => { state.tab = t; closeSheet(); render(); scrollTo(0, 0); };

document.addEventListener("click", e => {
  const t = e.target.closest("button,[data-act],[data-day],.pin"); if (!t) { if (e.target.id === "scrim") closeSheet(); return; }
  const D = t.dataset;
  if (D.done) { const i = +D.done; done.has(i) ? done.delete(i) : done.add(i); store.set("done", [...done]); e.stopPropagation(); if (D.close) closeSheet(); render(); return; }
  if (D.tab) return go(D.tab);
  if (D.nav) { state.day += +D.nav; return render(); }
  if (D.day) { state.day = +D.day; return go("home"); }
  if (D.zone) { state.zone = +D.zone; return render(); }
  if (D.flt) { state[D.flt] = !state[D.flt]; return render(); }
  if (D.mz) { state.mz = +D.mz; return render(); }
  if (D.act) return openAct(+D.act);
});
document.addEventListener("change", e => { const c = e.target.dataset.ck; if (c == null) return; const i = +c; e.target.checked ? checks.add(i) : checks.delete(i); store.set("checks", [...checks]); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); if ((e.key === "Enter" || e.key === " ") && e.target.matches(".act")) { e.preventDefault(); openAct(+e.target.dataset.act); } });
if (state.day < 0) state.day = 0;
render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
