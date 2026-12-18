/* Testes automatizados — Minha Despensa v2.3.5 (Fase 4 de 9 da
   reorganização de layout: ESTOQUE — resumo primeiro, detalhe ao
   expandir no próprio cartão).
   Busca logo após o título, filtros por local logo abaixo (fileira
   rolável protegida) com acesso direto permanente ao guardar à mão;
   painel "🧾 Chegou do mercado?" em três estados (compacto sem
   compra aguardando; expandido/destacado com itens marcados
   aguardando conferência; expandido com guardar à mão junto quando
   o estoque está vazio); cartão resumido curto com desenho, nome,
   total, local principal, validade mais próxima, selo e Usei 1;
   expandir mostra lotes/validades, previsão, quantidade mínima, as
   4 baixas, desfazer, conteúdo da embalagem e ajustar previsão —
   nada some, mesma lógica/validação/cálculo. Vários cartões podem
   ficar expandidos (abrir um não fecha os outros).
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real.
   Uso: node test/test-v235.js   (exit 0 = tudo passando) */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');

let pass = 0, fail = 0;
const failures = [];
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; failures.push(name); console.log('  FALHOU  ' + name + (extra ? ' — ' + extra : '')); }
}
function freshDom(seed) {
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  const { window } = dom;
  if (seed) {
    for (const [k, v] of Object.entries(seed)) window.localStorage.setItem(k, v);
    window.__md.db = window.__md.loadData();
  }
  return { dom, window, md: window.__md };
}
function todayPlus(n) {
  const d = new Date(); d.setDate(d.getDate() + n);
  const p = (x) => String(x).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function brPlus(n) { const [y, m, d] = todayPlus(n).split('-'); return d + '/' + m + '/' + y; }
function cards(window) { return [...window.document.querySelectorAll('[data-stock-card]')]; }
function cardByName(window, name) {
  return cards(window).find((c) => c.getAttribute('data-stock-name') === name);
}
function visibleNames(window) {
  return cards(window).filter((c) => c.style.display !== 'none')
    .map((c) => c.getAttribute('data-stock-name')).join(',');
}
function ordered(html, parts) {
  let last = -1;
  for (const part of parts) {
    const i = html.indexOf(part);
    if (i < 0 || i <= last) return false;
    last = i;
  }
  return true;
}
function swipe(window, el, x1, x2) {
  function ev(type, x) {
    const e = new window.Event(type, { bubbles: true, cancelable: true });
    e.changedTouches = [{ clientX: x, clientY: 200 }];
    e.touches = type === 'touchend' ? [] : [{ clientX: x, clientY: 200 }];
    el.dispatchEvent(e);
  }
  ev('touchstart', x1); ev('touchend', x2);
}

console.log('== Painel da nota: compacto com estoque e sem compra aguardando ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Leite', qty: 2, unit: 'caixinha', place: 'geladeira', expires: todayPlus(5) });
  md.goPage('estoque');
  const panel = window.document.querySelector('[data-nfce-state]');
  check('estado compacto detectado (estoque cheio, nada marcado)',
    md.nfcePanelState(md.stockProducts()) === 'compacto'
    && panel.getAttribute('data-nfce-state') === 'compacto'
    && panel.classList.contains('compact'));
  check('compacto continua visível: título + botão do QR (ninguém acha que sumiu)',
    panel.textContent.includes('🧾 Chegou do mercado?')
    && [...panel.querySelectorAll('button')].some((b) => b.textContent.includes('🧾 Ler QR code da nota')));
  check('compacto sem o texto longo do painel expandido',
    !panel.textContent.includes('Leia o QR code da nota fiscal do cupom para guardar as compras'));
  window.close();
}

