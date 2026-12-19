/* Testes automatizados — Minha Despensa v1.5.0.
   Duas funções aprovadas por Marcio:
   1) Nome bonito do mercado: na conferência da nota o nome da loja é
      editável; ao confirmar, o app lembra o nome ajustado para aquele
      mercado (CNPJ; sem CNPJ, nome original da nota) e já preenche
      nas próximas notas. Nome vazio volta ao da nota. Mapa vai no
      backup (round-trip, backup antigo sem o campo preserva o atual,
      mescla une sem duplicar).
   2) Montar lista do próximo mês: sugestão das compras recentes
      reais (quantidade da última compra), do que está acabando/
      acabou no estoque e do que ele compra todo mês. Item bem
      abastecido aparece DESMARCADO e sinalizado "ainda tem no
      estoque" (decisão documentada). Conferência antes de adicionar,
      sem duplicar item já na lista. Sem histórico = mensagem clara.
   Fixtures SINTÉTICAS — nenhuma nota real é acessada.
   Uso: node test/test-v150.js   (exit 0 = tudo passando) */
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
function dv(key43) {
  let sum = 0, w = 2;
  for (let i = key43.length - 1; i >= 0; i--) { sum += Number(key43[i]) * w; w = w === 9 ? 2 : w + 1; }
  const d = 11 - (sum % 11);
  return d >= 10 ? 0 : d;
}
function makeKey(num) {
  const base = '25' + '2612' + '12345678000190' + '65' + '001' + num + '1' + '12345678';
  return base + dv(base);
}
const KEY1 = makeKey('000000123');
const KEY2 = makeKey('000000124');
const QR1 = 'http://www.sefaz.pb.gov.br/nfce?p=' + KEY1 + '|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF01';
const QR2 = 'http://www.sefaz.pb.gov.br/nfce?p=' + KEY2 + '|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF02';

function fixtureDanfe(key, emissao) {
  return `<!DOCTYPE html><html><head><meta charset="ISO-8859-1"><title>Consulta NFC-e</title></head><body>
<div id="conteudo">
<h4>DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRÔNICA</h4>
<div>MERCADO BOM PRECO LTDA</div>
<div>CNPJ: 12.345.678/0001-90</div>
<div>RUA DAS FLORES, 100, CENTRO, BAYEUX, PB</div>
<table>
<tr><td>ARROZ TP1 5KG (Código: 101)<br><strong>Qtde.:</strong> 1 <strong>UN:</strong> UN <strong>Vl. Unit.:</strong> 24,90</td><td>Vl. Total<br>24,90</td></tr>
<tr><td>FEIJAO CARIOCA 1KG (Código: 102)<br><strong>Qtde.:</strong> 2 <strong>UN:</strong> UN <strong>Vl. Unit.:</strong> 8,49</td><td>Vl. Total<br>16,98</td></tr>
</table>
<div>Valor total R$: 41,88</div>
<div>Desconto R$: 0,00</div>
<div><strong>Valor a pagar R$: 41,88</strong></div>
<div>Forma de pagamento: Valor pago R$:</div>
<div>Pix 41,88</div>
<div>EMISSÃO NORMAL</div>
<div>Número: 123 Série: 1 Emissão: ${emissao} - Via Consumidor</div>
<div>Chave de acesso: ${key.replace(/(\d{4})(?=\d)/g, '$1 ')}</div>
</div></body></html>`;
}

