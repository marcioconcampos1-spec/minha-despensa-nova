/* Testes automatizados — Minha Despensa v1.6.0.
   Reorganização dos botões de todas as telas (análise aprovada por
   Marcio: "Pode organizar assim"). É só ordem, destaque e
   agrupamento — nenhuma função removida, textos mantidos exceto
   onde a proposta cria/ajusta. Estes testes cobrem presença e
   ordem dos blocos/botões por tela, formulário recolhido, Fechar
   compra fixo, Remover com texto, Modo mercado sem botões de
   montar, Estoque reordenado, sugestões antes do cardápio, busca
   no topo de Preços, ordem de Ajustes e rodapés fixos das janelas.
   Uso: node test/test-v160.js   (exit 0 = tudo passando) */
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
function freshDom() {
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  return { dom, window: dom.window, md: dom.window.__md };
}
function todayPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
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
function mainHtml(window) { return window.document.getElementById('main').innerHTML; }

console.log('== v1.6.0 cabeçalho: logo, menu e mês discreto ==');
{
  check('logo do cabeçalho intacto', HTML.includes('img/app-icon.png'));
  check('menu de abas continua no layout (sidebar)', HTML.includes('id="sidebar"'));
  check('seletor de mês identificado como controle (v2.4.1: rótulo + 44px)', /\.month\{[^}]*min-height:44px/.test(HTML) && HTML.includes('Mês consultado'));
  check('seletor de mês continua existindo', HTML.includes('id="monthFilter"'));
}

console.log('== v1.6.0 Início ==');
{
  const { window, md } = freshDom();
  md.goPage('inicio');
  let html = mainHtml(window);
  check('tela vazia tem Montar minha primeira lista em destaque',
    html.includes('Montar minha primeira lista') && html.includes('class="btn" type="button" onclick="goPage(\'lista\')">Montar minha primeira lista'));
  const btn = [...window.document.querySelectorAll('#main button')].find((b) => b.textContent.includes('Montar minha primeira lista'));
  btn.click();
  check('Montar minha primeira lista leva à Lista', md.page === 'lista');
  window.close();
}
{
  const { window, md } = freshDom();
  md.db.settings.monthlyBudget = 500;
  md.db.settings.lastBackup = new Date(Date.now() - 40 * 86400000).toISOString();
  md.addStockLot({ name: 'Leite', qty: 2, unit: 'L', place: 'geladeira', expires: todayPlus(1) });
  md.addStockLot({ name: 'Iogurte', qty: 3, unit: 'un', place: 'geladeira', expires: todayPlus(2) });
  md.addStockLot({ name: 'Arroz', qty: 5, unit: 'kg', place: 'despensa', expires: todayPlus(60) });
  md.addStockLot({ name: 'Café', qty: 1, unit: 'un', place: 'despensa' });
  md.setMinStock('Café', 3);
  md.addListItem({ name: 'Azeite', qty: 1, listType: 'mercado', part: 'mes' });
  md.markNotFound(md.db.lists[0].id);
  md.saveData();
  md.goPage('inicio');
  const html = mainHtml(window);
  check('atalhos logo depois dos cartões de resumo', ordered(html, ['sumgrid', '🛒 Atalhos', '💰 Orçamento do mês']));
  check('Ver lista atual em destaque', html.includes('class="btn" type="button" onclick="goPage(\'lista\')">Ver lista atual'));
  check('Repetir compra do mês passado secundário', html.includes('class="btn secondary" type="button" onclick="repeatLastMonthUi()">🔁 Repetir compra do mês passado'));
  check('aviso de backup com botão Fazer backup agora', html.includes('Fazer backup agora'));
  check('orçamento com botão discreto Ajustar orçamento', html.includes('class="textbtn" type="button" onclick="goToBudgetSettings()">Ajustar orçamento'));
  check('painel único Vence logo — usar primeiro', html.includes('⏰ Vence logo — usar primeiro')
    && !html.includes('⏳ Usar primeiro') && !html.includes('<h3>⏰ Vence logo</h3>'));
  check('validade ordenada pelo que vence antes', ordered(html, ['Leite', 'Iogurte', 'Arroz']));
  check('painel de validade sem perder local/lote/total', html.includes('Geladeira') && html.includes('lote de') && html.includes('2 L'));
  check('Está acabando com Jogar na lista em destaque', html.includes('⚠️ Está acabando')
    && html.includes('class="btn" type="button" onclick="addLowStockToListUi()">Jogar na lista'));
  check('Não tinha no mercado continua', html.includes('⚠ Não tinha no mercado') && html.includes('Jogar na lista de novo'));
  const backupBtn = [...window.document.querySelectorAll('#main button')].find((b) => b.textContent.includes('Fazer backup agora'));
  backupBtn.click();
  check('Fazer backup agora leva à seção de backup em Ajustes',
    md.page === 'ajustes' && !!window.document.getElementById('backupPanel'));
  md.goPage('inicio');
  const budgetBtn = [...window.document.querySelectorAll('#main button')].find((b) => b.textContent.includes('Ajustar orçamento'));
  budgetBtn.click();
  check('Ajustar orçamento leva a Ajustes (Compras)',
    md.page === 'ajustes' && !!window.document.getElementById('comprasPanel'));
  window.close();
}

