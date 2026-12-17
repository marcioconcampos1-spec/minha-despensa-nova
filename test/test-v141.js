/* Testes automatizados — Minha Despensa v1.4.1 (QR code no Estoque).
   Correção de enquadramento pedida por Marcio: a leitura do QR code da
   nota é função do PÓS-COMPRA — ao chegar em casa, alimentar o estoque
   e fechar a compra junto. O botão saiu da tela Lista e foi para a
   tela Estoque; o motor (parser SEFAZ-PB, conferência, duplicidade,
   erros) não mudou. Fixtures SINTÉTICAS — nenhuma nota real é acessada.
   Uso: node test/test-v141.js   (exit 0 = tudo passando) */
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

/* Chave sintética PB com dígito verificador válido (módulo 11). */
function dv(key43) {
  let sum = 0, w = 2;
  for (let i = key43.length - 1; i >= 0; i--) { sum += Number(key43[i]) * w; w = w === 9 ? 2 : w + 1; }
  const d = 11 - (sum % 11);
  return d >= 10 ? 0 : d;
}
const KEY_PB = (() => {
  const base = '25' + '2612' + '12345678000190' + '65' + '001' + '000000123' + '1' + '12345678';
  return base + dv(base);
})();
const QR_PB = 'http://www.sefaz.pb.gov.br/nfce?p=' + KEY_PB + '|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF01';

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
<tr><td>LEITE COND 395G (Código: 104)<br><strong>Qtde.:</strong> 3 <strong>UN:</strong> UN <strong>Vl. Unit.:</strong> 5,25</td><td>Vl. Total<br>15,75</td></tr>
</table>
<div>Qtd. total de itens: 3</div>
<div>Valor total R$: 57,63</div>
<div>Desconto R$: 0,00</div>
<div><strong>Valor a pagar R$: 57,63</strong></div>
<div>Forma de pagamento: Valor pago R$:</div>
<div>Vale Alimentação 57,63</div>
<div>Troco: 0,00</div>
<div>EMISSÃO NORMAL</div>
<div>Número: 123 Série: 1 Emissão: 15/12/2026 18:32:10 - Via Consumidor</div>
<div>Protocolo de Autorização: 125260000000001 15/12/2026 18:32:12</div>
<div>Chave de acesso: ${KEY_PB.replace(/(\d{4})(?=\d)/g, '$1 ')}</div>
<div>Consumidor não identificado</div>
</div></body></html>`;

async function main() {
  console.log('== v1.4.1: botão no Estoque, fora da Lista ==');
  {
    const { window, md } = freshDom();
    const main = () => window.document.getElementById('main').innerHTML;
    md.goPage('estoque');
    check('painel "Chegou do mercado?" no Estoque', main().includes('Chegou do mercado?'));
    check('botão "Ler QR code da nota" no Estoque',
      main().includes('Ler QR code da nota') && main().includes('openNfceImport()'));
    check('texto do painel fala de guardar as compras no estoque',
      main().includes('os itens entram no estoque e a compra fecha junto'));
    md.goPage('lista');
    check('sem botão de QR code na Lista',
      !main().includes('Ler QR code da nota') && !main().includes('openNfceImport()'));
    md.goPage('inicio');
    check('sem atalho de QR code no Início', !main().includes('openNfceImport()'));
    md.goPage('ajustes');
    check('sem atalho de QR code nos Ajustes', !main().includes('openNfceImport()'));
    window.close();
  }

  console.log('== v1.4.1: fluxo completo a partir do Estoque ==');
  {
    const { window, md } = freshDom();
    md.__setNfceFetch(async () => ({ status: 200, html: FIXTURE_DANFE, url: QR_PB }));
    md.goPage('estoque');
    md.openNfceImport();
    const intro = window.document.getElementById('nfceBody').innerHTML;
    check('intro enquadrada no pós-compra (guardar em casa / estoque)',
      intro.includes('Chegou do mercado?') && intro.includes('entram no estoque'));
    check('título do modal é "Guardar as compras pela nota"',
      window.document.getElementById('nfceModal').innerHTML.includes('Guardar as compras pela nota'));
    const proc = await md.nfceProcessText(QR_PB);
    check('buscar a nota abre a conferência', proc.ok && !!md.nfceReview);
    const body = window.document.getElementById('nfceBody').innerHTML;
    check('conferência centrada no que entra no estoque',
      body.includes('Confira o que vai entrar no estoque') &&
      body.includes('os itens marcados entram no estoque, a compra fecha junto'));
    check('botão confirmar diz "Guardar no estoque e fechar a compra"',
      window.document.getElementById('nfceConfirmBtn').textContent.includes('Guardar no estoque e fechar a compra'));
    const r = md.nfceConfirmUi();
    check('confirmar guarda e fecha a compra', r.ok && r.purchase.totalPaid === 57.63, r.error || '');
    check('itens entraram no estoque (3 lotes)', md.db.stockLots.length === 3);
    check('compra fechada junto (orçamento enxerga)', md.monthSummary('2026-12').spent >= 57.63);
    check('preços registrados na aba Preços', md.db.priceHistory.length === 3);
    check('depois de confirmar, cai na tela Estoque', md.page === 'estoque');
    check('estoque renderizado mostra os itens guardados',
      window.document.getElementById('main').innerHTML.includes('Arroz'));
    window.close();
  }

  console.log('== v1.4.1: duplicidade e erros intactos ==');
  {
    const { window, md } = freshDom();
    md.__setNfceFetch(async () => ({ status: 200, html: FIXTURE_DANFE, url: QR_PB }));
    md.goPage('estoque');
    md.openNfceImport();
    await md.nfceProcessText(QR_PB);
    const r = md.nfceConfirmUi();
    check('primeira importação ok', r.ok);
    md.openNfceImport();
    const again = await md.nfceProcessText(QR_PB);
    check('mesma nota de novo avisa e não duplica',
      !again.ok && again.error === 'duplicate' && md.db.purchases.length === 1 && md.db.stockLots.length === 3);
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.__setNfceFetch(async () => { throw new Error('Failed to fetch'); });
    md.goPage('estoque');
    md.openNfceImport();
    const off = await md.nfceProcessText(QR_PB);
    check('sem internet: erro claro e nada salvo',
      !off.ok && off.error === 'offline' && md.db.purchases.length === 0 && md.db.stockLots.length === 0);
    window.close();
  }

  console.log('== v1.4.1: versão consistente ==');
  {
    check('rodapé marca Versão 2.0.0 (v26)', HTML.includes('Versão 2.0.0 (v26)'));
    check('APP_VERSION 2.0.0', /var APP_VERSION='2\.0\.0'/.test(HTML));
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    check('package.json versão 2.0.0', pkg.version === '2.0.0');
    check('npm test inclui test-v141.js', (pkg.scripts.test || '').includes('node test/test-v141.js'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
    check('build.gradle versionCode 26 / versionName 2.0.0',
      /versionCode 26/.test(gradle) && /versionName "2\.0\.0"/.test(gradle));
    const workflow = fs.readFileSync(path.join(ROOT, '.github/workflows/build-apk.yml'), 'utf8');
    check('artefato do workflow minha-despensa-nova-v2.0.0',
      workflow.includes('name: minha-despensa-nova-v2.0.0'));
  }

  console.log('\n' + pass + ' checks passaram, ' + fail + ' falharam.');
  if (fail > 0) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
