/* Testes automatizados — Minha Despensa v2.4.2 (fluxo real da
   consulta NFC-e PB: formulário ATF + "Exibir em abas" + leitor da
   página em abas).
   Página real observada em navegador em 19/12/2026 (nota de
   R$ 16,42, sem captcha): /nfce/consulta redireciona para o
   formulário ATF (sessão de visitante, URL sem a chave); enviar a
   chave devolve "Exibir em abas"/"Nova Consulta" com a área vazia;
   as abas trazem itens em cartões de rótulos repetidos, totais sem
   R$, data ISO e pagamento na aba Cobrança por código fiscal.
   Fixtures reconstruídas fiéis a essa estrutura, com chave
   sintética válida e itens/valores reais informados; nenhum dado
   real de chave é publicado aqui.
   Uso: node test/test-v242.js   (exit 0 = tudo passando) */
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
function makeKey(n) {
  const base = '25' + '2612' + '31027224000110' + '65' + '010' + String(n).padStart(9, '0') + '1' + '12345678';
  return base + dv(base);
}
const KEY1 = makeKey(254694);
const KEY2 = makeKey(254665);
const QR1 = 'http://www.sefaz.pb.gov.br/nfce?p=' + KEY1 + '|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF01';
const fmtKey = (k) => k.replace(/(\d{4})(?=\d)/g, '$1 ');

/* Cartão de item da aba Produtos e Serviços: rótulos repetidos,
   rótulo e valor em elementos separados, sem preço unitário. */
function itemCard(n, name, qty, unit, valor) {
  return `<div class="item">
    <div><span>Num.</span><span>${n}</span></div>
    <div><span>Descrição</span><span>${name}</span></div>
    <div><span>Qtd.</span><span>${qty}</span></div>
    <div><span>Unidade Tributável</span><span>${unit}</span></div>
    <div><span>Valor (R$)</span><span>${valor}</span></div>
    <span class="seta">›</span>
  </div>`;
}
function tabsPage(key, numero, emissao, total, itemsHtml, payCode, payLabel, payValor, extraTotais) {
  return `<!DOCTYPE html><html><head><meta charset="ISO-8859-1"><title>Consulta NFC-e</title></head><body>
  <h1>Consulta Completa da NFC-e</h1>
  <div>Chave de Acesso: ${fmtKey(key)}</div>
  <div>Número: ${numero}</div>
  <div>Versão XML: 4.00</div>
  <nav><span>NFC-e</span><span>Emitente</span><span>Destinatário</span><span>Produtos e Serviços</span><span>Totais</span><span>Transporte</span><span>Cobrança</span><span>Informações Adicionais</span></nav>
  <section><h2>NFC-e</h2>
    <div><span>Modelo</span><span>65</span></div>
    <div><span>Série</span><span>010</span></div>
    <div><span>Número</span><span>${numero}</span></div>
    <div><span>Data de emissão:</span><span>${emissao}</span></div>
    <div><span>Valor Total:</span><span>${total}</span></div>
    <div><span>Situação</span><span>Autorizada</span></div>
    <div><span>Forma de Pagamento</span><span>-</span></div>
  </section>
  <section><h2>Emitente</h2>
    <div><span>Nome</span><span>EDILICYA FERNANDES DE MELO SANTANA LTDA</span></div>
    <div><span>CNPJ</span><span>31.027.224/0001-10</span></div>
    <div><span>Inscrição Estadual</span><span>16.000.000-0</span></div>
    <div><span>Endereço</span><span>RUA EXEMPLO, 100</span></div>
    <div><span>Município</span><span>SANTA RITA</span></div>
    <div><span>UF</span><span>PB</span></div>
  </section>
  <section><h2>Destinatário</h2>
    <div><span>Nome</span><span>CONSUMIDOR NÃO IDENTIFICADO</span></div>
  </section>
  <section><h2>Produtos e Serviços</h2>${itemsHtml}</section>
  <section><h2>Totais</h2>
    <div><span>Valor Total dos Produtos:</span><span>${total}</span></div>
    ${extraTotais || ''}
    <div><span>Valor Total da NFC-e:</span><span>${total}</span></div>
  </section>
  <section><h2>Cobrança</h2><h3>Formas de Pagamento</h3>
    <div><span>Forma de Pagamento:</span><span>${payCode}-${payLabel}</span></div>
    <div><span>Valor do Pagamento:</span><span>${payValor}</span></div>
  </section>
  </body></html>`;
}
/* Nota 1 real em abas: R$ 16,42, dinheiro 20,00 (troco não aparece
   na página: inferido 3,58), pão repetido em kg fracionado. */