console.log('== v1.6.0 Lista: blocos, formulário recolhido, Fechar fixo ==');
{
  const { window, md } = freshDom();
  md.addListItem({ name: 'Arroz', qty: 1, unit: 'kg', price: 20, listType: 'mercado', part: 'mes' });
  md.addListItem({ name: 'Feijão', qty: 2, unit: 'kg', price: 8, listType: 'mercado', part: 'mes' });
  md.toggleListItem(md.db.lists[0].id);
  md.goPage('lista');
  let html = mainHtml(window);
  check('blocos nomeados Montar a lista / No mercado', ordered(html, ['Montar a lista', '📋 Pré-lista', 'No mercado', '🛒 Modo mercado']));
  check('Montar: Pré-lista destaque, próximo mês e repetir secundários',
    html.includes('class="btn" onclick="openPreList()">📋 Pré-lista')
    && html.includes('class="btn secondary" onclick="openNextMonthList()">🗓 Montar lista do próximo mês')
    && html.includes('class="btn secondary" onclick="repeatLastMonthUi()">🔁 Repetir compra do mês passado'));
  check('No mercado: Modo mercado, Compartilhar e Ordenar',
    html.includes('🛒 Modo mercado') && html.includes('Compartilhar lista') && html.includes('Ordenar por corredor'));
  const form = window.document.getElementById('addItemPanel');
  check('formulário recolhido atrás de ➕ Adicionar item', !!form && form.tagName === 'DETAILS' && !form.open
    && form.querySelector('summary').textContent.includes('➕ Adicionar item'));
  check('formulário: Item/Falar/Qtd/Unidade/Preço antes de Mais detalhes',
    ordered(html, ['id="newItemName"', '🎤 Falar', 'id="newItemQty"', 'id="newItemUnit"', 'id="newItemPrice"',
      'Mais detalhes', 'id="newItemCat"', 'id="newItemCorr"', 'id="newItemQpp"', 'id="newItemCeil"',
      'Adicionar na lista do mês', 'Adicionar vários de uma vez', 'id="quickAddText"']));
  check('Mais detalhes recolhido', !!form.querySelector('details.more-details') && !form.querySelector('details.more-details').open);
  check('Fechar compra fixo com marcados e total',
    html.includes('class="sticky-checkout"') && html.includes('Marcados (1): R$ 20,00')
    && html.includes('Total previsto: R$ 36,00') && html.includes('✅ Fechar compra'));
  check('CSS do Fechar compra é sticky embaixo', /\.sticky-checkout\{position:sticky;bottom:10px/.test(HTML));
  check('Remover com texto (sem ✕ na linha)', html.includes('>Remover</button>') && !html.includes('aria-label="Remover Arroz">✕'));
  check('Remover depois e longe do Não tinha', ordered(html, ['>Não tinha</button>', '>Remover</button>'])
    && HTML.includes('.list-row .remove-btn{margin-left:auto'));
  // abrir o formulário e adicionar continua funcionando (e não fecha)
  form.querySelector('summary').click();
  check('toque no botão abre o formulário', md.addFormOpen === true);
  md.render();
  check('formulário continua aberto ao re-renderizar', window.document.getElementById('addItemPanel').open === true);
  window.document.getElementById('newItemName').value = 'Macarrão';
  window.document.getElementById('newItemQty').value = '3';
  md.addItemFromForm();
  check('adicionar pelo formulário recolhido funciona', md.db.lists.some((i) => i.name === 'Macarrão' && i.qty === 3));
  check('formulário não fecha depois de adicionar', window.document.getElementById('addItemPanel').open === true);
  window.document.getElementById('quickAddText').value = '2 kg açúcar\nsal';
  md.quickAddFromForm();
  check('adicionar vários dentro do painel funciona', md.db.lists.some((i) => i.name === 'açúcar') && md.db.lists.some((i) => i.name === 'sal'));
  md.addFormOpen = false;
  // Modo mercado sem botões de montar
  md.toggleMarketMode();
  html = mainHtml(window);
  check('Modo mercado esconde montar (Pré-lista/Repetir/Próximo mês)',
    !html.includes('📋 Pré-lista') && !html.includes('Montar lista do próximo mês')
    && !html.includes('🔁 Repetir compra do mês passado') && !html.includes('Montar a lista'));
  check('Modo mercado mantém Modo mercado/Compartilhar/Ordenar/Fechar fixo',
    html.includes('🛒 Modo mercado') && html.includes('Compartilhar lista')
    && html.includes('Ordenar por corredor') && html.includes('sticky-checkout') && html.includes('✅ Fechar compra'));
  md.toggleMarketMode();
  html = mainHtml(window);
  check('sair do Modo mercado traz os botões de montar de volta', html.includes('📋 Pré-lista'));
  window.close();
}
{
  const { window, md } = freshDom();
  md.goPage('lista');
  md.setListTab('limpeza');
  let html = mainHtml(window);
  check('aba Limpeza vazia igual às outras (sem totais/Fechar)',
    html.includes('Nada por aqui ainda') && !html.includes('sticky-checkout') && !html.includes('✅ Fechar compra'));
  check('Limpeza vazia mantém blocos e formulário', html.includes('Montar a lista') && html.includes('➕ Adicionar item — Limpeza'));
  md.setListTab('feira');
  html = mainHtml(window);
  check('aba Feira vazia também sem Fechar compra', !html.includes('✅ Fechar compra'));
  window.close();
}

console.log('== v1.6.0 Estoque reordenado ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Leite', qty: 3, unit: 'un', place: 'geladeira', expires: todayPlus(5) });
  md.useOne('Leite', {});
  md.goPage('estoque');
  const html = mainHtml(window);
  check('ordem (v2.4.1 Fase 4): Buscar → filtros → painel da nota compacto → cartões → Guardar à mão → Histórico',
    ordered(html, ['🔎 Buscar no estoque', 'data-place-filter="geladeira"', '🧾 Chegou do mercado?',
      '🧾 Ler QR code da nota', 'data-stock-card', '➕ Guardar um produto à mão', '📋 Histórico de movimentações']));
  const form = window.document.getElementById('stockFormPanel');
  const hist = window.document.getElementById('stockHistoryPanel');
  check('Guardar à mão recolhido com formulário dentro', !!form && !form.open
    && !!form.querySelector('#stockName') && form.textContent.includes('Guardar em casa'));
  check('Histórico recolhido, abre com um toque', !!hist && !hist.open && hist.textContent.includes('Leite'));
  form.querySelector('summary').click();
  check('toque abre Guardar à mão', md.stockFormOpen === true);
  md.render();
  check('Guardar à mão continua aberto ao re-renderizar', window.document.getElementById('stockFormPanel').open === true);
  window.document.getElementById('stockName').value = 'Tomate';
  window.document.getElementById('stockQty').value = '4';
  md.addStockFromForm();
  check('guardar à mão continua funcionando', md.stockTotal('Tomate').qty === 4);
  md.stockFormOpen = false;
  const card = md.stockCardHtml('Leite');
  check('cartão: Usei 1 destaque, Acabou/Joguei fora secundários',
    card.includes('class="btn" onclick="useOneUi') && card.includes('>Usei 1</button>')
    && card.includes('btn secondary" onclick="confirmFinishUi') && card.includes('btn secondary" onclick="confirmDiscardUi'));
  check('Desfazer última baixa como texto discreto separado',
    card.includes('class="undo-line"><button type="button" class="textbtn" onclick="undoLastUi')
    && card.indexOf('undo-line') > card.indexOf('Joguei fora'));
  check('campo Mínimo menor', card.includes('class="min-stock-input"') && HTML.includes('.min-stock-input{width:54px'));
  window.close();
}