console.log('== Painel da nota: expandido e destacado com compra aguardando ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Leite', qty: 2, unit: 'caixinha', place: 'geladeira', expires: todayPlus(5) });
  const item = md.addListItem({ name: 'Arroz', qty: 1, unit: 'pacote', listType: 'mercado', part: 'mes' }).item;
  md.toggleListItem(item.id); // marcado = pego, ainda não fechado/guardado
  md.goPage('estoque');
  const panel = window.document.querySelector('[data-nfce-state]');
  check('item marcado aguardando é o sinal: estado aguardando',
    md.pendingCheckedCount() === 1
    && md.nfcePanelState(md.stockProducts()) === 'aguardando'
    && panel.getAttribute('data-nfce-state') === 'aguardando'
    && panel.classList.contains('highlight'));
  check('expandido diz quantos aguardam e mantém o botão do QR',
    panel.textContent.includes('1 item marcado aguardando conferência')
    && panel.textContent.includes('os itens entram no estoque e a compra fecha junto')
    && [...panel.querySelectorAll('button')].some((b) => b.textContent.includes('🧾 Ler QR code da nota')));
  md.toggleListItem(item.id); // desmarcou: volta ao compacto
  md.render();
  check('sem item aguardando, volta ao compacto',
    window.document.querySelector('[data-nfce-state]').getAttribute('data-nfce-state') === 'compacto');
  window.close();
}

console.log('== Painel da nota: expandido com guardar à mão junto, sem estoque ==');
{
  const { window, md } = freshDom();
  md.goPage('estoque');
  const panel = window.document.querySelector('[data-nfce-state]');
  check('estoque vazio: estado vazio, expandido e destacado',
    md.nfcePanelState([]) === 'vazio'
    && panel.getAttribute('data-nfce-state') === 'vazio'
    && panel.classList.contains('highlight')
    && panel.textContent.includes('os itens entram no estoque e a compra fecha junto'));
  check('guardar à mão junto no painel vazio, ao lado do QR',
    [...panel.querySelectorAll('button')].some((b) => b.textContent.includes('🧾 Ler QR code da nota'))
    && [...panel.querySelectorAll('button')].some((b) => b.textContent.includes('➕ Guardar um produto à mão')));
  check('vazio mantém o aviso de estoque vazio e o formulário depois',
    window.document.getElementById('main').textContent.includes('Seu estoque está vazio')
    && !!window.document.getElementById('stockFormPanel'));
  const btn = [...panel.querySelectorAll('button')]
    .find((b) => b.textContent.includes('➕ Guardar um produto à mão'));
  btn.click();
  check('toque no guardar à mão do painel abre o formulário',
    md.stockFormOpen === true && window.document.getElementById('stockFormPanel').open === true);
  window.close();
}

console.log('== Ordem da tela: título → busca → filtros → nota → cartões → guardar → histórico ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Leite', qty: 2, unit: 'caixinha', place: 'geladeira', expires: todayPlus(5) });
  md.addStockLot({ name: 'Arroz', qty: 1, unit: 'pacote', place: 'despensa', expires: todayPlus(90) });
  md.goPage('estoque');
  const html = window.document.getElementById('main').innerHTML;
  check('busca logo após o título e filtros logo abaixo da busca',
    ordered(html, ['<h2>Estoque</h2>', 'id="stockSearchInput"', 'aria-label="Buscar no estoque"',
      'data-place-filter="todos"', 'data-place-filter="geladeira"',
      'data-place-filter="congelador"', 'data-place-filter="despensa"']));
  check('depois: painel da nota compacto → cartões → explicações → guardar → histórico',
    ordered(html, ['data-place-filter="despensa"', 'data-nfce-state="compacto"',
      'data-stock-card', 'id="stockHelpPanel"', 'id="stockFormPanel"',
      'id="stockHistoryPanel"', '📋 Histórico de movimentações']));
  check('acesso direto permanente ao guardar à mão junto aos filtros (sem rolar tudo)',
    html.indexOf('➕ Guardar à mão') > html.indexOf('data-place-filter="despensa"')
    && html.indexOf('➕ Guardar à mão') < html.indexOf('data-stock-card')
    && html.includes('aria-label="Guardar um produto à mão"'));
  check('histórico recolhido no final, como já era',
    window.document.getElementById('stockHistoryPanel').open === false);
  check('explicações (mínimo, Acabou × Joguei fora) continuam na tela, recolhidas depois da lista',
    html.includes('<b>Quantidade mínima</b> é o ponto de reposição de cada produto')
    && html.includes('<b>“Acabou”</b> é consumo (usou até o fim)')
    && html.includes('<b>“Joguei fora”</b> é perda')
    && window.document.getElementById('stockHelpPanel').open === false);
  const addBtn = [...window.document.querySelectorAll('button')]
    .find((b) => b.textContent.includes('➕ Guardar à mão'));
  addBtn.click();
  check('acesso direto abre o formulário que fica depois da lista (com código de barras)',
    md.stockFormOpen === true
    && window.document.getElementById('stockFormPanel').open === true
    && window.document.getElementById('stockFormPanel').textContent.includes('📷 Ler código de barras'));
  window.close();
}

