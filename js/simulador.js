'use strict';
/* Simulador "Monte o seu escape" v2
   - Cena em perspectiva (raio-X inferior/traseira) gerada em SVG a partir de coordenadas 3D (l = comprimento, w = largura, h = altura)
   - Motor de áudio em tempo real (AudioWorklet): pulsos de combustão, ressonâncias do escape, harmônicos graves, saturação, ruído de fluxo e estouros
   - Canvas de efeitos: fumaça, ondas sonoras e chamas de backfire
   JavaScript puro, sem dependências, caminhos relativos. */
(() => {
const LB = window.LOBAO || {}, RM = !!LB.RM;
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const svg = $('#sim-svg'); if (!svg) return;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rd = n => $(`input[name=${n}]:checked`).value;

/* ================= Projeção ================= */
const X0 = 70, Y0 = 96, LH = 18;
const kf = l => .58 + .5 * l / 600;
const P = (l, w, h = 0) => { const k = kf(l); return [X0 + .8 * l + w * k, Y0 + .29 * l - h * k]; };
const f1 = n => n.toFixed(1), pt = a => f1(a[0]) + ' ' + f1(a[1]);
function chaikin(a, it = 2) { for (; it--;) { const o = [a[0]]; for (let i = 0; i < a.length - 1; i++) { const p = a[i], q = a[i + 1]; o.push(p.map((v, j) => v * .75 + q[j] * .25), p.map((v, j) => v * .25 + q[j] * .75)); } o.push(a[a.length - 1]); a = o; } return a; }
const pathD = (pts, sm = true) => 'M' + (sm ? chaikin(pts) : pts).map(p => pt(P(...p))).join('L');
const poly = (pts, fill, ex = '') => `<polygon points="${pts.map(p => pt(P(...p))).join(' ')}" fill="${fill}" ${ex}/>`;
const line3 = (a, b, st, w = 1) => `<path d="M${pt(P(...a))}L${pt(P(...b))}" stroke="${st}" stroke-width="${w}" fill="none"/>`;
const MATS = { aco: ['#14171a', '#3f464d', '#87919a', '#f1f5f8'], ti: ['#13151a', '#38404e', '#7b8ca6', '#dce7f6'], lift: ['#08090a', '#15171a', '#272a2e', '#454a50'] };
let defs = '', gid = 0;

/* Tubo metálico: camadas de traço (sombra, corpo, brilho, reflexo). O reflexo (.hl) acompanha o ponteiro. */
function tube(pts, r, o = {}) {
  const d = pathD(pts), k = kf(pts[pts.length >> 1][0]), R = r * k, m = MATS[o.mat || 'aco'];
  const W = [2, 1.72, 1.18, .4], Y = [0, .07, .2, .42];
  let s = W.map((w, i) => `<path class="t${i > 1 ? ' hl' : ''}" d="${d}" stroke="${m[i]}" stroke-width="${f1(w * R)}" transform="translate(0 ${f1(-Y[i] * R)})"/>`).join('');
  if (o.heat) {
    const a = P(...pts[0]), b = P(...pts[pts.length - 1]), id = 'dh' + (gid++);
    defs += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}"><stop offset="0" stop-color="#ff4a0a"/><stop offset=".55" stop-color="#ff8c2e"/><stop offset="1" stop-color="#ff8c2e" stop-opacity="0"/></linearGradient>`;
    s += `<path class="t heatl" d="${d}" stroke="url(#${id})" stroke-width="${f1(1.5 * R)}"/>`;
  }
  return s;
}
const flange = (l, w, h, r) => { const c = P(l, w, h), R = r * kf(l); return `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(R * 1.3)}" fill="#1c2024" stroke="#aab3bb" stroke-width="1.6"/><circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(R * .9)}" fill="none" stroke="#050607" stroke-width="1"/>` + [0, 1, 2, 3].map(i => { const a = i * 1.5708 + .78; return `<circle cx="${f1(c[0] + Math.cos(a) * R * 1.12)}" cy="${f1(c[1] + Math.sin(a) * R * 1.12)}" r="${f1(R * .12)}" fill="#d7dde2"/>`; }).join(''); };
const box = (l0, l1, w0, w1, h0, h1, op = .55) => poly([[l1, w0, h0], [l1, w1, h0], [l1, w1, h1], [l1, w0, h1]], '#262c32', `opacity="${op}" stroke="rgba(190,215,235,.35)"`) + poly([[l0, w0, h1], [l0, w1, h1], [l1, w1, h1], [l1, w0, h1]], '#3a434b', `opacity="${op}" stroke="rgba(190,215,235,.35)"`) + poly([[l0, w1, h0], [l1, w1, h0], [l1, w1, h1], [l0, w1, h1]], '#1d2227', `opacity="${op}" stroke="rgba(190,215,235,.3)"`);
const fl = (pts, op, w = 2.4) => `<path class="fl" d="${pathD(pts)}" style="opacity:${op}" stroke-width="${w}"/>`;

/* ================= Perfis ================= */
const PF = {
  discreto: { vlv: .12, byp: 0, thru: 1, cat: 'Catalisador', res: 'Ressonador', mu: 'Abafador de câmaras', vl: 'Válvula fechada', pops: 0, pr: { cut: .5, res: .8, noise: .5, drive: 1.3, vol: .62 },
    txt: 'Válvula fechada: todo o gás passa por catalisador, ressonador e pelas câmaras do abafador. Som baixo e civilizado.' },
  esportivo: { vlv: .5, byp: .55, thru: .8, cat: 'Catalisador esportivo', res: 'Ressonador', mu: 'Abafador de núcleo perfurado', vl: 'Válvula meio aberta', pops: .45, pr: { cut: 1, res: 1, noise: 1, drive: 2.4, vol: .85 },
    txt: 'Válvula meio aberta: parte do gás corta caminho pelo bypass e o resto passa pelo núcleo perfurado. Mais fluxo e mais voz.' },
  pista: { vlv: 1, byp: 1, thru: 1, cat: 'Tubo reto', res: 'Tubo reto', mu: 'Fluxo direto', vl: 'Válvula aberta', pops: 1, pr: { cut: 1.9, res: 1.2, noise: 1.6, drive: 3.6, vol: 1 },
    txt: 'Válvula aberta e fluxo direto: o gás sai quase sem restrição, sem catalisador, ressonador ou câmaras. Configuração para pista.' }
};

/* ================= Cena ================= */
let tipPts = [], tipW = [];
function cena(pn, n) {
  const p = PF[pn], lw = n === 1 ? [62] : [-62, 62], pista = pn === 'pista', disc = pn === 'discreto';
  defs = ''; gid = 0; let s = '', lb = [];
  s += `<rect width="800" height="460" fill="url(#e-bg)"/>`;
  s += poly([[-30, -300, -100], [660, -300, -100], [660, 300, -100], [-30, 300, -100]], 'url(#e-floor)');
  s += poly([[40, -175, -100], [610, -175, -100], [610, 175, -100], [40, 175, -100]], '#000', 'opacity=".6" filter="url(#bl)"');
  [-1, 1].forEach(sd => [250, 480].forEach(l => { s += tube([[l, sd * 205, -100], [l, sd * 205, 48], [l, sd * 118, 56]], 8, { mat: 'lift' }); }));
  /* carroceria e chassi fantasma */
  s += poly([[30, -142, 66], [600, -142, 66], [600, 142, 66], [30, 142, 66]], 'url(#e-pan)', 'opacity=".5" stroke="rgba(190,215,235,.3)"');
  [-1, 1].forEach(sd => {
    s += line3([30, sd * 96, 60], [600, sd * 96, 60], 'rgba(200,218,232,.4)', 3) + line3([40, sd * 152, 28], [600, sd * 152, 28], 'rgba(190,210,225,.3)', 1.4) + line3([40, sd * 152, 96], [600, sd * 152, 96], 'rgba(190,210,225,.22)', 1.2);
    [455, 437].forEach((l, j) => { const c = P(l, sd * (j ? 128 : 150), 34); s += `<g transform="matrix(.8 .29 0 -1 ${f1(c[0])} ${f1(c[1])})" opacity="${j ? .3 : .6}">` + (j ? `<circle r="46" fill="none" stroke="#3a4046" stroke-width="3"/>` : `<circle r="46" fill="#0a0b0c" stroke="#40474e" stroke-width="3"/><circle r="30" fill="#14171a" stroke="#9aa3ab" stroke-width="2"/><circle r="21" fill="#4d545b"/><rect x="8" y="-32" width="20" height="17" rx="3" fill="#b3191a"/><path d="M0 -30V30M-30 0H30M-21 -21L21 21M21 -21L-21 21" stroke="#8d969e" stroke-width="3"/>`) + `</g>`; });
  });
  [240, 330, 395].forEach(l => { s += line3([l, -142, 60], [l, 142, 60], 'rgba(200,218,232,.28)', 2.4); });
  s += box(370, 430, -72, 72, 40, 66, .4) + box(435, 475, -30, 30, 8, 48, .6);
  s += tube([[455, -152, 34], [455, 152, 34]], 5, { mat: 'lift' });
  s += box(8, 128, -58, 58, 22, 98, .6) + box(24, 112, -40, 40, 98, 114, .55) + box(128, 234, -26, 26, 36, 80, .45);
  for (let i = -3; i <= 3; i++) s += line3([14, i * 17, 24], [124, i * 17, 24], 'rgba(160,185,205,.35)', 1.2);
  s += tube([[234, 0, 46], [440, 0, 46]], 6, { mat: 'lift' });
  /* coletor, downpipe, catalisador */
  [-33, -11, 11, 33].forEach(w => { s += tube([[128, w, 54], [146, w, 36], [168, w * .35, 28], [188, 0, 28]], 4.6, { heat: 1 }); });
  s += tube([[176, 0, 28], [196, 0, 28]], 9.5, { heat: 1 }) + flange(206, 0, 26, 9.5);
  s += tube([[196, 0, 28], [222, 0, 22], [246, 0, LH]], 9, { heat: 1 });
  if (pista) { s += flange(250, 0, LH, 9) + tube([[250, 0, LH], [304, 0, LH]], 9, { heat: 1 }) + flange(304, 0, LH, 9); }
  else { s += flange(250, 0, LH, 12) + tube([[250, 0, LH], [304, 0, LH]], 15, { heat: 1 }) + `<path class="t" d="${pathD([[262, 0, LH], [292, 0, LH]], false)}" stroke="#d9a35c" stroke-width="${f1(15 * kf(280) * 1.1)}" stroke-dasharray="1.6 2.4" opacity=".75"/>` + flange(304, 0, LH, 12); }
  s += tube([[304, 0, LH], [336, 0, LH]], 9, { heat: 1 });
  /* Y e X */
  if (n === 1) s += tube([[336, 0, LH], [372, 0, LH], [400, 62, LH], [420, 62, LH]], 9);
  else {
    s += tube([[336, 0, LH], [368, 0, LH], [396, -62, LH], [420, -62, LH]], 8.5) + tube([[336, 0, LH], [368, 0, LH], [396, 62, LH], [420, 62, LH]], 8.5);
    s += tube([[372, -40, LH + 3], [394, 40, LH + 3]], 4.6) + tube([[372, 40, LH + 3], [394, -40, LH + 3]], 4.6);
  }
  /* ressonador, válvula, bypass, abafador */
  lw.forEach(w => {
    if (pista) s += tube([[420, w, LH], [478, w, LH]], 8.5);
    else s += tube([[420, w, LH], [432, w, LH]], 8.5) + tube([[432, w, LH], [468, w, LH]], 17) + tube([[468, w, LH], [478, w, LH]], 8.5);
    s += tube([[478, w, LH - 2], [490, w, -13], [566, w, -13], [578, w, LH - 2]], 6, { mat: 'aco' });
    s += tube([[470, w, LH], [489, w, LH]], 11);
    const c = P(479, w, LH), R = 11 * kf(479), sx = f1(Math.max(.1, 1 - p.vlv * .9));
    s += `<ellipse class="flap" cx="${f1(c[0])}" cy="${f1(c[1])}" rx="${f1(R * .92)}" ry="${f1(R * .92)}" fill="${p.vlv > .8 ? '#3ddc84' : p.vlv > .3 ? '#f7c600' : '#ff4d3a'}" stroke="#050607" stroke-width="1.2" style="transform-origin:${f1(c[0])}px ${f1(c[1])}px;transform:scaleX(${sx})"/>`;
    s += tube([[479, w, LH + 12], [479, w, LH + 32]], 5.5, { mat: 'ti' }) + `<circle cx="${f1(P(479, w, LH + 34)[0])}" cy="${f1(P(479, w, LH + 34)[1])}" r="${f1(6.5 * kf(479))}" fill="#202429" stroke="#aab3bb"/>`;
    const mr = n === 4 ? 20 : 23, m0 = 490, m1 = 566;
    s += tube([[m0, w, LH], [m1, w, LH]], mr);
    const R2 = mr * kf(528);
    s += `<path class="t" d="${pathD([[m0 + 9, w, LH], [m1 - 9, w, LH]], false)}" stroke="#07090b" stroke-width="${f1(R2 * 1.46)}" opacity=".92"/>`;
    const wool = `<path class="t" d="${pathD([[m0 + 9, w, LH], [m1 - 9, w, LH]], false)}" stroke="#8a8270" stroke-width="${f1(R2 * 1.3)}" stroke-dasharray="1 2.2" opacity=".5"/>`;
    const bf = (l, up) => line3([l, w, up ? LH - mr * .86 : LH + mr * .86], [l, w, up ? LH + 3 : LH - 3], '#97a1aa', 2.4);
    if (disc) s += bf(m0 + 24, true) + bf(m0 + 40, false) + bf(m0 + 56, true);
    else s += wool + tube([[m0 + 7, w, LH], [m1 - 7, w, LH]], pista ? 9 : 7.5, { mat: 'aco' }) + `<path class="t" d="${pathD([[m0 + 9, w, LH], [m1 - 9, w, LH]], false)}" stroke="#05070a" stroke-width="${f1((pista ? 9 : 7.5) * kf(528) * .5)}" stroke-dasharray="1 3.4" opacity=".8"/>` + (pista ? '' : bf(m0 + 38, true));
  });
  /* tubos finais e ponteiras */
  tipW = n === 1 ? [62] : n === 2 ? [-62, 62] : [-87, -37, 37, 87];
  tipW.forEach((tw, i) => { const w = n === 4 ? (i < 2 ? -62 : 62) : tw; s += tube([[566, w, LH], [584, (w + tw) / 2, LH - 1], [604, tw, 16]], 6.5); });
  const h0 = P(188, 0, 28);
  s += `<ellipse class="hotglow" cx="${f1(h0[0])}" cy="${f1(h0[1])}" rx="92" ry="52" fill="url(#e-hot)"/>`;
  /* fluxo de gás (animado por --off) */
  const prim = [-33, -11, 11, 33].map(w => fl([[128, w, 54], [146, w, 36], [168, w * .35, 28], [188, 0, 28]], 1, 1.6)).join('');
  s += prim + fl([[188, 0, 28], [222, 0, 22], [250, 0, LH], [336, 0, LH]], 1, 2.6);
  lw.forEach((w, i) => {
    s += fl(n === 1 ? [[336, 0, LH], [372, 0, LH], [400, w, LH], [478, w, LH]] : [[336, 0, LH], [368, 0, LH], [396, w, LH], [478, w, LH]], 1, 2.2);
    const mid = disc ? [[478, w, LH], [490, w, LH], [514, w, LH + 14], [530, w, LH], [546, w, LH - 14], [554, w, LH], [566, w, LH + 2]] : [[478, w, LH], [566, w, LH]];
    s += fl(mid, p.thru, pista ? 3.4 : 2.2) + fl([[478, w, LH - 2], [490, w, -13], [566, w, -13], [578, w, LH - 2]], p.byp, 2.2);
    const out = tipW.filter((_, j) => n === 4 ? (j >> 1) === i : n === 2 ? j === i : true);
    out.forEach(tw => { s += fl([[566, w, LH], [584, (w + tw) / 2, LH - 1], [604, tw, 16]], 1, 2.2); });
  });
  /* para-choque fantasma */
  s += poly([[606, -165, -6], [606, 165, -6], [606, 170, 30], [606, 160, 92], [606, -160, 92], [606, -170, 30]], 'rgba(130,155,170,.07)', 'stroke="rgba(200,220,235,.32)" stroke-width="1.4"');
  for (let i = -4; i <= 4; i++) s += line3([606, i * 36, -6], [606, i * 36, 26], 'rgba(200,220,235,.25)', 1.4);
  [-1, 1].forEach(sd => { s += poly([[606, sd * 118, 62], [606, sd * 164, 62], [606, sd * 164, 84], [606, sd * 118, 84]], 'rgba(255,38,28,.3)', 'stroke="rgba(255,100,80,.55)" filter="url(#bl)"'); });
  /* legendas */
  const A = (l, w, h, t, dir, lvl) => { const a = P(l, w, h), y = a[1] + dir * lvl; return `<path class="lbl-l" d="M${pt(a)}L${f1(a[0])} ${f1(y - dir * 4)}"/><circle cx="${f1(a[0])}" cy="${f1(a[1])}" r="2.6" fill="#f7c600"/><text class="lbl" x="${f1(a[0])}" y="${f1(y + (dir > 0 ? 12 : 0))}" text-anchor="middle">${t}</text>`; };
  lb.push(A(150, 0, 48, 'Coletor', -1, 60), A(222, 0, 22, 'Downpipe', 1, 52), A(277, 0, 30, p.cat, -1, 96), A(372, 0, LH, n > 1 ? 'Conexão Y / X' : 'Tubo único', 1, 60), A(450, lw[lw.length - 1], 34, p.res, -1, 60), A(479, lw[0], LH + 36, p.vl, -1, 96), A(528, lw[lw.length - 1], 42, p.mu, -1, 134), A(590, tipW[0], 6, 'Ponteiras', 1, 70));
  tipPts = tipW.map(tw => P(606, tw, 16));
  return { svg: `<defs>${defs}</defs>` + s, lbl: lb.join('') };
}

/* ================= Ponteiras (acabamento realista) ================= */
function ponteira(forma, cx, cy, s, a) {
  const D = forma === 'oval' ? { rx: 34, ry: 19, e: 1 } : forma === 'angular' ? { rx: 33, ry: 18, e: 0 } : { rx: 22, ry: 22, e: 1 };
  const shp = (k, ex) => { const rx = D.rx * s * k, ry = D.ry * s * k; return D.e ? `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${ex}/>` : `<rect x="${f1(cx - rx)}" y="${f1(cy - ry)}" width="${f1(rx * 2)}" height="${f1(ry * 2)}" rx="${f1(5 * s * k)}" ${ex}/>`; };
  const fill = a === 'carbono' ? 'url(#g-carbono)' : `url(#g-${a})`;
  const arc = `M${f1(cx - D.rx * s * .62)} ${f1(cy - D.ry * s * .5)}A${f1(D.rx * s * .78)} ${f1(D.ry * s * .78)} 0 0 1 ${f1(cx + D.rx * s * .12)} ${f1(cy - D.ry * s * .8)}`;
  return shp(1.2, 'fill="#030405" opacity=".85"') + shp(1, `fill="${fill}" stroke="#000" stroke-opacity=".6" stroke-width="1"`) +
    (a === 'carbono' ? shp(1, 'fill="url(#g-clear)" opacity=".55"') : '') + (a === 'preto' ? shp(.97, 'fill="none" stroke="#8c949b" stroke-opacity=".35" stroke-width="1.2"') : shp(.94, 'fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.4"')) +
    shp(.74, 'fill="url(#g-parede)" stroke="#000" stroke-opacity=".7"') + shp(.58, 'fill="url(#g-furo)"') + shp(.5, 'class="glow" fill="url(#g-brasa)"') +
    `<path class="ta" d="${arc}" stroke="#fff" stroke-opacity="${a === 'preto' ? .4 : .75}" stroke-width="${f1(2.2 * s)}" fill="none" stroke-linecap="round" style="transform-origin:${f1(cx)}px ${f1(cy)}px;transform:rotate(calc(var(--ha,0)*1deg))"/>`;
}

/* ================= Estado e render ================= */
const tips = $('#sim-tips'), cenaG = $('#sim-cena'), lblG = $('#sim-lbl'), res = $('#sim-res'), wa = $('#sim-wa'), WA0 = wa.href.split('?')[0], fluxoT = $('#sim-fluxo');
const nomes = { redonda: 'redonda', oval: 'oval', angular: 'angular', polido: 'polida', queimado: 'queimada', preto: 'preta', carbono: 'em carbono' };
const perfis = { discreto: [38, 55, 92], esportivo: [68, 78, 64], pista: [94, 94, 28] };
const adj = { 1: [0, -4, 4], 2: [4, 4, 0], 4: [8, 8, -4] };
let prof = 'esportivo';
function render(anima) {
  const n = +rd('saida'), forma = rd('forma'), a = rd('acab'), p = rd('perfil'); prof = p;
  const c = cena(p, n); cenaG.innerHTML = c.svg; lblG.innerHTML = c.lbl;
  const sc = n === 4 ? .7 : 1;
  tips.innerHTML = tipPts.map(t => `<g class="tip${anima ? ' pop' : ''}">${ponteira(forma, t[0], t[1], sc, a)}</g>`).join('');
  if (anima && !RM) { svg.classList.remove('troca'); void svg.getBoundingClientRect(); svg.classList.add('troca'); }
  const m = perfis[p].map((v, k) => clamp(v + adj[n][k], 5, 100));
  ['som', 'fluxo', 'conf'].forEach((k, j) => { $('#m-' + k).style.width = m[j] + '%'; $('#n-' + k).textContent = m[j]; });
  const txt = `Saída ${n === 1 ? 'simples' : n === 2 ? 'dupla' : 'quádrupla'}, ponteira ${nomes[forma]} ${nomes[a]}, perfil ${p}.`;
  res.textContent = txt; fluxoT.textContent = PF[p].txt;
  svg.setAttribute('aria-label', `Escapamento visto em perspectiva raio-X: ${txt} ${PF[p].txt}`);
  wa.href = `${WA0}?text=${encodeURIComponent('Olá! Montei no simulador do site: ' + txt + ' Gostaria de um orçamento para o meu carro.')}`;
  audioPerfil();
}

/* ================= Tacômetro e luzes de troca ================= */
const marcas = $('#tac-marcas');
for (let k = 0; k <= 8; k++) { const ang = (180 - k / 8 * 180) * Math.PI / 180, t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.setAttribute('x', (100 + 64 * Math.cos(ang)).toFixed(1)); t.setAttribute('y', (105 - 64 * Math.sin(ang) + 3.5).toFixed(1)); t.textContent = k; marcas.appendChild(t); }
const agulha = $('#agulha'), rpmT = $('#tac-rpm'), btn = $('#sim-rev'), leds = $$('.shift i'), shiftBox = $('.shift'), palco = $('#sim-palco'), cena0 = $('.sim-cena');

/* ================= Áudio: AudioWorklet ================= */
const WK = `
class E extends AudioWorkletProcessor{
 static get parameterDescriptors(){return[{name:'rpm',defaultValue:810,minValue:300,maxValue:9000,automationRate:'k-rate'},{name:'load',defaultValue:.15,minValue:0,maxValue:1,automationRate:'k-rate'}]}
 constructor(){super();this.pr={cut:1,res:1,noise:1,drive:2,vol:.8};this.pops=[];this.ph=0;this.pe=0;this.ld=.15;this.rp=810;this.t=0;this.l1=0;this.l2=0;this.n1=0;this.n2=0;
  this.F=[[70,4,1.3],[135,5,1.1],[250,5,.85],[480,4,.6],[1000,3,.4]];this.st=new Float64Array(20);this.cf=new Float64Array(15);
  this.port.onmessage=e=>{if(e.data.pr)this.pr=e.data.pr;if(e.data.pop)this.pops.push({t:0,a:e.data.pop,ph:0})}}
 process(i,o,pm){const out=o[0],n=out[0].length,sr=sampleRate,pr=this.pr;
  this.rp+=(pm.rpm[0]-this.rp)*.35;this.ld+=(pm.load[0]-this.ld)*.25;const ld=this.ld;
  const idle=ld<.3?1:.25,rpm=this.rp+(12*Math.sin(this.t*5.3)+8*Math.sin(this.t*11.7))*idle;
  const ff=rpm/60*2,inc=ff/sr,dec=Math.exp(-1/(sr*.32/ff)),drv=pr.drive*(.7+.6*ld);
  const cut=(420+rpm*.42+ld*1400)*pr.cut,la=1-Math.exp(-6.2832*Math.min(cut,sr*.4)/sr);
  const nf=1-Math.exp(-6.2832*(900+rpm*.55)/sr),nl=1-Math.exp(-6.2832*(240+rpm*.05)/sr);
  const nz=pr.noise*(.03+.5*ld)*Math.pow(rpm/7500,1.3)*3;
  for(let f=0;f<5;f++){const w=6.2832*this.F[f][0]*pr.res/sr,al=Math.sin(w)/(2*this.F[f][1]),a0=1+al;this.cf[f*3]=al/a0;this.cf[f*3+1]=-2*Math.cos(w)/a0;this.cf[f*3+2]=(1-al)/a0}
  const hw=[.9,.75,.5,.34,.22,.14],hg=.18+.5*ld,st=this.st,cf=this.cf,F=this.F;
  for(let s=0;s<n;s++){
   this.ph+=inc*(1+(Math.random()-.5)*.006);
   if(this.ph>=1){this.ph-=1;this.pe=(.7+.6*Math.random())*(.3+.7*ld)*(Math.random()<.04&&ld<.3?.2:1)}
   this.pe*=dec;const x=this.pe*7;let r=0;
   for(let f=0;f<5;f++){const b=f*4,y=cf[f*3]*(x-st[b+1])-cf[f*3+1]*st[b+2]-cf[f*3+2]*st[b+3];st[b+1]=st[b];st[b]=x;st[b+3]=st[b+2];st[b+2]=y;r+=y*F[f][2]}
   let h=0;for(let k=0;k<6;k++)h+=hw[k]*Math.sin(6.2832*(k+1)*this.ph);
   const wn=Math.random()*2-1;this.n1+=nf*(wn-this.n1);this.n2+=nl*(this.n1-this.n2);
   let v=r*.9+h*hg+(this.n1-this.n2)*nz*(.4+this.pe*1.5);
   v=Math.tanh(v*drv)*.9;this.l1+=la*(v-this.l1);this.l2+=la*(this.l1-this.l2);let y=this.l2;
   for(let q=this.pops.length-1;q>=0;q--){const p=this.pops[q];p.t+=1/sr;if(p.t>.4){this.pops.splice(q,1);continue}
    p.ph+=6.2832*(30+95*Math.exp(-p.t*12))/sr;y+=p.a*(Math.sin(p.ph)*Math.exp(-p.t*34)*.9+(Math.random()*2-1)*Math.exp(-p.t*70)*.9)}
   y*=pr.vol*(.55+.45*ld);for(let c=0;c<out.length;c++)out[c][s]=Math.tanh(y*1.1)}
  this.t+=n/sr;return true}}
registerProcessor('lobao-motor',E);`;
const chk = $('#sim-som'), som = $('#som-st');
let ac = null, node = null, master = null, audioOk = false;
async function audioInit() {
  if (ac) { if (ac.state === 'suspended') await ac.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || !window.AudioWorkletNode) return false;
  try {
    ac = new AC({ latencyHint: 'interactive' });
    /* iOS/Safari só libera o áudio se resume() rodar dentro do toque, antes de qualquer await */
    try { ac.resume().catch(() => {}); const b0 = ac.createBuffer(1, 1, 22050), s0 = ac.createBufferSource(); s0.buffer = b0; s0.connect(ac.destination); s0.start(0); } catch {}
    const url = URL.createObjectURL(new Blob([WK], { type: 'application/javascript' }));
    await ac.audioWorklet.addModule(url); URL.revokeObjectURL(url);
    node = new AudioWorkletNode(ac, 'lobao-motor', { numberOfInputs: 0, outputChannelCount: [2] });
    const sh = ac.createBiquadFilter(); sh.type = 'lowshelf'; sh.frequency.value = 140; sh.gain.value = 6;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16;
    master = ac.createGain(); master.gain.value = 0;
    const dl = ac.createDelay(.2); dl.delayTime.value = .041; const fb = ac.createGain(); fb.gain.value = .3; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; const wet = ac.createGain(); wet.gain.value = .2;
    node.connect(sh); sh.connect(comp); sh.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(comp); comp.connect(master); master.connect(ac.destination);
    audioPerfil(); audioOk = true; if (ac.state === 'suspended') await ac.resume(); return true;
  } catch { ac = null; return false; }
}
function audioPerfil() { if (node) node.port.postMessage({ pr: PF[prof].pr }); }
function audioVol() { if (master) master.gain.setTargetAtTime(chk.checked && visivel && !document.hidden ? .85 : 0, ac.currentTime, .08); }
chk.addEventListener('change', async () => {
  som.textContent = '';
  if (chk.checked) { const ok = await audioInit(); if (!ok) { chk.checked = false; som.textContent = location.protocol === 'file:' ? 'O som precisa de https ou localhost (GitHub Pages, Cloudflare Pages ou um servidor local). Abrir o arquivo direto não funciona.' : 'Este navegador não tem suporte ao áudio do simulador.'; return; } }
  audioVol();
});

/* ================= Efeitos em canvas: fumaça, ondas, chamas ================= */
const cv = $('#sim-fx'), cx = cv.getContext('2d'); let CW = 0, CH = 0;
function fit() { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); CW = r.width; CH = r.height; cv.width = CW * d; cv.height = CH * d; cx.setTransform(d, 0, 0, d, 0, 0); }
if ('ResizeObserver' in window) new ResizeObserver(fit).observe(cv); else addEventListener('resize', fit);
const spr = document.createElement('canvas'); spr.width = spr.height = 64;
{ const g = spr.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
const S = [], R = [], FL = [], SP = [];
const ANG = Math.atan2(.29, .8);
function flame(big = 1) {
  if (RM || !CW) return; const sc = CW / 730, mx = t => (t[0] - 20) * sc, my = t => (t[1] - 24) * sc;
  tipPts.forEach(t => { FL.push({ x: mx(t), y: my(t), len: (46 + 80 * Math.random()) * sc * big, l: 0, m: .1 + .09 * Math.random() });
    for (let i = 0; i < 7 * big; i++) { const a = ANG + (Math.random() - .5) * .9, v = (220 + 360 * Math.random()) * sc; SP.push({ x: mx(t), y: my(t), vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: .25 + Math.random() * .3 }); }
    R.push({ x: mx(t), y: my(t), l: 0, m: .5, a: .55, k: sc }); });
}
function fx(dt, rpmN, heat, seg) {
  if (!CW) fit(); cx.clearRect(0, 0, CW, CH); if (RM || !CW) return; const sc = CW / 730, mx = t => (t[0] - 20) * sc, my = t => (t[1] - 24) * sc;
  tipPts.forEach(t => {
    t.ac = (t.ac || 0) + dt * (2.5 + 52 * rpmN * (seg ? 1 : .55) + heat * 6);
    while (t.ac >= 1) { t.ac--; const v = 40 + 150 * rpmN; S.push({ x: mx(t), y: my(t), vx: .94 * (.4 + Math.random()) * v * .5, vy: .34 * (.4 + Math.random()) * v * .35 - 14, l: 0, m: 1.3 + Math.random() * 1.5, s0: 3 * sc * (.7 + Math.random() * .6), s1: (16 + 34 * rpmN) * sc, a: (.05 + .17 * rpmN) * (.6 + Math.random() * .7) }); if (S.length > 240) S.shift(); }
    t.ra = (t.ra || 0) + dt * (seg || rpmN > .06 ? 1.4 + 9 * rpmN : 0);
    if (t.ra >= 1) { t.ra = 0; R.push({ x: mx(t), y: my(t), l: 0, m: .95 - .4 * rpmN, a: .16 + .26 * rpmN, k: sc }); if (R.length > 60) R.shift(); }
  });
  cx.globalCompositeOperation = 'source-over';
  for (let i = S.length - 1; i >= 0; i--) { const p = S[i]; p.l += dt; if (p.l > p.m) { S.splice(i, 1); continue; } const k = p.l / p.m; p.vx *= .992; p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const z = p.s0 + (p.s1 - p.s0) * k; cx.globalAlpha = p.a * (1 - k) * Math.min(1, k * 8); cx.drawImage(spr, p.x - z, p.y - z, z * 2, z * 2); }
  cx.globalCompositeOperation = 'lighter'; cx.lineWidth = 1.6 * sc;
  for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; r.l += dt; if (r.l > r.m) { R.splice(i, 1); continue; } const k = r.l / r.m, rr = (10 + 175 * (1 - Math.pow(1 - k, 2))) * r.k; cx.globalAlpha = r.a * (1 - k); cx.strokeStyle = `rgb(255,${200 + 40 * k | 0},${110 + 100 * k | 0})`; cx.beginPath(); cx.ellipse(r.x, r.y, rr, rr * .72, ANG, 0, 6.283); cx.stroke(); }
  for (let i = FL.length - 1; i >= 0; i--) {
    const f = FL[i]; f.l += dt; if (f.l > f.m) { FL.splice(i, 1); continue; } const k = f.l / f.m, a = 1 - k, len = f.len * (.45 + .55 * Math.min(1, k * 4)), w = f.len * .17;
    cx.save(); cx.translate(f.x, f.y); cx.rotate(ANG); const g = cx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, 'rgba(255,252,225,1)'); g.addColorStop(.25, 'rgba(255,190,70,.9)'); g.addColorStop(.6, 'rgba(255,90,20,.55)'); g.addColorStop(1, 'rgba(70,100,255,0)');
    cx.globalAlpha = a; cx.fillStyle = g; cx.beginPath(); cx.moveTo(0, -w * .5); cx.quadraticCurveTo(len * .5, -w * (1 + .5 * Math.random()), len, 0); cx.quadraticCurveTo(len * .5, w * (1 + .5 * Math.random()), 0, w * .5); cx.fill(); cx.restore();
  }
  cx.lineCap = 'round';
  for (let i = SP.length - 1; i >= 0; i--) { const p = SP[i]; p.l += dt; if (p.l > p.m) { SP.splice(i, 1); continue; } p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = p.l / p.m; cx.globalAlpha = 1 - k; cx.strokeStyle = `hsl(${48 - 30 * k},100%,${65 - 20 * k}%)`; cx.lineWidth = 1.6 * sc; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); cx.stroke(); }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
}

