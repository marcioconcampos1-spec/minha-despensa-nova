/* Testes automatizados — Minha Despensa v1.4.0 (QR code da nota).
   Importar a compra pelo QR code da NFC-e: extração da chave, parser
   da página oficial da SEFAZ (fixtures SINTÉTICAS fiéis ao layout
   DANFE em HTML — nenhuma nota real é acessada), casamento com a
   pré-lista/lista do mês, conferência, confirmação reusando o
   fechamento existente, duplicidade pela chave, erros honestos sem
   salvar nada e backup com as chaves importadas.
   Uso: node test/test-v140.js   (exit 0 = tudo passando) */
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
const tick = () => new Promise((r) => setTimeout(r, 30));

/* Chave sintética com dígito verificador válido (módulo 11). */
function dv(key43) {
  let sum = 0, w = 2;
  for (let i = key43.length - 1; i >= 0; i--) { sum += Number(key43[i]) * w; w = w === 9 ? 2 : w + 1; }
  const d = 11 - (sum % 11);
  return d >= 10 ? 0 : d;
}
function makeKey(uf, model) {
  const base = uf + '2612' + '12345678000190' + model + '001' + '000000123' + '1' + '12345678';
  return base + dv(base);
}
const KEY_PB = makeKey('25', '65');
const KEY_PE = makeKey('26', '65');
const KEY_55 = makeKey('25', '55');
const QR_PB = 'http://www.sefaz.pb.gov.br/nfce/?p=' + KEY_PB + '|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF01';
const QR_OLD = 'http://www.receita.pb.gov.br/nfce?p=' + KEY_PB + '|2|1|3|ABCDEF0123456789ABCDEF0123456789ABCDEF01';
const QR_PE = 'https://nfce.sefaz.pe.gov.br/nfce/consulta?p=' + KEY_PE + '|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF01';

/* Fixture sintética no layout DANFE em HTML das consultas SEFAZ. */
const FIXTURE_DANFE = `<!DOCTYPE html><html><head><meta charset="ISO-8859-1"><title>Consulta NFC-e</title></head><body>
<div id="conteudo">
<h4>DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRÔNICA</h4>
<div>MERCADO BOM PRECO LTDA</div>
<div>CNPJ: 12.345.678/0001-90</div>
<div>RUA DAS FLORES, 100, CENTRO, BAYEUX, PB</div>
<table>
<tr><td>ARROZ TP1 5KG (Código: 101)<br><strong>Qtde.:</strong> 1 <strong>UN:</strong> UN <strong>Vl. Unit.:</strong> 24,90</td><td>Vl. Total<br>24,90</td></tr>
<tr><td>FEIJAO CARIOCA 1KG (Código: 102)<br><strong>Qtde.:</strong> 2 <strong>UN:</strong> UN <strong>Vl. Unit.:</strong> 8,49</td><td>Vl. Total<br>16,98</td></tr>
<tr><td>CEBOLA KG (Código: 103)<br><strong>Qtde.:</strong> 0,79 <strong>UN:</strong> KG <strong>Vl. Unit.:</strong> 6,99</td><td>Vl. Total<br>5,52</td></tr>
<tr><td>LEITE COND 395G (Código: 104)<br><strong>Qtde.:</strong> 3 <strong>UN:</strong> UN <strong>Vl. Unit.:</strong> 5,25</td><td>Vl. Total<br>15,75</td></tr>
<tr><td>SABAO PO 800G (Código: 105)<br><strong>Qtde.:</strong> 1 <strong>UN:</strong> UN <strong>Vl. Unit.:</strong> 12,90</td><td>Vl. Total<br>12,90</td></tr>
</table>
<div>Qtd. total de itens: 5</div>
<div>Valor total R$: 76,05</div>
<div>Desconto R$: 6,05</div>
<div><strong>Valor a pagar R$: 70,00</strong></div>
<div>Forma de pagamento: Valor pago R$:</div>
<div>Vale Alimentação 50,00</div>
<div>Cartão de Crédito 20,00</div>
<div>Troco: 0,00</div>
<div>Informação dos Tributos Totais Incidentes (Lei Federal 12.741/2012) R$ 10,00</div>
<div>EMISSÃO NORMAL</div>
<div>Número: 123 Série: 1 Emissão: 15/12/2026 18:32:10 - Via Consumidor</div>
<div>Protocolo de Autorização: 125260000000001 15/12/2026 18:32:12</div>
<div>Chave de acesso: ${KEY_PB.replace(/(\d{4})(?=\d)/g, '$1 ')}</div>
<div>Consumidor não identificado</div>
<div>Data/Hora da Consulta: 17/12/2026 09:00:00</div>
</div></body></html>`;