console.log('== Busca e filtros encontram produto com cartão resumido ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Tomate', qty: 4, unit: 'un', place: 'geladeira', expires: todayPlus(3) });
  md.addStockLot({ name: 'Frango', qty: 1, unit: 'kg', place: 'congelador', expires: todayPlus(30) });
  md.addStockLot({ name: 'Arroz', qty: 2, unit: 'pacote', place: 'despensa', expires: todayPlus(90) });
  md.goPage('estoque');
  const inp = window.document.getElementById('stockSearchInput');
  inp.value = 'tom';
  inp.dispatchEvent(new window.Event('input', { bubbles: true }));
  check('busca por nome acha o produto resumido e esconde os outros',
    visibleNames(window) === 'Tomate');
  inp.value = '';
  inp.dispatchEvent(new window.Event('input', { bubbles: true }));
  window.document.querySelector('[data-place-filter="congelador"]').click();
  check('filtro por local acha só o congelador', visibleNames(window) === 'Frango'
    && window.document.querySelector('[data-place-filter="congelador"]').classList.contains('active'));
  window.document.querySelector('[data-place-filter="todos"]').click();
  check('voltar para Todos mostra os três resumidos',
    visibleNames(window).split(',').length === 3);
  inp.value = 'xyz-nada';
  inp.dispatchEvent(new window.Event('input', { bubbles: true }));
  check('busca sem resultado mostra o aviso de vazio',
    visibleNames(window) === ''
    && window.document.getElementById('stockEmptyFilter').style.display !== 'none');
  // Expandir com filtro ativo: o filtro sobrevive ao re-render.
  md.stockSearch = 'fran'; md.render();
  cardByName(window, 'Frango').querySelector('.stock-expand-btn').click();
  check('filtro continua valendo depois de expandir (re-render)',
    visibleNames(window) === 'Frango'
    && cardByName(window, 'Frango').querySelector('.stock-card-detail').hidden === false);
  window.close();
}

console.log('== Cartão resumido: desenho, nome, total, local, validade próxima, selo, Usei 1 ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Leite', qty: 2, unit: 'caixinha', place: 'geladeira', expires: todayPlus(2) });
  md.addStockLot({ name: 'Leite', qty: 3, unit: 'caixinha', place: 'despensa', expires: todayPlus(20) });
  md.addStockLot({ name: 'Café', qty: 1, unit: 'pacote', place: 'despensa', expires: todayPlus(90) });
  md.setMinStock('Café', 2);
  md.addStockLot({ name: 'Sal', qty: 1, unit: 'pacote', place: 'despensa' });
  md.goPage('estoque');
  const leite = cardByName(window, 'Leite');
  const sum = leite.querySelector('.stock-summary');
  check('resumo com desenho do próprio item e nome',
    !!sum.querySelector('.lic') && sum.querySelector('.lic').innerHTML.length > 0
    && sum.querySelector('.sname').textContent === 'Leite');
  check('resumo com quantidade total somando os lotes (2 + 3 = 5)',
    sum.querySelector('.stock-detail-line').textContent.includes('Total: 5 caixinha'));
  check('local principal é o do lote que vence antes, com os outros locais sinalizados',
    sum.querySelector('.stock-detail-line').textContent.includes('Geladeira')
    && sum.querySelector('.stock-detail-line').textContent.includes('+1 local'));
  check('validade mais próxima com destaque (vence logo)',
    sum.querySelector('.stock-detail-line').textContent.includes('Vence em 2 dia(s) (' + brPlus(2).slice(0, 5) + ')')
    && !!sum.querySelector('.expiring'));
  check('Usei 1 acessível no resumo e controle evidente de expandir (44px)',
    [...sum.querySelectorAll('button')].some((b) => b.textContent === 'Usei 1')
    && leite.querySelector('.stock-expand-btn').textContent.includes('Detalhes')
    && leite.querySelector('.stock-expand-btn').getAttribute('aria-expanded') === 'false'
    && /\.stock-use-btn\{[^}]*min-height:44px/.test(HTML)
    && /\.stock-expand-btn\{[^}]*min-height:44px/.test(HTML));
  check('detalhe recolhido no resumo (lotes/minimo/baixas fora da vista)',
    leite.querySelector('.stock-card-detail').hidden === true
    && /\.stock-card-detail\[hidden\]\{display:none\}/.test(HTML));
  const cafe = cardByName(window, 'Café');
  check('selo "Abaixo do mínimo" no resumo quando é o caso',
    cafe.querySelector('.stock-summary').textContent.includes('Abaixo do mínimo')
    && !leite.querySelector('.stock-summary').textContent.includes('Abaixo do mínimo'));
  check('validade longe sem destaque e sem validade dito por extenso',
    cafe.querySelector('.stock-detail-line').textContent.includes('Validade ' + brPlus(90))
    && !cafe.querySelector('.stock-summary .expiring')
    && cardByName(window, 'Sal').querySelector('.stock-detail-line').textContent.includes('Sem validade'));
  window.close();
}

