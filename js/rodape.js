'use strict';
/* Rodapé: status "aberto agora" (fuso de São Paulo, lido do próprio HTML), copiar endereço,
   compartilhar, mapa que só reage ao toque depois de ativado, atalhos que aplicam filtros
   e botão de WhatsApp flutuante recolhido enquanto o rodapé está na tela. */
(() => {
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const rd = $('#rodape'); if (!rd) return;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Horário e status ---------- */
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
function agoraSP() {
  try {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const g = t => p.find(x => x.type === t).value;
    return { d: { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[g('weekday')], m: (+g('hour') % 24) * 60 + (+g('minute')) };
  } catch { const n = new Date(); return { d: n.getDay(), m: n.getHours() * 60 + n.getMinutes() }; }
}
const mins = s => { const [h, m] = s.split(':'); return (+h) * 60 + (+m || 0); };
const hh = m => { const h = Math.floor(m / 60), r = m % 60; return r ? `${h}h${String(r).padStart(2, '0')}` : `${h}h`; };
const linhas = $$('#rd-horas [data-dias]'), alvo = $('#rd-status');
function horarios() {
  const mapa = Array(7).fill(null);
  linhas.forEach(li => { if (li.dataset.ab && li.dataset.fe) li.dataset.dias.split(',').forEach(d => { mapa[+d] = [mins(li.dataset.ab), mins(li.dataset.fe)]; }); });
  return mapa;
}
function status() {
  if (!alvo || !linhas.length) return;
  const { d, m } = agoraSP(), H = horarios(), hoje = H[d];
  linhas.forEach(li => li.classList.toggle('hoje', li.dataset.dias.split(',').includes(String(d))));
  let cls, txt;
  if (hoje && m >= hoje[0] && m < hoje[1]) {
    const falta = hoje[1] - m; cls = 'aberto';
    txt = falta <= 60 ? `Aberto agora · fecha em ${falta} min` : `Aberto agora · fecha às ${hh(hoje[1])}`;
  } else {
    let quando = '';
    if (hoje && m < hoje[0]) quando = `abre hoje às ${hh(hoje[0])}`;
    else for (let i = 1; i <= 7; i++) { const dd = (d + i) % 7; if (H[dd]) { quando = i === 1 ? `abre amanhã às ${hh(H[dd][0])}` : `abre ${DIAS[dd]} às ${hh(H[dd][0])}`; break; } }
    cls = 'fechado'; txt = 'Fechado agora' + (quando ? ` · ${quando}` : '');
  }
  alvo.className = 'rd-status ' + cls; alvo.querySelector('span').textContent = txt;
}
status(); setInterval(status, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) status(); });

/* ---------- 2. Copiar endereço ---------- */
const cp = $('#rd-copiar');
if (cp) {
  const rot = $('span', cp), t0 = rot.textContent; let to;
  cp.addEventListener('click', async () => {
    const txt = 'Av. Conselheiro Carrão, 1623 - Vila Carrão, São Paulo - SP, 03403-001'; let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; }
    catch {
      try { const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length); ok = document.execCommand('copy'); ta.remove(); } catch {}
    }
    rot.textContent = ok ? 'Endereço copiado!' : 'Não foi possível copiar'; cp.classList.toggle('feito', ok);
    clearTimeout(to); to = setTimeout(() => { rot.textContent = t0; cp.classList.remove('feito'); }, 2300);
  });
}

/* ---------- 3. Compartilhar (só onde o navegador oferece) ---------- */
const sh = $('#rd-share');
if (sh) {
  if (navigator.share) sh.addEventListener('click', () => { navigator.share({ title: document.title, text: 'Lobão Escapamentos Especiais · Vila Carrão, São Paulo', url: location.href.split('#')[0] }).catch(() => {}); });
  else sh.remove();
}

/* ---------- 4. Mapa: o toque rola a página até o visitante ativar o mapa ---------- */
const mapa = $('.rd-mapa'), tap = $('.rd-mapa-tap');
if (mapa && tap) {
  tap.addEventListener('click', () => { mapa.classList.add('ativo'); tap.hidden = true; });
  document.addEventListener('pointerdown', e => { if (mapa.classList.contains('ativo') && !mapa.contains(e.target)) { mapa.classList.remove('ativo'); tap.hidden = false; } });
}

/* ---------- 5. Atalhos de serviço aplicam o filtro da seção ---------- */
$$('[data-filtrar]', rd).forEach(a => a.addEventListener('click', () => {
  const chip = $(`#servicos .chip[data-cat="${a.dataset.filtrar}"]`);
  if (chip && chip.getAttribute('aria-pressed') !== 'true') chip.click();
}));

/* ---------- 6. WhatsApp flutuante some nas áreas que já têm botão próprio (simulador, avaliações, contato, rodapé) ---------- */
const fab = $('.fab');
if (fab && 'IntersectionObserver' in window) {
  const ativos = new Set();
  const io = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? ativos.add(e.target) : ativos.delete(e.target));
    fab.classList.toggle('some', ativos.size > 0);
  }, { threshold: 0, rootMargin: '-56px 0px -56px 0px' });
  ['#simulador', '#avaliacoes', '#contato', '#rodape'].map(q => $(q)).filter(Boolean).forEach(el => io.observe(el));
}
})();