const FIXTURE_GENERIC = `<!DOCTYPE html><html><body>
<h4>DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRÔNICA</h4>
<div>FEIRA LIVRE DO BAIRRO</div>
<div>CNPJ: 98.765.432/0001-10</div>
<table>
<tr><th>Descrição</th><th>Quantidade</th><th>Unidade</th><th>Valor unitário</th><th>Valor total</th></tr>
<tr><td>BANANA PRATA</td><td>1,20</td><td>KG</td><td>7,50</td><td>9,00</td></tr>
<tr><td>PAO FRANCES</td><td>0,50</td><td>KG</td><td>16,00</td><td>8,00</td></tr>
</table>
<div>Valor a pagar R$: 17,00</div>
<div>Forma de pagamento: Valor pago R$: Dinheiro 17,00</div>
<div>Data de Emissão: 16/12/2026 07:15:00</div>
</body></html>`;

async function main() {
  console.log('== v1.4.0: extração da chave do QR code ==');
  {
    const { window, md } = freshDom();
    const a = md.nfceExtract(QR_PB);
    check('URL PB válida extrai chave e UF', a.ok && a.key === KEY_PB && a.uf === 'PB', JSON.stringify(a));
    const b = md.nfceExtract(QR_OLD);
    check('domínio antigo receita.pb.gov.br aceito e trocado p/ sefaz', b.ok && b.url.includes('www.sefaz.pb.gov.br'), b.url);
    const c = md.nfceExtract(QR_PE);
    check('outra UF (PE) aceita pelo link do QR', c.ok && c.uf === 'PE' && c.key === KEY_PE);
    const d = md.nfceExtract('http://www.sefaz.pb.gov.br/nfce?p=' + KEY_55 + '|2|1|1|ABC');
    check('modelo 55 recusado com explicação', !d.ok && d.error === 'model-55' && /NF-e/.test(d.message));
    const e = md.nfceExtract('https://example.com/promo');
    check('QR que não é NFC-e recusado', !e.ok);
    const f = md.nfceExtract('WIFI:T:WPA;S:Casa;;');
    check('QR de Wi-Fi recusado', !f.ok && f.error === 'not-nfce');
    const g = md.nfceExtract(KEY_PB.replace(/(\d{4})(?=\d)/g, '$1 '));
    check('chave digitada PB (com espaços) monta consulta', g.ok && g.manualKey && g.url.includes('sefaz.pb.gov.br/nfce/?p=' + KEY_PB), JSON.stringify(g));
    const h = md.nfceExtract(KEY_PE);
    check('chave digitada de outro estado explica o limite', !h.ok && h.error === 'other-uf-key');
    const bad = KEY_PB.slice(0, 43) + String((Number(KEY_PB[43]) + 1) % 10);
    const i = md.nfceExtract(bad);
    check('dígito verificador errado recusado', !i.ok && i.error === 'bad-digit');
    check('número pt-BR 1.234,56', md.nfceParseNumber('1.234,56') === 1234.56);
    check('número pt-BR 0,79', md.nfceParseNumber('0,79') === 0.79);
    check('unidade LT vira L, PCT vira pacote, DZ vira dúzia',
      md.nfceMapUnit('LT') === 'L' && md.nfceMapUnit('PCT') === 'pacote' && md.nfceMapUnit('DZ') === 'dúzia');
    window.close();
  }

  console.log('== v1.4.0: parser da página da SEFAZ (fixtures sintéticas) ==');
  {
    const { window, md } = freshDom();
    const r = md.nfceParseHtml(FIXTURE_DANFE, KEY_PB);
    check('fixture DANFE reconhecida', r.ok, JSON.stringify(r).slice(0, 200));
    const n = r.note;
    check('loja e CNPJ lidos', n.market === 'MERCADO BOM PRECO LTDA' && n.cnpj === '12.345.678/0001-90', n.market + ' ' + n.cnpj);
    check('data/hora da emissão (não da consulta)', n.date === '2026-12-15' && n.time === '18:32:10', n.date + ' ' + n.time);
    check('5 itens lidos', n.items.length === 5, String(n.items.length));
    check('item simples: arroz 1 x 24,90', n.items[0].name === 'ARROZ TP1 5KG' && n.items[0].qty === 1 && n.items[0].total === 24.90);
    check('quantidade decimal: cebola 0,79 kg', n.items[2].qty === 0.79 && n.items[2].unit === 'kg' && n.items[2].total === 5.52);
    check('totais: itens 76,05 desconto 6,05 a pagar 70,00',
      n.itemsSum === 76.05 && n.discount === 6.05 && n.valueToPay === 70, JSON.stringify(n));
    check('pagamento dividido com vale alimentação + cartão',
      n.payments.length === 2 && n.payments[0].method === 'vale-alimentacao' && n.payments[0].amount === 50 &&
      n.payments[1].method === 'cartao' && n.payments[1].amount === 20, JSON.stringify(n.payments));

    const g = md.nfceParseHtml(FIXTURE_GENERIC, KEY_PB);
    check('tabela genérica com cabeçalho reconhecida', g.ok && g.note.items.length === 2 && g.note.valueToPay === 17);
    check('pagamento em dinheiro reconhecido', g.note.payments[0].method === 'dinheiro');

    const pix = md.nfceParsePayments('Forma de pagamento: Valor pago R$: Dinheiro 40,00 Pagamento Instantâneo (PIX) - Dinâmico 60,00 Troco: 0,00');
    check('pagamento pix + dinheiro (layout PE/SVRS)',
      pix.length === 2 && pix[0].method === 'dinheiro' && pix[1].method === 'pix' && pix[1].amount === 60, JSON.stringify(pix));
    const valeRef = md.nfceParsePayments('Forma de pagamento: Vale Refeição 30,00');
    check('vale refeição reconhecido', valeRef.length === 1 && valeRef[0].method === 'vale-refeicao');

    const canc = md.nfceParseHtml('<html><body><h1>Consulta NFC-e</h1><p>Nota Fiscal de Consumidor Eletrônica cancelada.</p></body></html>', KEY_PB);
    check('nota cancelada vira erro claro', !canc.ok && canc.error === 'cancelled');
    const capt = md.nfceParseHtml('<html><body><p>Digite os caracteres da imagem (captcha) para continuar.</p></body></html>', KEY_PB);
    check('captcha vira erro claro', !capt.ok && capt.error === 'captcha');
    const nf = md.nfceParseHtml('<html><body><p>NFC-e não encontrada na base da SEFAZ.</p></body></html>', KEY_PB);
    check('nota inexistente vira erro claro', !nf.ok && nf.error === 'not-found');
    const lay = md.nfceParseHtml('<html><body><p>Página qualquer sem itens.</p></body></html>', KEY_PB);
    check('layout irreconhecível vira erro claro', !lay.ok && lay.error === 'layout');

    const latin1 = new Uint8Array([65, 0xC7, 0xDA, 67, 65, 82]); // AÇÚCAR em ISO-8859-1
    check('charset ISO-8859-1 decodificado sem quebrar acento',
      md.nfceDecodeBytes(latin1, 'text/html; charset=ISO-8859-1') === 'AÇÚCAR');
    const utf8 = new TextEncoder().encode('Feijão');
    check('charset UTF-8 decodificado', md.nfceDecodeBytes(utf8, 'text/html; charset=utf-8') === 'Feijão');
    window.close();
  }

  console.log('== v1.4.0: casamento com pré-lista / lista do mês ==');
  {
    const { window, md } = freshDom();
    check('"ARROZ TP1 5KG" casa com Arroz', (md.nfceMatchItem('ARROZ TP1 5KG') || {}).name === 'Arroz');
    check('"LEITE COND 395G" casa com Leite condensado (não Leite)',
      (md.nfceMatchItem('LEITE COND 395G') || {}).name === 'Leite condensado');
    check('"SABAO PO 800G" casa com Sabão em pó', (md.nfceMatchItem('SABAO PO 800G') || {}).name === 'Sabão em pó');
    check('"FEIJAO CARIOCA 1KG" casa com Feijão', (md.nfceMatchItem('FEIJAO CARIOCA 1KG') || {}).name === 'Feijão');
    check('"PAPEL HIG 12UN" casa com Papel higiênico', (md.nfceMatchItem('PAPEL HIG 12UN') || {}).name === 'Papel higiênico');
    check('item desconhecido não casa à força', md.nfceMatchItem('XYZQW PRODUTO ESTRANHO') === null);
    md.addListItem({ name: 'Arroz', qty: 1, unit: 'kg', listType: 'mercado' });
    const m = md.nfceMatchItem('ARROZ TP1 5KG');
    check('item da lista do mês tem preferência', m && m.source === 'lista' && !!m.listItemId);
    window.close();
  }

  console.log('== v1.4.0: conferência + confirmação (fechamento, estoque, preços) ==');
  let backupWithKey = null;
  {
    const { window, md } = freshDom();
    const arroz = md.addListItem({ name: 'Arroz', qty: 1, unit: 'kg', price: 20, listType: 'mercado' }).item;
    const cafe = md.addListItem({ name: 'Café', qty: 1, unit: 'pct', price: 15, listType: 'mercado' }).item;
    md.toggleListItem(cafe.id); // marcado à mão: NÃO pode entrar na nota
    const parsed = md.nfceParseHtml(FIXTURE_DANFE, KEY_PB);
    const review = md.nfceBuildReview(parsed.note, KEY_PB, QR_PB);
    check('conferência nasce em Mercado, tudo marcado', review.listType === 'mercado' && review.items.every((i) => i.selected));
    check('nome sugerido pelo casamento, original guardado',
      review.items[0].name === 'Arroz' && review.items[0].originalName === 'ARROZ TP1 5KG');
    const totals = md.nfceReviewTotals(review);
    check('totais da conferência fecham com a nota', totals.gross === 76.05 && totals.toPay === 70 && totals.payDiff === 0);
    const r = md.confirmNfceImport(review);
    check('confirmação gera o fechamento', r.ok, r.error || '');
    const pu = r.purchase;
    check('compra com data/mês/loja da nota', pu.date === '2026-12-15' && pu.month === '2026-12' && pu.market === 'MERCADO BOM PRECO LTDA');
    check('total fechado bate com a nota (76,05 - 6,05 = 70,00)',
      pu.receiptTotal === 76.05 && pu.discount === 6.05 && pu.totalPaid === 70);
    check('pagamento dividido somando o valor a pagar',
      pu.payments.length === 2 && pu.payments.reduce((a, p) => a + p.amount, 0) === 70);
    check('5 itens na compra, café marcado à mão ficou fora',
      pu.items.length === 5 && !pu.items.some((i) => i.name === 'Café') && cafe.state === 'pego');
    check('arroz casado entrou como item da lista (não extra)',
      pu.items.some((i) => i.name === 'Arroz' && i.extra === false) && r.matchedCount >= 1);
    check('lista do mês baixada igual ao fechamento manual', arroz.state === 'pendente' && arroz.price === 0);
    check('estoque por lotes: 5 lotes, cebola 0,79 kg',
      md.db.stockLots.length === 5 && md.db.stockLots.some((l) => l.productName === 'Cebola' && l.qty === 0.79 && l.unit === 'kg'));
    check('histórico de preços: 5 registros com data da nota',
      md.db.priceHistory.length === 5 && md.db.priceHistory.every((h) => h.date === '2026-12-15' && h.month === '2026-12'));
    check('orçamento do mês enxerga a compra', md.monthSummary('2026-12').spent >= 70);
    check('chave guardada como importada', md.nfceAlreadyImported(KEY_PB) && md.db.importedNfceKeys.length === 1);
    const again = md.confirmNfceImport(review);
    check('mesma nota de novo não duplica', !again.ok && again.error === 'duplicate' && md.db.purchases.length === 1);
    backupWithKey = md.buildBackupData();
    check('backup inclui a chave importada',
      Array.isArray(backupWithKey.importedNfceKeys) && backupWithKey.importedNfceKeys[0].key === KEY_PB);
    window.close();
  }

  console.log('== v1.4.0: desmarcar item e editar nome na conferência ==');
  {
    const { window, md } = freshDom();
    md.__setNfceFetch(async () => ({ status: 200, html: FIXTURE_DANFE, url: QR_PB }));
    md.openNfceImport();
    const proc = await md.nfceProcessText(QR_PB);
    check('fluxo completo: buscar + abrir conferência', proc.ok && !!md.nfceReview);
    const body = window.document.getElementById('nfceBody');
    check('tela de conferência mostra itens, loja e valor a pagar',
      body.innerHTML.includes('MERCADO BOM PRECO') && body.innerHTML.includes('Valor a pagar') && body.innerHTML.includes('Vale alimentação'));
    check('botão confirmar visível na conferência',
      window.document.getElementById('nfceConfirmBtn').style.display !== 'none');
    // desmarca o sabão (índice 4) e renomeia o arroz pela tela
    const chk = window.document.querySelector('[data-nfce-check="4"]');
    chk.checked = false;
    const nameInp = window.document.querySelector('[data-nfce-name="0"]');
    nameInp.value = 'Arroz integral';
    md.nfceReviewChanged(false);
    check('desmarcar tira do total da conferência', md.nfceReviewTotals(md.nfceReview).gross === 63.15);
    // ajusta desconto/pagamento para o novo total e confirma pela tela
    md.nfceReview.discount = 0;
    md.nfceReview.payments = [{ method: 'pix', amount: 63.15 }];
    md.renderNfceReview();
    const r = md.nfceConfirmUi();
    check('confirmar pela tela salva a compra editada', r.ok && r.purchase.totalPaid === 63.15 && r.purchase.items.length === 4);
    check('nome editado vale, item desmarcado não entra no estoque',
      r.purchase.items.some((i) => i.name === 'Arroz integral') && !md.db.stockLots.some((l) => /Sabão/.test(l.productName)));
    window.close();
  }

  console.log('== v1.4.0: erros honestos, nada salvo ==');
  {
    const { window, md } = freshDom();
    md.openNfceImport();
    md.__setNfceFetch(async () => { throw new Error('Failed to fetch'); });
    const off = await md.nfceProcessText(QR_PB);
    check('sem internet: erro claro e nada salvo', !off.ok && off.error === 'offline' && md.db.purchases.length === 0);
    check('erro aparece na tela com alternativa manual',
      window.document.getElementById('nfceBody').innerHTML.includes('internet'));
    md.__setNfceFetch(async () => ({ status: 403, html: 'Forbidden', url: QR_PB }));
    const blocked = await md.nfceProcessText(QR_PB);
    check('portal bloqueando (403): erro claro e nada salvo', !blocked.ok && blocked.error === 'blocked' && md.db.purchases.length === 0);
    md.__setNfceFetch(async () => ({ status: 200, html: '<html><body>captcha</body></html>', url: QR_PB }));
    const capt = await md.nfceProcessText(QR_PB);
    check('captcha: erro claro e nada salvo', !capt.ok && capt.error === 'captcha' && md.db.purchases.length === 0);
    const inv = await md.nfceProcessText('https://example.com/qualquer');
    check('QR inválido: erro claro e nada salvo', !inv.ok && md.db.purchases.length === 0 && md.db.stockLots.length === 0);
    window.close();
  }

  console.log('== v1.4.0: câmera (plugin mockado) e permissão ==');
  {
    const { window, md } = freshDom();
    const listeners = {};
    window.Capacitor = { Plugins: { BarcodeScanner: {
      checkPermissions: async () => ({ camera: 'prompt' }),
      requestPermissions: async () => ({ camera: 'granted' }),
      addListener: async (ev, cb) => { listeners[ev] = cb; return { remove: async () => {} }; },
      startScan: async () => {}, stopScan: async () => {}, removeAllListeners: async () => {},
    } } };
    md.__setNfceFetch(async () => ({ status: 200, html: FIXTURE_DANFE, url: QR_PB }));
    md.openNfceImport();
    const scan = await md.nfceScanQr();
    check('câmera abre após permissão concedida', scan.ok && typeof listeners.barcodesScanned === 'function');
    await listeners.barcodesScanned({ barcodes: [{ rawValue: QR_PB, format: 'QR_CODE' }] });
    await tick();
    check('QR lido abre a conferência', !!md.nfceReview && md.nfceReview.key === KEY_PB);
    window.close();
  }
  {
    const { window, md } = freshDom();
    window.Capacitor = { Plugins: { BarcodeScanner: {
      checkPermissions: async () => ({ camera: 'denied' }),
      requestPermissions: async () => ({ camera: 'denied' }),
      addListener: async () => ({ remove: async () => {} }),
      startScan: async () => { throw new Error('não devia abrir'); },
    } } };
    md.openNfceImport();
    const scan = await md.nfceScanQr();
    check('permissão negada: explica e oferece digitar a chave',
      !scan.ok && scan.error === 'permission-denied' &&
      window.document.getElementById('nfceBody').innerHTML.includes('44 números'));
    window.close();
  }

  console.log('== v1.4.0: backup restaura/mescla as chaves ==');
  {
    const { window, md } = freshDom();
    const r = md.mergeBackupData(JSON.parse(JSON.stringify(backupWithKey)));
    check('restauração total traz a chave importada', r.ok && md.nfceAlreadyImported(KEY_PB));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.addListItem({ name: 'Leite', qty: 1, unit: 'un', listType: 'mercado' }); // aparelho com dados
    const r = md.mergeBackupData(JSON.parse(JSON.stringify(backupWithKey)));
    check('mesclar backup junta a chave sem duplicar', r.ok && md.db.importedNfceKeys.length === 1);
    const r2 = md.mergeBackupData(JSON.parse(JSON.stringify(backupWithKey)));
    check('mesclar de novo não duplica a chave', r2.ok && md.db.importedNfceKeys.length === 1);
    window.close();
  }

  console.log('== v1.4.0: interface, versão e plugin ==');
  {
    const { window, md } = freshDom();
    md.goPage('estoque');
    check('botão "Ler QR code da nota" na tela Estoque (v1.4.1: pós-compra)',
      window.document.getElementById('main').innerHTML.includes('Ler QR code da nota'));
    md.goPage('lista');
    check('sem botão de QR code na tela Lista (v1.4.1)',
      !window.document.getElementById('main').innerHTML.includes('Ler QR code da nota'));
    check('rodapé marca Versão 2.4.4 (v46)', HTML.includes('Versão 2.4.4 (v46)'));
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    check('package.json versão 2.4.4 + plugin ML Kit 9.x',
      pkg.version === '2.4.4' && /^\^9\./.test(pkg.dependencies['@capacitor-mlkit/barcode-scanning'] || ''));
    check('npm test inclui test-v140.js', (pkg.scripts.test || '').includes('node test/test-v140.js'));
    const manifest = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    check('manifesto com permissão CAMERA e meta-data do ML Kit',
      manifest.includes('android.permission.CAMERA') && manifest.includes('com.google.mlkit.vision.DEPENDENCIES'));
    const netcfg = fs.readFileSync(path.join(ROOT, 'android/app/src/main/res/xml/network_security_config.xml'), 'utf8');
    check('http liberado só para domínios da SEFAZ-PB',
      netcfg.includes('sefaz.pb.gov.br') && netcfg.includes('cleartextTrafficPermitted="false"'));
    const plugins = JSON.parse(fs.readFileSync(path.join(ROOT, 'android/app/src/main/assets/capacitor.plugins.json'), 'utf8'));
    check('plugins.json com o leitor de QR (6 plugins)',
      plugins.length === 6 && plugins.some((p) => p.pkg === '@capacitor-mlkit/barcode-scanning'));
    check('Client ID próprio continua único no app',
      (HTML.match(/[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com/g) || []).length === 1);
    window.close();
  }

  console.log('\n' + pass + ' checks passaram, ' + fail + ' falharam.');
  if (fail > 0) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
