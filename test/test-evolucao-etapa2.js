/* Testes automatizados — Minha Despensa, Evolução Etapa 2:
   estoque inteligente e consumo.
   Cobre: previsão de consumo/reposição (média das baixas, dias que
   dura, pouco histórico, sem dados, ajustar/desativar, lote que vence
   antes, integração Início/lista do próximo mês); código de barras
   com o leitor ML Kit mockado (conhecido, desconhecido, cadastro
   curto, correspondência sem duplicar, casamento com EAN da nota,
   código interno da loja não vira EAN); decisão de não incluir foto
   nesta etapa; entradas rápidas sem nota (origem), baixa rápida com
   atalhos por unidade, desperdício com motivo e desfazer com trilha;
   validade sugerida na conferência da nota (sinalizada, em lote,
   lembrada para produto igual/parecido); migração e backup/mescla
   dos campos novos sem duplicar e sem perder backup antigo.
   Nenhum teste aqui é no aparelho real: câmera é mock.
   Uso: node test/test-evolucao-etapa2.js   (exit 0 = tudo passando) */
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
function isoPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
let seq = 0;
function seedMovement(md, name, qty, unit, reason, daysAgo, extra) {
  seq++;
  md.db.movements.push(Object.assign({
    id: 'mov-e2-' + seq, productId: null, productName: name, lotId: null,
    qty, unit: unit || 'un', reason, date: isoPlus(-daysAgo), lotBeforeQty: null,
  }, extra || {}));
}
function makeEan13(base12) {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(base12[i]) * ((12 - i) % 2 === 1 ? 3 : 1);
  return base12 + String((10 - (sum % 10)) % 10);
}
const EAN1 = makeEan13('789123456789');
const EAN2 = makeEan13('789987654321');
const EAN3 = makeEan13('789111222333');