console.log('== v1.6.0 Receitas ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Tomate', qty: 4, unit: 'un', place: 'geladeira' });
  const rOk = md.addRecipe({ name: 'Salada', servings: 2, ingredientsText: '2 un tomate' }).recipe;
  const rFalta = md.addRecipe({ name: 'Molho', servings: 2, ingredientsText: '2 un tomate\n1 un alho' }).recipe;
  md.goPage('receitas');
  const html = mainHtml(window);
  check('ordem: abas → Sugestões → cozinhar com isto → cardápio',
    ordered(html, ['Todas (2)', '🍲 Sugestões para você', '🍅 O que cozinhar com isto?', '🗓️ Cardápio da semana']));
  check('＋ Nova receita no topo como secundário',
    html.includes('class="btn secondary" onclick="openRecipeModal()">＋ Nova receita')
    && html.indexOf('＋ Nova receita') < html.indexOf('🍲 Sugestões para você'));
  const cardOk = md.recipeCardHtml(rOk, md.recipeAvailability(rOk));
  const cardFalta = md.recipeCardHtml(rFalta, md.recipeAvailability(rFalta));
  check('cartão que dá para fazer: Fazer receita em destaque', cardOk.includes('class="rowbtn primary"') && cardOk.includes('>Fazer receita</button>') && !cardOk.includes('Jogar o que falta na lista'));
  check('cartão que falta: Jogar o que falta na lista em destaque', cardFalta.includes('class="rowbtn primary"') && cardFalta.includes('>Jogar o que falta na lista</button>'));
  check('Ver receita secundário e estrela com texto', cardOk.includes('class="rowbtn" onclick="openRecipeDetail')
    && cardOk.includes('>Ver receita</button>') && cardOk.includes('☆ Favoritar'));
  const detOk = md.renderRecipeDetail(rOk);
  check('detalhe completo: um laranja Fazer receita', detOk.includes('class="btn" onclick="cookRecipeUi') && detOk.includes('🍲 Fazer receita')
    && !detOk.includes('Jogar o que falta na lista'));
  const detFalta = md.renderRecipeDetail(rFalta);
  check('detalhe faltando: um laranja Jogar o que falta na lista', detFalta.includes('class="btn" onclick="addMissingToListUi')
    && detFalta.includes('Jogar o que falta na lista') && !detFalta.includes('🍲 Fazer receita'));
  check('Favoritar/Editar secundários, Remover sozinho embaixo',
    detOk.includes('btn secondary" onclick="toggleFavoriteUi') && detOk.includes('btn secondary" onclick="openRecipeModal')
    && detOk.includes('class="remove-recipe-line"><button type="button" class="btn danger" onclick="deleteRecipeUi')
    && detOk.indexOf('remove-recipe-line') > detOk.indexOf('Editar'));
  window.close();
}