const NOTA1_ABAS = tabsPage(KEY1, '254694', '2026-12-19 17:39:29', '16,42',
  itemCard(1, 'PAO FRANCES KG C/QUEIJO RALADO', '0,346', 'KG', '4,15')
  + itemCard(2, 'PAO FRANCES KG C/QUEIJO RALADO', '0,494', 'KG', '5,92')
  + itemCard(3, 'REFRI DORE ZERO 2LT COLA', '1,00', 'UN', '6,35'),
  '01', 'Dinheiro', '20,00');
/* Nota 2: linhas reais conhecidas somam 24,42; o total real é
   28,72 e a foto era parcial — o último item é um complemento
   CLARAMENTE FICTÍCIO de 4,30 só para a fixture fechar no total. */
const NOTA2_ABAS = tabsPage(KEY2, '254665', '2026-12-19 15:38:25', '28,72',
  itemCard(1, 'PIPPOS 30G CHURRASCO', '1,00', 'UN', '2,15')
  + itemCard(2, 'PIPPOS 30G CHURRASCO', '1,00', 'UN', '2,15')
  + itemCard(3, 'BISC TRELOSO 130G CLUBINHO CHO', '1,00', 'UN', '2,35')
  + itemCard(4, 'CHOC SONHO DE VALSA 20G NV', '1,00', 'UN', '1,45')
  + itemCard(5, 'CHOC SONHO DE VALSA 20G NV', '3,00', 'UN', '4,35')
  + itemCard(6, 'TODDYNHO CHOCOLATE 200ML', '1,00', 'UN', '2,39')
  + itemCard(7, 'COCA COLA PET 600ML', '1,00', 'UN', '4,79')
  + itemCard(8, 'COCA COLA PET 600ML', '1,00', 'UN', '4,79')
  + itemCard(9, 'ITEM COMPLEMENTAR FICTICIO (fixture)', '1,00', 'UN', '4,30'),
  '04', 'Cartão de Débito', '28,72');

/* Formulário ATF (sessão de visitante): ação relativa, campos
   escondidos, campo da chave, botão Consultar e reCAPTCHA oculto
   que não bloqueia. Formulário de busca do portal como distração. */
const FORM_PAGE = `<!DOCTYPE html><html><body>
  <div>Função FIS_1410</div><div>Login: visitante</div><div>Expiração da sessão: 18:10</div>
  <form action="/busca" method="get"><input type="text" name="q" placeholder="Buscar no portal"><input type="submit" value="Buscar"></form>
  <form name="frmConsulta" action="SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410" method="post">
    <input type="hidden" name="cdFuncao" value="FIS_1410">
    <input type="hidden" name="tokenSessao" value="abc123">
    <label for="chNFe">Chave de Acesso</label>
    <input type="text" id="chNFe" name="chNFe" maxlength="44" value="">
    <div style="display:none"><span>reCAPTCHA excedendo a cota gratuita</span>
      <textarea name="g-recaptcha-response" style="display:none"></textarea></div>
    <input type="submit" name="btnConsultar" value="Consultar">
  </form>
</body></html>`;
/* Depois de enviar a chave: botões e área vazia; "Nova Consulta"
   traz outro formulário de chave na mesma página. */
