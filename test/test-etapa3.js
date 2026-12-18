/* Testes automatizados — Minha Despensa, Etapa 3 (estoque, lotes e validade).
   Roda o www/index.html real num DOM (jsdom) e exercita lotes separados,
   FIFO (inclusive baixa parcial entre lotes), Usei 1 por unidade e por
   kg/litro (campo de quantidade, nunca 1 kg num toque), Acabou vs Joguei
   fora (motivos e contagens separadas), nunca baixar mais do que existe,
   desfazer, estoque mínimo e "Está acabando", validade sugerida, alertas
   3/1/0, "Usar primeiro", busca + filtro por local, histórico,
   "Jogar na lista" sem duplicar, edição de validade só do lote, entrada
   manual e volume (Complemento 7).
   Uso: node test/test-etapa3.js   (exit 0 = tudo passando) */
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
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

function freshDom(storageSeed) {
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  const { window } = dom;
  if (storageSeed) {
    for (const [k, v] of Object.entries(storageSeed)) window.localStorage.setItem(k, v);
    window.__md.db = window.__md.loadData();
  }
  return { dom, window };
}
function todayPlus(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const p = (x) => String(x).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function lot(md, name, extra) {
  const r = md.addStockLot(Object.assign({ name, qty: 1, unit: 'un', place: 'despensa' }, extra || {}));
  if (!r.ok) throw new Error('addStockLot falhou para ' + name + ': ' + (r.error || ''));
  return r.lot;
}

(async () => {
  console.log('== Lotes separados com validades diferentes ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = lot(md, 'Tomate', { qty: 2, place: 'geladeira', expires: todayPlus(3) });
    const b = lot(md, 'Tomate', { qty: 3, place: 'geladeira', expires: todayPlus(10) });
    check('dois lotes do mesmo produto', md.db.stockLots.length === 2);
    check('lotes têm validades diferentes', a.expires !== b.expires);
    check('total soma os lotes', md.stockTotal('Tomate').qty === 5);
    check('FIFO ordena pelo que vence antes', md.stockLotsFor('Tomate')[0].id === a.id);
    window.close();
  }

  console.log('== FIFO e baixa parcial entre lotes ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Ovo', { qty: 6, expires: todayPlus(2) });
    lot(md, 'Ovo', { qty: 6, expires: todayPlus(9) });
    const r = md.consumeStock('Ovo', 8, 'un', 'uso');
    check('baixa de 8 em 12 ok', r.ok === true);
    check('baixa parcial gera 2 movimentos (um por lote)', r.movements.length === 2);
    check('primeiro movimento sai do lote que vence antes', r.movements[0].qty === 6 && r.movements[1].qty === 2);
    check('lote que vence antes some (zerou)', md.stockLotsFor('Ovo').length === 1);
    check('lote seguinte fica com o restante', md.stockLotsFor('Ovo')[0].qty === 4);
    check('movimentos têm motivo uso', r.movements.every((m) => m.reason === 'uso'));
    window.close();
  }
  {
    // Empate de validade: baixa sai do lote mais antigo.
    const { window } = freshDom();
    const md = window.__md;
    const a = lot(md, 'Cebola', { qty: 2, expires: todayPlus(5) });
    lot(md, 'Cebola', { qty: 2, expires: todayPlus(5) });
    md.consumeStock('Cebola', 1, 'un', 'uso');
    check('empate de validade: baixa sai do lote mais antigo', md.stockLotsFor('Cebola')[0].id === a.id);
    check('lote mais antigo ficou com 1', md.db.stockLots.find((l) => l.id === a.id).qty === 1);
    window.close();
  }

  console.log('== Usei 1 por unidade ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Iogurte', { qty: 2, place: 'geladeira', expires: todayPlus(4) });
    lot(md, 'Iogurte', { qty: 1, place: 'geladeira', expires: todayPlus(7) });
    const r1 = md.useOne('Iogurte', {});
    check('Usei 1 baixa 1 unidade', r1.ok && r1.consumed === 1);
    const r2 = md.useOne('Iogurte', {});
    check('segundo Usei 1 baixa do mesmo lote', r2.ok && md.stockLotsFor('Iogurte').length === 1);
    const r3 = md.useOne('Iogurte', {});
    check('lote zerou e a próxima baixa vai ao lote seguinte', r3.ok && md.stockLotsFor('Iogurte').length === 0);
    check('estoque zerado após 3 usos', md.stockTotal('Iogurte').qty === 0);
    window.close();
  }

  console.log('== Usei 1 por kg/litro (campo de quantidade, nunca 1 kg) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('sugestão para kg é 0,1 (nunca 1)', md.suggestedUseQty('kg') === 0.1);
    check('sugestão para g é 100', md.suggestedUseQty('g') === 100);
    check('sugestão para L é 0,25', md.suggestedUseQty('L') === 0.25);
    check('sugestão para ml é 250', md.suggestedUseQty('ml') === 250);
    check('sugestão para un é 1', md.suggestedUseQty('un') === 1);
    check('sugestão para porção é 1', md.suggestedUseQty('porção') === 1);
    lot(md, 'Frango', { qty: 1.5, unit: 'kg', place: 'geladeira', expires: todayPlus(2) });
    const r = md.useOne('Frango', {});
    check('Usei 1 em kg baixa só 0,1 kg (padrão)', r.ok && r.consumed === 0.1);
    check('lote de frango ficou com 1,4 kg', md.stockLotsFor('Frango')[0].qty === 1.4);
    lot(md, 'Leite', { qty: 2, unit: 'L', place: 'geladeira', expires: todayPlus(5) });
    const r2 = md.useOne('Leite', {});
    check('Usei 1 em L baixa só 0,25 L (padrão)', r2.ok && r2.consumed === 0.25);
    check('lote de leite ficou com 1,75 L', md.stockLotsFor('Leite')[0].qty === 1.75);
    const r3 = md.useOne('Leite', { qty: 0.5 });
    check('quantidade editável antes de confirmar (0,5 L)', r3.ok && md.stockLotsFor('Leite')[0].qty === 1.25);
    lot(md, 'Arroz', { qty: 500, unit: 'g', place: 'despensa', expires: todayPlus(60) });
    const r4 = md.useOne('Arroz', {});
    check('Usei 1 em g baixa 100 g', r4.ok && md.stockLotsFor('Arroz')[0].qty === 400);
    lot(md, 'Bolo', { qty: 8, unit: 'fatia', place: 'geladeira', expires: todayPlus(3) });
    const r5 = md.useOne('Bolo', {});
    check('outra medida baixa 1 porção (fatia)', r5.ok && r5.consumed === 1 && md.stockLotsFor('Bolo')[0].qty === 7);
    window.close();
  }

  console.log('== Acabou vs Joguei fora ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Manteiga', { qty: 1, place: 'geladeira', expires: todayPlus(10) });
    lot(md, 'Manteiga', { qty: 1, place: 'geladeira', expires: todayPlus(20) });
    lot(md, 'Alface', { qty: 2, place: 'geladeira', expires: todayPlus(1) });
    const a = md.markFinished('Manteiga');
    check('Acabou zera todos os lotes', a.ok && md.stockLotsFor('Manteiga').length === 0);
    check('Acabou gera um movimento por lote, motivo acabou', a.movements.length === 2 && a.movements.every((m) => m.reason === 'acabou'));
    check('Acabou marca o produto para reposição', md.productByName('Manteiga').reorder === true);
    check('Acabou não conta como perda', md.discardedTotal('Manteiga') === 0);
    check('Acabou conta como consumo', md.consumedTotal('Manteiga') === 2);
    const d = md.discardStock('Alface');
    check('Joguei fora zera todos os lotes', d.ok && md.stockLotsFor('Alface').length === 0);
    check('Joguei fora gera motivo descartado', d.movements.every((m) => m.reason === 'descartado'));
    check('Joguei fora conta como perda, separado', md.discardedTotal('Alface') === 2 && md.discardedTotal() === 2);
    check('Joguei fora não conta como consumo', md.consumedTotal('Alface') === 0);
    check('Joguei fora não marca reposição', !md.productByName('Alface').reorder);
    check('produto acabado sai do estoque ativo mas aparece em Está acabando', md.lowStockProducts().some((p) => p.name === 'Manteiga' && p.zero === true));
    window.close();
  }

  console.log('== Nunca baixar mais do que existe ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Queijo', { qty: 3, place: 'geladeira', expires: todayPlus(6) });
    const r = md.consumeStock('Queijo', 5, 'un', 'uso');
    check('pedido maior que o estoque é recusado', r.ok === false && r.error === 'over');
    check('resposta informa quanto há (valor corrigido)', r.available === 3 && r.availableUnit === 'un');
    check('estoque intacto após a recusa', md.stockTotal('Queijo').qty === 3);
    const r2 = md.consumeStock('Queijo', r.available, r.availableUnit, 'uso');
    check('confirmar com o valor corrigido baixa tudo', r2.ok && md.stockTotal('Queijo').qty === 0);
    window.close();
  }

  console.log('== Desfazer última movimentação ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Cenoura', { qty: 5, place: 'geladeira', expires: todayPlus(7) });
    md.useOne('Cenoura', {});
    check('uso baixou 1', md.stockTotal('Cenoura').qty === 4);
    const u = md.undoLastMovement('Cenoura');
    check('desfazer restaura o lote de origem', u.ok && md.stockTotal('Cenoura').qty === 5);
    check('movimento desfeito sai do histórico', !md.db.movements.some((m) => m.reason === 'uso' && m.productName === 'Cenoura'));
    check('desfazer deixa registro de ajuste', md.db.movements.some((m) => m.reason === 'ajuste' && m.reverts));
    check('segundo desfazer desfaz a entrada e remove o lote', (() => { const u2 = md.undoLastMovement('Cenoura'); return u2.ok === true && md.stockLotsFor('Cenoura').length === 0; })());
    check('nada para desfazer quando só restam ajustes', md.undoLastMovement('Cenoura').ok === false);
    window.close();
  }
  {
    // Desfazer um Acabou recria os lotes zerados.
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Banana', { qty: 2, place: 'despensa', expires: todayPlus(2) });
    lot(md, 'Banana', { qty: 3, place: 'despensa', expires: todayPlus(4) });
    md.markFinished('Banana');
    check('Acabou zerou tudo', md.stockLotsFor('Banana').length === 0);
    md.undoLastMovement('Banana');
    check('desfazer do Acabou recria um lote', md.stockLotsFor('Banana').length === 1);
    md.undoLastMovement('Banana');
    check('segundo desfazer recria o outro lote', md.stockLotsFor('Banana').length === 2);
    check('quantidades restauradas', md.stockTotal('Banana').qty === 5);
    window.close();
  }

  console.log('== Estoque mínimo e Está acabando ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Café', { qty: 1, unit: 'un', place: 'despensa', expires: todayPlus(90) });
    lot(md, 'Açúcar', { qty: 2, unit: 'kg', place: 'despensa', expires: todayPlus(90) });
    check('1 unidade de referência já é Está acabando', md.isLowStock('Café') === true);
    check('2 kg com mínimo padrão 1 não é Está acabando', md.isLowStock('Açúcar') === false);
    md.setMinStock('Açúcar', 3);
    check('abaixo do mínimo entra em Está acabando', md.isLowStock('Açúcar') === true);
    const low = md.lowStockProducts();
    check('lista de Está acabando tem os dois', low.length === 2);
    check('selo Abaixo do mínimo só para o abaixo do mínimo', low.find((p) => p.name === 'Açúcar').belowMin === true && low.find((p) => p.name === 'Café').belowMin === false);
    // Tela Início: alerta só no cabeçalho, item com o ícone dele.
    md.page = 'inicio';
    md.render();
    const htmlInicio = window.document.getElementById('main').innerHTML;
    const alertas = (htmlInicio.match(/⚠️/g) || []).length;
    check('Início mostra Está acabando', htmlInicio.includes('Está acabando'));
    check('alerta ⚠️ aparece só 1 vez (no cabeçalho, nunca no item)', alertas === 1, 'ocorrências: ' + alertas);
    check('item mostra o ícone dele (café ☕)', htmlInicio.includes('☕'));
    check('selo Abaixo do mínimo visível no Início', htmlInicio.includes('Abaixo do mínimo'));
    check('botão Jogar na lista na seção', htmlInicio.includes('Jogar na lista'));
    window.close();
  }

  console.log('== Validade sugerida ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('tomate dura ~5 dias na geladeira', md.suggestShelfDays('Tomate', 'geladeira') === 5);
    check('frango dura 2 dias na geladeira e 90 no congelador', md.suggestShelfDays('Frango', 'geladeira') === 2 && md.suggestShelfDays('Frango', 'congelador') === 90);
    check('arroz dura 180 dias na despensa', md.suggestShelfDays('Arroz', 'despensa') === 180);
    check('produto desconhecido não tem sugestão', md.suggestShelfDays('Xablau', 'despensa') === 0);
    check('sugestão vira data (hoje + 5)', md.suggestExpiryDate('Tomate', 'geladeira') === todayPlus(5));
    const l = lot(md, 'Tomate', { qty: 2, place: 'geladeira', expires: '' });
    const r = md.applySuggestedExpiry(l.id);
    check('aplicar sugestão preenche a validade do lote', r.ok && r.lot.expires === todayPlus(5));
    window.close();
  }

  console.log('== Alertas de validade 3/1/0 ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('dias de aviso padrão são 3, 1 e 0', eq(md.expiryAlertDays(), [3, 1, 0]));
    lot(md, 'Leite', { qty: 1, unit: 'L', place: 'geladeira', expires: todayPlus(0) });
    lot(md, 'Presunto', { qty: 1, place: 'geladeira', expires: todayPlus(1) });
    lot(md, 'Pão', { qty: 1, place: 'despensa', expires: todayPlus(3) });
    lot(md, 'Feijão', { qty: 1, unit: 'kg', place: 'despensa', expires: todayPlus(5) });
    const alerts = md.expiryAlerts();
    check('alertas cobrem 3, 1 e 0 dias', alerts.length === 3);
    check('alerta de 5 dias não entra', !alerts.some((a) => a.productName === 'Feijão'));
    check('alerta ordenado pelo mais urgente', alerts[0].daysLeft === 0 && alerts[2].daysLeft === 3);
    const plan = md.expiryNotificationPlan();
    check('plano de notificações tem 3 avisos por lote nos dias certos', plan.filter((p) => p.productName === 'Feijão').length === 3);
    check('avisos são às 9h', plan.every((p) => p.at.endsWith('T09:00:00')));
    check('aviso de 3 dias do feijão cai daqui a 2 dias às 9h', plan.some((p) => p.productName === 'Feijão' && p.daysLeft === 3 && p.at.startsWith(todayPlus(2))));
    // Dias configuráveis em Ajustes.
    window.document.getElementById('main').innerHTML = '';
    md.page = 'ajustes';
    md.render();
    // v2.3.8 (Fase 7): dias por seletores — marca 2, desmarca 3 e 1 (fica 2, 0).
    const chip = (d) => window.document.querySelector('.expiry-day-chip[data-days="' + d + '"]');
    chip(2).click(); chip(3).click(); chip(1).click();
    window.document.getElementById('defaultMinStockInput').value = '2';
    md.saveStockSettings();
    check('dias de aviso configuráveis (2, 0)', eq(md.expiryAlertDays(), [2, 0]));
    check('mínimo padrão configurável', md.db.settings.defaultMinStock === 2);
    check('alertas passam a usar os dias novos', md.expiryAlerts().length === 1 && md.expiryAlerts()[0].daysLeft === 0);
    window.close();
  }

  console.log('== Usar primeiro ordenado ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Arroz', { qty: 1, unit: 'kg', place: 'despensa', expires: todayPlus(60) });
    lot(md, 'Alface', { qty: 1, place: 'geladeira', expires: todayPlus(2) });
    lot(md, 'Tomate', { qty: 2, place: 'geladeira', expires: todayPlus(5) });
    lot(md, 'Sal', { qty: 1, place: 'despensa', expires: '' });
    const first = md.useFirstList();
    check('Usar primeiro ordena pelo que vence antes', first.map((p) => p.name).join() === 'Alface,Tomate,Arroz,Sal');
    check('legumes/verduras de validade curta ficam no topo', first[0].name === 'Alface');
    check('sem validade vai por último', first[first.length - 1].name === 'Sal');
    window.close();
  }

  console.log('== Busca + filtro por local ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Tomate', { qty: 2, place: 'geladeira', expires: todayPlus(5) });
    lot(md, 'Tomate Cereja', { qty: 1, place: 'geladeira', expires: todayPlus(5) });
    lot(md, 'Frango', { qty: 1, unit: 'kg', place: 'congelador', expires: todayPlus(30) });
    lot(md, 'Arroz', { qty: 1, unit: 'kg', place: 'despensa', expires: todayPlus(90) });
    check('busca por nome acha os dois tomates', eq(md.filterStockProducts('tom', 'todos'), ['Tomate', 'Tomate Cereja']));
    check('busca ignora acento/maiúscula', md.filterStockProducts('TOMATE', 'todos').length === 2);
    check('filtro por local (congelador)', eq(md.filterStockProducts('', 'congelador'), ['Frango']));
    check('busca + filtro combinados', eq(md.filterStockProducts('tom', 'geladeira'), ['Tomate', 'Tomate Cereja']));
    check('busca + filtro sem resultado', eq(md.filterStockProducts('tom', 'congelador'), []));
    // A tela aplica o filtro sem recarregar (sem perder o foco da busca).
    md.page = 'estoque';
    md.render();
    md.stockSearch = 'fran';
    md.applyStockFilter();
    const cards = [...window.document.querySelectorAll('[data-stock-card]')];
    check('filtro na tela esconde os outros produtos', cards.filter((c) => c.style.display !== 'none').map((c) => c.getAttribute('data-stock-name')).join() === 'Frango');
    window.close();
  }

  console.log('== Histórico de movimentações ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Ovo', { qty: 6, expires: todayPlus(9) });
    md.useOne('Ovo', {});
    md.markFinished('Ovo');
    lot(md, 'Alface', { qty: 1, expires: todayPlus(1) });
    md.discardStock('Alface');
    const hist = md.movementHistory();
    check('histórico registra entrada, uso, fim e descarte', ['entrada', 'uso', 'acabou', 'descartado'].every((r) => hist.some((m) => m.reason === r)));
    check('histórico mais recente primeiro', hist[0].reason === 'descartado' && hist[hist.length - 1].reason === 'entrada');
    check('cada registro tem data, produto, quantidade e motivo', hist.every((m) => m.date && m.productName && m.qty != null && m.reason));
    check('movimentos guardam o lote de origem', hist.filter((m) => m.reason !== 'ajuste').every((m) => !!m.lotId));
    check('histórico por produto filtra certo', md.movementHistory('Ovo').length === 3);
    window.close();
  }

  console.log('== Jogar na lista sem duplicar ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Café', { qty: 1, place: 'despensa', expires: todayPlus(90) });
    md.addListItem({ name: 'Açúcar', qty: 1, unit: 'kg', listType: 'mercado', part: 'mes' });
    lot(md, 'Açúcar', { qty: 0.5, unit: 'kg', place: 'despensa', expires: todayPlus(90) });
    md.setMinStock('Açúcar', 2);
    const r1 = md.addLowStockToList();
    check('joga na lista o que está acabando', r1.added === 1 && r1.skipped === 1);
    check('não duplica o que já está na lista', md.db.lists.filter((i) => i.name === 'Açúcar').length === 1);
    check('item novo entrou na lista do mês', md.db.lists.some((i) => i.name === 'Café' && i.part === 'mes'));
    const r2 = md.addLowStockToList();
    check('segunda vez não adiciona nada', r2.added === 0 && r2.skipped === 2);
    window.close();
  }

  console.log('== Edição de validade só do lote ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = lot(md, 'Iogurte', { qty: 2, place: 'geladeira', expires: todayPlus(4) });
    const b = lot(md, 'Iogurte', { qty: 2, place: 'geladeira', expires: todayPlus(9) });
    const r = md.updateLotExpiry(a.id, todayPlus(6));
    check('validade do lote editada', r.ok && r.lot.expires === todayPlus(6));
    check('outro lote do mesmo produto intacto', md.findLot(b.id).expires === todayPlus(9));
    check('data inválida é recusada', md.updateLotExpiry(a.id, 'não-é-data').ok === false);
    window.close();
  }

  console.log('== Entrada manual no estoque ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('nome vazio é recusado', md.addStockLot({ name: ' ', qty: 1 }).ok === false);
    check('quantidade zero é recusada', md.addStockLot({ name: 'Tomate', qty: 0 }).ok === false);
    check('local inválido cai para despensa', md.addStockLot({ name: 'Arroz', qty: 1, unit: 'kg', place: 'quarto' }).lot.place === 'despensa');
    check('entrada manual registra movimento de entrada', md.db.movements.some((m) => m.reason === 'entrada' && m.productName === 'Arroz'));
    check('estoque começa vazio (nada fictício)', (() => {
      const { window: w2 } = freshDom();
      const empty = w2.__md.db.stockLots.length === 0 && w2.__md.db.movements.length === 0;
      w2.close();
      return empty;
    })());
    window.close();
  }

  console.log('== Compra fechada alimenta o estoque (Etapa 2) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    md.addListItem({ name: 'Leite', qty: 2, unit: 'L', price: 5, listType: 'mercado', part: 'mes' });
    md.toggleListItem(md.db.lists[0].id);
    const r = md.closePurchase({ listType: 'mercado', realPrices: { [md.db.lists[0].id]: 5 }, receiptTotal: 10, payments: [{ method: 'pix', amount: 10 }] });
    check('compra fecha ok', r.ok === true);
    check('compra cria lote no estoque', md.stockLotsFor('Leite').length === 1 && md.stockTotal('Leite').qty === 2);
    check('movimento da compra guarda o lote', md.db.movements.some((m) => m.reason === 'compra' && m.lotId === md.stockLotsFor('Leite')[0].id));
    window.close();
  }

  console.log('== Tela do Estoque: botões inteiros (sem estourar) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('CSS da linha de ações usa flex-wrap', HTML.includes('.stock-actions{display:flex;gap:8px;flex-wrap:wrap'));
    check('ícone do Estoque é 📦 (nunca cubo de gelo)', HTML.includes("icon:'📦'") && !HTML.includes("id:'estoque',label:'Estoque',icon:'🧊'"));
    lot(md, 'Tomate', { qty: 2, place: 'geladeira', expires: todayPlus(5) });
    md.page = 'estoque';
    md.render();
    const main = window.document.getElementById('main').innerHTML;
    check('tela tem formulário Guardar em casa', main.includes('Guardar em casa'));
    check('tela tem busca no estoque', main.includes('Buscar no estoque'));
    check('tela tem filtro por local', main.includes('Geladeira') && main.includes('Congelador') && main.includes('Despensa'));
    check('linha de ações tem Usei 1, Acabou e Joguei fora', main.includes('Usei 1') && main.includes('Acabou') && main.includes('Joguei fora'));
    check('linha de ações usa a classe com quebra de linha', main.includes('stock-actions'));
    check('lote mostra validade editável', main.includes('type="date"'));
    check('tela tem histórico de movimentações', main.includes('Histórico de movimentações'));
    check('desfazer aparece quando há movimento', main.includes('Desfazer última baixa'));
    window.close();
  }

  console.log('== Volume (Complemento 7): centenas de lotes + histórico longo ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const t0 = Date.now();
    for (let i = 0; i < 300; i++) {
      md.addStockLot({ name: 'Produto ' + i, qty: 2, unit: 'un', place: i % 3 === 0 ? 'geladeira' : (i % 3 === 1 ? 'congelador' : 'despensa'), expires: '2026-12-20' });
      md.addStockLot({ name: 'Produto ' + i, qty: 1, unit: 'un', place: 'despensa', expires: '2026-12-25' });
    }
    for (let i = 0; i < 500; i++) md.useOne('Produto ' + (i % 300), {});
    const back = md.loadData();
    check('300 produtos x 2 lotes + 500 usos salvam sem erro (400 lotes restam, 200 zerados pelos usos)', back.stockLots.length === 400 && back.movements.length === 1100);
    check('recarrega tudo após volume', back.products.length === 300);
    // Um salvar/abrir completo no volume (cada mutação já salva sozinha;
    // o que importa no uso real é o custo de um salvar e de um abrir).
    const t1 = Date.now();
    const saved = md.saveData();
    const tSave = Date.now() - t1;
    const t2 = Date.now();
    const back2 = md.loadData();
    const tLoad = Date.now() - t2;
    check('um salvar completo no volume funciona', saved === true && back2.stockLots.length === 400);
    check('um salvar completo no volume leva < 2s (' + tSave + 'ms)', tSave < 2000);
    check('um abrir completo no volume leva < 2s (' + tLoad + 'ms)', tLoad < 2000);
    window.close();
  }

  console.log('\nEtapa 3: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})();
