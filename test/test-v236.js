/* Testes automatizados — Minha Despensa v2.4.1 (Fase 5 de 9 da
   reorganização de layout: PREÇOS — divisões internas Buscar /
   Comparar / Histórico / Relatórios, sem sétima aba).
   Acessos no topo rolam até a seção (nada escondido: filtros, mês e
   busca preservados); busca de compras antigas com nome claro e
   conferências junto; histórico por produto perto da busca em
   caixinha com rolagem interna de cartões compactos (preço mais
   recente + tendência quando há base), toque abre o detalhe de
   sempre; mercado mais barato em seção própria com resumo e preços
   expansíveis; gasto do mês e consumo/desperdício (recolhido) em
   Relatórios, orçamento só resumo, 6 PDFs no final. Nenhum cálculo
   alterado: preço por referência, cobertura, economia e gasto com
   os mesmos números de antes da fase.
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real.
   Uso: node test/test-v236.js   (exit 0 = tudo passando) */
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
function buyOne(md, opts) {
  const r = md.addListItem({ name: opts.name, qty: opts.qty || 1, unit: opts.unit || 'pacote', price: opts.price, category: opts.category || '', listType: 'mercado' });
  if (!r.ok) throw new Error('addListItem falhou: ' + opts.name);
  md.toggleListItem(r.item.id);
  const receipt = opts.receipt != null ? opts.receipt : opts.price * (opts.qty || 1);
  const res = md.closePurchase({
    listType: 'mercado',
    realPrices: { [r.item.id]: opts.price },
    packContents: opts.pack ? { [r.item.id]: opts.pack } : {},
    market: opts.market || '',
    receiptTotal: receipt,
    discount: 0,
    payments: [{ method: 'pix', amount: receipt }],
  });
  if (!res.ok) throw new Error('closePurchase falhou: ' + opts.name);
  return res;
}
/* Cenário com números conhecidos (os mesmos das suítes antigas):
   Café 500 g R$ 15 no Atacadão (R$ 30/kg) perde para 1 kg R$ 27 no
   Mercado Bom (R$ 27/kg); Arroz 5 kg R$ 20 → R$ 25 (alta de 25% por
   kg); Leite compra única (sem base de tendência); Sabão sem
   conteúdo (fora da comparação). */
function seedPrices(md) {
  buyOne(md, { name: 'Café', price: 15, pack: { qty: 500, unit: 'g' }, market: 'Atacadão' });
  buyOne(md, { name: 'Café', price: 27, pack: { qty: 1, unit: 'kg' }, market: 'Mercado Bom' });
  buyOne(md, { name: 'Arroz', price: 20, pack: { qty: 5, unit: 'kg' }, market: 'Atacadão' });
  buyOne(md, { name: 'Arroz', price: 25, pack: { qty: 5, unit: 'kg' }, market: 'Mercado Bom' });
  buyOne(md, { name: 'Leite', price: 5, unit: 'caixinha', pack: { qty: 1, unit: 'L' }, market: 'Atacadão', receipt: 5.5 });
  buyOne(md, { name: 'Sabão em pó', price: 12, market: 'Atacadão' });
  md.db.lists.length = 0;
  md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado' });
  md.addListItem({ name: 'Café', qty: 1, unit: 'pacote', listType: 'mercado' });
  md.addListItem({ name: 'Azeite', qty: 1, unit: 'garrafa', listType: 'mercado' });
}
function mainHtml(window) { return window.document.getElementById('main').innerHTML; }
function ordered(html, parts) {
  let last = -1;
  for (const part of parts) {
    const i = html.indexOf(part);
    if (i < 0 || i <= last) return false;
    last = i;
  }
  return true;
}
function swipe(window, el, x1, x2) {
  function ev(type, x) {
    const e = new window.Event(type, { bubbles: true, cancelable: true });
    e.changedTouches = [{ clientX: x, clientY: 200 }];
    e.touches = type === 'touchend' ? [] : [{ clientX: x, clientY: 200 }];
    el.dispatchEvent(e);
  }
  ev('touchstart', x1); ev('touchend', x2);
}