const RESULT_PAGE = `<!DOCTYPE html><html><body>
  <div>Função FIS_1417</div><div>Login: visitante</div>
  <form action="SEGf_AcessarFuncao.jsp" method="post">
    <input type="hidden" name="cdFuncao" value="FIS_1417">
    <input type="hidden" name="chNFe" value="${KEY1}">
    <input type="hidden" name="modo" value="abas">
    <button type="submit" name="btnAbas" value="1">Exibir em abas</button>
  </form>
  <form action="SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410" method="post">
    <input type="hidden" name="cdFuncao" value="FIS_1410">
    <label>Chave de Acesso <input type="text" name="chNFe" maxlength="44" value=""></label>
    <input type="submit" name="btnConsultar" value="Nova Consulta">
  </form>
  <div class="area-nota"></div>
</body></html>`;
const ATF = 'https://www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp';

async function main() {
  console.log('== v2.4.2: nota 1 completa em abas (parser) ==');
  {
    const { window, md } = freshDom();
    const r = md.nfceParseHtml(NOTA1_ABAS, KEY1);
    check('nota 1 em abas reconhecida', r.ok, JSON.stringify(r).slice(0, 200));
    const n = r.note;
    check('3 itens, pão repetido preservado', n.items.length === 3
      && n.items[0].name.includes('PAO FRANCES') && n.items[1].name.includes('PAO FRANCES'));
    check('kg fracionado 0,346/0,494 e unidade kg',
      n.items[0].qty === 0.346 && n.items[1].qty === 0.494 && n.items[0].unit === 'kg');
    check('preço unitário calculado (11,99/kg) reproduz o total',
      n.items[0].unitPrice === 11.99 && n.items[0].price === 11.99
      && n.items[0].total === 4.15 && n.items[1].total === 5.92 && n.items[2].total === 6.35,
      JSON.stringify(n.items[0]));
    check('totais sem R$: produtos/NFC-e/a pagar 16,42',
      n.totalValue === 16.42 && n.valueToPay === 16.42 && n.itemsSum === 16.42);
    check('data ISO com hora', n.date === '2026-12-19' && n.time === '17:39:29', n.date + ' ' + n.time);
    check('emitente pelo rótulo (não o título da aba) e CNPJ',
      /EDILICYA/.test(n.market) && n.cnpj === '31.027.224/0001-10', n.market);
    check('Cobrança 01-Dinheiro 20,00 vira pagamento 16,42 com troco inferido 3,58',
      n.troco === 3.58 && n.payments.length === 1 && n.payments[0].method === 'dinheiro'
      && n.payments[0].amount === 16.42, JSON.stringify(n.payments) + ' troco=' + n.troco);
    const review = md.nfceBuildReview(n, KEY1, QR1);
    const totals = md.nfceReviewTotals(review);
    check('conferência fecha (payDiff 0)', totals.payDiff === 0 && totals.toPay === 16.42);
    const conf = md.confirmNfceImport(review);
    check('confirma: compra fechada e estoque alimentado', conf.ok
      && conf.purchase.totalPaid === 16.42 && md.db.stockLots.length === 3, conf.error || '');
    check('reler a mesma nota avisa duplicidade',
      md.nfceAlreadyImported(KEY1) && !md.confirmNfceImport(review).ok);
    window.close();
  }

  console.log('== v2.4.2: nota 2 em abas (débito código 04, complemento fictício) ==');
  {
    const { window, md } = freshDom();
    const r = md.nfceParseHtml(NOTA2_ABAS, KEY2);
    check('nota 2 em abas reconhecida', r.ok, JSON.stringify(r).slice(0, 200));
    const n = r.note;
    check('9 linhas (8 reais + complemento fictício), repetidos preservados',
      n.items.length === 9
      && n.items.filter((i) => i.name.includes('PIPPOS')).length === 2
      && n.items.filter((i) => i.name.includes('COCA')).length === 2
      && n.items[8].name.includes('FICTICIO') && n.items[8].total === 4.30);
    check('chocolate 3 un = 4,35, preço unitário 1,45',
      n.items[4].qty === 3 && n.items[4].total === 4.35 && n.items[4].unitPrice === 1.45);
    check('total 28,72, soma fecha, sem troco', n.valueToPay === 28.72
      && n.itemsSum === 28.72 && n.troco === 0);
    check('pagamento 04 = cartão de débito 28,72', n.payments.length === 1
      && n.payments[0].method === 'cartao' && n.payments[0].label === 'Cartão de débito'
      && n.payments[0].amount === 28.72, JSON.stringify(n.payments));
    check('data ISO 2026-12-19 15:38:25', n.date === '2026-12-19' && n.time === '15:38:25');
    const review = md.nfceBuildReview(n, KEY2, QR1);
    check('conferência fecha (payDiff 0)', md.nfceReviewTotals(review).payDiff === 0);
    const conf = md.confirmNfceImport(review);
    check('confirma a nota 2', conf.ok && conf.purchase.totalPaid === 28.72, conf.error || '');
    window.close();
  }

  console.log('== v2.4.2: variantes do parser em abas ==');
  {
    const { window, md } = freshDom();
    /* Rótulo e valor na mesma linha, com dois-pontos. */
    const sameLine = `<html><body><div>Consulta Completa da NFC-e</div>
      <div>Num.: 1 Descrição: ARROZ TP1 5KG Qtd.: 2,00 Unidade Tributável: UN Valor (R$): 39,80</div>
      <div>Valor Total dos Produtos: 39,80</div><div>Valor Total da NFC-e: 39,80</div>
      <div>Data de emissão: 2026-12-19 10:00:00</div>
      <div>Forma de Pagamento: 17-Pagamento Instantâneo (PIX) Valor do Pagamento: 39,80</div>
      </body></html>`;
    const r = md.nfceParseHtml(sameLine, KEY1);
    check('rótulo/valor na mesma linha + Pix código 17', r.ok && r.note.items.length === 1
      && r.note.items[0].qty === 2 && r.note.items[0].unitPrice === 19.90
      && r.note.payments[0].method === 'pix', JSON.stringify(r).slice(0, 200));
    const codes = md.nfceParsePaymentsTabs(
      'Forma de Pagamento: 10-Vale Alimentação Valor do Pagamento: 50,00 '
      + 'Forma de Pagamento: 11-Vale Refeição Valor do Pagamento: 30,00 '
      + 'Forma de Pagamento: 02-Cheque Valor do Pagamento: 20,00 '
      + 'Forma de Pagamento: 20-Pix Valor do Pagamento: 10,00 '
      + 'Forma de Pagamento: 15-Boleto Valor do Pagamento: 5,00');
    check('códigos 10/11/20 mapeados; cheque/boleto com method null e rótulo claro',
      codes.length === 5 && codes[0].method === 'vale-alimentacao'
      && codes[1].method === 'vale-refeicao' && codes[2].method === null
      && codes[2].label === 'Cheque' && codes[3].method === 'pix'
      && codes[4].method === null && codes[4].label === 'Boleto', JSON.stringify(codes));
    /* Desconto na aba Totais: produtos 20,00, desconto 2,00, NFC-e 18,00. */
    const desc = tabsPage(KEY1, '1', '2026-12-19 10:00:00', '20,00',
      itemCard(1, 'ARROZ TP1 5KG', '1,00', 'UN', '20,00'), '01', 'Dinheiro', '18,00',
      '<div><span>Valor do Desconto:</span><span>2,00</span></div>')
      .replace('<span>Valor Total da NFC-e:</span><span>20,00</span>',
        '<span>Valor Total da NFC-e:</span><span>18,00</span>');
    const rd = md.nfceParseHtml(desc, KEY1);
    check('desconto em abas: a pagar 18,00 e desconto 2,00',
      rd.ok && rd.note.valueToPay === 18 && rd.note.discount === 2, JSON.stringify(rd.note || rd).slice(0, 200));
    const canc = md.nfceParseHtml(NOTA1_ABAS.replace('<span>Autorizada</span>', '<span>Cancelada</span>'), KEY1);
    check('nota cancelada em abas continua recusada', !canc.ok && canc.error === 'cancelled');
    const formOnly = md.nfceParseHtml(FORM_PAGE, KEY1);
    check('página de formulário sem itens não vira nota', !formOnly.ok);
    window.close();
  }

  console.log('== v2.4.2: fluxo HTTP completo (302 -> formulário -> Exibir em abas) ==');
  {
    const { window, md } = freshDom();
    const calls = [];
    md.__setNfceFetch(async (url, opts) => {
      calls.push({ url, opts: opts || {} });
      const method = (opts && opts.method) || 'GET';
      if (method === 'GET' && url.includes('www.sefaz.pb.gov.br/nfce/')) {
        return { status: 302, html: '', url, headers: {
          Location: ATF + '?cdFuncao=FIS_1410&chNFe=',
          'Set-Cookie': 'portal=abc; Domain=.sefaz.pb.gov.br; Path=/' } };
      }
      if (method === 'GET' && url.includes('www4.sefaz.pb.gov.br')) {
        return { status: 200, html: FORM_PAGE, url,
          headers: { 'Set-Cookie': 'JSESSIONID=xyz; Path=/atf' } };
      }
      if (method === 'POST' && (opts.body || '').includes('btnConsultar')) {
        return { status: 200, html: RESULT_PAGE, url, headers: {} };
      }
      if (method === 'POST' && (opts.body || '').includes('modo=abas')) {
        return { status: 200, html: NOTA1_ABAS, url, headers: {} };
      }
      return { status: 404, html: 'nf', url, headers: {} };
    });
    md.openNfceImport();
    const proc = await md.nfceProcessText(QR1);
    check('fluxo completo abre a conferência com 3 itens',
      proc.ok && !!md.nfceReview && md.nfceReview.items.length === 3,
      JSON.stringify(proc).slice(0, 200));
    check('4 requisições, todas .gov.br', calls.length === 4
      && calls.every((c) => /\.gov\.br\//.test(c.url)), calls.map((c) => c.opts.method + ' ' + c.url).join(' | '));
    const post = calls[2];
    check('POST do formulário: ação relativa resolvida no ATF',
      post.opts.method === 'POST' && post.url === ATF + '?cdFuncao=FIS_1410', post.url);
    check('POST urlencoded com hidden preservado, chave preenchida e botão',
      post.opts.contentType === 'application/x-www-form-urlencoded'
      && post.opts.body.includes('cdFuncao=FIS_1410')
      && post.opts.body.includes('tokenSessao=abc123')
      && post.opts.body.includes('chNFe=' + KEY1)
      && post.opts.body.includes('btnConsultar=Consultar'), post.opts.body);
    check('cookies do portal e da sessão reenviados no POST, com referer',
      /portal=abc/.test(post.opts.cookie || '') && /JSESSIONID=xyz/.test(post.opts.cookie || '')
      && post.opts.referer === ATF + '?cdFuncao=FIS_1410&chNFe=',
      JSON.stringify(post.opts.cookie) + ' ref=' + post.opts.referer);
    const abas = calls[3];
    check('"Exibir em abas" acionado pelo formulário dele (não o Nova Consulta)',
      (abas.opts.body || '').includes('modo=abas') && (abas.opts.body || '').includes('btnAbas=1')
      && !(abas.opts.body || '').includes('btnConsultar'), abas.opts.body);
    check('conferência do fluxo fecha (payDiff 0)',
      md.nfceReviewTotals(md.nfceReview).payDiff === 0);
    window.close();
  }

  console.log('== v2.4.2: variantes do acionamento de abas ==');
  async function flowWithResult(resultHtml, abasHandler) {
    const { window, md } = freshDom();
    const calls = [];
    md.__setNfceFetch(async (url, opts) => {
      calls.push({ url, opts: opts || {} });
      const method = (opts && opts.method) || 'GET';
      if (method === 'GET' && url.includes('www.sefaz.pb.gov.br')) {
        return { status: 302, html: '', url, headers: { Location: ATF + '?cdFuncao=FIS_1410&chNFe=' } };
      }
      if (method === 'GET' && url === ATF + '?cdFuncao=FIS_1410&chNFe=') {
        return { status: 200, html: FORM_PAGE, url, headers: {} };
      }
      if (method === 'POST' && (opts.body || '').includes('btnConsultar')) {
        return { status: 200, html: resultHtml, url, headers: {} };
      }
      return abasHandler(url, opts || {});
    });
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    window.close();
    return { r, calls };
  }
  {
    const link = `<html><body><a href="/atf/seg/SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410&amp;modo=abas">Exibir em abas</a>
      <button>Nova Consulta</button></body></html>`;
    const { r, calls } = await flowWithResult(link, async (url) => (
      url.includes('modo=abas')
        ? { status: 200, html: NOTA1_ABAS, url, headers: {} }
        : { status: 404, html: 'nf', url, headers: {} }));
    check('"Exibir em abas" como link é seguido (GET .gov.br)',
      r.ok && calls.length === 4 && calls[3].opts.method === 'GET'
      && calls[3].url.includes('modo=abas'), JSON.stringify(calls.map((c) => c.url)));
  }
  {
    const onclick = `<html><body><button type="button"
      onclick="location.href='SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410&modo=abas'">Exibir em abas</button></body></html>`;
    const { r, calls } = await flowWithResult(onclick, async (url) => (
      url.includes('modo=abas')
        ? { status: 200, html: NOTA1_ABAS, url, headers: {} }
        : { status: 404, html: 'nf', url, headers: {} }));
    check('"Exibir em abas" com endereço literal no onclick é acionado sem executar JS',
      r.ok && calls[3].url === ATF + '?cdFuncao=FIS_1410&modo=abas',
      JSON.stringify(calls.map((c) => c.url)));
  }
  {
    /* Abas já no DOM (ocultas) junto dos botões: parseia direto,
       sem nova requisição. */
    const hidden = RESULT_PAGE.replace('<div class="area-nota"></div>',
      '<div class="area-nota" style="display:none">' + NOTA1_ABAS + '</div>');
    const { r, calls } = await flowWithResult(hidden, async (url) => (
      { status: 500, html: 'não deveria chamar', url, headers: {} }));
    check('abas já no DOM oculto: lê direto, sem acionar o botão',
      r.ok && calls.length === 3, 'calls=' + calls.length);
  }

  {
    /* "Processando a operação solicitada" como página intermediária:
       espera e relê o mesmo endereço (GET), sem reenviar o POST. */
    let processingServed = false;
    const { r, calls } = await flowWithResult(
      '<html><body><p>Processando a operação solicitada</p></body></html>',
      async (url, opts) => {
        if (!processingServed && opts.method === 'GET' && url.includes('SEGf_AcessarFuncao')) {
          processingServed = true;
          return { status: 200, html: RESULT_PAGE, url, headers: {} };
        }
        if ((opts.body || '').includes('modo=abas')) {
          return { status: 200, html: NOTA1_ABAS, url, headers: {} };
        }
        return { status: 404, html: 'nf', url, headers: {} };
      });
    check('página "Processando a operação solicitada" é relida uma vez e o fluxo conclui',
      r.ok && calls.filter((c) => (c.opts.body || '').includes('btnConsultar')).length === 1,
      JSON.stringify(calls.map((c) => c.opts.method + ' ' + c.url)));
  }

  console.log('== v2.4.2: sessão expirada, captcha e segurança ==');
  {
    const { window, md } = freshDom();
    const calls = [];
    let posts = 0;
    md.__setNfceFetch(async (url, opts) => {
      calls.push({ url, opts: opts || {} });
      const method = (opts && opts.method) || 'GET';
      if (method === 'GET' && url.includes('www.sefaz.pb.gov.br')) {
        return { status: 302, html: '', url, headers: { Location: ATF + '?cdFuncao=FIS_1410&chNFe=' } };
      }
      if (method === 'GET') return { status: 200, html: FORM_PAGE, url, headers: {} };
      if ((opts.body || '').includes('modo=abas')) {
        return { status: 200, html: NOTA1_ABAS, url, headers: {} };
      }
      posts++;
      if (posts === 1) {
        return { status: 200, url, headers: {},
          html: '<html><body><p>Sessão expirada. Faça login novamente.</p></body></html>' };
      }
      return { status: 200, html: RESULT_PAGE, url, headers: {} };
    });
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('sessão expirada reinicia uma vez do início e conclui',
      r.ok && posts === 2
      && calls.filter((c) => c.url.includes('www.sefaz.pb.gov.br')).length === 2,
      JSON.stringify(calls.map((c) => c.opts.method + ' ' + c.url)));
    window.close();
  }
  {
    const { window, md } = freshDom();
    const calls = [];
    const captchaForm = FORM_PAGE.replace(
      '<div style="display:none"><span>reCAPTCHA excedendo a cota gratuita</span>',
      '<div class="g-recaptcha" data-sitekey="chave-publica"></div><span>Não sou um robô</span><div style="display:none">');
    md.__setNfceFetch(async (url, opts) => {
      calls.push({ url, opts: opts || {} });
      if (url.includes('www.sefaz.pb.gov.br')) {
        return { status: 302, html: '', url, headers: { Location: ATF + '?cdFuncao=FIS_1410&chNFe=' } };
      }
      return { status: 200, html: captchaForm, url, headers: {} };
    });
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('captcha real: erro claro, formulário não enviado, nada salvo',
      !r.ok && r.error === 'captcha' && /captcha/.test(r.message)
      && calls.every((c) => c.opts.method !== 'POST') && md.db.purchases.length === 0,
      JSON.stringify(r).slice(0, 160));
    window.close();
  }
  {
    const { window, md } = freshDom();
    const calls = [];
    md.__setNfceFetch(async (url, opts) => {
      calls.push({ url, opts: opts || {} });
      const method = (opts && opts.method) || 'GET';
      if (method === 'GET' && url.includes('www.sefaz.pb.gov.br')) {
        return { status: 302, html: '', url, headers: { Location: ATF + '?cdFuncao=FIS_1410&chNFe=' } };
      }
      if (method === 'GET') return { status: 200, html: FORM_PAGE, url, headers: {} };
      return { status: 302, html: '', url, headers: { Location: 'https://example.com/roubo?chave=' + KEY1 } };
    });
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('redirect do POST para fora de .gov.br é recusado (chave não sai)',
      !r.ok && r.error === 'redirect-refused'
      && calls.every((c) => !c.url.includes('example.com')),
      JSON.stringify(calls.map((c) => c.url)));
    window.close();
  }

  console.log('== v2.4.2: semântica de redirect e formulários GET/multipart ==');
  {
    const { window, md } = freshDom();
    const calls = [];
    md.__setNfceFetch(async (url, opts) => {
      calls.push({ url, opts: opts || {} });
      if (url.endsWith('/enviar')) {
        return { status: 303, html: '', url, headers: { Location: '/atf/resultado' } };
      }
      if (url.endsWith('/preservar')) {
        return { status: 307, html: '', url, headers: { Location: '/atf/resultado' } };
      }
      return { status: 200, html: NOTA1_ABAS, url, headers: {} };
    });
    const r303 = await md.nfceFetchChain({ url: 'https://www4.sefaz.pb.gov.br/atf/enviar', method: 'POST', body: 'chNFe=' + KEY1, contentType: 'application/x-www-form-urlencoded' });
    check('303 após POST vira GET sem corpo',
      r303.status === 200 && calls[1].opts.method === 'GET' && !calls[1].opts.body);
    calls.length = 0;
    const r307 = await md.nfceFetchChain({ url: 'https://www4.sefaz.pb.gov.br/atf/preservar', method: 'POST', body: 'chNFe=' + KEY1, contentType: 'application/x-www-form-urlencoded' });
    check('307 preserva método e corpo',
      r307.status === 200 && calls[1].opts.method === 'POST'
      && calls[1].opts.body === 'chNFe=' + KEY1);
    window.close();
  }
  {
    const { window, md } = freshDom();
    const getForm = `<html><body><form action="consulta" method="get">
      <input type="hidden" name="cdFuncao" value="FIS_1410">
      <input type="text" name="p" placeholder="Chave de acesso">
      <input type="submit" value="Pesquisar"></form></body></html>`;
    const doc = new window.DOMParser().parseFromString(getForm, 'text/html');
    const req = md.nfceFindConsultaForm(doc, ATF + '?cdFuncao=FIS_1410', KEY1);
    check('formulário GET: chave e hidden vão na query',
      !!req && req.method === 'GET' && req.url.includes('cdFuncao=FIS_1410')
      && req.url.includes('p=' + KEY1), req && req.url);
    const mpForm = `<html><body><form action="SEGf_AcessarFuncao.jsp" method="post" enctype="multipart/form-data">
      <input type="hidden" name="cdFuncao" value="FIS_1410">
      <input type="text" name="chaveAcesso">
      <button type="submit">Consultar</button></form></body></html>`;
    const doc2 = new window.DOMParser().parseFromString(mpForm, 'text/html');
    const req2 = md.nfceFindConsultaForm(doc2, ATF, KEY1);
    check('formulário multipart: corpo com boundary e campos preservados',
      !!req2 && req2.method === 'POST' && /multipart\/form-data; boundary=/.test(req2.contentType)
      && req2.body.includes('name="chaveAcesso"') && req2.body.includes(KEY1)
      && req2.fields.length === 2, req2 && req2.contentType);
    window.close();
  }


  console.log('== v2.4.2: acionamentos genéricos reforçados ==');
  {
    const dataUrl = `<html><body><button type="button" data-url="/atf/seg/SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1417&modo=abas">Exibir em abas</button></body></html>`;
    const { r, calls } = await flowWithResult(dataUrl, async (url) => (
      url.includes('modo=abas')
        ? { status: 200, html: NOTA1_ABAS, url, headers: {} }
        : { status: 404, html: 'nf', url, headers: {} }));
    check('"Exibir em abas" com data-url é acionado', r.ok && calls[3].url.includes('modo=abas'));
  }
  {
    const fnPage = `<html><body>
      <script>function exibirAbas(){ location.href='SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1417&modo=abas'; }</script>
      <button type="button" onclick="exibirAbas()">Exibir em abas</button></body></html>`;
    const { r, calls } = await flowWithResult(fnPage, async (url) => (
      url.includes('modo=abas')
        ? { status: 200, html: NOTA1_ABAS, url, headers: {} }
        : { status: 404, html: 'nf', url, headers: {} }));
    check('"Exibir em abas" via função inline é lido sem executar JS',
      r.ok && calls[3].url === ATF + '?cdFuncao=FIS_1417&modo=abas',
      JSON.stringify(calls.map((c) => c.url)));
  }
  {
    const { window, md } = freshDom();
    const formHtml = `<html><body>
      <form name="frm" action="antigo.jsp" method="post">
        <input type="hidden" name="cdFuncao" value="">
        <input type="hidden" name="modo" value="">
        <label>Chave de Acesso <input type="text" name="chNFe" maxlength="44"></label>
        <button type="button" name="btn" value="1"
          onclick="document.forms.frm.cdFuncao.value='FIS_1410';document.forms.frm.modo.value='consulta';document.forms.frm.action='SEGf_AcessarFuncao.jsp';document.forms.frm.submit()">Consultar</button>
      </form></body></html>`;
    const doc = new window.DOMParser().parseFromString(formHtml, 'text/html');
    const req = md.nfceFindConsultaForm(doc, ATF, KEY1);
    check('botão comum de consultar + atribuições do onclick são reproduzidos',
      !!req && req.method === 'POST' && req.url === ATF
      && req.body.includes('cdFuncao=FIS_1410') && req.body.includes('modo=consulta')
      && req.body.includes('chNFe=' + KEY1) && req.body.includes('btn=1'),
      req && (req.url + ' ' + req.body));
    window.close();
  }

  console.log('== v2.4.6: versão consistente ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    check('package.json 2.4.6 e npm test inclui esta suíte',
      pkg.version === '2.4.6' && pkg.scripts.test.includes('test-v242.js'));
    check('build.gradle versionCode 48 / versionName 2.4.6',
      /versionCode 48\b/.test(gradle) && /versionName "2\.4\.6"/.test(gradle));
    check('rodapé, APP_VERSION e NFCE_UA 2.4.6 (v48)',
      HTML.includes('Versão 2.4.6 (v48)') && HTML.includes("APP_VERSION='2.4.6'")
      && HTML.includes('MinhaDespensa/2.4.6'));
    check('artefato do workflow minha-despensa-nova-v2.4.6',
      workflow.includes('name: minha-despensa-nova-v2.4.6'));
  }

  console.log('\n' + pass + ' passaram, ' + fail + ' falharam');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