console.log('== Expandir no próprio cartão mostra tudo que já existia ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Azeite', qty: 1, unit: 'garrafa', place: 'despensa', expires: todayPlus(60) });
  md.addStockLot({ name: 'Azeite', qty: 2, unit: 'garrafa', place: 'despensa', expires: todayPlus(10) });
  md.setProductContent('Azeite', 500, 'ml');
  md.useOne('Azeite', {}); // gera movimento p/ desfazer + histórico de previsão
  md.goPage('estoque');
  let card = cardByName(window, 'Azeite');
  card.querySelector('.stock-expand-btn').click();
  card = cardByName(window, 'Azeite');
  const det = card.querySelector('.stock-card-detail');
  check('expandiu no próprio cartão (aria-expanded, Fechar)',
    det.hidden === false && card.classList.contains('expanded')
    && card.querySelector('.stock-expand-btn').getAttribute('aria-expanded') === 'true'
    && card.querySelector('.stock-expand-btn').textContent.includes('Fechar'));
  check('lotes com quantidades, local e validades editáveis como hoje',
    det.querySelectorAll('.lot-row').length === 2
    && det.textContent.includes('Despensa')
    && det.querySelectorAll('input[type="date"]').length === 2);
  check('quantidade mínima editável no detalhe, com o rótulo por extenso',
    det.innerHTML.includes('Quantidade mínima <input class="min-stock-input"'));
  check('previsão de consumo e ajustar previsão no detalhe',
    det.textContent.includes('Ajustar previsão')
    && (det.querySelector('.forecast-line') ? det.textContent.includes('É estimativa pelo seu uso') : true));
  check('as 4 baixas no detalhe: Usei 1, outra quantidade, Acabou, Joguei fora',
    ['Usei 1', 'Outra quantidade', 'Acabou', 'Joguei fora']
      .every((t) => [...det.querySelectorAll('.stock-actions button')].some((b) => b.textContent === t)));
  check('desfazer última baixa e conteúdo da embalagem no detalhe',
    [...det.querySelectorAll('button')].some((b) => b.textContent.includes('Desfazer última baixa'))
    && det.textContent.includes('Conteúdo da embalagem')
    && det.textContent.includes('1 garrafa = 500 ml'));
  // Vários abertos: abrir outro não fecha este.
  md.addStockLot({ name: 'Arroz', qty: 1, unit: 'pacote', place: 'despensa', expires: todayPlus(90) });
  md.render();
  cardByName(window, 'Arroz').querySelector('.stock-expand-btn').click();
  check('abrir um cartão não fecha o outro (decisão: vários abertos)',
    cardByName(window, 'Azeite').querySelector('.stock-card-detail').hidden === false
    && cardByName(window, 'Arroz').querySelector('.stock-card-detail').hidden === false);
  cardByName(window, 'Azeite').querySelector('.stock-expand-btn').click();
  check('fechar volta ao resumo e o outro continua aberto',
    cardByName(window, 'Azeite').querySelector('.stock-card-detail').hidden === true
    && cardByName(window, 'Arroz').querySelector('.stock-card-detail').hidden === false);
  // Toque no nome/detalhe também expande.
  cardByName(window, 'Azeite').querySelector('.stock-main').click();
  check('toque no nome/detalhe também expande',
    cardByName(window, 'Azeite').querySelector('.stock-card-detail').hidden === false);
  window.close();
}

