/* Testes automatizados — Minha Despensa v2.4.1 (correção da leitura
   da nota fiscal a partir das duas notas reais escaneadas em
   19/12/2026, Tibiri, Santa Rita-PB).
   Diagnóstico registrado: a consulta da PB não é uma página só —
   /nfce?p=... responde 301 para /nfce/?p=... e depois 302 para o
   sistema ATF (www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp?
   cdFuncao=FIS_1410&p=...), que trabalha com cookie de sessão; daqui
   o host www4 fechou a conexão (empty reply) e a página final não
   pôde ser capturada neste ambiente. As fixtures abaixo são
   RECONSTRUÍDAS com os itens/valores reais das fotos (chave
   mascarada/trocada por sintética válida) nos layouts que a página
   pode ter: tabela em colunas do ATF (cabeçalho fora da 1ª linha,
   código em coluna própria), linhas DANFE e texto em colunas.
   Uso: node test/test-v241.js   (exit 0 = tudo passando) */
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

/* Nota 1 (real, 19/12/2026 17:39, R$ 16,42, dinheiro 20,00, troco
   3,58) em tabela de colunas estilo ATF: título antes do cabeçalho,
   código em coluna própria, item repetido e kg fracionado. */
const FIXTURE_NOTA1_ATF = `<!DOCTYPE html><html><head><meta charset="ISO-8859-1"><title>Consulta NFC-e</title></head><body>
<table>
<tr><td colspan="6">DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRÔNICA</td></tr>
<tr><td colspan="6">EDILICYA FERNANDES DE MELO SANTANA LTDA</td></tr>
<tr><td colspan="6">CNPJ: 31.027.224/0001-10</td></tr>
<tr><th>Código</th><th>Descrição</th><th>Quantidade</th><th>Unidade</th><th>Valor Unitário</th><th>Valor Total</th></tr>
<tr><td>001</td><td>PÃO FRANCÊS KG C/QUEIJO RALADO</td><td>0,346</td><td>KG</td><td>11,99</td><td>4,15</td></tr>
<tr><td>001</td><td>PÃO FRANCÊS KG C/QUEIJO RALADO</td><td>0,494</td><td>KG</td><td>11,99</td><td>5,92</td></tr>
<tr><td>002</td><td>REFRI DORE ZERO 2LT COLA</td><td>1</td><td>UN</td><td>6,35</td><td>6,35</td></tr>
<tr><td colspan="5">Valor total R$:</td><td>16,42</td></tr>
</table>
<div>Valor a pagar R$: 16,42</div>
<div>Forma de pagamento: Valor pago R$:</div>
<div>Dinheiro 20,00</div>
<div>Troco: 3,58</div>
<div>Número: 254694 Série: 010 Emissão: 19/12/2026 17:39:00 - Via Consumidor</div>
<div>Consumidor não identificado</div>
</body></html>`;

/* Nota 2 (real, 19/12/2026 15:38, R$ 28,72, cartão de débito) —
   linhas visíveis na foto, em linhas DANFE sem "(Código: x)". */
const FIXTURE_NOTA2_DANFE = `<!DOCTYPE html><html><body>
<h4>DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRÔNICA</h4>
<div>EDILICYA FERNANDES DE MELO SANTANA LTDA</div>
<div>CNPJ: 31.027.224/0001-10</div>
<table>
<tr><td>PIPPOS 30G CHURRASCO<br>Qtde.: 1 UN: UN Vl. Unit.: 2,15</td><td>Vl. Total<br>2,15</td></tr>
<tr><td>PIPPOS 30G CHURRASCO<br>Qtde.: 1 UN: UN Vl. Unit.: 2,15</td><td>Vl. Total<br>2,15</td></tr>
<tr><td>BISC TRELOSO 130G CLUBINHO CHO<br>Qtde.: 1 UN: UN Vl. Unit.: 2,35</td><td>Vl. Total<br>2,35</td></tr>
<tr><td>CHOC SONHO DE VALSA 20G NV<br>Qtde.: 1 UN: UN Vl. Unit.: 1,45</td><td>Vl. Total<br>1,45</td></tr>
<tr><td>CHOC SONHO DE VALSA 20G NV<br>Qtde.: 3 UN: UN Vl. Unit.: 1,45</td><td>Vl. Total<br>4,35</td></tr>
<tr><td>TODDYNHO CHOCOLATE 200ML<br>Qtde.: 1 UN: UN Vl. Unit.: 2,39</td><td>Vl. Total<br>2,39</td></tr>
<tr><td>COCA COLA PET 600ML<br>Qtde.: 1 UN: UN Vl. Unit.: 4,79</td><td>Vl. Total<br>4,79</td></tr>
<tr><td>COCA COLA PET 600ML<br>Qtde.: 1 UN: UN Vl. Unit.: 4,79</td><td>Vl. Total<br>4,79</td></tr>
</table>
<div>Valor total R$: 28,72</div>
<div>Valor a pagar R$: 28,72</div>
<div>Forma de pagamento: Valor pago R$:</div>
<div>Cartão de Débito 28,72</div>
<div>Troco: 0,00</div>
<div>Emissão: 19/12/2026 15:38:00</div>
<div>Consumidor não identificado</div>
</body></html>`;