console.log('== v1.6.0 Preços ==');
{
  const { window, md } = freshDom();
  md.db.settings.monthlyBudget = 100;
  md.addListItem({ name: 'Café', qty: 1, unit: 'un', price: 30, listType: 'mercado', part: 'mes' });
  md.toggleListItem(md.db.lists[0].id);
  md.closePurchase({ listType: 'mercado', realPrices: { [md.db.lists[0].id]: 30 }, receiptTotal: 30, market: 'Mercado Teste', payments: [{ method: 'pix', amount: 30 }] });
  md.goPage('precos');
  const html = mainHtml(window);
  check('busca de compras antigas no topo de Preços (Fase 5)', html.indexOf('🔎 Buscar nas compras antigas') >= 0
    && html.indexOf('🔎 Buscar nas compras antigas') < html.indexOf('🏪 Mercado mais barato'));
  check('ordem Fase 5: Buscar/conferências → Histórico → Comparar → Gasto',
    ordered(html, ['🔎 Buscar nas compras antigas', '🧾 Últimas conferências no caixa', '📦 Histórico por produto', '🏪 Mercado mais barato', '📊 Gasto do mês']));
  check('linha de produto com Ver detalhes no fim', html.includes('<span class="ver-mais">Ver detalhes</span>'));
  check('orçamento só resumo com link para o Início (v2.4.1: título, período e números separados, sem formulário)',
    html.includes('Ver orçamento no Início') && html.indexOf('Ver orçamento no Início') > html.indexOf('🧾 Últimas conferências')
    && html.includes('<h3>💰 Orçamento do mês</h3>') && html.includes('budget-numbers')
    && !html.includes('id="budgetInput"'));
  // abas do Mercado mais barato abrem na aba deixada na Lista
  md.goPage('lista');
  md.setListTab('feira');
  check('trocar aba na Lista sincroniza o Mercado mais barato', md.cheapestListType === 'feira');
  md.goPage('precos');
  check('Preços abre na aba da Lista (Feira)', md.cheapestListType === 'feira'
    && mainHtml(window).includes('🏪 Mercado mais barato — Lista de Feira'));
  md.setCheapestListType('mercado');
  md.goPage('lista');
  md.goPage('precos');
  check('voltar a Preços reabre na aba da Lista', md.cheapestListType === 'feira');
  window.close();
}

