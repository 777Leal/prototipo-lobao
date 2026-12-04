'use strict';
/* Efeitos e interações — JavaScript puro, sem dependências. Caminhos relativos.
   Revelar ao rolar, parallax, spotlight, tilt 3D, ímã nos botões, faíscas, filtros com contagem,
   contadores animados, lightbox em grupos (hero, serviços, projetos) e antes/depois. */
(() => {
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const raf = requestAnimationFrame;

/* ---------- 1. Revelar ao rolar ---------- */
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' })
  : null;
function revelar(el, i = 0, v = '') {
  if (el.classList.contains('rv')) return;
  el.classList.add('rv'); if (v) el.classList.add(v);
  el.style.setProperty('--d', Math.min(i, 6) * 70 + 'ms');
  io ? io.observe(el) : el.classList.add('vis');
}
$$('.hero-txt > *, .faixa, .painel, .sec > .eyebrow, .sec > h2, .sec > .lead, .sec > .filtros, .sec > .resultado, .sec > .sub, .sec > .svc-nota, .sec > .acoes, .comp, #form-av, .rd-cta').forEach(el => revelar(el));
$$('.rd-col, .rd-onde > *').forEach((el, i) => revelar(el, i % 4));
$$('.sim-grid > *').forEach((el, i) => revelar(el, i));
$$('.dois > *').forEach((el, i) => revelar(el, 0, i ? 'dir' : 'esq'));
$$('.pc, .pc-cta, .proj, .stat').forEach(el => revelar(el, [...el.parentElement.children].indexOf(el), 'zoom'));
$$('.dif li, .passo, .ico').forEach(el => revelar(el, [...el.parentElement.children].indexOf(el)));
const avs = $('#avs');
if (avs) { const rv = () => $$('.av', avs).forEach((el, i) => { revelar(el, i % 3, 'zoom'); prep(el); }); new MutationObserver(rv).observe(avs, { childList: true }); }

/* ---------- 2. Rolagem: barra, cabeçalho, parallax, botão flutuante ---------- */
const barra = $('.progresso i'), topo = $('.topo'), fab = $('.fab'), hero = $('.hero');
$$('.proj-abrir img').forEach(i => { i.dataset.par = '.05'; i.dataset.lim = '14'; });
const par = $$('[data-par]');
let agendado = false;
function quadro() {
  agendado = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  barra.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  topo.classList.toggle('compacto', scrollY > 40);
  fab && fab.classList.toggle('mostra', scrollY > 400);
  if (RM) return;
  hero && hero.style.setProperty('--py', (scrollY * .18).toFixed(1) + 'px');
  par.forEach(el => {
    const r = (el.closest('figure') || el.parentElement).getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    const lim = +el.dataset.lim || 16, c = r.top + r.height / 2 - innerHeight / 2;
    el.style.translate = `0 ${Math.max(-lim, Math.min(lim, -c * +el.dataset.par)).toFixed(1)}px`;
  });
}
addEventListener('scroll', () => { if (!agendado) { agendado = true; raf(quadro); } }, { passive: true });
addEventListener('resize', quadro); quadro();

/* Link ativo no menu */
const links = $$('.nav a[href^="#"]:not(.btn)');
if (io) {
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('ativo', a.hash === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.map(a => $(a.hash)).filter(Boolean).forEach(s => spy.observe(s));
}

/* ---------- 3. Spotlight (luz que segue o cursor), borda de metal e reflexo ---------- */
$$('.spot').forEach(el => { const b = document.createElement('s'); b.className = 'brd'; b.setAttribute('aria-hidden', 'true'); el.appendChild(b); });
let spotEl = null, spotEv = null;
document.addEventListener('pointermove', e => {
  const t = e.target.closest && e.target.closest('.spot'); if (!t) return;
  spotEl = t; spotEv = e;
  if (!spotEl._p) { spotEl._p = true; raf(() => {
    spotEl._p = false; const r = spotEl.getBoundingClientRect(), x = spotEv.clientX - r.left, y = spotEv.clientY - r.top;
    spotEl.style.setProperty('--mx', x.toFixed(0) + 'px'); spotEl.style.setProperty('--my', y.toFixed(0) + 'px');
    spotEl.style.setProperty('--sx', (x / r.width * 100).toFixed(1) + '%');
  }); }
}, { passive: true });

/* ---------- 4. Tilt 3D ---------- */
function tilt(el, max) {
  if (el._tilt) return; el._tilt = true; el.classList.add('tilt');
  el.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', ((.5 - y) * max * 2).toFixed(2) + 'deg');
    el.style.setProperty('--ry', ((x - .5) * max * 2).toFixed(2) + 'deg');
    el.classList.add('on');
  });
  const fim = () => { el.classList.remove('on'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); };
  el.addEventListener('pointerleave', fim); el.addEventListener('pointercancel', fim);
}
function prep(el) { if (!RM && !el._tilt && el.classList.contains('av')) { el.classList.add('spot'); const b = document.createElement('s'); b.className = 'brd'; b.setAttribute('aria-hidden', 'true'); el.appendChild(b); tilt(el, 4); } }
if (!RM) {
  $$('.pc, .proj').forEach(el => tilt(el, 6));
  $$('.pc-cta, .dif li, .passo').forEach(el => tilt(el, 4));
}
$$('.av', avs || document).forEach(prep);
if (RM) $$('.tilt').forEach(el => el.classList.remove('tilt'));

/* ---------- 5. Botões: ondulação, brilho que segue o cursor e efeito ímã ---------- */
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn, .ico, .chip, .fab, .rd-ico, .rd-bt, .rd-topo'); if (!b) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span');
  s.className = 'ripple'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.appendChild(s); setTimeout(() => s.remove(), 700);
});
$$('.btn, .ico').forEach(b => b.addEventListener('pointermove', e => {
  const r = b.getBoundingClientRect(); b.style.setProperty('--bx', (e.clientX - r.left) + 'px'); b.style.setProperty('--by', (e.clientY - r.top) + 'px');
  if (!RM && b.classList.contains('mag') && e.pointerType === 'mouse') {
    b.style.setProperty('--tx', ((e.clientX - r.left) / r.width - .5) * 12 + 'px'); b.style.setProperty('--ty', ((e.clientY - r.top) / r.height - .5) * 8 + 'px');
  }
}));
$$('.btn.mag').forEach(b => b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); }));