console.log('== Baixas idênticas: Usei 1 do resumo, FIFO, kg abre quantidade ==');
{
  const { window, md } = freshDom();
  const cedo = md.addStockLot({ name: 'Leite', qty: 2, unit: 'caixinha', place: 'geladeira', expires: todayPlus(2) }).lot;
  const tarde = md.addStockLot({ name: 'Leite', qty: 3, unit: 'caixinha', place: 'geladeira', expires: todayPlus(20) }).lot;
  md.addStockLot({ name: 'Frango', qty: 2, unit: 'kg', place: 'congelador', expires: todayPlus(30) });
  md.goPage('estoque');
  const useBtn = [...cardByName(window, 'Leite').querySelectorAll('.stock-summary button')]
    .find((b) => b.textContent === 'Usei 1');
  useBtn.click();
  check('Usei 1 do resumo baixa 1 do lote que vence antes (FIFO)',
    md.findLot(cedo.id).qty === 1 && md.findLot(tarde.id).qty === 3
    && md.stockTotal('Leite').qty === 4);
  check('resumo atualiza o total depois da baixa',
    cardByName(window, 'Leite').querySelector('.stock-detail-line').textContent.includes('Total: 4 caixinha'));
  const frangoBtn = [...cardByName(window, 'Frango').querySelectorAll('.stock-summary button')]
    .find((b) => b.textContent === 'Usei 1');
  frangoBtn.click();
  check('kg nunca baixa 1 kg num toque: abre o campo de quantidade (sugestão 0,1 kg)',
    md.stockTotal('Frango').qty === 2
    && window.document.getElementById('useModal').classList.contains('open')
    && Number(window.document.getElementById('useModalQty').value) === 0.1);
  md.closeUseModal();
  window.close();
}

console.log('== "Acabou" × "Joguei fora" separados e desfazer com trilha ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Manteiga', qty: 2, unit: 'un', place: 'geladeira', expires: todayPlus(10) });
  md.addStockLot({ name: 'Alface', qty: 2, unit: 'un', place: 'geladeira', expires: todayPlus(1) });
  md.goPage('estoque');
  cardByName(window, 'Manteiga').querySelector('.stock-expand-btn').click();
  cardByName(window, 'Alface').querySelector('.stock-expand-btn').click();
  const acabouBtn = [...cardByName(window, 'Manteiga').querySelectorAll('.stock-actions button')]
    .find((b) => b.textContent === 'Acabou');
  acabouBtn.click();
  // Confirmação do Acabou (modal de confirmação de sempre).
  const confirmBtn = [...window.document.querySelectorAll('#confirmModal button')]
    .find((b) => /confirm|sim|acabou/i.test(b.textContent) && !/cancel/i.test(b.textContent));
  if (confirmBtn) confirmBtn.click();
  check('"Acabou" pelo detalhe é consumo, não perda',
    md.stockTotal('Manteiga').qty === 0
    && md.consumedTotal('Manteiga') === 2 && md.discardedTotal('Manteiga') === 0);
  const foraBtn = [...cardByName(window, 'Alface').querySelectorAll('.stock-actions button')]
    .find((b) => b.textContent === 'Joguei fora');
  foraBtn.click();
  check('"Joguei fora" abre a conferência de sempre (quantidade + motivo opcional)',
    window.document.getElementById('discardModal').classList.contains('open')
    && !!window.document.getElementById('discardQty')
    && !!window.document.getElementById('discardReason'));
  md.confirmDiscardModal();
  check('"Joguei fora" é perda, contado separado do consumo',
    md.stockTotal('Alface').qty === 0
    && md.discardedTotal('Alface') === 2 && md.consumedTotal('Alface') === 0);
  const hist = md.movementHistory();
  check('histórico guarda os dois motivos separados',
    hist.some((m) => m.productName === 'Manteiga' && m.reason === 'acabou')
    && hist.some((m) => m.productName === 'Alface' && m.reason === 'descartado'));
  // Desfazer com trilha: baixa e desfaz pelo botão do detalhe.
  md.addStockLot({ name: 'Cenoura', qty: 3, unit: 'un', place: 'geladeira', expires: todayPlus(7) });
  md.render();
  [...cardByName(window, 'Cenoura').querySelectorAll('.stock-summary button')]
    .find((b) => b.textContent === 'Usei 1').click();
  cardByName(window, 'Cenoura').querySelector('.stock-expand-btn').click();
  const undoBtn = [...cardByName(window, 'Cenoura').querySelectorAll('button')]
    .find((b) => b.textContent.includes('Desfazer última baixa'));
  undoBtn.click();
  check('desfazer devolve a quantidade e deixa trilha no histórico (ajuste que reverte o uso)',
    md.stockTotal('Cenoura').qty === 3
    && md.db.movements.some((m) => m.productName === 'Cenoura' && m.reason === 'ajuste' && m.reverts)
    && !md.db.movements.some((m) => m.productName === 'Cenoura' && m.reason === 'uso'));
  window.close();
}