/* ================= Laço principal ================= */
let rpm = 810, seg = false, heat = 0, off = 0, last = 0, rodando = false, visivel = false, popK = 0, ledsN = -1, lastVib = 0, vibOn = 0, revPrev = 0, hzOn = false, hzT = 0;
const hzT_ = $('#hz-t'), hzD = $('#hz-d'), rear = $('#sim-rear');
const vib = ms => { const n = performance.now(); if (navigator.vibrate && n - lastVib > 120) { lastVib = n; try { navigator.vibrate(ms); } catch {} } };
function estouro(big = 1) {
  const a = (.5 + Math.random() * .5) * big; if (node && chk.checked) node.port.postMessage({ pop: a });
  flame(big); popK = 1; vib(14);
  if (!RM) { svg.classList.remove('est'); void svg.getBoundingClientRect(); svg.classList.add('est'); }
}
function acelera(v) {
  if (seg === v) return; const antes = rpm; seg = v; btn.classList.toggle('seg', v);
  if (v) { vib(16); if (chk.checked) audioInit().then(audioVol); }
  else if (antes > 3800 && PF[prof].pops > 0) { estouro(1.2); const q = prof === 'pista' ? 4 : 2; for (let i = 1; i <= q; i++) setTimeout(() => estouro(.6 + Math.random() * .5), 80 + i * (70 + Math.random() * 120)); }
  start();
}
function tick(t) {
  rodando = false; if (!visivel || document.hidden) return;
  const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
  const topo = RM ? 5000 : 7350, lim = seg && rpm > 7150, ciclo = (t / 62 | 0) % 2;
  const alvo = seg ? (lim ? (ciclo ? topo + 60 : 6900) : topo) : 810;
  rpm += (alvo - rpm) * (1 - Math.exp(-dt * (alvo > rpm ? 2.7 : 1.7)));
  const load = lim ? (ciclo ? .9 : .03) : seg ? 1 : (rpm > 1500 ? .04 : .15), rn = clamp((rpm - 810) / 6540);
  const hT = seg ? rn : rn * .6; heat += (hT - heat) * (1 - Math.exp(-dt * (hT > heat ? 1.6 : .35)));
  const prof_ = PF[prof];
  if (!seg && rpm > 2600 && prof_.pops > 0 && Math.random() < dt * prof_.pops * (3 + 9 * clamp((rpm - 2600) / 4700))) estouro(.5 + .5 * Math.random());
  popK *= Math.exp(-dt * 9);
  const r = Math.round(rpm / 10) * 10 + (seg ? Math.round((Math.random() - .5) * 60) : 0);
  agulha.setAttribute('transform', `rotate(${(-90 + Math.min(8000, rpm) / 8000 * 180).toFixed(1)} 100 105)`); rpmT.textContent = r + ' rpm';
  const nl = Math.round(clamp((rpm - 4200) / 3000) * 8);
  if (lim) { const on = ciclo ? 8 : 0; if (on !== ledsN) { leds.forEach((l, i) => l.classList.toggle('on', i < on)); ledsN = on; } }
  else if (nl !== ledsN) { leds.forEach((l, i) => l.classList.toggle('on', i < nl)); ledsN = nl; }
  svg.style.setProperty('--heat', heat.toFixed(3)); palco.style.setProperty('--heat', heat.toFixed(3));
  off += (26 + 560 * rn) * dt * (RM ? .3 : 1); svg.style.setProperty('--off', off.toFixed(1));
  const amp = RM ? 0 : clamp((rpm - 3200) / 4000) * 1.7 + popK * 2.4;
  cena0.style.setProperty('--vx', (amp ? (Math.random() - .5) * 2 * amp : 0).toFixed(2) + 'px'); cena0.style.setProperty('--vy', (amp ? (Math.random() - .5) * 2 * amp : 0).toFixed(2) + 'px');
  const rv = clamp((rpm - 3000) / 4300) * (seg ? 1 : .6); if (Math.abs(rv - revPrev) > .02) { revPrev = rv; document.documentElement.style.setProperty('--rev', rv.toFixed(2)); document.body.classList.toggle('rev-on', rv > .05); }
  /* ondas de calor sobre as ponteiras */
  const hz = !RM && rpm > 3400; if (hz !== hzOn) { hzOn = hz; hz ? rear.setAttribute('filter', 'url(#haze)') : rear.removeAttribute('filter'); if (!hz) hzD.setAttribute('scale', 0); }
  if (hz && (hzT++ & 1)) { hzD.setAttribute('scale', (1.2 + 3.2 * clamp((rpm - 3400) / 4000)).toFixed(2)); hzT_.setAttribute('baseFrequency', (.012 + Math.random() * .004).toFixed(4) + ' ' + (.035 + Math.random() * .01).toFixed(4)); }
  if (node && ac) { const ct = ac.currentTime; node.parameters.get('rpm').setTargetAtTime(rpm, ct, .03); node.parameters.get('load').setTargetAtTime(load, ct, .02); }
  fx(dt, rn, heat, seg);
  rodando = true; requestAnimationFrame(tick);
}
function start() { if (!rodando && visivel) { rodando = true; last = performance.now(); requestAnimationFrame(tick); } }
new IntersectionObserver(es => { visivel = es[0].isIntersecting; if (visivel) { fit(); start(); } else if (seg) acelera(false); audioVol(); }, { threshold: .05 }).observe(palco);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && chk.checked && ac.state !== 'running') ac.resume().catch(() => {}); audioVol(); if (!document.hidden) start(); });