/* ---------- 6. Faíscas (canvas) ---------- */
function motor(canvas, { ambient = false } = {}) {
  const ctx = canvas.getContext('2d'); let W = 0, H = 0, P = [], run = false, vis = true, last = 0;
  const dpr = Math.min(2, devicePixelRatio || 1);
  function size() { const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function add(x, y, o = {}) {
    const a = (o.ang ?? -Math.PI / 2) + (Math.random() - .5) * (o.spread ?? 1.6), v = (o.v ?? 120) * (.4 + Math.random());
    P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: (o.life ?? .9) * (.6 + Math.random() * .8), s: (o.s ?? 1.7) * (.6 + Math.random()), g: o.g ?? 260 });
    if (P.length > 280) P.shift(); kick();
  }
  function burst(cx, cy, n = 30, o = {}) { const r = canvas.getBoundingClientRect(); for (let i = 0; i < n; i++) add(cx - r.left, cy - r.top, { ang: Math.random() * 6.283, spread: 0, v: 280, life: .9, ...o }); }
  function loop(t) {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    if (!W) size(); ctx.clearRect(0, 0, W, H);
    if (ambient && vis && Math.random() < dt * 20) add(Math.random() * W, H + 4, { v: 70, spread: .9, life: 2.4, s: 1.4, g: -12 });
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.l += dt; if (p.l > p.m) { P.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.l / p.m, a = 1 - k;
      ctx.strokeStyle = `hsla(${48 - 30 * k},100%,${62 - 18 * k}%,${a})`; ctx.lineWidth = p.s;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); ctx.stroke();
    }
    if (P.length || (ambient && vis)) raf(loop); else { run = false; ctx.clearRect(0, 0, W, H); }
  }
  function kick() { if (!run) { run = true; last = performance.now(); raf(loop); } }
  addEventListener('resize', size); size();
  return { add, burst, kick, vis: v => { vis = v; if (v) kick(); } };
}
let fxGlobal = null;
if (!RM && $('#fx')) fxGlobal = motor($('#fx'));
const fagulhas = $('.fagulhas');
if (!RM && fagulhas && hero) {
  const f = motor(fagulhas, { ambient: true }); let t0 = 0;
  if (io) new IntersectionObserver(es => es.forEach(e => f.vis(e.isIntersecting && !document.hidden))).observe(hero);
  document.addEventListener('visibilitychange', () => f.vis(!document.hidden));
  hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const n = performance.now(); if (n - t0 < 28) return; t0 = n; const r = fagulhas.getBoundingClientRect(); f.add(e.clientX - r.left, e.clientY - r.top, { spread: 2.6, v: 90, life: .6, g: 320 }); });
  hero.addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) f.burst(e.clientX, e.clientY, 26, { v: 240 }); });
}
const faisca = (x, y, n) => fxGlobal && fxGlobal.burst(x, y, n);