console.log('== v1.6.0 Ajustes ==');
{
  const { window, md } = freshDom();
  md.db.settings.driveAccount = { email: 'teste@gmail.com', name: 'Teste' };
  md.goPage('ajustes');
  const html = mainHtml(window);
  check('ordem dos painéis de Ajustes (v2.4.1: backup no topo)', ordered(html, ['💾 Backup e sincronização',
    '🛒 Compras', '⏰ Validade e alertas', '🎨 Tema e nome', '🔒 Bloqueio do aplicativo', '⚠️ Zona de perigo']));
  check('Sincronizar com Google Drive em destaque',
    html.includes('<button class="btn" type="button" onclick="syncBackup()">☁️ Sincronizar com Google Drive</button>'));
  check('Exportar nas ações principais; Importar em Mais opções (v2.4.1)',
    html.includes('class="backup-main-actions"') && html.includes('btn secondary" type="button" onclick="exportBackup()">⬇️ Exportar backup')
    && html.includes('for="backupFileInput" class="btn secondary"')
    && html.indexOf('Importar backup') > html.indexOf('Mais opções de backup'));
  check('Compartilhar/Excel como botões de texto discretos',
    html.includes('class="textbtn" type="button" onclick="shareBackupFile') && html.includes('📤 Compartilhar backup')
    && html.includes('class="textbtn" type="button" onclick="exportExcel()">📊 Exportar para Excel'));
  check('Sair da conta Google discreto perto do e-mail',
    html.includes('teste@gmail.com') && html.includes('class="textbtn" type="button" onclick="driveDisconnect()">Sair da conta Google')
    && html.indexOf('Sair da conta Google') - html.indexOf('teste@gmail.com') < 220);
  check('botões Salvar… secundários',
    html.includes('btn secondary" type="button" onclick="saveShoppingSettings()">Salvar ajustes de compras')
    && html.includes('btn secondary" type="button" onclick="saveStockSettings()">Salvar alertas de validade')
    && html.includes('btn secondary" type="button" onclick="saveOwnerName()">Salvar nome'));
  check('Tema e nome juntos, começo guiado como texto dentro',
    ordered(html, ['🎨 Tema e nome', '👤 Seu nome', 'Ver o começo guiado de novo', '⚠️ Zona de perigo'])
    && html.includes('class="textbtn" type="button" onclick="replayOnboarding()">Ver o começo guiado de novo')
    && !html.includes('<h3>👋 Começo guiado</h3>'));
  window.close();
}

