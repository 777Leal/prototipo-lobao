# Lobão Escapamentos — site estático

HTML + CSS + JS puros, sem build. Caminhos relativos (`./`).

## Publicar
- **GitHub Pages:** suba o conteúdo da pasta na raiz do repositório e ative Pages. `.nojekyll` incluso.
- **Cloudflare Pages:** build command vazio, output directory `/`.

## WhatsApp
Todos os botões usam o link do +55 11 94715-7765 com a mensagem pré-preenchida (procure `wa.me` no `index.html`).

## Avaliações
Salvas no `localStorage` do navegador de cada visitante (fotos reduzidas para 800px, JPEG). Isso significa que
cada pessoa vê apenas as avaliações enviadas por ela mesma, mais as 3 de exemplo (`INICIAIS` em `js/main.js`).
Para avaliações compartilhadas entre todos os visitantes seria preciso um serviço externo.

## Trocar antes de apresentar
Procure `TROCAR` no `index.html`: horário, mapa, texto "Sobre", materiais dos serviços.

## Imagens (`assets/img/`)
Todas vêm das 10 fotos enviadas pelo cliente (nenhuma imagem antiga ficou no projeto). Tratamento aplicado: contador do Instagram removido, **placa do carro vermelho desfocada**, redução de ruído, ampliação 1,5x e nitidez.
- Capa: `hero-turbo.webp` (+ `-720`). `hero-og.jpg` é a imagem de compartilhamento.
- Galeria (`#projetos`): `projeto-*.webp` (+ versões `-720.webp`). Legendas e categorias (`data-cat`: rua, performance, solda, moto) no `index.html`.
- Cards de serviço: `servico-*.webp` (16:9, recortes das fotos reais). O card Catalisadores ainda não tem foto e mostra uma ilustração em CSS.
- Avaliações de exemplo: `av-1|2|3.webp`.
- Variações de acabamento: `var-coletor-*.webp` e `var-ponteira-*.webp` (original, queimado, preto, dourado). São **simulações digitais ilustrativas** (recolorização das fotos reais), identificadas como tal no site; não são peças entregues.

## Visual v3 (alto desempenho, carbono e metal)
- `css/style.css`: sistema visual (fibra de carbono em CSS, aço escovado, cordão de solda TIG, colchetes de mira). `css/efeitos.css`: movimento + regras originais do simulador.
- **Serviços e peças** (`#servicos`): 8 cards (escapamentos sob medida, downpipes, catalisadores, abafadores/difusores, ponteiras, soldas TIG/MIG, manutenção, válvula elétrica) com filtros com contagem, indicadores segmentados e CTA de WhatsApp. Os indicadores são referência relativa (editar `--v` e `data-n` no `index.html`).
- Só o card Catalisadores segue com ilustração em CSS. Ao colocar `assets/img/servico-catalisador.webp` e registrar `data-src` no card, a foto substitui a ilustração e ganha lightbox.
- Painel de números (`.painel`): contadores animados com dados do próprio site; troque por números reais do cliente (`data-n`).
- Efeitos: spotlight, borda de metal, tilt 3D, ímã nos botões, reveal ao rolar, rótulos "decodificando", lightbox em grupos (capa, serviços e projetos).
- Avaliações: comentários de teste só com a letra "a" (ex.: `aaaaa`) são recusados no envio e removidos do navegador ao carregar.

## Efeitos e interações (`css/efeitos.css` + `js/efeitos.js`)
Tudo em CSS/JS puro, sem dependências. Barra de progresso, reveal ao rolar, parallax (hero e galeria), tilt 3D com reflexo,
ondulação nos botões, faixa em movimento, faíscas no hero (cursor/clique), filtros de serviços e projetos, lightbox com setas/zoom/deslize,
simulador de escape com tacômetro e som sintetizado opcional, botão flutuante de WhatsApp e destaque nas avaliações.
Respeita `prefers-reduced-motion`. O comparador "Variações de acabamento" (`js/variacoes.js`) troca a peça e o acabamento e compara com a foto original.

