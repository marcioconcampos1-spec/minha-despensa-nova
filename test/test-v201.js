/* Testes automatizados — Minha Despensa v2.0.1 (correção pontual):
   cartão "Gasto do mês por tipo de compra" no Início.
   O cartão antigo mostrava os 6 valores separados por "·" em fonte
   grande e os 6 nomes embaixo — Marcio achou "muito bagunçado" e
   difícil de identificar qual valor era de qual tipo. Agora cada
   tipo tem ícone + nome e valor JUNTOS na mesma célula (zerado
   discreto, com gasto em destaque), sem mudar nenhum cálculo.
   Também confere as telas vizinhas pelo mesmo padrão (Preços: gasto
   por tipo e ranking já nome+valor na mesma linha; relatório mensal
   em PDF: tabela Tipo | Gasto efetivo na mesma linha) e a versão
   consistente 2.2.1/v30.
   Nenhum teste aqui é no aparelho real.
   Uso: node test/test-v201.js   (exit 0 = tudo passando) */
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
function curMonth() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
let seq = 0;
function seedPurchase(md, date, listType, totalPaid) {
  seq++;
  md.db.purchases.push({
    id: 'pu-v201-' + seq, date, month: date.slice(0, 7), listType, market: 'Mercado Teste',
    items: [{ name: 'Item ' + seq, qty: 1, unit: 'un', price: totalPaid, category: '' }],
    expected: totalPaid, receiptTotal: totalPaid, discount: 0, difference: 0,
    totalPaid, payments: [{ method: 'pix', amount: totalPaid }],
    paymentMethod: 'pix', updatedAt: date,
  });
}

console.log('== Cartão de gasto por tipo no Início: nome e valor juntos ==');
{
  const { window, md } = freshDom();
  const cur = curMonth();
  // Mercado 123,45 · Feira 30,00 · Farmácia 0 · Açougue 55,90 ·
  // Frios 0 · Limpeza 12,34 — valores distintos para identificar.
  seedPurchase(md, cur + '-03', 'mercado', 123.45);
  seedPurchase(md, cur + '-04', 'feira', 30);
  seedPurchase(md, cur + '-05', 'acougue', 55.90);
  seedPurchase(md, cur + '-06', 'limpeza', 12.34);

  const s = md.monthSummary(cur);
  check('cálculo inalterado: por tipo bate com as compras',
    s.byType.mercado === 123.45 && s.byType.feira === 30 && s.byType.farmacia === 0
    && s.byType.acougue === 55.90 && s.byType.frios === 0 && s.byType.limpeza === 12.34,
    JSON.stringify(s.byType));

  const html = md.renderInicio();
  check('cartão tem título "Gasto do mês por tipo de compra"',
    html.includes('Gasto do mês por tipo de compra'));
  check('padrão antigo sumiu (valores separados por "·" com nomes embaixo)',
    !html.includes('R$ 123,45 · R$ 30,00') && !html.includes('Mercado · Feira · Farmácia'));

  const items = [...html.matchAll(/<div class="bytype-item( zero)?"><span class="bytype-name">([^<]+)<\/span><span class="bytype-value">([^<]+)<\/span><\/div>/g)]
    .map((m) => ({ zero: !!m[1], name: m[2], value: m[3] }));
  check('6 células, uma por tipo, nenhuma escondida', items.length === 6,
    JSON.stringify(items));
  const expected = [
    ['🛒 Mercado', 'R$ 123,45', false],
    ['🥬 Feira', 'R$ 30,00', false],
    ['💊 Farmácia', 'R$ 0,00', true],
    ['🥩 Açougue', 'R$ 55,90', false],
    ['🧀 Frios', 'R$ 0,00', true],
    ['🧴 Limpeza', 'R$ 12,34', false],
  ];
  expected.forEach(([name, value, zero], i) => {
    const it = items[i] || {};
    check(name + ' junto do valor ' + value + (zero ? ' (zerado discreto)' : ' (em destaque)'),
      it.name === name && it.value === value && it.zero === zero, JSON.stringify(it));
  });
  check('valores do cartão somam o gasto do mês (mesma conta de antes)',
    Math.abs(items.reduce((a, it) => a + Number(it.value.replace(/[^0-9,-]/g, '').replace(',', '.')), 0)
      - s.spent) < 0.005, 'spent=' + s.spent);
  check('os outros dois cartões do Início continuam (gasto do mês e média por ida)',
    html.includes('Gasto do mês em compras') && html.includes('Média por ida ao mercado'));
  window.close();
}