console.log('== v1.6.0 janelas: rodapé fixo, total e ✕ maior ==');
{
  check('rodapé das janelas fixo (sticky) com respiro', /\.dialog>\.actions\{position:sticky;bottom:0/.test(HTML)
    && HTML.includes('scroll-padding-bottom:96px'));
  check('cabeçalho das janelas fixo', /\.dialog-head\{[^}]*position:sticky/.test(HTML));
  check('✕ de fechar maior (44px)', /\.iconbtn\{[^}]*min-width:44px;min-height:44px/.test(HTML));
  const { window, md } = freshDom();
  // pré-lista e próximo mês: Cancelar à esquerda, ação à direita
  const pre = window.document.getElementById('preListModal').innerHTML;
  check('pré-lista: Cancelar à esquerda, adicionar à direita',
    ordered(pre, ['onclick="closePreList()">Cancelar', 'id="preListAddBtn"']));
  const nm = window.document.getElementById('nextMonthModal').innerHTML;
  check('próximo mês: Cancelar à esquerda, adicionar à direita',
    ordered(nm, ['onclick="closeNextMonthList()">Cancelar', 'id="nextMonthAddBtn"']));
  // fechar compra com total no rodapé
  md.addListItem({ name: 'Arroz', qty: 1, unit: 'kg', price: 20, listType: 'mercado', part: 'mes' });
  md.toggleListItem(md.db.lists[0].id);
  md.goPage('lista');
  md.openCheckout();
  const receipt = window.document.getElementById('receiptTotalInput');
  receipt.value = '25';
  receipt.dispatchEvent(new window.Event('input', { bubbles: true }));
  check('fechar compra: total visível no rodapé', window.document.getElementById('checkoutFooterTotal').textContent.includes('R$ 25,00'));
  const chk = window.document.getElementById('checkoutModal').innerHTML;
  check('fechar compra: Cancelar | total | Salvar compra', ordered(chk, ['>Cancelar</button>', 'id="checkoutFooterTotal"', '>Salvar compra</button>']));
  md.closeCheckout();
  // conferência da nota com total no rodapé
  md.openNfceImport();
  md.nfceReview = {
    items: [{ name: 'Arroz', originalName: 'ARROZ', qty: 1, unit: 'un', price: 20, selected: true, match: null }],
    payments: [{ method: 'pix', amount: 20 }], discount: 0, surcharge: 0,
    listType: 'mercado', market: 'Mercado Teste', noteMarket: 'MERCADO TESTE LTDA',
    marketRemembered: false, date: '2026-12-15', note: {},
  };
  md.renderNfceReview();
  check('conferência da nota: total no rodapé e confirmar visível',
    window.document.getElementById('nfceFooterTotal').textContent.includes('R$ 20,00')
    && window.document.getElementById('nfceConfirmBtn').style.display !== 'none');
  md.closeNfceImport();
  check('fechar a nota limpa o total do rodapé', window.document.getElementById('nfceFooterTotal').style.display === 'none');
  // resultado do backup: um destaque conforme o caso
  md.showBackupResult('Não consegui salvar', '<p>x</p>', 'json', { primary: 'share', hideDownload: true });
  check('backup falhou: Compartilhar destaque, outros discretos',
    window.document.getElementById('backupShareBtn').className === 'btn'
    && window.document.getElementById('backupCopyBtn').className === 'btn secondary'
    && window.document.getElementById('backupCloseBtn').className === 'btn secondary');
  md.showBackupResult('Backup enviado', '<p>x</p>', null, { primary: 'close', hideShare: true, hideDownload: true });
  check('backup enviado: Fechar destaque', window.document.getElementById('backupCloseBtn').className === 'btn');
  md.closeBackupResult();
  window.close();
}

console.log('== v1.6.0 nenhuma função removida ==');
{
  const handlers = ['openPreList()', 'openNextMonthList()', 'repeatLastMonthUi()', 'toggleMarketMode()',
    'shareList(', 'toggleSortCorridor()', 'startVoiceAdd()', 'addItemFromForm()', 'quickAddFromForm()',
    'openCheckout()', 'openNfceImport()', 'addStockFromForm()', 'useOneUi(', 'confirmFinishUi(',
    'confirmDiscardUi(', 'undoLastUi(', 'openRecipeModal(', 'addMissingToListUi(', 'cookRecipeUi(',
    'toggleFavoriteUi(', 'addMenuMissingUi()', 'syncBackup()', 'exportBackup()', 'backupFileInput',
    'shareBackupFile(', 'exportExcel()', 'driveDisconnect()', 'saveShoppingSettings()',
    'saveStockSettings()', 'saveOwnerName()', 'replayOnboarding()', 'askClearAllData()',
    'openPinModal(', 'addLowStockToListUi()', 'restoreNotFoundUi()', 'setTheme(', 'closeCheckout()',
    'saveCheckout()', 'nfceConfirmUi()', 'addPreListSelectedUi()', 'confirmNextMonthListUi()'];
  const missing = handlers.filter((h) => !HTML.includes(h));
  check('todos os botões/funções continuam presentes', missing.length === 0, missing.join(', '));
}

console.log('== v1.6.0 versão consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('rodapé marca Versão 2.4.4 (v46)', HTML.includes('Versão 2.4.4 (v46)'));
  check('APP_VERSION 2.4.4', /var APP_VERSION='2\.4\.4'/.test(HTML));
  check('package.json versão 2.4.4', pkg.version === '2.4.4');
  check('npm test inclui test-v160.js', pkg.scripts.test.includes('test-v160.js'));
  check('build.gradle versionCode 46 / versionName 2.4.4',
    /versionCode 46/.test(gradle) && /versionName "2\.4\.4"/.test(gradle));
  check('artefato do workflow minha-despensa-nova-v2.4.4',
    workflow.includes('name: minha-despensa-nova-v2.4.4'));
}

console.log('\nv1.6.0: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