console.log('== Divisões e acessos no topo, ordem nova da página ==');
{
  const { window, md } = freshDom();
  seedPrices(md);
  md.goPage('precos');
  const html = mainHtml(window);
  const nav = [...window.document.querySelectorAll('[data-prices-nav]')];
  check('4 acessos no topo: Buscar / Comparar / Histórico / Relatórios',
    nav.map((b) => b.getAttribute('data-prices-nav')).join(',') === 'buscar,comparar,historico,relatorios'
    && nav.every((b) => b.textContent.trim().length > 3));
  check('acessos em fileira rolável protegida (subtabs + prices-nav)',
    window.document.querySelector('.prices-nav').classList.contains('subtabs'));
  check('sem sétima aba: continuam 6 abas principais',
    window.document.querySelectorAll('#sidebar .nav').length === 6);
  check('ordem da página: acessos → Buscar/conferências → Histórico → Comparar → Relatórios (gasto → consumo → orçamento → PDFs)',
    ordered(html, ['data-prices-nav="buscar"', 'id="precosBuscar"', '🔎 Buscar nas compras antigas',
      '🧾 Últimas conferências no caixa', 'id="precosHistorico"', '📦 Histórico por produto (preços)',
      'id="precosComparar"', '🏪 Mercado mais barato', 'id="precosRelatorios"', '📊 Gasto do mês',
      '🍽️ Consumo e desperdício', 'Orçamento do mês', 'id="reportsPanel"', '📄 Relatórios em PDF']));
  check('nomes das buscas distintos: compras antigas × histórico de preços × estoque',
    html.includes('Buscar nas compras antigas') && html.includes('Histórico por produto (preços)')
    && html.includes('Não é o estoque') && HTML.includes('Buscar no estoque'));
  const scrolled = [];
  window.HTMLElement.prototype.scrollIntoView = function () { scrolled.push(this.id); };
  for (const id of ['comparar', 'historico', 'relatorios', 'buscar']) {
    window.document.querySelector('[data-prices-nav="' + id + '"]').click();
  }
  check('cada acesso rola até a sua seção e marca o ativo',
    scrolled.join(',') === 'precosComparar,precosHistorico,precosRelatorios,precosBuscar'
    && md.pricesSection === 'buscar'
    && window.document.querySelector('[data-prices-nav="buscar"]').classList.contains('active')
    && !window.document.querySelector('[data-prices-nav="comparar"]').classList.contains('active'),
    scrolled.join(','));
  check('acesso inválido não quebra nem muda a seção',
    md.goToPricesSection('nada') === false && md.pricesSection === 'buscar');
  window.close();
}

console.log('== Buscar: compras antigas funcionando + conferências junto ==');
{
  const { window, md } = freshDom();
  seedPrices(md);
  md.goPage('precos');
  const buscar = window.document.getElementById('precosBuscar');
  check('conferências dentro da divisão Buscar, depois da busca',
    buscar.textContent.includes('Últimas conferências no caixa')
    && buscar.innerHTML.indexOf('priceSearchInput') < buscar.innerHTML.indexOf('Últimas conferências'));
  check('conferência mostra esperado × nota × diferença (R$ 0,50 a mais)',
    buscar.textContent.includes('Cobraram R$ 0,50 a mais.'));
  const inp = window.document.getElementById('priceSearchInput');
  inp.value = 'Atacadão';
  md.updatePriceSearch();
  let res = window.document.getElementById('priceSearchResults').textContent;
  check('busca por mercado encontra as compras antigas', res.includes('Atacadão') && res.includes('Café'));
  inp.value = 'café';
  md.updatePriceSearch();
  res = window.document.getElementById('priceSearchResults').textContent;
  check('busca por produto encontra nos dois mercados',
    res.includes('Atacadão') && res.includes('Mercado Bom'));
  inp.value = 'produto-que-nao-existe';
  md.updatePriceSearch();
  check('busca sem resultado diz isso com honestidade',
    window.document.getElementById('priceSearchResults').textContent.includes('Nenhuma compra antiga bate'));
  window.close();
}

