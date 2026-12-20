/* Testes automatizados — Minha Despensa v2.4.5 (duplicação 5× dos
   itens e forma de pagamento errada na leitura da nota).
   Reteste real dele na v2.4.4 (nota de R$ 16,42, 3 itens, dinheiro):
   a conferência mostrou "Itens marcados (15) R$ 82,10", "Total:
   R$ 82,10" (exatamente 5× itens e 5× total — uma cópia do painel
   para cada uma das 5 abas percorridas) e pagamento "Pix 16,42".
   Causas no código: (1) cada aba extraía o texto inteiro da página
   e a trava anti-duplicação do plugin comparava o texto cru, que
   muda a cada leitura pelo contador da sessão — nunca casava;
   snapshots também não eram limpos ao reler e texto visível +
   completo eram concatenados na leitura manual. (2) Sem pagamento
   lido, a conferência caía no Pix padrão; e pagamento repetido
   pelas cópias gerava troco inventado que apagava o Dinheiro.
   Correções: origem no plugin (impressão sem contador, texto só do
   visível/recortado fora, snapshots limpos, junção sem duplicar,
   clique com mousedown/mouseup) + trava no leitor (deduplicar por
   número+descrição+quantidade+valor, soma × total da nota, forma
   não lida vira escolha dele com aviso, nunca Pix chutado).
   Fixtures com chave sintética válida; nenhuma chave real.
   NÃO é teste no aparelho real.
   Uso: node test/test-v245.js   (exit 0 = tudo passando) */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');
const JAVA = fs.readFileSync(path.join(ROOT, 'android', 'app', 'src', 'main',
  'java', 'com', 'marcioconcampos', 'minhadespensa2',
  'NfceWebViewPlugin.java'), 'utf8');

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
function makeKey(n) {
  const base = '25' + '2612' + '31027224000110' + '65' + '010' + String(n).padStart(9, '0') + '1' + '12345678';
  return base + dv(base);
}
const KEY1 = makeKey(254694);
const KEY2 = makeKey(254665);

/* Texto de UMA leitura da página inteira (todos os painéis), como a
   extração devolvia a cada aba. O contador da sessão muda a cada
   cópia — era o que derrotava a trava antiga. */
const PANEL_1642 = [
  'Consulta Completa da NFC-e NFC-e Emitente Destinatário Produtos e Serviços Totais Transporte Cobrança Informações Adicionais',
  'Modelo 65 Série 010 Número 254694 Data de emissão: 2026-12-19 17:39:29 Valor Total: 16,42 Situação Autorizada Forma de Pagamento: -',
  'Nome EDILICYA FERNANDES DE MELO SANTANA LTDA CNPJ 31.027.224/0001-10 Município SANTA RITA UF PB',
  'Num. 1 Descrição PAO FRANCES KG C/QUEIJO RALADO Qtd. 0,346 Unidade Tributável KG Valor (R$) 4,15',
  'Num. 2 Descrição PAO FRANCES KG C/QUEIJO RALADO Qtd. 0,494 Unidade Tributável KG Valor (R$) 5,92',
  'Num. 3 Descrição REFRI DORE ZERO 2LT COLA Qtd. 1,00 Unidade Tributável UN Valor (R$) 6,35',
  'Valor Total dos Produtos: 16,42 Valor Total da NFC-e: 16,42',
  'Formas de Pagamento Forma de Pagamento: 01-Dinheiro Valor do Pagamento: 20,00',
].join('\n');
const TABS = ['NFC-e', 'Emitente', 'Produtos e Serviços', 'Totais', 'Cobrança'];
const JOINED_5X = TABS.map((t, i) =>
  '--- ' + t + ' ---\n' + PANEL_1642 + '\nSessão expira em 29 min ' + (50 - i) + ' seg'
).join('\n\n');
const asHtml = (text) => '<html><body><pre>' + text + '</pre></body></html>';