async function main() {
  console.log('== Previsão: consumo médio, dias que dura e reposição ==');
  {
    const { window, md } = freshDom();
    md.addStockLot({ name: 'Leite', qty: 2, unit: 'un', place: 'geladeira' });
    // 8 un em 28 dias (primeira baixa há 27 dias) = ~0,2857/dia; 2 un duram ~7 dias.
    seedMovement(md, 'Leite', 2, 'un', 'uso', 27);
    seedMovement(md, 'Leite', 2, 'un', 'uso', 20);
    seedMovement(md, 'Leite', 2, 'un', 'acabou', 10);
    seedMovement(md, 'Leite', 2, 'un', 'receita', 1);
    md.db.purchases.push({
      id: 'pu-leite', date: isoPlus(-2), month: isoPlus(-2).slice(0, 7), listType: 'mercado',
      market: 'Mercado', items: [{ name: 'Leite', qty: 6, unit: 'un', price: 5, extra: false, subgroup: '', category: '' }],
      notFound: [], totalPaid: 30, payments: [{ method: 'pix', amount: 30 }], paymentMethod: 'pix',
    });
    md.saveData();
    const f = md.consumptionForecast('Leite');
    check('consumo médio das baixas (uso/acabou/receita)', Math.abs(f.dailyQty - 8 / 28) < 0.001, JSON.stringify(f));
    check('dias estimados que o estoque dura (~7)', Math.abs(f.daysLeft - 7) < 0.2, String(f.daysLeft));
    check('histórico suficiente é sinalizado como ok, com base', f.reliability === 'ok' && f.movementCount === 4 && f.historyDays === 28);
    check('data estimada de acabar e de comprar de novo', !!f.runOutDate && !!f.reorderDate && f.reorderDate <= f.runOutDate);
    check('compra recente considerada', f.lastPurchaseDate === isoPlus(-2) && f.lastPurchaseQty === 6);
    const txt = md.forecastText('Leite');
    check('texto diz previsão, estimativa e base do histórico',
      txt.includes('Previsão:') && txt.includes('4 baixas em 28 dias') && txt.includes('comprar de novo'), txt);
    const card = md.stockCardHtml('Leite');
    check('cartão do estoque mostra a previsão sinalizada', card.includes('Previsão:') && card.includes('É estimativa pelo seu uso'));
    check('cartão permite ajustar/desativar a previsão', card.includes('Ajustar previsão') && card.includes('toggleForecastUi') && card.includes('setForecastDailyUi'));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.addStockLot({ name: 'Café', qty: 4, unit: 'un', place: 'despensa' });
    seedMovement(md, 'Café', 2, 'un', 'uso', 0);
    md.saveData();
    const f = md.consumptionForecast('Café');
    check('pouco histórico não é apresentado como confiável', f.reliability === 'pouco-historico');
    check('pouco histórico usa janela mínima de 7 dias (não infla a média)',
      Math.abs(f.dailyQty - 2 / 7) < 0.001, String(f.dailyQty));
    check('texto avisa que ainda é cedo', md.forecastText('Café').includes('ainda é cedo'));
    check('pouco histórico não joga na lista pela previsão', md.forecastUrgentProducts(30).length === 0);
    md.addStockLot({ name: 'Açúcar', qty: 2, unit: 'kg', place: 'despensa' });
    seedMovement(md, 'Açúcar', 1, 'kg', 'descartado', 5, { wasteReason: 'estragou' });
    md.saveData();
    const sem = md.consumptionForecast('Açúcar');
    check('descarte não conta como consumo: sem dados de uso', sem.reliability === 'sem-dados' && sem.dailyQty === null);
    check('sem dados diz que faltam dados, sem inventar número',
      md.forecastText('Açúcar').includes('ainda faltam dados'));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.addStockLot({ name: 'Arroz', qty: 5, unit: 'kg', place: 'despensa' });
    const adj = md.setForecastSettings('Arroz', { dailyQty: 0.5 });
    check('ajustar uso médio por produto', adj.ok && adj.forecast.reliability === 'ajustada' && adj.forecast.daysLeft === 10);
    check('texto marca ajuste da pessoa', md.forecastText('Arroz').includes('ajustado por você'));
    const off = md.setForecastSettings('Arroz', { enabled: false });
    check('desativar previsão por produto', off.ok && off.forecast.enabled === false && md.forecastText('Arroz') === '');
    check('cartão sem previsão quando desligada', !md.stockCardHtml('Arroz').includes('forecast-line'));
    md.setForecastSettings('Arroz', { enabled: true, dailyQty: '' });
    check('limpar ajuste volta ao cálculo pelas baixas', md.consumptionForecast('Arroz').reliability === 'sem-dados');
    window.close();
  }
  {
    const { window, md } = freshDom();
    const cedo = md.addStockLot({ name: 'Iogurte', qty: 10, unit: 'un', place: 'geladeira', expires: isoPlus(2) }).lot;
    md.addStockLot({ name: 'Iogurte', qty: 5, unit: 'un', place: 'geladeira', expires: isoPlus(20) });
    md.setForecastSettings('Iogurte', { dailyQty: 1 });
    const f = md.consumptionForecast('Iogurte');
    check('lote que vence primeiro é o priorizado na previsão', f.earliestExpiry === isoPlus(2) && f.earliestLotQty === 10);
    check('risco de sobrar no lote que vence antes é estimado', f.expiryRiskQty === 8, JSON.stringify(f));
    check('texto manda usar o lote que vence primeiro', md.forecastText('Iogurte').includes('use ele primeiro'));
    md.useOne('Iogurte', {});
    check('baixa continua saindo do lote que vence antes', md.findLot(cedo.id).qty === 9);
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.addStockLot({ name: 'Leite', qty: 3, unit: 'un', place: 'geladeira' });
    md.setForecastSettings('Leite', { dailyQty: 1 }); // dura 3 dias, acima do mínimo
    check('acima do mínimo não é estoque baixo clássico', md.lowStockProducts().length === 0);
    const html = md.inicioStockSectionsHtml();
    check('Início mostra acabando pela previsão, sinalizado',
      html.includes('Está acabando') && html.includes('Pela previsão') && html.includes('previsão: dura cerca de 3'));
    const sug = md.buildNextMonthSuggestion();
    const leite = sug.items.find((i) => i.name === 'Leite');
    check('lista do próximo mês usa a previsão como fonte',
      !!leite && leite.sources.previsao === true && leite.selected === true, JSON.stringify(sug.items));
    check('motivo da sugestão cita a previsão', md.nextMonthReasonText(leite).includes('previsão: dura cerca de 3'));
    const r = md.addLowStockToList();
    check('Jogar na lista inclui o item da previsão', r.added === 1 && md.db.lists.some((i) => i.name === 'Leite'));
    window.close();
  }

  console.log('== Código de barras: conhecido, desconhecido, correspondência ==');
  {
    const { window, md } = freshDom();
    check('EAN-13 com dígito verificador válido é reconhecido', md.isLikelyEan(EAN1) === true);
    check('EAN com dígito errado não é EAN', md.isLikelyEan(EAN1.slice(0, 12) + String((Number(EAN1[12]) + 1) % 10)) === false);
    check('código interno curto da loja não é EAN', md.isLikelyEan('101') === false);
    const unknown = md.barcodeLookup(EAN1);
    check('código nunca visto é desconhecido (sem nome inventado)', unknown.ok && unknown.known === false && unknown.product === null);
    const saved = md.saveBarcodeProduct(EAN1, {
      name: 'Leite integral', brand: 'Marca Boa', packQty: 1, packUnit: 'L', listType: 'mercado', unit: 'un',
    });
    check('cadastro curto guarda código/marca/embalagem/tipo', saved.ok
      && saved.product.brand === 'Marca Boa' && saved.product.packQty === 1
      && saved.product.packUnit === 'L' && saved.product.listType === 'mercado'
      && saved.product.barcodes.includes(EAN1));
    const known = md.barcodeLookup(EAN1);
    check('segunda leitura reconhece o produto', known.known && known.product.name === 'Leite integral');
    const conflict = md.saveBarcodeProduct(EAN1, { name: 'Outro produto' });
    check('mesmo código em outro nome é recusado (não duplica)', conflict.ok === false);
    check('cadastro sem nome é recusado com explicação', md.saveBarcodeProduct(EAN2, { name: ' ' }).ok === false);

    md.upsertProduct({ name: 'Leite condensado', unit: 'un', listType: 'mercado' });
    md.saveData();
    const sims = md.similarProductsForName('Leite condensado lata');
    check('nome parecido sugere correspondência existente',
      sims.length > 0 && sims[0].name === 'Leite condensado', JSON.stringify(sims));
    const before = md.db.products.length;
    const linked = md.saveBarcodeProduct(EAN2, { name: 'Leite condensado lata' }, { linkToName: 'Leite condensado' });
    check('ligar código ao produto existente não duplica cadastro',
      linked.ok && md.db.products.length === before && md.barcodeLookup(EAN2).product.name === 'Leite condensado');
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.openBarcodeModal();
    let body = window.document.getElementById('barcodeBody').innerHTML;
    check('tela do código explica reconhecimento só do histórico, sem base externa',
      body.includes('sem internet e sem base externa') && body.includes('não ganha nome sozinho'));
    const look = md.handleBarcodeValue(EAN3);
    body = window.document.getElementById('barcodeBody').innerHTML;
    check('código desconhecido abre cadastro curto', look.known === false
      && body.includes('Código novo por aqui') && body.includes('Cadastrar e guardar no estoque')
      && body.includes('Só cadastrar o código'));
    window.document.getElementById('barcodeName').value = 'Biscoito de chocolate';
    window.document.getElementById('barcodeBrand').value = 'Marca X';
    window.document.getElementById('barcodeQty').value = '2';
    const r = md.barcodeSaveNewUi(true);
    check('cadastrar e guardar entra no estoque com o código',
      r.ok && md.stockTotal('Biscoito de chocolate').qty === 2
      && md.barcodeLookup(EAN3).known === true);
    const again = md.handleBarcodeValue(EAN3);
    body = window.document.getElementById('barcodeBody').innerHTML;
    check('conhecido preenche nome/marca e oferece guardar/ver',
      again.known && body.includes('Biscoito de chocolate') && body.includes('Marca X')
      && body.includes('reconhecido do seu histórico') && body.includes('Ver no estoque'));
    window.document.getElementById('barcodeQty').value = '1';
    md.barcodeStoreKnownUi();
    check('guardar produto reconhecido soma no estoque', md.stockTotal('Biscoito de chocolate').qty === 3);
    window.close();
  }
  {
    // Leitor ML Kit mockado: formatos de código de barras, sem QR.
    const { window, md } = freshDom();
    let listener = null; let formats = null;
    window.Capacitor = { Plugins: { BarcodeScanner: {
      isSupported: async () => ({ supported: true }),
      checkPermissions: async () => ({ camera: 'granted' }),
      requestPermissions: async () => ({ camera: 'granted' }),
      addListener: async (ev, fn) => { if (ev === 'barcodesScanned') listener = fn; return { remove: async () => {} }; },
      removeAllListeners: async () => {},
      startScan: async (opts) => { formats = opts.formats; },
      stopScan: async () => {},
    } } };
    md.openBarcodeModal();
    const scan = await md.scanBarcode();
    check('leitor abre para código de barras (mock, sem aparelho)', scan.ok && scan.scanning === true);
    check('formatos são de código de barras, sem QR_CODE',
      formats.includes('EAN_13') && formats.includes('EAN_8') && !formats.includes('QR_CODE'), JSON.stringify(formats));
    await listener({ barcodes: [{ rawValue: EAN1, format: 'EAN_13' }] });
    check('leitura mockada cai no cadastro do código novo',
      window.document.getElementById('barcodeBody').innerHTML.includes('Código novo por aqui'));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.openBarcodeModal();
    const scan = await md.scanBarcode();
    check('sem leitor no aparelho avisa e mantém alternativa manual',
      scan.ok === false && window.document.getElementById('barcodeBody').innerHTML.includes('Digite o código'));
    window.document.getElementById('barcodeManualInput').value = EAN1;
    const look = md.barcodeManualSubmit();
    check('digitar o código também procura', look.ok && look.code === EAN1);
    window.close();
  }

  console.log('== Foto do produto: decisão desta etapa ==');
  check('foto fora desta etapa, com motivo documentado no código',
    HTML.includes('Foto do produto NÃO') && HTML.includes('localStorage'));
  check('nenhum campo de foto foi criado nos dados', !HTML.includes('productPhoto') && !HTML.includes('photoDataUrl'));

  console.log('== Entradas e baixas rápidas, desperdício e desfazer ==');
  {
    const { window, md } = freshDom();
    const r = md.addStockLot({
      name: 'Banana', qty: 1, unit: 'kg', place: 'despensa',
      source: 'presente', brand: '', listType: 'feira',
    });
    check('entrada rápida sem nota guarda a origem', r.ok && r.lot.source === 'presente'
      && md.db.movements[md.db.movements.length - 1].source === 'presente');
    check('histórico mostra a origem da entrada', md.movementHistoryHtml().includes('Presente'));
    md.goPage('estoque');
    const html = window.document.getElementById('main').innerHTML;
    check('guardar à mão tem origem, marca, tipo e botão de código',
      html.includes('id="stockSource"') && html.includes('Compra sem nota')
      && html.includes('id="stockBrand"') && html.includes('id="stockListType"')
      && html.includes('Ler código de barras'));
    check('botão de código não compete com o QR da nota (vem depois, no guardar à mão)',
      html.indexOf('Ler QR code da nota') < html.indexOf('Ler código de barras'));
    window.document.getElementById('stockName').value = 'Queijo';
    window.document.getElementById('stockQty').value = '1';
    window.document.getElementById('stockSource').value = 'recebido';
    md.addStockFromForm();
    check('guardar pelo formulário registra recebido', md.stockTotal('Queijo').qty === 1
      && md.db.movements.some((m) => m.productName === 'Queijo' && m.source === 'recebido'));
    window.close();
  }
  {
    const { window, md } = freshDom();
    check('atalhos kg nunca começam em 1 kg', JSON.stringify(md.quickUseOptions('kg')) === '[0.1,0.25,0.5]');
    check('atalhos L/ml/g coerentes com a unidade',
      JSON.stringify(md.quickUseOptions('L')) === '[0.25,0.5,1]'
      && JSON.stringify(md.quickUseOptions('ml')) === '[100,250,500]'
      && JSON.stringify(md.quickUseOptions('g')) === '[50,100,200,500]');
    md.addStockLot({ name: 'Frango', qty: 1, unit: 'kg', place: 'congelador' });
    md.openUseModal('Frango');
    const body = window.document.getElementById('useModalBody').innerHTML;
    check('baixa rápida mostra atalhos que só preenchem', body.includes('0,25 kg') && body.includes('só preenchem a quantidade'));
    md.setUseModalQty(0.25);
    check('atalho preenche sem baixar ainda', md.stockTotal('Frango').qty === 1
      && window.document.getElementById('useModalQty').value === '0.25');
    md.confirmUseModal();
    check('confirmar baixa a quantidade do atalho', md.stockTotal('Frango').qty === 0.75);
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.addStockLot({ name: 'Alface', qty: 3, unit: 'un', place: 'geladeira' });
    const partial = md.discardStock('Alface', { qty: 1, wasteReason: 'venceu' });
    check('desperdício parcial baixa só a parte', partial.ok && md.stockTotal('Alface').qty === 2);
    check('motivo do desperdício fica guardado', partial.movements[0].wasteReason === 'venceu');
    check('histórico mostra o motivo', md.movementHistoryHtml().includes('motivo: Venceu'));
    const rest = md.discardStock('Alface', { wasteReason: 'estragou' });
    check('jogar o resto fora com outro motivo', rest.ok && md.stockTotal('Alface').qty === 0);
    const sum = md.wasteSummary();
    check('resumo de desperdício por motivo para relatórios',
      sum.total === 2 && sum.byReason.venceu.count === 1 && sum.byReason.estragou.qtyByUnit.un === 2,
      JSON.stringify(sum));
    check('motivo inválido vira sem motivo, sem quebrar', md.discardStock('Alface', { wasteReason: 'xyz' }).ok === false);
    const undo = md.undoLastMovement('Alface');
    check('desfazer desperdício restaura e descreve o que reverteu',
      undo.ok && md.stockTotal('Alface').qty === 2
      && undo.description.includes('jogado fora') && undo.description.includes('estragou'),
      undo.description || '');
    check('trilha do desfazer fica no histórico', md.movementHistoryHtml().includes('Desfeito:'));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.addStockLot({ name: 'Leite', qty: 2, unit: 'un', place: 'geladeira' });
    md.confirmDiscardUi(encodeURIComponent('Leite'));
    const body = window.document.getElementById('discardModalBody').innerHTML;
    check('janela Joguei fora tem quantidade e motivo opcional',
      body.includes('id="discardQty"') && body.includes('Motivo (opcional)') && body.includes('Venceu'));
    window.document.getElementById('discardQty').value = '1';
    window.document.getElementById('discardReason').value = 'sobrou';
    md.confirmDiscardModal();
    check('confirmar pela janela registra perda parcial com motivo',
      md.stockTotal('Leite').qty === 1 && md.wasteSummary().byReason.sobrou.count === 1);
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.addStockLot({ name: 'Ovo', qty: 6, unit: 'un', place: 'geladeira' });
    md.useOne('Ovo', {});
    // Desfazer a entrada com parte já usada: a última movimentação é o uso;
    // desfaz o uso, depois a entrada volta a ser desfazível.
    const u1 = md.undoLastMovement('Ovo');
    check('desfazer uso devolve ao lote com descrição', u1.ok && md.stockTotal('Ovo').qty === 6 && /uso/.test(u1.description));
    md.useOne('Ovo', {}); md.useOne('Ovo', {});
    const entrada = md.db.movements.find((m) => m.reason === 'entrada');
    const refused = md.undoMovement(entrada.id);
    check('desfazer entrada já parcialmente usada é recusado com explicação',
      refused.ok === false && /já foi usada/.test(refused.error) && md.stockTotal('Ovo').qty === 4);
    window.close();
  }

  console.log('== Validade sugerida na conferência da nota ==');
  {
    const { window, md } = freshDom();
    const sug = md.suggestedExpiryFor('Tomate', 'geladeira', isoPlus(0));
    check('sugestão pela regra existente, sinalizada como regra',
      sug.days === 5 && sug.source === 'regra' && sug.date === isoPlus(5));
    md.rememberExpiryChoice('Tomate', 'geladeira', 9);
    md.saveData();
    const learned = md.suggestedExpiryFor('Tomate', 'geladeira', isoPlus(0));
    check('escolha confirmada é lembrada e vence a regra',
      learned.days === 9 && learned.source === 'lembrado' && learned.date === isoPlus(9));
    const similar = md.suggestedExpiryFor('Tomate cereja', 'geladeira', isoPlus(0));
    check('produto semelhante reaproveita a escolha lembrada',
      similar.days === 9 && similar.source === 'lembrado-parecido', JSON.stringify(similar));
    check('rótulo deixa claro que é sugestão lembrada',
      md.expirySuggestionLabel(learned).includes('sugestão pelo que você confirmou'));
    window.close();
  }
  {
    const { window, md } = freshDom();
    const note = {
      market: 'MERCADO TESTE', cnpj: '', date: isoPlus(0), time: '',
      items: [
        { name: 'TOMATE KG', qty: 1, unit: 'kg', unitRaw: 'KG', price: 6, total: 6, code: '101', barcode: '' },
        { name: 'FRANGO INTEIRO', qty: 1, unit: 'un', unitRaw: 'UN', price: 20, total: 20, code: '102', barcode: '' },
        { name: 'ARROZ TP1 5KG', qty: 1, unit: 'un', unitRaw: 'UN', price: 24, total: 24, code: '103', barcode: '' },
      ],
      itemsSum: 50, discount: 0, surcharge: 0, valueToPay: 50,
      payments: [{ method: 'pix', amount: 50 }],
    };
    const review = md.nfceBuildReview(note, '1'.repeat(44), '');
    const tomate = review.items.find((i) => i.name === 'Tomate');
    check('conferência sugere local e validade (tomate na geladeira, 5 dias)',
      !!tomate && tomate.place === 'geladeira' && tomate.expires === isoPlus(5) && tomate.expirySuggested === true,
      JSON.stringify(review.items));
    md.nfceReview = review;
    md.renderNfceReview();
    const body = window.document.getElementById('nfceBody').innerHTML;
    check('tela sinaliza sugestão que não veio da nota, com lote',
      body.includes('Validade sugerida') && body.includes('não veio da nota')
      && body.includes('Usar validade sugerida nos marcados')
      && body.includes('Aplicar local aos marcados'));
    // Ajuste manual de um item é respeitado ao aplicar local em lote.
    review.items[0].expires = isoPlus(9);
    review.items[0].expiryEdited = true;
    review.items[0].expirySuggested = false;
    const placed = md.nfceApplyPlaceAll(review, 'congelador');
    check('aplicar local em lote nos marcados', placed.ok && placed.count === 3
      && review.items.every((i) => i.place === 'congelador'));
    check('validade ajustada à mão não é sobrescrita pelo lote', review.items[0].expires === isoPlus(9));
    check('demais validades recalculam para o novo local', review.items[1].expires === isoPlus(90));
    review.items[2].selected = false;
    const applied = md.nfceApplySuggestedExpiryAll(review);
    check('usar validade sugerida em lote só nos marcados',
      applied.count === 2 && review.items[0].expires === isoPlus(90) && review.items[2].expires === isoPlus(180));
    window.close();
  }
  {
    const { window, md } = freshDom();
    const key = '2'.repeat(44);
    const note = {
      market: 'MERCADO TESTE', cnpj: '', date: isoPlus(0), time: '',
      items: [{ name: 'TOMATE KG', qty: 1, unit: 'kg', unitRaw: 'KG', price: 6, total: 6, code: '101', barcode: '' }],
      itemsSum: 6, discount: 0, surcharge: 0, valueToPay: 6,
      payments: [{ method: 'pix', amount: 6 }],
    };
    const review = md.nfceBuildReview(note, key, '');
    review.items[0].expires = isoPlus(9); // pessoa ajustou a sugestão de 5 para 9
    review.items[0].expiryEdited = true;
    const r = md.confirmNfceImport(review);
    check('confirmar nota grava local/validade conferidos no lote', r.ok
      && md.db.stockLots[0].place === 'geladeira' && md.db.stockLots[0].expires === isoPlus(9),
      r.error || '');
    check('validade ajustada fica lembrada para o produto',
      (md.learnedExpiryDays('Tomate', 'geladeira') || {}).days === 9);
    const review2 = md.nfceBuildReview(note, '3'.repeat(44), '');
    check('próxima nota já sugere a validade lembrada',
      review2.items[0].expires === isoPlus(9) && review2.items[0].expirySource === 'lembrado');
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.saveBarcodeProduct(EAN1, { name: 'Arroz integral', brand: 'Marca Boa', listType: 'mercado', unit: 'un' });
    const note = {
      market: 'MERCADO TESTE', cnpj: '', date: isoPlus(0), time: '',
      items: [
        { name: 'ARROZ TP1 5KG', qty: 1, unit: 'un', unitRaw: 'UN', price: 24, total: 24, code: EAN1, barcode: EAN1 },
        { name: 'FEIJAO CARIOCA 1KG', qty: 2, unit: 'un', unitRaw: 'UN', price: 8, total: 16, code: EAN2, barcode: EAN2 },
      ],
      itemsSum: 40, discount: 0, surcharge: 0, valueToPay: 40,
      payments: [{ method: 'pix', amount: 40 }],
    };
    const review = md.nfceBuildReview(note, '4'.repeat(44), '');
    check('EAN da nota casa com produto conhecido antes do nome',
      review.items[0].name === 'Arroz integral' && review.items[0].match.source === 'codigo-barras');
    const r = md.confirmNfceImport(review);
    check('confirmar nota com EAN novo guarda o código no produto', r.ok
      && md.barcodeLookup(EAN2).known && md.barcodeLookup(EAN2).product.name === 'Feijão', r.error || '');
    const parsed = md.nfceItemFromParts('ARROZ', 1, 'UN', 10, 10, '101');
    check('código interno da nota não vira código de barras', parsed.code === '101' && parsed.barcode === '');
    const parsedEan = md.nfceItemFromParts('ARROZ', 1, 'UN', 10, 10, EAN1);
    check('EAN no campo código da nota é capturado', parsedEan.barcode === EAN1);
    window.close();
  }

  console.log('== Migração, backup e mescla dos campos novos ==');
  {
    const { window, md } = freshDom();
    const old = md.defaults();
    delete old.expiryMemory;
    old.products = [{ id: 'p1', name: 'Leite', unit: 'un' }];
    old.movements = [{ id: 'm1', productName: 'Leite', qty: 1, unit: 'un', reason: 'uso', date: isoPlus(-1) }];
    old.stockLots = [{ id: 'l1', productName: 'Leite', qty: 2, unit: 'un', place: 'geladeira', date: isoPlus(-1), expires: '' }];
    const norm = md.normalize(JSON.parse(JSON.stringify(old)));
    check('dados antigos ganham padrão seguro nos campos novos',
      Array.isArray(norm.expiryMemory) && norm.expiryMemory.length === 0
      && norm.products[0].brand === '' && Array.isArray(norm.products[0].barcodes)
      && norm.products[0].forecastEnabled === true && norm.products[0].forecastDailyQty === ''
      && norm.movements[0].wasteReason === '' && norm.movements[0].source === '');
    window.close();
  }
  {
    const a = freshDom();
    a.md.saveBarcodeProduct(EAN1, { name: 'Leite integral', brand: 'Marca Boa', packQty: 1, packUnit: 'L', listType: 'mercado', unit: 'un' });
    a.md.setForecastSettings('Leite integral', { dailyQty: 0.5 });
    a.md.addStockLot({ name: 'Leite integral', qty: 4, unit: 'un', place: 'geladeira', source: 'presente' });
    a.md.discardStock('Leite integral', { qty: 1, wasteReason: 'venceu' });
    a.md.rememberExpiryChoice('Leite integral', 'geladeira', 6);
    a.md.saveData();
    const backup = a.md.buildBackupData();
    check('backup inclui memória de validade e campos do produto',
      Array.isArray(backup.expiryMemory) && backup.expiryMemory.length === 1
      && backup.products[0].barcodes.includes(EAN1) && backup.products[0].brand === 'Marca Boa');
    const b = freshDom();
    const imp = b.md.mergeBackupData(JSON.parse(JSON.stringify(backup)));
    check('round-trip: código, previsão, origem, motivo e validade lembrada voltam',
      imp.ok && b.md.barcodeLookup(EAN1).known
      && b.md.consumptionForecast('Leite integral').reliability === 'ajustada'
      && b.md.db.movements.some((m) => m.source === 'presente')
      && b.md.wasteSummary().byReason.venceu.count === 1
      && (b.md.learnedExpiryDays('Leite integral', 'geladeira') || {}).days === 6);
    const again = b.md.mergeBackupData(JSON.parse(JSON.stringify(backup)));
    check('mesclar o mesmo backup de novo não duplica memória nem código',
      again.ok && b.md.db.expiryMemory.length === 1
      && b.md.productByBarcode(EAN1).barcodes.filter((c) => c === EAN1).length === 1);
    a.window.close(); b.window.close();
  }
  {
    const { window, md } = freshDom();
    md.rememberExpiryChoice('Tomate', 'geladeira', 9);
    md.addStockLot({ name: 'Arroz', qty: 1, unit: 'kg', place: 'despensa' });
    md.saveData();
    const antigo = md.buildBackupData();
    delete antigo.expiryMemory;
    antigo.products = antigo.products.map((p) => {
      const copy = Object.assign({}, p);
      delete copy.brand; delete copy.barcodes; delete copy.forecastEnabled; delete copy.forecastDailyQty;
      return copy;
    });
    antigo.purchases = [{
      id: 'pu-antiga-e2', date: '2026-10-05', month: '2026-10', listType: 'mercado',
      market: 'Outro', items: [], notFound: [], totalPaid: 5,
      payments: [{ method: 'pix', amount: 5 }], paymentMethod: 'pix', updatedAt: '2026-10-05',
    }];
    const r = md.mergeBackupData(JSON.parse(JSON.stringify(antigo)));
    check('backup antigo sem campos novos mescla sem apagar a memória atual',
      r.ok && (md.learnedExpiryDays('Tomate', 'geladeira') || {}).days === 9, r.error || '');
    const bad = md.buildBackupData();
    bad.expiryMemory = 'quebrado';
    check('backup com memória de validade quebrada é recusado',
      md.validateBackupData(bad).ok === false && md.validateBackupData(bad).error === 'bad-expiry-memory');
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.rememberExpiryChoice('Tomate', 'geladeira', 9);
    md.saveData();
    const antigo = md.buildBackupData();
    delete antigo.expiryMemory;
    const r = md.mergeBackupData(JSON.parse(JSON.stringify(antigo)));
    check('restauração total de backup antigo preserva a memória atual',
      r.ok && r.fullRestore && (md.learnedExpiryDays('Tomate', 'geladeira') || {}).days === 9);
    window.close();
  }

  {
    // Backup mais antigo do mesmo produto: código/marca não se perdem.
    const { window, md } = freshDom();
    md.addStockLot({ name: 'Leite integral', qty: 2, unit: 'un', place: 'geladeira' });
    const local = md.productByName('Leite integral');
    local.updatedAt = '2026-12-17';
    md.saveData();
    const backup = md.buildBackupData();
    backup.products = backup.products.map((p) => Object.assign({}, p, {
      brand: 'Marca Boa', barcodes: [EAN1], listType: 'mercado', updatedAt: '2026-12-01',
    }));
    const r = md.mergeBackupData(JSON.parse(JSON.stringify(backup)));
    check('mescla une código de barras mesmo com backup mais antigo',
      r.ok && md.barcodeLookup(EAN1).known && md.productByName('Leite integral').brand === 'Marca Boa');
    window.close();
  }

  console.log('== Reabrir o app com dados salvos (regressão) ==');
  {
    // normalize() roda na abertura e usa STOCK_PLACES/motivos: com
    // estoque salvo, reabrir não pode quebrar (bug pré-existente).
    const a = freshDom();
    a.md.addStockLot({ name: 'Leite', qty: 2, unit: 'un', place: 'geladeira', source: 'presente' });
    a.md.discardStock('Leite', { qty: 1, wasteReason: 'venceu' });
    a.md.saveBarcodeProduct(EAN1, { name: 'Leite integral', brand: 'Marca Boa' });
    a.md.rememberExpiryChoice('Leite', 'geladeira', 6);
    a.md.saveData();
    const stored = a.window.localStorage.getItem('minhaDespensa_v1');
    a.window.close();
    const dom2 = new JSDOM(HTML, {
      url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true,
      virtualConsole: new VirtualConsole(),
      beforeParse(window) { window.localStorage.setItem('minhaDespensa_v1', stored); },
    });
    const md2 = dom2.window.__md;
    check('reabrir com estoque/movimentações salvos não quebra', !!md2);
    check('dados novos sobrevivem ao fechar e abrir',
      !!md2 && md2.db.stockLots.length === 1 && md2.db.movements.length === 2
      && md2.barcodeLookup(EAN1).known === true
      && (md2.learnedExpiryDays('Leite', 'geladeira') || {}).days === 6
      && md2.wasteSummary().byReason.venceu.count === 1);
    dom2.window.close();
  }

  console.log('== Versão e cadeia de testes ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    check('versão NÃO subiu nesta etapa (1.6.0)', pkg.version === '1.6.0' && HTML.includes("APP_VERSION='1.6.0'"));
    check('npm test inclui esta suíte', pkg.scripts.test.includes('test-evolucao-etapa2.js'));
  }

  console.log('\nEvolução etapa 2: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