console.log('== Histórico: caixinha de cartões compactos + detalhe de sempre ==');
{
  const { window, md } = freshDom();
  seedPrices(md);
  md.goPage('precos');
  const box = window.document.querySelector('[data-price-history-box]');
  const cards = [...box.querySelectorAll('[data-price-product]')];
  check('caixinha com rolagem interna presente, um cartão por produto',
    !!box && box.classList.contains('price-history-scrollbox') && cards.length === 4,
    String(cards.length));
  check('CSS da caixinha: altura limitada + rolagem interna (padrão das receitas)',
    /\.price-history-scrollbox\{max-height:min\(430px,58vh\)[^}]*overflow-y:auto/.test(HTML));
  const byName = (n) => cards.find((c) => c.getAttribute('data-price-product') === n);
  check('cartão compacto: desenho, nome, preço mais recente por referência e contagem',
    byName('Café').querySelector('.lic').innerHTML.length > 0
    && byName('Café').textContent.includes('Último: R$ 27,00/kg')
    && byName('Café').textContent.includes('2 compras'));
  check('redução indicada quando há base (café: 30 → 27/kg = ▼ 10%)',
    byName('Café').textContent.includes('▼ 10% desde a compra anterior'));
  check('aumento indicado quando há base (arroz: 4 → 5/kg = ▲ 25% + selo de alta)',
    byName('Arroz').textContent.includes('▲ 25% desde a compra anterior')
    && byName('Arroz').textContent.includes('Subiu 25%'));
  check('sem base, sem tendência inventada (leite: compra única)',
    !byName('Leite').textContent.includes('desde a compra anterior'));
  check('sem conteúdo continua fora da comparação, nomeado',
    byName('Sabão em pó').textContent.includes('Sem conteúdo — fora da comparação'));
  byName('Café').click();
  const detail = mainHtml(window);
  check('tocar no cartão abre o detalhe completo (gráfico, todas as compras, voltar)',
    md.pricesProduct === 'Café' && detail.includes('Evolução do preço')
    && detail.includes('Todas as compras (2)') && detail.includes('Voltar para Preços'));
  md.closePriceProduct();
  check('voltar retorna às divisões com a caixinha',
    !!window.document.querySelector('[data-price-history-box]'));
  /* Gesto: dentro da caixinha e nos acessos não troca de aba;
     no corpo da página continua trocando. */
  swipe(window, window.document.querySelector('[data-price-product="Arroz"]'), 320, 120);
  check('deslize dentro da caixinha NÃO troca de aba', md.page === 'precos');
  swipe(window, window.document.querySelector('[data-prices-nav="comparar"]'), 320, 120);
  check('deslize na fileira de acessos NÃO troca de aba', md.page === 'precos');
  swipe(window, window.document.querySelector('#precosRelatorios .panel h3'), 120, 320);
  check('deslize no corpo continua trocando de aba', md.page === 'receitas', md.page);
  window.close();
}

console.log('== Comparar: resumo por mercado, detalhes expansíveis, cobertura ==');
{
  const { window, md } = freshDom();
  seedPrices(md);
  md.goPage('precos');
  const comp = window.document.getElementById('precosComparar');
  const txt = comp.textContent;
  /* Atacadão: 2 kg arroz × 4 + 1 pacote café (última embalagem lá:
     500 g) × 30/kg = R$ 23,00. Mercado Bom: 2 × 5 + 1 pacote (última
     embalagem lá: 1 kg) × 27/kg = R$ 37,00. Azeite sem preço. */
  check('totais por mercado idênticos aos de antes (R$ 23,00 × R$ 37,00)',
    txt.includes('R$ 23,00') && txt.includes('R$ 37,00'));
  check('cobertura X de Y com item sem preço nomeado',
    txt.includes('cobertura: 2 de 3 itens com preço') && txt.includes('sem preço: Azeite'));
  const details = [...comp.querySelectorAll('details.more-details')];
  const usados = details.filter((d) => d.querySelector('summary').textContent.includes('Preços usados em'));
  check('preços usados em cada mercado recolhidos e expansíveis',
    usados.length === 2 && usados.every((d) => !d.open)
    && usados[0].textContent.includes('R$ 4,00/kg'));
  check('explicação longa da comparação recolhida',
    details.some((d) => d.querySelector('summary').textContent.includes('Como a comparação funciona') && !d.open));
  check('economia potencial e acumulada continuam na seção, separadas e nomeadas',
    txt.includes('Economia potencial desta lista') && txt.includes('Economia acumulada')
    && txt.includes('É estimativa, não gasto efetivo'));
  const est = md.cheapestMarketForList('mercado');
  check('cálculo intacto: ranking, cobertura e totais pela função de sempre',
    est.length === 2 && est[0].market === 'Atacadão' && est[0].total === 23
    && est[1].total === 37 && est[0].priced === 2 && est[0].totalItems === 3
    && est[0].missing.join(',') === 'Azeite', JSON.stringify(est));
  const sav = md.marketSavingsForList('mercado');
  check('economia potencial só com base comparável (2 de 3; azeite fora)',
    sav.comparable === 2 && sav.totalItems === 3 && sav.noPrice.includes('Azeite')
    && sav.saving != null && sav.saving > 0, JSON.stringify(sav));
  check('preço por referência intacto (500 g R$ 15 = R$ 30/kg perde p/ 1 kg R$ 27)',
    md.cheapestByRef('Café').refPrice === 27 && md.cheapestByRef('Café').market === 'Mercado Bom'
    && md.priceStats('Café').avg === 28.5);
  window.close();
}