async function main() {
  console.log('== v2.4.5: painel repetido 5× (uma cópia por aba) não multiplica itens ==');
  {
    const { window, md } = freshDom();
    const r = md.nfceParseHtml(asHtml(JOINED_5X), KEY1);
    check('nota reconhecida mesmo com 5 cópias do painel', r.ok, JSON.stringify(r).slice(0, 200));
    const n = r.note;
    check('3 itens (não 15), pão repetido legítimo preservado (itens 1 e 2)',
      n.items.length === 3 && n.items[0].num === 1 && n.items[1].num === 2
      && n.items[0].qty === 0.346 && n.items[1].qty === 0.494,
      JSON.stringify(n.items.map((i) => [i.num, i.qty, i.total])));
    check('soma 16,42 (não 82,10) e 12 cópias removidas',
      n.itemsSum === 16.42 && n.valueToPay === 16.42 && n.duplicatesRemoved === 12,
      'soma=' + n.itemsSum + ' removidas=' + n.duplicatesRemoved);
    check('sem divergência soma × total depois da deduplicação',
      n.totalMismatch === false && n.expectedItemsSum === 16.42);
    check('pagamento 01-Dinheiro 20,00 com troco 3,58 (não Pix, sem troco inventado)',
      n.payments.length === 1 && n.payments[0].method === 'dinheiro'
      && n.payments[0].amount === 16.42 && n.troco === 3.58,
      JSON.stringify(n.payments) + ' troco=' + n.troco);
    const review = md.nfceBuildReview(n, KEY1, '');
    const totals = md.nfceReviewTotals(review);
    check('conferência: 3 itens marcados, total 16,42, pagamento fecha',
      totals.count === 3 && totals.gross === 16.42 && totals.toPay === 16.42
      && totals.payDiff === 0 && review.payments[0].method === 'dinheiro');
    md.nfceReview = review;
    md.renderNfceReview();
    const body = window.document.getElementById('nfceBody').textContent;
    const foot = window.document.getElementById('nfceFooterTotal').textContent;
    check('tela da conferência mostra 16,42 e nunca 82,10',
      body.includes('Itens marcados (3)') && body.includes('Total da nota')
      && !body.includes('82,10') && foot.includes('16,42') && !foot.includes('82,10'),
      foot);
    const sel = window.document.querySelector('[data-nfce-pay-method="0"]');
    check('forma na tela é Dinheiro selecionado', !!sel && sel.value === 'dinheiro',
      sel && sel.value);
    window.close();
  }

  console.log('== v2.4.5: cópias ocultas/clones no DOM também não multiplicam ==');
  {
    const { window, md } = freshDom();
    const card = (num, name, qty, unit, valor) =>
      '<div><span>Num.</span><span>' + num + '</span> <span>Descrição</span><span>' + name + '</span> '
      + '<span>Qtd.</span><span>' + qty + '</span> <span>Unidade Tributável</span><span>' + unit + '</span> '
      + '<span>Valor (R$)</span><span>' + valor + '</span></div>';
    const panelHtml = '<section>'
      + card(1, 'PAO FRANCES KG C/QUEIJO RALADO', '0,346', 'KG', '4,15')
      + card(2, 'PAO FRANCES KG C/QUEIJO RALADO', '0,494', 'KG', '5,92')
      + card(3, 'REFRI DORE ZERO 2LT COLA', '1,00', 'UN', '6,35')
      + '<div>Valor Total dos Produtos: 16,42</div><div>Valor Total da NFC-e: 16,42</div>'
      + '<div>Data de emissão: 2026-12-19 17:39:29</div>'
      + '<div>Forma de Pagamento: 01-Dinheiro</div><div>Valor do Pagamento: 20,00</div>'
      + '</section>';
    const page = '<html><body>' + panelHtml
      + '<div style="display:none">' + panelHtml.repeat(4) + '</div>'
      + '</body></html>';
    const r = md.nfceParseHtml(page, KEY1);
    check('DOM com 5 cópias (4 ocultas): 3 itens, 16,42, Dinheiro',
      r.ok && r.note.items.length === 3 && r.note.itemsSum === 16.42
      && r.note.payments.length === 1 && r.note.payments[0].method === 'dinheiro'
      && r.note.payments[0].amount === 16.42,
      JSON.stringify(r.note && [r.note.items.length, r.note.itemsSum, r.note.payments]));
    window.close();
  }

  console.log('== v2.4.5: nota de R$ 28,72 (débito) sem duplicar, mesmo repetida 5× ==');
  {
    const { window, md } = freshDom();
    /* Linhas reais conhecidas somam 24,42; complemento fictício de
       4,30 fecha no total real 28,72 (foto parcial), como na v2.4.2. */
    const panel2872 = [
      'Modelo 65 Série 010 Número 254665 Data de emissão: 2026-12-19 15:38:25 Valor Total: 28,72 Forma de Pagamento: -',
      'Nome EDILICYA FERNANDES DE MELO SANTANA LTDA CNPJ 31.027.224/0001-10',
      'Num. 1 Descrição PIPPOS 30G CHURRASCO Qtd. 1,00 Unidade Tributável UN Valor (R$) 2,15',
      'Num. 2 Descrição PIPPOS 30G CHURRASCO Qtd. 1,00 Unidade Tributável UN Valor (R$) 2,15',
      'Num. 3 Descrição BISC TRELOSO 130G CLUBINHO CHO Qtd. 1,00 Unidade Tributável UN Valor (R$) 2,35',
      'Num. 4 Descrição CHOC SONHO DE VALSA 20G NV Qtd. 1,00 Unidade Tributável UN Valor (R$) 1,45',
      'Num. 5 Descrição CHOC SONHO DE VALSA 20G NV Qtd. 3,00 Unidade Tributável UN Valor (R$) 4,35',
      'Num. 6 Descrição TODDYNHO CHOCOLATE 200ML Qtd. 1,00 Unidade Tributável UN Valor (R$) 2,39',
      'Num. 7 Descrição COCA COLA PET 600ML Qtd. 1,00 Unidade Tributável UN Valor (R$) 4,79',
      'Num. 8 Descrição COCA COLA PET 600ML Qtd. 1,00 Unidade Tributável UN Valor (R$) 4,79',
      'Num. 9 Descrição ITEM COMPLEMENTAR FICTICIO (fixture) Qtd. 1,00 Unidade Tributável UN Valor (R$) 4,30',
      'Valor Total dos Produtos: 28,72 Valor Total da NFC-e: 28,72',
      'Formas de Pagamento Forma de Pagamento: 04-Cartão de Débito Valor do Pagamento: 28,72',
    ].join('\n');
    const joined = TABS.map((t, i) =>
      '--- ' + t + ' ---\n' + panel2872 + '\nSessão expira em 29 min ' + (40 - i) + ' seg'
    ).join('\n\n');
    const r = md.nfceParseHtml(asHtml(joined), KEY2);
    const n = r.note;
    check('9 itens (não 45), repetidos legítimos preservados (PIPPOS ×2, COCA ×2)',
      r.ok && n.items.length === 9
      && n.items.filter((i) => i.name.includes('PIPPOS')).length === 2
      && n.items.filter((i) => i.name.includes('COCA')).length === 2,
      JSON.stringify(n && n.items.length));
    check('total 28,72, soma fecha, débito código 04 uma vez só',
      n.itemsSum === 28.72 && n.valueToPay === 28.72 && n.totalMismatch === false
      && n.payments.length === 1 && n.payments[0].method === 'cartao'
      && n.payments[0].label === 'Cartão de débito' && n.payments[0].amount === 28.72,
      JSON.stringify(n.payments));
    const review = md.nfceBuildReview(n, KEY2, '');
    const conf = md.confirmNfceImport(review);
    check('confirma a nota de 28,72', conf.ok && conf.purchase.totalPaid === 28.72,
      conf.error || '');
    check('reler já guardada avisa duplicidade, sem duplicar',
      md.nfceAlreadyImported(KEY2) && !md.confirmNfceImport(review).ok);
    window.close();
  }

  console.log('== v2.4.5: mapeamento inteiro dos códigos de pagamento ==');
  {
    const { window, md } = freshDom();
    const expected = {
      '01': ['dinheiro', 'Dinheiro'], '02': [null, 'Cheque'],
      '03': ['cartao', 'Cartão de crédito'], '04': ['cartao', 'Cartão de débito'],
      '05': [null, 'Crediário'], '10': ['vale-alimentacao', 'Vale alimentação'],
      '11': ['vale-refeicao', 'Vale refeição'], '12': [null, 'Vale presente'],
      '13': [null, 'Vale combustível'], '15': [null, 'Boleto'],
      '16': [null, 'Depósito bancário'], '17': ['pix', 'Pix'],
      '18': [null, 'Transferência bancária / carteira digital'],
      '19': [null, 'Programa de fidelidade / cashback'], '20': ['pix', 'Pix'],
      '21': [null, 'Crédito em loja'], '22': [null, 'Débito em loja'],
      '99': [null, 'Outros'],
    };
    let allOk = true; const bad = [];
    for (const [code, [method, label]] of Object.entries(expected)) {
      const p = md.nfceParsePaymentsTabs(
        'Forma de Pagamento: ' + code + '-' + label + ' Valor do Pagamento: 10,00');
      if (!(p.length === 1 && p[0].method === method && p[0].label === label
        && p[0].amount === 10 && p[0].code === code)) { allOk = false; bad.push(code); }
    }
    check('01 dinheiro, 02 cheque, 03 crédito, 04 débito, 05 crediário, 10/11 vales, '
      + '12 presente, 13 combustível, 15 boleto, 16 depósito, 17/20 Pix, 18 transferência, '
      + '19 fidelidade, 21 crédito em loja, 22 débito em loja, 99 outros',
      allOk, 'falhou: ' + bad.join(','));
    const sem = md.nfceParsePaymentsTabs(
      'Forma de Pagamento: 90-Sem Pagamento Valor do Pagamento: 0,00');
    check('90 sem pagamento não vira pagamento', sem.length === 0);
    window.close();
  }

  console.log('== v2.4.5: leitura da Cobrança tolerante (campo no meio, ordem, sem hífen) ==');
  {
    const { window, md } = freshDom();
    const comCampo = md.nfceParsePaymentsTabs(
      'Forma de Pagamento: 01-Dinheiro Data do Pagamento: 19/12/2026 '
      + 'CNPJ da Credenciadora: 00.000.000/0001-00 Valor do Pagamento: 20,00');
    check('campo entre forma e valor não quebra o pareamento',
      comCampo.length === 1 && comCampo[0].method === 'dinheiro' && comCampo[0].amount === 20,
      JSON.stringify(comCampo));
    const invertido = md.nfceParsePaymentsTabs(
      'Valor do Pagamento: 20,00 Forma de Pagamento: 01-Dinheiro Troco: 3,58');
    check('valor antes da forma também pareia',
      invertido.length === 1 && invertido[0].method === 'dinheiro' && invertido[0].amount === 20,
      JSON.stringify(invertido));
    const semHifen = md.nfceParsePaymentsTabs(
      'Forma de Pagamento: 01 Dinheiro Valor do Pagamento: 20,00');
    check('código sem hífen ("01 Dinheiro") é lido',
      semHifen.length === 1 && semHifen[0].method === 'dinheiro',
      JSON.stringify(semHifen));
    const dividido = md.nfceParsePaymentsTabs(
      'Forma de Pagamento: 01-Dinheiro Valor do Pagamento: 10,00 '
      + 'Forma de Pagamento: 17-Pix Valor do Pagamento: 6,42');
    check('pagamento dividido pareia cada forma com o seu valor',
      dividido.length === 2 && dividido[0].method === 'dinheiro' && dividido[0].amount === 10
      && dividido[1].method === 'pix' && dividido[1].amount === 6.42,
      JSON.stringify(dividido));
    /* Reserva antiga: primeira ocorrência é a da aba NFC-e, com
       "Data de emissão" no caminho — não pode fechar a seção antes
       da Cobrança (era um caminho para o pagamento sumir). */
    const reserva = md.nfceParsePayments(
      'Forma de Pagamento: - Data de emissão: 2026-12-19 17:39:29 '
      + 'Valor Total: 16,42 ' + 'x'.repeat(300)
      + ' Forma de Pagamento: 01-Dinheiro Valor do Pagamento: 20,00 Troco: 3,58');
    check('reserva lê Dinheiro mesmo com "Forma de Pagamento: -" e emissão antes',
      reserva.some((p) => p.method === 'dinheiro' && p.amount === 20),
      JSON.stringify(reserva));
    window.close();
  }

  console.log('== v2.4.5: forma não lida nunca vira Pix chutado ==');
  {
    const { window, md } = freshDom();
    const semCobranca = PANEL_1642.replace(
      'Formas de Pagamento Forma de Pagamento: 01-Dinheiro Valor do Pagamento: 20,00', '');
    const r = md.nfceParseHtml(asHtml(semCobranca), KEY1);
    check('nota sem Cobrança: itens e total lidos, pagamento vazio',
      r.ok && r.note.items.length === 3 && r.note.payments.length === 0,
      JSON.stringify(r.note && r.note.payments));
    const review = md.nfceBuildReview(r.note, KEY1, '');
    check('conferência vem sem forma escolhida (não Pix), valor = total da nota',
      review.payments.length === 1 && review.payments[0].method === ''
      && review.payments[0].unknown === true && review.payments[0].amount === 16.42,
      JSON.stringify(review.payments));
    check('opções mostram "Escolha a forma de pagamento" selecionada',
      md.paymentOptions('').includes('<option value="" selected>Escolha a forma de pagamento</option>')
      && !md.paymentOptions('dinheiro').includes('Escolha a forma'));
    md.nfceReview = review;
    md.renderNfceReview();
    const body = window.document.getElementById('nfceBody').textContent;
    check('aviso claro na conferência pedindo a escolha',
      body.includes('Não consegui ler a forma de pagamento na nota'));
    const blocked = md.confirmNfceImport(review);
    check('confirmar sem escolher a forma é recusado com aviso',
      !blocked.ok && /Escolha a forma de pagamento/.test(blocked.error || ''),
      blocked.error || '');
    review.payments[0].method = 'dinheiro';
    const conf = md.confirmNfceImport(review);
    check('escolhendo Dinheiro, confirma normalmente',
      conf.ok && conf.purchase.totalPaid === 16.42, conf.error || '');
    window.close();
  }
  {
    const { window, md } = freshDom();
    const cheque = PANEL_1642.replace('01-Dinheiro Valor do Pagamento: 20,00',
      '02-Cheque Valor do Pagamento: 16,42');
    const r = md.nfceParseHtml(asHtml(cheque), KEY1);
    const review = md.nfceBuildReview(r.note, KEY1, '');
    check('cheque (02) vem com rótulo e sem forma lançável, nunca Pix',
      review.payments.length === 1 && review.payments[0].method === ''
      && review.payments[0].label === 'Cheque' && review.payments[0].code === '02',
      JSON.stringify(review.payments));
    md.nfceReview = review;
    md.renderNfceReview();
    check('aviso mostra o que veio na nota ("Cheque", código 02)',
      window.document.getElementById('nfceBody').textContent
        .includes('Na nota veio "Cheque" (código 02)'));
    window.close();
  }

  console.log('== v2.4.5: validação cruzada avisa quando a soma não bate com o total ==');
  {
    const { window, md } = freshDom();
    const divergente = PANEL_1642
      .replace('Valor Total dos Produtos: 16,42 Valor Total da NFC-e: 16,42',
        'Valor Total dos Produtos: 20,00 Valor Total da NFC-e: 20,00')
      .replace('Valor Total: 16,42', 'Valor Total: 20,00');
    const r = md.nfceParseHtml(asHtml(divergente), KEY1);
    check('soma 16,42 × total 20,00 marca divergência',
      r.ok && r.note.itemsSum === 16.42 && r.note.valueToPay === 20
      && r.note.totalMismatch === true && r.note.expectedItemsSum === 20,
      JSON.stringify(r.note && [r.note.itemsSum, r.note.valueToPay, r.note.totalMismatch]));
    const review = md.nfceBuildReview(r.note, KEY1, '');
    md.nfceReview = review;
    md.renderNfceReview();
    const body = window.document.getElementById('nfceBody').textContent;
    const foot = window.document.getElementById('nfceFooterTotal').textContent;
    check('conferência avisa a divergência e o rodapé mostra o total da nota',
      body.includes('não bate com o total da nota') && body.includes('R$ 20,00')
      && foot === 'Total da nota: R$ 20,00', foot);
    window.close();
  }

  console.log('== v2.4.5: item sem número só deduplica se a soma for múltiplo do total ==');
  {
    const { window, md } = freshDom();
    const linha = 'ARROZ TP1 5KG (Código: 123) Qtde: 1 UN: UN Vl Unit: 10,00 | Vl Total: 10,00';
    const repetido = [linha, linha, linha, linha, linha,
      'Valor Total dos Produtos: 10,00 Valor Total da NFC-e: 10,00',
      'Data de emissão: 2026-12-19 10:00:00',
      'Forma de Pagamento: 17-Pix Valor do Pagamento: 10,00'].join('\n');
    const r = md.nfceParseHtml(asHtml(repetido), KEY1);
    check('5 cópias sem número, soma 5× o total: fica 1 item de 10,00',
      r.ok && r.note.items.length === 1 && r.note.itemsSum === 10,
      JSON.stringify(r.note && [r.note.items.length, r.note.itemsSum]));
    const legitimo = [linha, linha,
      'Valor Total dos Produtos: 20,00 Valor Total da NFC-e: 20,00',
      'Data de emissão: 2026-12-19 10:00:00',
      'Forma de Pagamento: 17-Pix Valor do Pagamento: 20,00'].join('\n');
    const r2 = md.nfceParseHtml(asHtml(legitimo), KEY1);
    check('duas linhas idênticas legítimas somando o total: as duas ficam',
      r2.ok && r2.note.items.length === 2 && r2.note.itemsSum === 20,
      JSON.stringify(r2.note && [r2.note.items.length, r2.note.itemsSum]));
    window.close();
  }

  console.log('== v2.4.5: origem no plugin (snapshot, visível, junção, clique) ==');
  {
    check('addSnapshot compara pela impressão sem contador da sessão',
      /snapshotFingerprint\(text\)\.trim\(\)/.test(JAVA)
      && /accumulated\.toString\(\)\.contains\(fingerprintNew\)/.test(JAVA));
    check('startReading limpa snapshots da tentativa anterior',
      /private void startReading[\s\S]{0,600}s\.snapshots\.clear\(\)/.test(JAVA));
    check('leitura manual/espera junta texto+completo sem duplicar painel',
      (JAVA.match(/joinWithoutDuplicate\(text, alt\)/g) || []).length >= 2
      && JAVA.includes('private static String joinWithoutDuplicate'));
    check('extração pula painel escondido/recortado e documento repetido',
      JAVA.includes('function clippedOut') && JAVA.includes('seenText')
      && JAVA.includes('out[oi].doc === doc'));
    check('clique de aba com mousedown/mouseup antes do click',
      JAVA.includes("'mousedown'") && JAVA.includes("'mouseup'"));
  }

  console.log('== v2.4.5: script real extrai só o painel visível (ocultos fora) ==');
  {
    const start = JAVA.indexOf('AUTOMATION_SCRIPT = """');
    const bodyStart = JAVA.indexOf('\n', start) + 1;
    const end = JAVA.indexOf('""";', bodyStart);
    const raw = JAVA.slice(bodyStart, end);
    const lines = raw.split('\n');
    const cut = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    const SCRIPT = lines.map((l) => l.slice(cut)).join('\n').replace(/\\\\/g, '\\');
    const dom = new JSDOM(`<!DOCTYPE html><html><body>
      <nav><a href="#" onclick="aba('produtos');return false">Produtos e Serviços</a>
      <a href="#" onclick="aba('cobranca');return false">Cobrança</a></nav>
      <section id="produtos">
        <div>Num. 1 Descrição PAO FRANCES Qtd. 0,346 Unidade Tributável KG Valor (R$) 4,15</div>
        <div>Num. 2 Descrição REFRI Qtd. 1,00 Unidade Tributável UN Valor (R$) 6,35</div>
      </section>
      <section id="cobranca" style="display:none">
        <div>Forma de Pagamento: 01-Dinheiro Valor do Pagamento: 20,00</div>
      </section>
      <div style="display:none"><section>
        <div>Num. 1 Descrição PAO FRANCES Qtd. 0,346 Unidade Tributável KG Valor (R$) 4,15</div>
      </section></div>
      <script>
      function aba(qual) {
        document.getElementById('produtos').style.display = qual === 'produtos' ? '' : 'none';
        document.getElementById('cobranca').style.display = qual === 'cobranca' ? '' : 'none';
      }
      </script></body></html>`, {
      url: 'https://www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp',
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      virtualConsole: new VirtualConsole(),
    });
    const { window } = dom;
    Object.defineProperty(window.HTMLElement.prototype, 'innerText', {
      get() { return this.textContent; },
      set(v) { this.textContent = v; },
      configurable: true,
    });
    window.HTMLElement.prototype.getBoundingClientRect = function () {
      return { width: 140, height: 32, top: 0, left: 0, right: 140, bottom: 32 };
    };
    const run = (cmd, arg) => JSON.parse(window.eval(
      SCRIPT.replace('__CMD__', JSON.stringify(cmd)).replace('__ARG__', JSON.stringify(arg || ''))));
    const ex1 = run('extract', '');
    const paoCount = (ex1.text.match(/PAO FRANCES/g) || []).length;
    check('painel visível uma vez só; clone oculto e Cobrança oculta fora do texto',
      paoCount === 1 && !ex1.text.includes('01-Dinheiro'), ex1.text.slice(0, 200));
    const click = run('clickText', 'Cobrança');
    const ex2 = run('extract', '');
    check('clicar na aba troca o painel e a Cobrança aparece uma vez',
      click.clicked === true && (ex2.text.match(/01-Dinheiro/g) || []).length === 1
      && !ex2.text.includes('PAO FRANCES'), ex2.text.slice(0, 200));
    window.close();
  }

  console.log('== Versão 2.4.6 / v48 consistente ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    const workflow = fs.readFileSync(
      path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    check('package.json 2.4.6 e npm test inclui esta suíte',
      pkg.version === '2.4.6' && pkg.scripts.test.includes('test-v245.js'));
    check('build.gradle versionCode 48 / versionName 2.4.6',
      /versionCode 48\b/.test(gradle) && /versionName "2\.4\.6"/.test(gradle));
    check('rodapé, APP_VERSION e NFCE_UA 2.4.6 (v48)',
      HTML.includes('Versão 2.4.6 (v48)') && HTML.includes("APP_VERSION='2.4.6'")
      && HTML.includes('MinhaDespensa/2.4.6'));
    check('artefato do workflow minha-despensa-nova-v2.4.6',
      workflow.includes('name: minha-despensa-nova-v2.4.6'));
  }

  console.log('\nV2.4.6: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
