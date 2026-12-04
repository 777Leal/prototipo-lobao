'use strict';
/* Variações de acabamento: escolhe a peça e o acabamento e compara com a foto original.
   As imagens são simulações ilustrativas feitas a partir das fotos reais (assets/img/var-*.webp). */
(() => {
const box = document.getElementById('antes-depois'); if (!box) return;
const comp = box.querySelector('[data-comp]'), dep = comp.querySelector('.depois'), ant = comp.querySelector('.antes');
const tagD = document.getElementById('var-tag-d'), leg = document.getElementById('var-leg');
const NOME = { coletor: 'Coletor 4x1', ponteira: 'Ponteiras' };
const ACAB = { queimado: 'Queimado', preto: 'Preto fosco', dourado: 'Dourado' };
const st = { peca: 'coletor', acab: 'queimado' };
const src = (p, a) => `./assets/img/var-${p}-${a}.webp`;
const pre = u => { const i = new Image(); i.src = u; };
function aplicar() {
  const d = src(st.peca, st.acab), o = src(st.peca, 'original');
  dep.style.backgroundImage = `url("${d}")`; ant.style.backgroundImage = `url("${o}")`;
  dep.classList.add('ok'); ant.classList.add('ok');
  dep.setAttribute('aria-label', `${NOME[st.peca]} com acabamento ${ACAB[st.acab].toLowerCase()} (simulação)`);
  ant.setAttribute('aria-label', `${NOME[st.peca]}, foto original`);
  tagD.textContent = `${ACAB[st.acab]} · simulação`;
  leg.textContent = `${NOME[st.peca]} · acabamento ${ACAB[st.acab].toLowerCase()}`;
}
function ligar(grupo, chave) {
  const chips = [...document.querySelectorAll(grupo + ' .chip')];
  chips.forEach(c => c.addEventListener('click', () => {
    chips.forEach(x => x.setAttribute('aria-pressed', x === c));
    st[chave] = c.dataset[chave]; aplicar();
  }));
}
ligar('#var-peca', 'peca'); ligar('#var-acab', 'acab');
Object.keys(NOME).forEach(p => ['original', ...Object.keys(ACAB)].forEach(a => pre(src(p, a))));
aplicar();
})();