/* ================= Controles ================= */
btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture(e.pointerId); acelera(true); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => btn.addEventListener(ev, () => acelera(false)));
btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); acelera(true); } });
btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') acelera(false); });
btn.addEventListener('contextmenu', e => e.preventDefault());
$$('.sim-ctrl input[type=radio]').forEach(r => r.addEventListener('change', () => { render(true); vib(8); if (!RM && LB.faisca) { const b = svg.getBoundingClientRect(); LB.faisca(b.left + b.width * .7, b.top + b.height * .7, 14); } }));
/* Reflexos metálicos e lanterna seguem o ponteiro */
cena0.addEventListener('pointermove', e => {
  const r = cena0.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  cena0.style.setProperty('--lx', (x * 100).toFixed(1) + '%'); cena0.style.setProperty('--ly', (y * 100).toFixed(1) + '%');
  svg.style.setProperty('--hx', ((x - .5) * 16).toFixed(1)); svg.style.setProperty('--ha', ((x - .5) * 70).toFixed(1));
});
render(false);
/* Celular em pé: o palco (cena + tacômetro) fica fixo no topo enquanto se mexe nos controles.
   Para ele ficar baixo, o texto de fluxo vai para junto do resumo; no resto dos tamanhos volta ao lugar. */
{
  const mq = matchMedia('(max-width:899px) and (min-height:660px)'), hud = $('.sim-hud');
  const lugar = () => { if (mq.matches) res.insertAdjacentElement('afterend', fluxoT); else palco.insertBefore(fluxoT, hud); };
  lugar(); if (mq.addEventListener) mq.addEventListener('change', lugar); else mq.addListener(lugar);
  /* altura real do palco, usada para não deixar os controles escondidos atrás dele ao focar/rolar */
  if ('ResizeObserver' in window) new ResizeObserver(() => document.documentElement.style.setProperty('--palco-h', palco.offsetHeight + 'px')).observe(palco);
}
})();