console.log('== Mês sem gasto nenhum: 6 tipos zerados e identificados ==');
{
  const { window, md } = freshDom();
  const cur = curMonth();
  seedPurchase(md, '2020-01-05', 'mercado', 10); // só para sair da tela vazia
  const html = md.renderInicio();
  const zeros = (html.match(/bytype-item zero/g) || []).length;
  check('6 células zeradas (print do Marcio), cada uma com nome', zeros === 6, 'zeros=' + zeros);
  check('sem a fileira bagunçada de "R$ 0,00 · R$ 0,00"',
    !html.includes('R$ 0,00 · R$ 0,00'));
  window.close();
}

console.log('== CSS do cartão: grade compacta, só variáveis dos 4 temas ==');
{
  check('cartão em largura inteira da grade do Início',
    HTML.includes('.sumcard.bytype{grid-column:1/-1}'));
  check('grade de 3 colunas (2 no celular, até 520px)',
    HTML.includes('.bytype-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))')
    && /@media\(max-width:520px\)\{\.bytype-grid\{grid-template-columns:1fr 1fr/.test(HTML));
  const cssBlock = (HTML.match(/\/\* v2\.0\.1 — gasto por tipo[\s\S]*?@media\(max-width:520px\)\{[^}]*\}/) || [''])[0];
  check('nenhuma cor fixa nova (só var(--...) dos temas)', cssBlock.length > 0 && !/#[0-9a-fA-F]{3,8}\b/.test(cssBlock));
  check('zerado usa --muted e com gasto usa --accent2 (legível nos 4 temas)',
    HTML.includes('.bytype-item.zero .bytype-value{color:var(--muted)')
    && HTML.includes('.bytype-value{font-size:15px;font-weight:800;color:var(--accent2)'));
}

console.log('== Telas vizinhas conferidas pelo mesmo padrão (já estavam claras) ==');
{
  const { window, md } = freshDom();
  const cur = curMonth();
  seedPurchase(md, cur + '-03', 'mercado', 80);
  seedPurchase(md, cur + '-04', 'feira', 20);
  // Preços > Gasto do mês: cada tipo é uma linha com ícone+nome à
  // esquerda e valor à direita (hist-row), sem valores soltos.
  const spend = md.spendingHtml();
  check('Preços: Mercado e valor na mesma linha',
    /hist-row"><span class="lic">🛒<\/span><span class="lname">Mercado<small>[\s\S]*?<span><b>R\$ 80,00<\/b><\/span>/.test(spend));
  check('Preços: Feira e valor na mesma linha',
    /hist-row"><span class="lic">🥬<\/span><span class="lname">Feira<small>[\s\S]*?<span><b>R\$ 20,00<\/b><\/span>/.test(spend));
  check('Preços: sem fileira de valores separados por "·"',
    !spend.includes('R$ 80,00 · R$ 20,00'));
  // Relatório mensal em PDF: tabela Tipo | Gasto efetivo, nome e
  // valor na mesma linha da tabela.
  const r = md.buildReport('mensal', { month: cur });
  const sec = r.doc.sections.find((x) => x.heading === 'Gasto efetivo por tipo de compra');
  check('PDF mensal: tabela por tipo com nome e valor na mesma linha',
    !!sec && JSON.stringify(sec.table.rows) === JSON.stringify([['Mercado', 'R$ 80,00'], ['Feira', 'R$ 20,00']]),
    sec ? JSON.stringify(sec.table.rows) : 'seção não encontrada');
  window.close();
}

console.log('== Versão 2.2.1 / v30 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.2.1 e npm test inclui esta suíte',
    pkg.version === '2.2.1' && pkg.scripts.test.includes('test-v201.js'));
  check('build.gradle versionCode 30 / versionName 2.2.1',
    /versionCode 30\b/.test(gradle) && /versionName "2\.2\.1"/.test(gradle));
  check('rodapé e APP_VERSION 2.2.1 (v30)',
    HTML.includes('Versão 2.2.1 (v30)') && HTML.includes("APP_VERSION='2.2.1'"));
  check('artefato do workflow minha-despensa-nova-v2.2.1',
    workflow.includes('name: minha-despensa-nova-v2.2.1'));
}

console.log('\nv2.0.1: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