console.log('== Relatórios: gasto, consumo recolhido, orçamento-resumo, 6 PDFs ==');
{
  const { window, md } = freshDom();
  seedPrices(md);
  md.db.settings.monthlyBudget = 200;
  md.goPage('precos');
  const rel = window.document.getElementById('precosRelatorios');
  const txt = rel.textContent;
  /* Gasto do mês = notas pagas: 15+27+20+25+5,50+12 = R$ 104,50. */
  const cmp = md.monthCompare(md.currentReportOpts().month);
  check('gasto do mês junto dos relatórios, valor idêntico (R$ 104,50)',
    txt.includes('📊 Gasto do mês') && cmp.cur.spent === 104.5, JSON.stringify(cmp.cur.spent));
  const cons = rel.querySelector('#consumptionPanel');
  check('consumo e desperdício recolhido dentro de Relatórios, depois do gasto',
    !!cons && cons.tagName === 'DETAILS' && !cons.open
    && rel.innerHTML.indexOf('📊 Gasto do mês') < rel.innerHTML.indexOf('consumptionPanel'));
  check('orçamento em Preços é só resumo (sem formulário) com link para o Início',
    txt.includes('Orçamento do mês') && txt.includes('Ainda dá para gastar') && txt.includes('R$ 95,50')
    && !rel.querySelector('#budgetInput')
    && [...rel.querySelectorAll('button')].some((b) => b.textContent.includes('Ver orçamento no Início')));
  const kinds = ['mensal', 'estoque', 'precos', 'consumo', 'mercados', 'anual'];
  check('6 relatórios PDF no final, gerar + compartilhar como hoje',
    kinds.every((k) => rel.innerHTML.includes("exportReport('" + k + "','save')")
      && rel.innerHTML.includes("exportReport('" + k + "','share')"))
    && rel.innerHTML.indexOf('reportsPanel') > rel.innerHTML.indexOf('Orçamento do mês'));
  check('os 6 relatórios geram documento com os dados atuais',
    kinds.every((k) => { const r = md.buildReport(k, md.currentReportOpts()); return r && r.doc && r.fileName.endsWith('.pdf'); }));
  check('explicação longa dos relatórios recolhida',
    [...rel.querySelectorAll('details.more-details summary')]
      .some((s) => s.textContent.includes('Como funcionam os relatórios')));
  window.close();
}