/* ---------- 7. Faixa em movimento ---------- */
const mq = $('.faixa ul');
if (mq && !RM) {
  const base = [...mq.children];
  for (let g = 0; g < 5; g++) base.forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); mq.appendChild(c); });
  mq.classList.add('mq');
}

/* ---------- 8. Filtros por categoria, com contagem e leitura do resultado ---------- */
$$('[data-filtro]').forEach(box => {
  const itens = $$(box.dataset.filtro);
  const grade = box.dataset.grade ? $(box.dataset.grade) : (box.dataset.filtro.includes('proj') ? $('#galeria') : null);
  const saida = box.dataset.saida ? $(box.dataset.saida) : null;
  const chips = $$('.chip', box);
  const conta = cat => cat === 'todos' ? itens.length : itens.filter(it => it.dataset.cat.split(' ').includes(cat)).length;
  chips.forEach(c => { const s = document.createElement('sup'); s.textContent = conta(c.dataset.cat); s.setAttribute('aria-hidden', 'true'); c.append(s); });
  const nome = c => c.firstChild.textContent.trim().toLowerCase();
  chips.forEach(chip => chip.addEventListener('click', () => {
    const cat = chip.dataset.cat;
    chips.forEach(c => c.setAttribute('aria-pressed', c === chip));
    itens.forEach(it => {
      const ok = cat === 'todos' || it.dataset.cat.split(' ').includes(cat);
      if (ok) { if (it.classList.contains('off')) { it.classList.remove('off'); it.classList.add('entra'); setTimeout(() => it.classList.remove('entra'), 600); } }
      else it.classList.add('off');
    });
    if (grade) grade.classList.toggle('filtrado', cat !== 'todos');
    if (saida) { const n = conta(cat); saida.innerHTML = `<b>${n}</b> ${n === 1 ? 'item' : 'itens'} · filtro: ${nome(chip)}`; }
  }));
});

/* ---------- 9. Contadores animados (estatísticas e indicadores) ---------- */
function contar(el) {
  const tn = [...el.childNodes].find(n => n.nodeType === 3); if (!tn) return;
  const alvo = +el.dataset.n, dur = 1300 + alvo * 4; let t0 = null;
  tn.nodeValue = '0';
  const passo = t => { t0 ??= t; const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); tn.nodeValue = Math.round(alvo * e); if (k < 1) raf(passo); };
  raf(passo);
}
if (!RM && 'IntersectionObserver' in window) {
  const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { contar(e.target); cio.unobserve(e.target); } }), { threshold: .6 });
  $$('[data-n]').forEach(el => { const tn = [...el.childNodes].find(n => n.nodeType === 3); if (tn) tn.nodeValue = '0'; cio.observe(el); });
}