## Simulador v2 (`js/simulador.js`)
- **Cena:** esquema raio-X do escapamento completo em perspectiva (coletor, downpipe, catalisador, Y/X, ressonador, válvula com bypass, abafador em corte e ponteiras), gerado em SVG a partir de coordenadas 3D. Reage a Saída, Formato, Acabamento e Perfil (fluxo pelo abafador x fluxo direto, válvula fechada/meio aberta/aberta, catalisador x tubo reto).
- **Áudio:** AudioWorklet (Web Audio) com pulsos de combustão, ressonâncias do escape, harmônicos graves, saturação, ruído de fluxo, limitador de giro e estouros na desaceleração (perfis Esportivo e Pista). O áudio só liga depois do toque em "Ligar som". O worklet é carregado por Blob URL, sem arquivo extra.
- **Efeitos:** fumaça, ondas sonoras e chamas de backfire em canvas, ondas de calor (filtro SVG), vibração do painel, brilho do coletor, luzes de troca de marcha, vinheta de giro alto e vibração háptica em celulares compatíveis.
- **Endereço oficial:** Av. Conselheiro Carrão, 1623 - Vila Carrão, São Paulo - SP, 03403-001 (rodapé, contato, mapa, JSON-LD e meta description).

## Tipografia e layout (padrão único)
Tudo em `css/style.css`, no `:root`:
- **Eixo único:** `--wrap` (1200px) e `--gut` alinham cabeçalho, seções, painel, galeria e rodapé na mesma margem (`--pad-x`). Não use `max-width`/`margin:auto` em seções novas; use `.sec`.
- **Escala de texto:** `--fs-micro` (rótulos mono, tags), `--fs-label` (chips, eyebrow), `--fs-small` (notas), `--fs-sm` (fichas), `--h3` (títulos de cards). Corpo: 1,0625rem / 1,6.
- **Quebras de linha:** `text-wrap: pretty` em parágrafos (sem palavra solta no fim) e `balance` em títulos, rótulos e botões.
- **Pontos de quebra:** 600 (2 colunas) · 900 (painel de números e contato em linha) · 960 (hero lado a lado, mosaico da galeria, "Sobre") · 1060 (3 colunas de serviços) · 1200 (menu em linha; abaixo disso, menu hambúrguer).
- **Cards de serviços:** usam `subgrid`, então título, texto, materiais, indicadores, ficha e botão ficam alinhados entre cards da mesma fileira.
- Os rótulos das seções ("01 · Serviços e peças" etc.) agora ficam estáticos (o efeito de letras embaralhadas foi removido para não prejudicar a leitura).

## Responsivo e mobile (`css/mobile.css`)
Carrega por último e concentra os ajustes de celular/toque. Testado em 320, 360, 390, 412, 768, 1024 e 1280 px, em paisagem (740×360, 844×390) e no desktop: sem rolagem horizontal, sem elementos fora da tela.
- **Alvos de toque:** botões, filtros, opções do simulador, campos e links do rodapé com 44–48 px de altura mínima. `touch-action: manipulation` elimina o atraso do toque.
- **Menu (até 1199 px):** hambúrguer que vira "X", fecha com Esc, toque fora, ao escolher um link ou ao ampliar a janela; rola dentro de si em telas baixas (`--topo-h` é medido em JS).
- **Simulador no celular em pé (altura ≥ 660 px):** o palco (cena + tacômetro) fica fixo no topo enquanto se mexe nos controles; o texto de fluxo vai para junto do resumo. "Acelerar" funciona segurando o toque. O som destrava no iOS dentro do toque.
- **Lightbox:** tela cheia no celular, botão de fechar sempre visível (também no desktop), deslizar troca a foto, arrastar move a foto ampliada, rolagem do fundo travada.
- **Sem mouse (`hover:none`):** tilt 3D, spotlight e brilhos de hover desligados (evitam texto borrado e "hover preso" no toque).
- O WhatsApp flutuante some nas áreas que já têm botão próprio (simulador, avaliações, contato e rodapé).
- Revelar ao rolar sem deslocamento lateral abaixo de 960 px; `viewport-fit=cover` + `env(safe-area-inset-*)` para telas com notch.

## Rodapé (`css/rodape.css` + `js/rodape.js`)
- **Faixa de chamada** (orçamento + ligar), **marca** com 4 ícones interativos (WhatsApp, Instagram, Ligar, Avaliações), **Navegue** e **Serviços** (os atalhos aplicam o filtro da seção), **Horário** com status "Aberto agora / Fechado · abre …" (fuso de São Paulo), **Onde estamos** (Google Maps, Waze, copiar endereço, compartilhar) e mapa que só reage ao toque depois de ativado (não "prende" a rolagem), barra final com "Voltar ao topo".
- **Trocar o horário:** edite os `<li data-dias data-ab data-fe>` dentro de `#rd-horas` no `index.html`. O texto exibido e o status usam os mesmos valores (`data-dias`: 0 = domingo … 6 = sábado). Continua marcado com `TROCAR` (confirmar com o cliente).
- Colunas: 1 (celular, links em 2) · 600 (2 colunas) · 900 (chamada em linha, endereço ao lado do mapa) · 1060 (4 colunas).