let seq = 0;
function seedPurchase(md, date, listType, items, market) {
  seq++;
  md.db.purchases.push({
    id: 'pu-seed-' + seq, date, month: date.slice(0, 7),
    listType: listType || 'mercado', market: market || 'Mercado Teste',
    items: items.map((i) => ({
      name: i[0], qty: i[1], unit: i[2] || 'un', price: 1,
      extra: false, subgroup: i[3] || '', category: '',
    })),
    notFound: [], expected: 0, receiptTotal: 10, discount: 0,
    difference: 0, totalPaid: 10,
    payments: [{ method: 'pix', amount: 10 }], paymentMethod: 'pix',
  });
}
function seedLot(md, name, qty, unit) {
  seq++;
  md.db.stockLots.push({
    id: 'lot-seed-' + seq, productId: null, productName: name,
    qty, unit: unit || 'un', place: 'despensa', date: '2026-12-01', expires: '',
  });
}
function byName(items, name) {
  return items.find((i) => i.name === name);
}

async function main() {
  console.log('== v1.5.0 função 1: nome bonito lembrado por CNPJ ==');
  {
    const { window, md } = freshDom();
    seedPurchase(md, '2026-11-10', 'mercado', [['Arroz', 1, 'kg']], 'MERCADO BOM PRECO LTDA');
    let html = fixtureDanfe(KEY1, '15/12/2026 18:32:10');
    md.__setNfceFetch(async () => ({ status: 200, html, url: QR1 }));
    md.openNfceImport();
    const proc = await md.nfceProcessText(QR1);
    check('conferência abre com o nome vindo da nota',
      proc.ok && md.nfceReview.market === 'MERCADO BOM PRECO LTDA');
    const input = window.document.getElementById('nfceMarket');
    check('campo do nome do mercado é editável e vem preenchido da nota',
      !!input && input.value === 'MERCADO BOM PRECO LTDA');
    check('conferência explica que o nome ajustado será lembrado',
      window.document.getElementById('nfceBody').innerHTML.includes('o app lembra e já preenche nas próximas notas'));
    input.value = 'Mercado Bom Preço';
    const r = md.nfceConfirmUi();
    check('confirmar com nome ajustado fecha a compra', r.ok, r.error || '');
    const compra = md.db.purchases[md.db.purchases.length - 1];
    check('nome bonito gravado na compra fechada', compra.market === 'Mercado Bom Preço');
    check('nome bonito gravado junto dos preços',
      md.db.priceHistory.length > 0 && md.db.priceHistory.every((p) => p.market === 'Mercado Bom Preço'));
    check('mapa lembra pelo CNPJ da nota',
      md.db.marketNames.length === 1 &&
      md.db.marketNames[0].key === 'cnpj:12345678000190' &&
      md.db.marketNames[0].name === 'Mercado Bom Preço');
    check('compra antiga NÃO foi reescrita', md.db.purchases[0].market === 'MERCADO BOM PRECO LTDA');

    html = fixtureDanfe(KEY2, '16/12/2026 09:10:00');
    md.__setNfceFetch(async () => ({ status: 200, html, url: QR2 }));
    md.openNfceImport();
    const proc2 = await md.nfceProcessText(QR2);
    check('próxima nota do mesmo mercado já vem com o nome bonito',
      proc2.ok && md.nfceReview.market === 'Mercado Bom Preço' && md.nfceReview.marketRemembered === true);
    check('campo preenchido com o nome bonito na conferência',
      window.document.getElementById('nfceMarket').value === 'Mercado Bom Preço');
    check('conferência avisa que o nome veio do ajuste anterior',
      window.document.getElementById('nfceBody').innerHTML.includes('já veio com o nome que você ajustou antes'));
    const r2 = md.nfceConfirmUi();
    check('confirmar sem mexer mantém o nome bonito',
      r2.ok && md.db.purchases[md.db.purchases.length - 1].market === 'Mercado Bom Preço' &&
      md.db.marketNames.length === 1);
    window.close();
  }

  console.log('== v1.5.0 função 1: nome vazio volta ao da nota ==');
  {
    const { window, md } = freshDom();
    let html = fixtureDanfe(KEY1, '15/12/2026 18:32:10');
    md.__setNfceFetch(async () => ({ status: 200, html, url: QR1 }));
    md.openNfceImport();
    await md.nfceProcessText(QR1);
    window.document.getElementById('nfceMarket').value = '   ';
    const r = md.nfceConfirmUi();
    check('apagar o campo grava o nome vindo da nota',
      r.ok && md.db.purchases[0].market === 'MERCADO BOM PRECO LTDA');
    check('nome vazio não entra no mapa', md.db.marketNames.length === 0);

    md.rememberMarketName('12.345.678/0001-90', 'MERCADO BOM PRECO LTDA', 'Apelido');
    md.saveData();
    html = fixtureDanfe(KEY2, '16/12/2026 09:10:00');
    md.__setNfceFetch(async () => ({ status: 200, html, url: QR2 }));
    md.openNfceImport();
    await md.nfceProcessText(QR2);
    check('com apelido lembrado, campo vem com o apelido',
      window.document.getElementById('nfceMarket').value === 'Apelido');
    window.document.getElementById('nfceMarket').value = '';
    const r2 = md.nfceConfirmUi();
    check('apagar com apelido lembrado volta ao nome da nota nesta compra',
      r2.ok && md.db.purchases[md.db.purchases.length - 1].market === 'MERCADO BOM PRECO LTDA');
    check('apagar não atualiza o mapa com vazio (apelido continua lembrado)',
      md.rememberedMarketName('12.345.678/0001-90', 'MERCADO BOM PRECO LTDA') === 'Apelido');
    window.close();
  }

  console.log('== v1.5.0 função 1: sem CNPJ, chave é o nome original ==');
  {
    const { window, md } = freshDom();
    const note = {
      market: 'MERCADINHO DA ESQUINA', cnpj: '', date: '2026-12-15', time: '',
      items: [{ name: 'ARROZ TP1 5KG', qty: 1, unit: 'un', unitRaw: 'UN', price: 24.9, total: 24.9 }],
      itemsSum: 24.9, discount: 0, surcharge: 0, valueToPay: 24.9,
      payments: [{ method: 'pix', amount: 24.9 }],
    };
    const review = md.nfceBuildReview(note, KEY1, '');
    check('sem CNPJ e sem ajuste anterior, vem o nome da nota', review.market === 'MERCADINHO DA ESQUINA');
    review.market = 'Mercadinho da Esquina';
    const r = md.confirmNfceImport(review);
    check('confirmar sem CNPJ grava o nome ajustado',
      r.ok && md.db.purchases[0].market === 'Mercadinho da Esquina', r.error || '');
    check('mapa usa o nome original como chave sem CNPJ',
      md.db.marketNames.length === 1 && md.db.marketNames[0].key === 'nome:mercadinho da esquina');
    const review2 = md.nfceBuildReview(note, KEY2, '');
    check('próxima nota sem CNPJ do mesmo mercado vem com o nome bonito',
      review2.market === 'Mercadinho da Esquina' && review2.marketRemembered === true);
    const outra = Object.assign({}, note, { market: 'OUTRO MERCADO' });
    const review3 = md.nfceBuildReview(outra, KEY2, '');
    check('mercado diferente não herda o nome bonito', review3.market === 'OUTRO MERCADO');
    window.close();
  }

  console.log('== v1.5.0 função 1: mapa no backup ==');
  {
    const a = freshDom();
    a.md.rememberMarketName('12.345.678/0001-90', 'MERCADO BOM PRECO LTDA', 'Mercado Bom Preço');
    a.md.saveData();
    const backup = a.md.buildBackupData();
    check('backup inclui o mapa de nomes bonitos',
      Array.isArray(backup.marketNames) && backup.marketNames.length === 1 &&
      backup.marketNames[0].name === 'Mercado Bom Preço');
    const roundTrip = JSON.parse(JSON.stringify(backup));
    const b = freshDom();
    const imp = b.md.mergeBackupData(roundTrip);
    check('round-trip: restaurar traz o nome bonito',
      imp.ok && b.md.rememberedMarketName('12.345.678/0001-90', 'MERCADO BOM PRECO LTDA') === 'Mercado Bom Preço');
    a.window.close(); b.window.close();
  }
  {
    /* Backup antigo (sem o campo) não apaga o mapa atual — mescla. */
    const { window, md } = freshDom();
    seedPurchase(md, '2026-12-01', 'mercado', [['Arroz', 1, 'kg']]);
    md.rememberMarketName('12.345.678/0001-90', 'MERCADO BOM PRECO LTDA', 'Apelido Atual');
    md.saveData();
    const antigo = md.buildBackupData();
    delete antigo.marketNames;
    antigo.purchases = [{
      id: 'pu-antiga-1', date: '2026-10-05', month: '2026-10', listType: 'mercado',
      market: 'Outro', items: [], notFound: [], totalPaid: 5,
      payments: [{ method: 'pix', amount: 5 }], paymentMethod: 'pix',
      updatedAt: '2026-10-05',
    }];
    const r = md.mergeBackupData(JSON.parse(JSON.stringify(antigo)));
    check('backup antigo sem o campo é aceito na mescla', r.ok, r.error || '');
    check('mescla de backup antigo preserva o mapa atual',
      md.rememberedMarketName('12.345.678/0001-90', 'MERCADO BOM PRECO LTDA') === 'Apelido Atual');
    window.close();
  }
  {
    /* Backup antigo sem o campo não apaga o mapa — restauração total. */
    const { window, md } = freshDom();
    md.rememberMarketName('12.345.678/0001-90', 'MERCADO BOM PRECO LTDA', 'Apelido Atual');
    md.saveData();
    const antigo = md.buildBackupData();
    delete antigo.marketNames;
    const r = md.mergeBackupData(JSON.parse(JSON.stringify(antigo)));
    check('restauração de backup antigo preserva o mapa atual',
      r.ok && r.fullRestore &&
      md.rememberedMarketName('12.345.678/0001-90', 'MERCADO BOM PRECO LTDA') === 'Apelido Atual');
    window.close();
  }
  {
    /* Mescla une sem duplicar; conflito: mais recente vence; empate: importado. */
    const { window, md } = freshDom();
    seedPurchase(md, '2026-12-01', 'mercado', [['Arroz', 1, 'kg']]);
    md.db.marketNames = [
      { key: 'cnpj:11111111000111', cnpj: '11.111.111/0001-11', originalName: 'LOJA A', name: 'Local A', updatedAt: '2026-12-01T10:00:00.000Z' },
      { key: 'cnpj:22222222000122', cnpj: '22.222.222/0001-22', originalName: 'LOJA B', name: 'Local B', updatedAt: '2026-12-10T10:00:00.000Z' },
      { key: 'cnpj:44444444000144', cnpj: '44.444.444/0001-44', originalName: 'LOJA D', name: 'Local D', updatedAt: '2026-12-05T10:00:00.000Z' },
    ];
    md.saveData();
    const backup = md.buildBackupData();
    backup.marketNames = [
      { key: 'cnpj:11111111000111', cnpj: '11.111.111/0001-11', originalName: 'LOJA A', name: 'Importado A', updatedAt: '2026-12-05T10:00:00.000Z' },
      { key: 'cnpj:22222222000122', cnpj: '22.222.222/0001-22', originalName: 'LOJA B', name: 'Importado B', updatedAt: '2026-12-01T10:00:00.000Z' },
      { key: 'cnpj:33333333000133', cnpj: '33.333.333/0001-33', originalName: 'LOJA C', name: 'Novo C', updatedAt: '2026-12-02T10:00:00.000Z' },
      { key: 'cnpj:44444444000144', cnpj: '44.444.444/0001-44', originalName: 'LOJA D', name: 'Importado D', updatedAt: '2026-12-05T10:00:00.000Z' },
    ];
    const r = md.mergeBackupData(JSON.parse(JSON.stringify(backup)));
    check('mescla de nomes bonitos ok', r.ok, r.error || '');
    check('mescla une sem duplicar (4 mercados)', md.db.marketNames.length === 4);
    check('conflito: ajuste mais recente (importado) vence',
      md.rememberedMarketName('11.111.111/0001-11', 'LOJA A') === 'Importado A');
    check('conflito: ajuste mais recente (local) vence',
      md.rememberedMarketName('22.222.222/0001-22', 'LOJA B') === 'Local B');
    check('mercado novo do backup entra na mescla',
      md.rememberedMarketName('33.333.333/0001-33', 'LOJA C') === 'Novo C');
    check('conflito em empate: vale o do backup importado',
      md.rememberedMarketName('44.444.444/0001-44', 'LOJA D') === 'Importado D');
    window.close();
  }

  console.log('== v1.5.0 função 2: fontes da sugestão ==');
  {
    const { window, md } = freshDom();
    /* Histórico: set–dez/2026. Recentes = nov+dez (2 últimos meses com compra). */
    seedPurchase(md, '2026-09-10', 'mercado', [['Feijão', 2, 'kg'], ['Vinho', 1, 'un']]);
    seedPurchase(md, '2026-10-10', 'mercado', [['Feijão', 3, 'kg'], ['Leite', 10, 'un']]);
    seedPurchase(md, '2026-11-10', 'mercado', [['Leite', 10, 'un']]);
    seedPurchase(md, '2026-11-12', 'feira', [['Tomate', 2, 'kg']]);
    seedPurchase(md, '2026-12-10', 'mercado', [
      ['Leite', 12, 'un'], ['ARROZ TP1 5KG', 1, 'un'], ['Açúcar', 1, 'kg'],
      ['BISCOITO RECHEADO CHOC 130G', 4, 'un'],
    ]);
    seedPurchase(md, '2026-12-11', 'limpeza', [['Sabão em pó', 2, 'pct', 'casa']]);
    /* Estoque */
    seedLot(md, 'Leite', 3, 'un');        /* típico 12 → acabando */
    seedLot(md, 'Arroz', 4, 'un');        /* típico 1 → bem abastecido */
    seedLot(md, 'Açúcar', 1, 'kg');       /* típico 1 → bem abastecido */
    seedLot(md, 'Tomate', 0.5, 'kg');     /* típico 2 → acabando */
    seedLot(md, 'Cera líquida', 1, 'un'); /* sem compra; mínimo 4 → acabando */
    md.db.products.push({
      id: 'prod-cera', name: 'Cera líquida', unit: 'un', category: '', corridor: '',
      subgroup: '', ceiling: '', qtyPerPerson: '', minStock: 4, reorder: false,
    });
    md.db.products.push({
      id: 'prod-papel', name: 'Papel higiênico', unit: 'pct', category: '', corridor: '',
      subgroup: 'higiene', ceiling: '', qtyPerPerson: '', minStock: '', reorder: true,
    });
    md.db.movements.push({
      id: 'mov-papel', productId: 'prod-papel', productName: 'Papel higiênico',
      lotId: null, qty: 1, unit: 'pct', reason: 'acabou', date: '2026-12-12',
      lotBeforeQty: 1,
    });
    md.saveData();

    const sug = md.buildNextMonthSuggestion();
    const items = sug.items;
    const leite = byName(items, 'Leite');
    check('(a)+(c) Leite: recente e regular, quantidade da última compra (12)',
      !!leite && leite.sources.recente && leite.sources.regular &&
      leite.frequency === 3 && leite.qty === 12 && leite.unit === 'un');
    check('Leite acabando no estoque (3 de 12) vem marcado',
      leite.stockStatus === 'acabando' && leite.selected === true);
    const feijao = byName(items, 'Feijão');
    check('(c) Feijão: regular (2 meses) fora das recentes, qtd da última compra (3 kg)',
      !!feijao && feijao.sources.regular && !feijao.sources.recente &&
      feijao.qty === 3 && feijao.unit === 'kg' && feijao.selected === true);
    check('item comprado uma vez há muito tempo não é sugerido (Vinho)',
      !byName(items, 'Vinho'));
    const arroz = byName(items, 'Arroz');
    check('nome abreviado de nota casa com a pré-lista (ARROZ TP1 5KG → Arroz)',
      !!arroz && arroz.qty === 1);
    check('bem abastecido aparece DESMARCADO (Arroz: tem 4, compra 1)',
      arroz.stockStatus === 'abastecido' && arroz.selected === false);
    const acucar = byName(items, 'Açúcar');
    check('estoque igual à compra típica também é bem abastecido (Açúcar)',
      !!acucar && acucar.stockStatus === 'abastecido' && acucar.selected === false);
    const tomate = byName(items, 'Tomate');
    check('item da feira sugere na aba Feira, acabando marcado',
      !!tomate && tomate.listType === 'feira' && tomate.stockStatus === 'acabando' &&
      tomate.selected === true);
    const sabao = byName(items, 'Sabão em pó');
    check('item de limpeza sugere em Limpeza/casa, acabou marcado',
      !!sabao && sabao.listType === 'limpeza' && sabao.subgroup === 'casa' &&
      sabao.stockStatus === 'acabou' && sabao.selected === true);
    const biscoito = items.find((i) => i.name.includes('BISCOITO'));
    check('nome abreviado sem casamento aparece (não some em silêncio)',
      !!biscoito && biscoito.qty === 4 && biscoito.selected === true);
    const papel = byName(items, 'Papel higiênico');
    check('(b) acabou no estoque sem compra sugere pela pré-lista (Limpeza/higiene)',
      !!papel && papel.sources.estoque && papel.stockStatus === 'acabou' &&
      papel.listType === 'limpeza' && papel.subgroup === 'higiene' &&
      papel.qty === 1 && papel.unit === 'pacote' && papel.selected === true);
    const cera = byName(items, 'Cera líquida');
    check('(b) acabando sem compra sugere o que falta para o mínimo (3)',
      !!cera && cera.sources.estoque && cera.qty === 3 && cera.selected === true);
    check('sugestão sabe que há histórico e conta os meses',
      sug.hasHistory && sug.purchaseCount === 6 && sug.monthsCount === 4);
    window.close();
  }

  console.log('== v1.5.0 função 2: conferência e confirmação ==');
  {
    const { window, md } = freshDom();
    seedPurchase(md, '2026-11-10', 'mercado', [['Leite', 10, 'un'], ['Café', 2, 'pct']]);
    seedPurchase(md, '2026-12-10', 'mercado', [
      ['Leite', 12, 'un'], ['Café', 2, 'pct'], ['BISCOITO RECHEADO CHOC 130G', 4, 'un'],
    ]);
    seedPurchase(md, '2026-12-11', 'feira', [['Tomate', 2, 'kg']]);
    seedLot(md, 'Leite', 12, 'un'); /* bem abastecido */
    md.db.lists.push({
      id: 'li-cafe', name: 'Café', listType: 'mercado', subgroup: '', part: 'mes',
      qty: 1, unit: 'pct', category: '', price: 0, state: 'pendente',
      checkedAt: null, corridor: '', qtyPerPerson: 0,
    });
    md.saveData();

    md.goPage('lista');
    const listaHtml = window.document.getElementById('main').innerHTML;
    check('botão "Montar lista do próximo mês" na tela Lista, perto da Pré-lista',
      listaHtml.includes('Montar lista do próximo mês') && listaHtml.includes('openNextMonthList()') &&
      listaHtml.includes('Pré-lista'));
    const review = md.openNextMonthList();
    const body = window.document.getElementById('nextMonthBody').innerHTML;
    check('conferência agrupa por tipo (Mercado e Feira)',
      body.includes('Mercado') && body.includes('Feira'));
    check('conferência sinaliza "já na lista"',
      body.includes('já na lista'));
    check('conferência sinaliza bem abastecido desmarcado',
      body.includes('ainda tem no estoque') && body.includes('desmarcado para não comprar dobrado'));
    const cafe = byName(review.items, 'Café');
    check('item já na lista vem desmarcado e sinalizado',
      !!cafe && cafe.already === true && cafe.selected === false);
    const cafeIdx = review.items.indexOf(cafe);
    check('checkbox do já-na-lista fica desabilitado',
      window.document.querySelector('[data-nm-check="' + cafeIdx + '"]').disabled === true);
    const leite = byName(review.items, 'Leite');
    check('bem abastecido vem desmarcado na conferência', leite.selected === false);

    /* Editar: marcar o Leite mesmo assim, mudar qtd do Tomate,
       corrigir o nome do biscoito abreviado. */
    const leiteIdx = review.items.indexOf(leite);
    window.document.querySelector('[data-nm-check="' + leiteIdx + '"]').checked = true;
    const tomate = byName(review.items, 'Tomate');
    const tomateIdx = review.items.indexOf(tomate);
    window.document.querySelector('[data-nm-qty="' + tomateIdx + '"]').value = '3';
    const biscoito = review.items.find((i) => i.name.includes('BISCOITO'));
    const biscoitoIdx = review.items.indexOf(biscoito);
    window.document.querySelector('[data-nm-name="' + biscoitoIdx + '"]').value = 'Biscoito recheado';
    md.nextMonthChanged();
    check('marcar/desmarcar e editar quantidade/nome na conferência',
      md.nextMonthReview.items[leiteIdx].selected === true &&
      md.nextMonthReview.items[tomateIdx].qty === 3 &&
      md.nextMonthReview.items[biscoitoIdx].name === 'Biscoito recheado');

    /* Desmarcar o biscoito: não pode entrar. */
    window.document.querySelector('[data-nm-check="' + biscoitoIdx + '"]').checked = false;
    const r = md.confirmNextMonthListUi();
    check('confirmar adiciona os marcados', r.ok && r.added.length === 2, JSON.stringify(r.added.map((i) => i.name)));
    const leiteLista = md.db.lists.find((i) => i.name === 'Leite');
    check('Leite entrou na lista do mês (Mercado, 12 un)',
      !!leiteLista && leiteLista.listType === 'mercado' && leiteLista.part === 'mes' && leiteLista.qty === 12);
    const tomateLista = md.db.lists.find((i) => i.name === 'Tomate');
    check('Tomate entrou na aba Feira com a quantidade editada (3 kg)',
      !!tomateLista && tomateLista.listType === 'feira' && tomateLista.qty === 3 && tomateLista.unit === 'kg');
    check('item desmarcado não entrou', !md.db.lists.some((i) => i.name.includes('Biscoito')));
    check('item já na lista não duplicou',
      md.db.lists.filter((i) => i.name === 'Café').length === 1);

    const review2 = md.openNextMonthList();
    check('reabrir: quem entrou agora aparece como já na lista',
      byName(review2.items, 'Leite').already === true &&
      byName(review2.items, 'Tomate').already === true);
    const r2 = md.confirmNextMonthList();
    check('confirmar de novo não duplica quem já entrou (só entra o que faltava)',
      r2.added.length === 1 && r2.added[0].name.includes('BISCOITO') &&
      md.db.lists.filter((i) => i.name === 'Leite').length === 1 &&
      md.db.lists.filter((i) => i.name === 'Tomate').length === 1 &&
      md.db.lists.filter((i) => i.name === 'Café').length === 1);
    md.closeNextMonthList();
    window.close();
  }

  console.log('== v1.5.0 função 2: sem histórico e pouco histórico ==');
  {
    const { window, md } = freshDom();
    const review = md.openNextMonthList();
    const body = window.document.getElementById('nextMonthBody').innerHTML;
    check('sem histórico: nenhuma sugestão inventada', review.items.length === 0);
    check('sem histórico: mensagem clara explicando',
      body.includes('Ainda não há compras registradas para sugerir'));
    check('sem histórico: botão de adicionar escondido',
      window.document.getElementById('nextMonthAddBtn').style.display === 'none');
    const r = md.confirmNextMonthListUi();
    check('sem histórico: confirmar não adiciona nada',
      !r.ok && md.db.lists.length === 0);
    md.closeNextMonthList();
    window.close();
  }
  {
    const { window, md } = freshDom();
    seedPurchase(md, '2026-12-10', 'mercado', [['Leite', 6, 'un']]);
    md.saveData();
    md.openNextMonthList();
    const body = window.document.getElementById('nextMonthBody').innerHTML;
    check('pouco histórico: tela avisa que se baseia na última compra',
      body.includes('Com pouco histórico') && body.includes('última compra'));
    check('pouco histórico: item da última compra é sugerido marcado',
      byName(md.nextMonthReview.items, 'Leite').selected === true);
    md.closeNextMonthList();
    window.close();
  }
  {
    /* Só estoque acabando, sem compra nenhuma: sugere pela fonte (b). */
    const { window, md } = freshDom();
    seedLot(md, 'Cera líquida', 1, 'un');
    md.db.products.push({
      id: 'prod-cera2', name: 'Cera líquida', unit: 'un', category: '', corridor: '',
      subgroup: '', ceiling: '', qtyPerPerson: '', minStock: 4, reorder: false,
    });
    md.saveData();
    const review = md.openNextMonthList();
    check('sem compras mas com item acabando: sugestão nasce do estoque',
      review.items.length === 1 && review.items[0].name === 'Cera líquida');
    md.closeNextMonthList();
    window.close();
  }

  console.log('== v1.5.0: pré-lista e repetir mês passado intactos ==');
  {
    const { window, md } = freshDom();
    const first = md.db.preList[0];
    const r = md.addPreListToMonth([first.id]);
    check('pré-lista continua adicionando à lista do mês',
      r.added.length === 1 && md.db.lists.length === 1);
    const now = new Date();
    const cur = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const prev = md.prevMonthStr(cur);
    seedPurchase(md, prev + '-10', 'mercado', [['Feijão', 2, 'kg']]);
    md.saveData();
    const rep = md.repeatLastMonth();
    check('repetir compra do mês passado continua funcionando',
      rep.added === 1 && md.db.lists.some((i) => i.name === 'Feijão'));
    check('nextMonthStr vira o ano certo',
      md.nextMonthStr('2026-12') === '2027-01' && md.nextMonthStr('2026-01') === '2026-02');
    window.close();
  }

  console.log('== v1.6.0: versão consistente ==');
  {
    check('rodapé marca Versão 2.4.3 (v45)', HTML.includes('Versão 2.4.3 (v45)'));
    check('APP_VERSION 2.4.3', /var APP_VERSION='2\.4\.3'/.test(HTML));
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    check('package.json versão 2.4.3', pkg.version === '2.4.3');
    check('npm test inclui test-v150.js', (pkg.scripts.test || '').includes('node test/test-v150.js'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
    check('build.gradle versionCode 45 / versionName 2.4.3',
      /versionCode 45/.test(gradle) && /versionName "2\.4\.3"/.test(gradle));
    const workflow = fs.readFileSync(path.join(ROOT, '.github/workflows/build-apk.yml'), 'utf8');
    check('artefato do workflow minha-despensa-nova-v2.4.3',
      workflow.includes('name: minha-despensa-nova-v2.4.3'));
  }

  console.log('\n' + pass + ' checks passaram, ' + fail + ' falharam.');
  if (fail > 0) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