async function main() {
  console.log('== v2.4.1: endereço da consulta da PB sem salto desnecessário ==');
  {
    const { window, md } = freshDom();
    const a = md.nfceExtract(QR1);
    check('QR PB /nfce?p= normalizado para /nfce/?p= (sem o 301)',
      a.ok && a.url.includes('www.sefaz.pb.gov.br/nfce/?p=' + KEY1), a.url);
    const b = md.nfceExtract(KEY1);
    check('chave digitada monta https direto com barra',
      b.ok && b.url === 'https://www.sefaz.pb.gov.br/nfce/?p=' + KEY1, b.url);
    const c = md.nfceExtract('http://www.receita.pb.gov.br/nfce?p=' + KEY1 + '|2|1|3|ABC');
    check('domínio antigo receita vira sefaz com barra',
      c.ok && c.url.includes('www.sefaz.pb.gov.br/nfce/?p='), c.url);
    window.close();
  }

  console.log('== v2.4.1: nota 1 real (tabela ATF, kg fracionado, repetido, troco) ==');
  {
    const { window, md } = freshDom();
    const r = md.nfceParseHtml(FIXTURE_NOTA1_ATF, KEY1);
    check('nota 1 reconhecida na tabela em colunas', r.ok, JSON.stringify(r).slice(0, 200));
    const n = r.note;
    check('3 itens, pão repetido em duas linhas', n.items.length === 3
      && n.items[0].name.includes('PÃO FRANCÊS') && n.items[1].name.includes('PÃO FRANCÊS'));
    check('kg fracionado 0,346 e 0,494', n.items[0].qty === 0.346 && n.items[1].qty === 0.494
      && n.items[0].unit === 'kg');
    check('preços e totais dos itens (11,99 / 4,15 / 5,92 / 6,35)',
      n.items[0].unitPrice === 11.99 && n.items[0].total === 4.15
      && n.items[1].total === 5.92 && n.items[2].total === 6.35);
    check('total a pagar 16,42 e soma dos itens fecha', n.valueToPay === 16.42 && n.itemsSum === 16.42);
    check('loja, CNPJ e data/hora da nota', /EDILICYA/.test(n.market)
      && n.cnpj === '31.027.224/0001-10' && n.date === '2026-12-19' && n.time === '17:39:00');
    check('dinheiro com troco: pagamento vira 16,42 (20,00 - 3,58)',
      n.troco === 3.58 && n.payments.length === 1
      && n.payments[0].method === 'dinheiro' && n.payments[0].amount === 16.42,
      JSON.stringify(n.payments));
    const review = md.nfceBuildReview(n, KEY1, QR1);
    const totals = md.nfceReviewTotals(review);
    check('conferência fecha sem ajuste manual (payDiff 0)', totals.payDiff === 0 && totals.toPay === 16.42);
    const conf = md.confirmNfceImport(review);
    check('confirma: compra fechada e estoque alimentado', conf.ok
      && conf.purchase.totalPaid === 16.42 && md.db.stockLots.length === 3, conf.error || '');
    check('reler a mesma nota avisa duplicidade', md.nfceAlreadyImported(KEY1)
      && !md.confirmNfceImport(review).ok);
    window.close();
  }

  console.log('== v2.4.1: nota 2 real (linhas DANFE sem código, débito, repetidos) ==');
  {
    const { window, md } = freshDom();
    const r = md.nfceParseHtml(FIXTURE_NOTA2_DANFE, KEY2);
    check('nota 2 reconhecida sem "(Código: x)"', r.ok, JSON.stringify(r).slice(0, 200));
    const n = r.note;
    check('8 linhas visíveis, repetidos preservados', n.items.length === 8
      && n.items.filter((i) => i.name.includes('PIPPOS')).length === 2
      && n.items.filter((i) => i.name.includes('COCA')).length === 2);
    check('chocolate 3 un = 4,35 na segunda linha',
      n.items.some((i) => i.name.includes('SONHO DE VALSA') && i.qty === 3 && i.total === 4.35));
    check('total 28,72 e cartão de débito', n.valueToPay === 28.72
      && n.payments.length === 1 && n.payments[0].method === 'cartao'
      && n.payments[0].label === 'Cartão de débito' && n.payments[0].amount === 28.72);
    check('data/hora 19/12/2026 15:38', n.date === '2026-12-19' && n.time === '15:38:00');
    window.close();
  }

  console.log('== v2.4.1: texto em colunas e avisos do portal ==');
  {
    const { window, md } = freshDom();
    const colText = `<html><body><div>LOJA TESTE LTDA</div><div>CNPJ: 31.027.224/0001-10</div>
<pre>PÃO FRANCÊS KG C/QUEIJO RALADO | 0,346 | KG | 11,99 | 4,15
REFRI DORE ZERO 2LT COLA | 1 | UN | 6,35 | 6,35</pre>
<div>Valor a pagar R$: 10,50</div><div>Forma de pagamento: Dinheiro 10,50</div>
<div>Emissão: 19/12/2026 17:39:00</div></body></html>`;
    const r = md.nfceParseHtml(colText, KEY1);
    check('linha em colunas nome|qtd|un|preço|total reconhecida',
      r.ok && r.note.items.length === 2 && r.note.items[0].qty === 0.346, JSON.stringify(r).slice(0, 160));
    const aviso = md.nfceParseHtml('<html><body><p>Os Serviços do sistema ATF ainda não estão disponíveis em dispositivos móveis.</p></body></html>', KEY1);
    check('aviso do ATF vira erro claro (não "layout")',
      !aviso.ok && aviso.error === 'portal-unsupported' && /SEFAZ/.test(aviso.message));
    const stub = md.nfceParseHtml('<html><head><title>301 Moved Permanently</title></head><body><h1>Moved Permanently</h1><p>The document has moved here.</p></body></html>', KEY1);
    check('página de redirecionamento não é tratada como nota',
      !stub.ok && stub.error === 'portal-unsupported');
    window.close();
  }

  console.log('== v2.4.1: cadeia de redirecionamentos com cookies (PB -> ATF) ==');
  {
    const { window, md } = freshDom();
    const calls = [];
    md.__setNfceFetch(async (url, opts) => {
      calls.push({ url, opts: opts || {} });
      if (url.includes('www.sefaz.pb.gov.br/nfce/')) {
        return { status: 302, html: '', url,
          headers: { Location: 'https://www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410&p=' + KEY1,
                     'Set-Cookie': 'portal=abc; Domain=.sefaz.pb.gov.br; Path=/' } };
      }
      if (url.includes('www4.sefaz.pb.gov.br')) {
        return { status: 200, html: FIXTURE_NOTA1_ATF, url, headers: {} };
      }
      return { status: 404, html: 'nf', url, headers: {} };
    });
    md.openNfceImport();
    const proc = await md.nfceProcessText(QR1);
    check('302 para o ATF é seguido e a nota abre na conferência',
      proc.ok && !!md.nfceReview && md.nfceReview.items.length === 3, JSON.stringify(proc).slice(0, 160));
    check('cookie do portal reenviado ao www4 (domínio .sefaz.pb.gov.br)',
      calls.length === 2 && /portal=abc/.test(calls[1].opts.cookie || ''), JSON.stringify(calls.map((c) => c.opts.cookie)));
    check('referer do salto enviado', /sefaz\.pb\.gov\.br\/nfce\//.test(calls[1].opts.referer || ''));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.__setNfceFetch(async (url) => ({ status: 301, html: '<html><body>Moved Permanently</body></html>', url, headers: {} }));
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('301 sem Location não é sucesso', !r.ok);
    md.__setNfceFetch(async (url) => ({ status: 302, html: '', url, headers: { Location: 'https://example.com/roubo' } }));
    const r2 = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('redirecionamento para fora do .gov.br é recusado', !r2.ok);
    window.close();
  }
  {
    const { window, md } = freshDom();
    let n = 0;
    md.__setNfceFetch(async (url) => {
      n++;
      if (n === 1) throw new Error('connection reset');
      return { status: 200, html: FIXTURE_NOTA1_ATF, url, headers: {} };
    });
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('falha de rede transitória ganha 2ª tentativa', r.ok && n === 2);
    md.__setNfceFetch(async () => { throw new Error('timed out'); });
    const t = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('timeout vira mensagem própria e clara', !t.ok && t.error === 'timeout' && /demorou/.test(t.message));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.__setNfceFetch(async (url) => {
      if (url.includes('consultar-nfc-e')) {
        return { status: 200, url, headers: {},
          html: '<html><body><iframe src="https://www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410&p=' + KEY1 + '"></iframe></body></html>' };
      }
      return { status: 200, html: FIXTURE_NOTA1_ATF, url, headers: {} };
    });
    const r = await md.nfceFetchChain('https://www.sefaz.pb.gov.br/servirtual/documentos-fiscais/nfc-e/consultar-nfc-e');
    check('iframe do ATF dentro do portal é seguido', r.status === 200 && /PÃO FRANCÊS/.test(r.html));
    window.close();
  }

  console.log('== v2.4.6: versão consistente ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    check('package.json 2.4.6 e npm test inclui esta suíte',
      pkg.version === '2.4.6' && pkg.scripts.test.includes('test-v241.js'));
    check('build.gradle versionCode 48 / versionName 2.4.6',
      /versionCode 48\b/.test(gradle) && /versionName "2\.4\.6"/.test(gradle));
    check('rodapé e APP_VERSION 2.4.6 (v48)',
      HTML.includes('Versão 2.4.6 (v48)') && HTML.includes("APP_VERSION='2.4.6'"));
    check('artefato do workflow minha-despensa-nova-v2.4.6',
      workflow.includes('name: minha-despensa-nova-v2.4.6'));
  }

  console.log('\n' + pass + ' passaram, ' + fail + ' falharam');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