/* ---------- 10. Lightbox em grupos: hero, serviços e projetos ---------- */
const lb = $('#lightbox');
if (lb && lb.showModal) {
  const im = $('.lb-quadro img', lb), cap = $('.lb-cap', lb), cont = $('.lb-cont', lb);
  let lista = [], i = 0, x0 = null;
  function pintar() {
    const b = lista[i]; im.classList.remove('zoom'); im.src = b.dataset.full;
    im.alt = b.dataset.alt || ($('img', b) && $('img', b).alt) || b.dataset.cap; cap.textContent = b.dataset.cap;
    cont.textContent = `${String(i + 1).padStart(2, '0')} / ${String(lista.length).padStart(2, '0')}`;
  }
  function ir(n) { i = (n + lista.length) % lista.length; im.classList.add('troca'); setTimeout(pintar, 150); }
  im.addEventListener('load', () => im.classList.remove('troca'));
  $$('[data-lb]').forEach(b => b.addEventListener('click', () => {
    lista = $$(`[data-lb="${b.dataset.lb}"]`).filter(x => x === b || x.offsetParent !== null); i = Math.max(0, lista.indexOf(b));
    lb.classList.toggle('so-uma', lista.length < 2); im.classList.remove('troca'); pintar(); lb.showModal();
    if (matchMedia('(max-width:899px)').matches) document.documentElement.classList.add('sem-rolagem');
  }));
  lb.addEventListener('close', () => document.documentElement.classList.remove('sem-rolagem'));
  $('.lb-fechar', lb).addEventListener('click', () => lb.close());
  $('.lb-prev', lb).addEventListener('click', () => ir(i - 1));
  $('.lb-next', lb).addEventListener('click', () => ir(i + 1));
  lb.addEventListener('keydown', e => { if (lista.length < 2) return; if (e.key === 'ArrowLeft') ir(i - 1); if (e.key === 'ArrowRight') ir(i + 1); });
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  let ox = 50, oy = 50, pan = null, moveu = false;
  const origem = e => { const r = im.getBoundingClientRect(); ox = (e.clientX - r.left) / r.width * 100; oy = (e.clientY - r.top) / r.height * 100; im.style.transformOrigin = `${ox.toFixed(0)}% ${oy.toFixed(0)}%`; };
  im.addEventListener('click', e => { if (moveu) { moveu = false; return; } origem(e); im.classList.toggle('zoom'); });
  /* No toque, com a foto ampliada, arrastar o dedo move a imagem */
  im.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && im.classList.contains('zoom')) { pan = { x: e.clientX, y: e.clientY, ox, oy }; moveu = false; } });
  im.addEventListener('pointermove', e => {
    if (!pan || e.pointerType !== 'touch') return;
    const dx = e.clientX - pan.x, dy = e.clientY - pan.y; if (Math.abs(dx) + Math.abs(dy) > 6) moveu = true;
    ox = Math.max(0, Math.min(100, pan.ox - dx / im.offsetWidth * 100 / 1.1)); oy = Math.max(0, Math.min(100, pan.oy - dy / im.offsetHeight * 100 / 1.1));
    im.style.transformOrigin = `${ox.toFixed(1)}% ${oy.toFixed(1)}%`;
  });
  ['pointerup', 'pointercancel'].forEach(t => im.addEventListener(t, () => { pan = null; }));
  im.addEventListener('pointermove', e => { if (im.classList.contains('zoom') && e.pointerType === 'mouse') origem(e); });
  lb.addEventListener('pointerdown', e => { x0 = e.clientX; });
  lb.addEventListener('pointerup', e => { if (x0 === null || im.classList.contains('zoom') || lista.length < 2) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 60) ir(i + (d < 0 ? 1 : -1)); });
}

/* ---------- 11. Antes e depois: só aparece quando as duas fotos existem ---------- */
const ad = $('#antes-depois');
if (ad) {
  const fontes = $$('.shot[data-src]', ad).map(s => s.dataset.src);
  Promise.all(fontes.map(u => new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = no; im.src = u; })))
    .then(() => { ad.hidden = false; }).catch(() => {});
}

/* ---------- 12. Avaliações e WhatsApp: feedback instantâneo ---------- */
const fav = $('#form-av');
if (fav) fav.addEventListener('submit', () => {
  $$('[aria-invalid=true]', fav).forEach(c => { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); });
});
document.addEventListener('avaliacao:ok', () => { const b = $('#form-av .btn'); if (!b) return; const r = b.getBoundingClientRect(); faisca(r.left + r.width / 2, r.top + r.height / 2, 60); });
document.addEventListener('click', e => { const a = e.target.closest('a[href*="wa.me"]'); if (a) faisca(e.clientX, e.clientY, 22); });

/* ---------- 13. Imersão: vibração tátil e brilho metálico dos títulos ---------- */
window.LOBAO = { RM, faisca };
document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.target.closest('.btn, .chip, .op, .fab, .rd-ico, .rd-bt') && navigator.vibrate) { try { navigator.vibrate(6); } catch {} } });
if (!RM) {
  const root = document.documentElement; let sc0 = -1;
  addEventListener('scroll', () => { const m = root.scrollHeight - innerHeight, v = m > 0 ? scrollY / m : 0; if (Math.abs(v - sc0) > .002) { sc0 = v; root.style.setProperty('--sc', v.toFixed(3)); } }, { passive: true });
  $$('.op').forEach(o => o.addEventListener('pointerdown', () => { o.classList.remove('clic'); void o.offsetWidth; o.classList.add('clic'); }));
}
})();
