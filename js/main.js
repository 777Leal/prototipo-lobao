'use strict';
/* Fotos: aparecem se o arquivo existir em assets/img/; senão fica o espaço reservado */
document.querySelectorAll('.shot[data-src]').forEach(el => {
  const img = new Image();
  img.onload = () => { el.style.backgroundImage = `url("${el.dataset.src}")`; el.classList.add('ok'); };
  img.src = el.dataset.src;
});

/* Menu mobile */
const btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
const toggle = open => { nav.classList.toggle('aberto', open); btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu'); };
btn.addEventListener('click', () => toggle(!nav.classList.contains('aberto')));
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggle(false)));
/* Altura real do cabeçalho (muda ao rolar): o menu e o palco do simulador usam esse valor */
const topoEl = document.querySelector('.topo');
if (topoEl && 'ResizeObserver' in window) new ResizeObserver(() => document.documentElement.style.setProperty('--topo-h', topoEl.offsetHeight + 'px')).observe(topoEl);
/* Fecha com Esc, com toque fora do menu e ao ampliar a janela até o menu em linha */
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('aberto')) { toggle(false); btn.focus(); } });
document.addEventListener('pointerdown', e => { if (nav.classList.contains('aberto') && !nav.contains(e.target) && !btn.contains(e.target)) toggle(false); });
matchMedia('(min-width:1200px)').addEventListener('change', m => { if (m.matches) toggle(false); });

/* Antes e depois */
document.querySelectorAll('[data-comp]').forEach(c => {
  const r = c.querySelector('input');
  const set = () => c.style.setProperty('--pos', r.value + '%');
  r.addEventListener('input', set); set();
});

/* ===== Avaliações (localStorage) ===== */
const CHAVE = 'lobao_avaliacoes_v2';
/* v2: descarta avaliações de teste salvas antes no navegador de quem já visitou */
try { localStorage.removeItem('lobao_avaliacoes_v1'); } catch {}
const MAX = 50;
/* AVALIAÇÕES DE EXEMPLO — substituir por relatos reais de clientes */
const INICIAIS = [
  { nome: 'Carlos M.', txt: 'Escapamento ficou perfeito, som limpo e agressivo.', foto: './assets/img/av-1.webp', data: '2026-10-12' },
  { nome: 'Rafael S.', txt: 'Downpipe com solda impecável. Recomendo!', foto: './assets/img/av-2.webp', data: '2026-09-03' },
  { nome: 'Bruno T.', txt: 'Atendimento direto e serviço entregue no prazo.', foto: './assets/img/av-3.webp', data: '2026-08-21' }
];
const lista = document.getElementById('avs');
/* Descarta comentários de teste (só a letra "a" repetida, como "aaaaa") que tenham ficado salvos no navegador */
const teste = a => !a || typeof a.txt !== 'string' || /^\s*a{3,}\s*$/i.test(a.txt);
function carregar() {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE)); if (!Array.isArray(v)) return [];
    const limpo = v.filter(a => !teste(a)); if (limpo.length !== v.length) salvar(limpo);
    return limpo;
  } catch { return []; }
}
function salvar(arr) {
  try { localStorage.setItem(CHAVE, JSON.stringify(arr)); return true; }
  catch { return false; }
}
function card(a) {
  const el = document.createElement('article'); el.className = 'av';
  const img = document.createElement('img'); img.src = a.foto; img.alt = `Foto do serviço enviada por ${a.nome}`; img.loading = 'lazy';
  const d = document.createElement('div');
  const p = document.createElement('p'); p.textContent = a.txt;
  const n = document.createElement('strong'); n.textContent = a.nome;
  const s = document.createElement('small'); s.textContent = new Date(a.data + (a.data.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('pt-BR');
  d.append(p, n, s); el.append(img, d); return el;
}
function desenhar() { lista.replaceChildren(...[...carregar(), ...INICIAIS].map(card)); }
desenhar();

const f = document.getElementById('form-av'), nomeI = f.elements.nome, fotoI = f.elements.foto, txtI = f.elements.txt;
const previa = document.getElementById('previa'), msg = document.getElementById('av-ok');
const contN = document.getElementById('cont-n'), contR = document.getElementById('cont-r'), cont = document.getElementById('cont');
let fotoData = '';

txtI.addEventListener('input', () => {
  if (txtI.value.length > MAX) txtI.value = txtI.value.slice(0, MAX); /* trava para colagens */
  const n = txtI.value.length;
  contN.textContent = n; contR.textContent = MAX - n; cont.classList.toggle('limite', n >= MAX - 10);
});

/* Reduz a foto (máx. 800px, JPEG) para caber no localStorage */
function reduzir(arquivo) {
  return new Promise((ok, err) => {
    const r = new FileReader();
    r.onerror = () => err();
    r.onload = () => {
      const i = new Image();
      i.onerror = () => err();
      i.onload = () => {
        const k = Math.min(1, 800 / Math.max(i.width, i.height));
        const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.8));
      };
      i.src = r.result;
    };
    r.readAsDataURL(arquivo);
  });
}
const erro = (campo, m) => { campo.setAttribute('aria-invalid', !!m); campo.parentElement.querySelector('.erro').textContent = m || ''; return !m; };

fotoI.addEventListener('change', async () => {
  fotoData = ''; previa.hidden = true;
  const a = fotoI.files[0]; if (!a) return;
  if (!a.type.startsWith('image/')) { erro(fotoI, 'Escolha um arquivo de imagem.'); return; }
  if (a.size > 10 * 1024 * 1024) { erro(fotoI, 'A foto deve ter até 10 MB.'); return; }
  try { fotoData = await reduzir(a); previa.querySelector('img').src = fotoData; previa.hidden = false; erro(fotoI, ''); }
  catch { erro(fotoI, 'Não foi possível ler essa foto. Tente outra.'); }
});

f.addEventListener('submit', e => {
  e.preventDefault(); msg.textContent = '';
  const v = [
    erro(nomeI, nomeI.value.trim().length >= 2 ? '' : 'Informe seu nome.'),
    erro(fotoI, fotoData ? '' : 'Envie uma foto do carro ou do serviço.'),
    erro(txtI, txtI.value.trim().length < 3 ? 'Escreva um comentário de até 50 caracteres.' : (/^\s*a{3,}\s*$/i.test(txtI.value) ? 'Escreva um comentário válido.' : ''))
  ];
  if (v.includes(false)) { f.querySelector('[aria-invalid=true]').focus(); return; }
  const novo = { nome: nomeI.value.trim(), txt: txtI.value.trim().slice(0, MAX), foto: fotoData, data: new Date().toISOString() };
  const arr = [novo, ...carregar()];
  if (!salvar(arr)) { msg.textContent = 'Não foi possível salvar: o armazenamento do navegador está cheio.'; return; }
  desenhar(); f.reset(); fotoData = ''; previa.hidden = true; txtI.dispatchEvent(new Event('input'));
  msg.textContent = 'Avaliação publicada. Obrigado!';
  lista.firstElementChild.classList.add('nova');
  document.dispatchEvent(new CustomEvent('avaliacao:ok'));
  lista.firstElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

document.getElementById('ano').textContent = new Date().getFullYear();