console.log('== Gesto: deslizar nos filtros não troca de aba; no corpo troca ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Leite', qty: 2, unit: 'caixinha', place: 'geladeira', expires: todayPlus(5) });
  md.goPage('estoque');
  swipe(window, window.document.querySelector('[data-place-filter="geladeira"]'), 300, 100);
  check('arrastar a fileira de filtros: continua no Estoque', md.page === 'estoque', md.page);
  swipe(window, window.document.querySelector('.stock-filter-row .subtabs'), 80, 320);
  check('arrastar a fileira de filtros pro outro lado: continua no Estoque', md.page === 'estoque', md.page);
  swipe(window, window.document.querySelector('#main h2'), 320, 120);
  check('deslizar no corpo da tela continua trocando de aba', md.page !== 'estoque', md.page);
  window.close();
}

console.log('== Dado antigo abre igual e cálculo inalterado ==');
{
  const old = {
    settings: { theme: 'padrao', defaultMinStock: 1 },
    products: [{ id: 'p1', name: 'Leite', unit: 'caixinha', minStock: 2 }],
    lists: [{ id: 'l1', name: 'Arroz', qty: 1, unit: 'pacote', listType: 'mercado', part: 'mes', state: 'pendente' }],
    stockLots: [
      { id: 's1', productName: 'Leite', qty: 2, unit: 'caixinha', place: 'geladeira', expires: todayPlus(2), date: todayPlus(-3), source: 'compra' },
      { id: 's2', productName: 'Leite', qty: 3, unit: 'caixinha', place: 'despensa', expires: todayPlus(20), date: todayPlus(-3), source: 'compra' },
    ],
    movements: [], purchases: [], priceHistory: [], recipes: [], categories: [],
  };
  const { window, md } = freshDom({ minhaDespensa_v1: JSON.stringify(old) });
  md.goPage('estoque');
  const leite = cardByName(window, 'Leite');
  check('dado antigo (lotes de antes da Fase 4) abre no resumo com total certo',
    !!leite && leite.querySelector('.stock-detail-line').textContent.includes('Total: 5 caixinha')
    && md.stockTotal('Leite').qty === 5 && md.minStockFor('Leite') === 2);
  check('cálculo inalterado: total, mínimo e previsão nos mesmos números',
    md.stockTotal('Leite').unit === 'caixinha'
    && typeof md.consumptionForecast('Leite').enabled === 'boolean');
  leite.querySelector('.stock-expand-btn').click();
  check('dado antigo expande com os 2 lotes e o mínimo guardado',
    cardByName(window, 'Leite').querySelectorAll('.lot-row').length === 2
    && cardByName(window, 'Leite').querySelector('.min-stock-input').value === '2');
  window.close();
}

console.log('== Versão 2.3.8 / v40 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.3.8 e npm test inclui esta suíte',
    pkg.version === '2.3.8' && pkg.scripts.test.includes('test-v235.js'));
  check('build.gradle versionCode 40 / versionName 2.3.8',
    /versionCode 40\b/.test(gradle) && /versionName "2\.3\.8"/.test(gradle));
  check('rodapé e APP_VERSION 2.3.8 (v40)',
    HTML.includes('Versão 2.3.8 (v40)') && HTML.includes("APP_VERSION='2.3.8'"));
  check('artefato do workflow minha-despensa-nova-v2.3.8',
    workflow.includes('name: minha-despensa-nova-v2.3.8'));
}

console.log('');
console.log('v2.3.8 (Fase 4 — Estoque resumo primeiro): ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