console.log('== Filtros, mês e busca preservados ao navegar/re-renderizar ==');
{
  const { window, md } = freshDom();
  seedPrices(md);
  md.goPage('precos');
  md.reportFieldChanged('month', '2026-11');
  md.reportFieldChanged('product', 'Arroz');
  md.reportFieldChanged('market', 'Atacadão');
  md.reportFieldChanged('from', '2026-10');
  md.reportFieldChanged('to', '2026-12');
  md.setCheapestListType('feira');
  const before = JSON.stringify(md.currentReportOpts());
  const inp = window.document.getElementById('priceSearchInput');
  inp.value = 'café';
  md.updatePriceSearch();
  window.HTMLElement.prototype.scrollIntoView = function () {};
  for (const id of ['comparar', 'historico', 'relatorios', 'buscar']) md.goToPricesSection(id);
  check('navegar pelas divisões não mexe em filtros/mês/período',
    JSON.stringify(md.currentReportOpts()) === before && md.cheapestListType === 'feira');
  md.render();
  const opts = md.currentReportOpts();
  check('re-render preserva mês, produto, mercado e período selecionados',
    opts.month === '2026-11' && opts.product === 'Arroz' && opts.market === 'Atacadão'
    && opts.from === '2026-10' && opts.to === '2026-12'
    && window.document.getElementById('reportMonthInput').value === '2026-11'
    && window.document.getElementById('reportProductInput').value === 'Arroz'
    && window.document.getElementById('reportMarketInput').value === 'Atacadão');
  check('re-render preserva a busca de compras antigas e o resultado',
    window.document.getElementById('priceSearchInput').value === 'café'
    && window.document.getElementById('priceSearchResults').textContent.includes('Mercado Bom'));
  check('valores idênticos depois de navegar e re-renderizar',
    md.cheapestMarketForList('mercado')[0].total === 23
    && md.monthCompare(opts.month).cur.spent === 0 /* novembro: sem compras, honesto */
    && md.marketSavingsForList('mercado').comparable === 2);
  window.close();
}

console.log('== Sem dados e dado antigo abrem igual ==');
{
  const { window, md } = freshDom();
  md.goPage('precos');
  const html = mainHtml(window);
  check('sem dados: aviso honesto + 4 divisões + relatórios presentes',
    html.includes('Ainda não há preços registrados')
    && ['precosBuscar', 'precosHistorico', 'precosComparar', 'precosRelatorios']
      .every((id) => html.includes('id="' + id + '"'))
    && html.includes('id="reportsPanel"'));
  window.close();
}
{
  /* Dado de antes da fase (formato antigo, sem campos novos). */
  const old = {
    settings: { theme: 'padrao', monthlyBudget: 300 },
    lists: [], stock: [], recipes: [], products: [], movements: [],
    purchases: [{
      id: 'p1', date: '2026-11-10', listType: 'mercado', market: 'Atacadão',
      receiptTotal: 15, discount: 0, totalPaid: 15, expected: 15, difference: 0,
      items: [{ name: 'Café', qty: 1, unit: 'pacote', price: 15 }],
      payments: [{ method: 'pix', amount: 15 }],
    }],
    priceHistory: [{
      id: 'h1', productName: 'Café', market: 'Atacadão', date: '2026-11-10',
      qty: 1, unit: 'pacote', price: 15, packQty: 500, packUnit: 'g',
      refPrice: 30, refUnit: 'kg', listType: 'mercado',
    }],
  };
  const { window, md } = freshDom({ minhaDespensa_v1: JSON.stringify(old) });
  md.goPage('precos');
  const html = mainHtml(window);
  check('dado antigo abre nas divisões novas com os mesmos valores',
    html.includes('Último: R$ 30,00/kg') && html.includes('Últimas conferências no caixa')
    && md.priceStats('Café').lastRef.refPrice === 30
    && md.recentCheckouts(5).length === 1);
  window.close();
}

console.log('== Versão 2.4.7 / v49 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.4.7 e npm test inclui esta suíte',
    pkg.version === '2.4.7' && pkg.scripts.test.includes('test-v236.js'));
  check('build.gradle versionCode 49 / versionName 2.4.7',
    /versionCode 49\b/.test(gradle) && /versionName "2\.4\.7"/.test(gradle));
  check('rodapé e APP_VERSION 2.4.7 (v49)',
    HTML.includes('Versão 2.4.7 (v49)') && HTML.includes("APP_VERSION='2.4.7'"));
  check('artefato do workflow minha-despensa-nova-v2.4.7',
    workflow.includes('name: minha-despensa-nova-v2.4.7'));
  check('nomes do Marcio intactos', HTML.includes('Lista do mês')
    && HTML.includes('O resto deste mês') && HTML.includes('Não tinha'));
}

console.log('\n' + pass + ' checks passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
