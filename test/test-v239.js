/* Testes automatizados — Minha Despensa v2.4.0 (Fase 8 de 9 da
   reorganização de layout: INÍCIO E CAMADAS GERAIS). Orçamento do
   Início com números separados; avisos de validade/estoque tocáveis
   abrindo o produto no Estoque, hoje/amanhã com destaque maior e
   motivos de "Está acabando" separados; seletor de mês global
   identificado no cabeçalho, com aviso de mês não atual e período
   em Início/Preços; voltar do Android (janela → detalhe → padrão) e
   deslize no detalhe sem trocar de aba; toast embaixo sem cobrir o
   tocado. Nenhuma função removida, nenhum cálculo alterado, nomes
   do Marcio intactos.
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real
   (voltar do Android e gesto real só confirmam no aparelho).
   Uso: node test/test-v239.js   (exit 0 = tudo passando) */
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
    beforeParse(window) {
      if (seed) window.localStorage.setItem('minhaDespensa_v1', JSON.stringify(seed));
    },
  });
  return { dom, window: dom.window, md: dom.window.__md };
}
function mainHtml(window) { return window.document.getElementById('main').innerHTML; }
function ordered(html, parts) {
  let last = -1;
  for (const part of parts) {
    const i = html.indexOf(part, last + 1);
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
function isoPlus(days) {
  const d = new Date(); d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function seedPurchase(md, total, monthStr) {
  md.db.purchases.push({
    id: 'pu-' + Math.random().toString(36).slice(2, 8),
    date: monthStr + '-05', month: monthStr, listType: 'mercado',
    market: 'Mercado Bom', totalPaid: total, receiptTotal: total,
    discount: 0, expected: total, difference: 0,
    payments: [{ method: 'pix', amount: total }],
    items: [{ name: 'Arroz', qty: 1, unit: 'kg', price: total }],
  });
}

(async () => {

console.log('== Início: orçamento com números separados ==');
{
  const { window, md } = freshDom();
  md.db.settings.monthlyBudget = 1000;
  seedPurchase(md, 250.5, md.currentMonth());
  seedPurchase(md, 400, md.prevMonthStr(md.currentMonth()));
  md.addStockLot({ name: 'Arroz', qty: 5, unit: 'kg', place: 'despensa' });
  md.saveData(); md.page = 'inicio'; md.render();
  const html = mainHtml(window);
  const s = md.monthSummary(md.currentMonth());
  check('valores iguais aos do cálculo (orçamento/gasto/restante)',
    s.budget === 1000 && s.spent === 250.5 && s.remaining === 749.5, JSON.stringify(s));
  check('três caixas separadas: Orçamento, Gasto, Ainda dá para gastar',
    ordered(html, ['budget-numbers', '>Orçamento</span>', 'R$ 1000,00',
      '>Gasto</span>', 'R$ 250,50', 'Ainda dá para gastar</span>', 'R$ 749,50']));
  check('sem frase corrida com quatro informações',
    !html.includes('Orçamento mensal: R$') && !html.includes('Ainda dá para gastar: R$'));
  check('mês passado em linha própria e período indicado',
    html.includes('Mês passado: R$ 400,00')
    && html.includes('Período: ' + md.monthLabel(md.currentMonth())));
  check('Ajustar orçamento continua no painel', html.includes('Ajustar orçamento'));
  window.close();
}
{
  const { window, md } = freshDom();
  md.db.settings.monthlyBudget = 100;
  seedPurchase(md, 130, md.currentMonth());
  md.saveData(); md.page = 'inicio'; md.render();
  const html = mainHtml(window);
  check('estourado: título de alerta e caixa "Passou do orçamento em" separada',
    html.includes('⚠ Passou do orçamento')
    && html.includes('Passou do orçamento em</span><span class="bv">R$ 30,00')
    && html.includes('budget-num over'));
  window.close();
}
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Arroz', qty: 5, unit: 'kg', place: 'despensa' });
  md.saveData(); md.page = 'inicio'; md.render();
  const html = mainHtml(window);
  check('sem orçamento: texto honesto e período, sem número inventado',
    html.includes('ainda não definiu um orçamento mensal')
    && html.includes('Período: ' + md.monthLabel(md.currentMonth())));
  window.close();
}

console.log('== Início: avisos tocáveis abrem o produto no Estoque ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Leite', qty: 2, unit: 'un', place: 'geladeira', expires: isoPlus(0) });
  md.addStockLot({ name: 'Iogurte', qty: 3, unit: 'un', place: 'geladeira', expires: isoPlus(1) });
  md.addStockLot({ name: 'Queijo', qty: 1, unit: 'un', place: 'geladeira', expires: isoPlus(2) });
  md.saveData(); md.page = 'inicio'; md.render();
  const rows = [...window.document.querySelectorAll('[data-aviso-produto]')];
  const leite = rows.find((r) => r.getAttribute('data-aviso-produto') === 'Leite');
  const iogurte = rows.find((r) => r.getAttribute('data-aviso-produto') === 'Iogurte');
  const queijo = rows.find((r) => r.getAttribute('data-aviso-produto') === 'Queijo');
  check('avisos de validade são botões tocáveis (≥44px no CSS)',
    !!leite && leite.tagName === 'BUTTON' && HTML.includes('.aviso-row{')
    && /min-height:52px/.test(HTML));
  check('vence hoje e amanhã com destaque maior (urgente + selo)',
    leite.classList.contains('urgent') && leite.textContent.includes('⚠ Vence hoje')
    && iogurte.classList.contains('urgent') && iogurte.textContent.includes('⚠ Vence amanhã'));
  check('vence em 2 dias sem o destaque de urgência',
    !!queijo && !queijo.classList.contains('urgent')
    && queijo.textContent.includes('Vence em 2 dias'));
  md.stockSearch = 'xyz'; md.stockPlaceFilter = 'congelador';
  leite.click();
  check('tocar troca para o Estoque e limpa busca/filtro',
    md.page === 'estoque' && md.stockSearch === '' && md.stockPlaceFilter === 'todos');
  const card = [...window.document.querySelectorAll('[data-stock-card]')]
    .find((c) => c.getAttribute('data-stock-name') === 'Leite');
  check('cartão do produto expandido e destacado ao chegar',
    !!card && card.classList.contains('expanded')
    && card.classList.contains('stock-highlight')
    && md.expandedStockCards[md.normText('Leite')] === true);
  window.close();
}

console.log('== Está acabando: motivos separados ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Açúcar', qty: 2, unit: 'kg', place: 'despensa', expires: isoPlus(90) });
  md.setMinStock('Açúcar', 3);
  md.addStockLot({ name: 'Leite', qty: 3, unit: 'un', place: 'geladeira', expires: isoPlus(90) });
  md.setForecastSettings('Leite', { dailyQty: 1 });
  md.addStockLot({ name: 'Café', qty: 1, unit: 'un', place: 'despensa', expires: isoPlus(90) });
  md.saveData(); md.page = 'inicio'; md.render();
  const html = mainHtml(window);
  check('grupos separados: abaixo do mínimo × previsão de consumo',
    ordered(html, ['⚠️ Está acabando', '📉 Abaixo da quantidade mínima (1)', 'Açúcar',
      '📈 Pela previsão de consumo (1)', 'Leite']));
  check('motivo da previsão escrito no item',
    html.includes('Pela previsão: dura cerca de 3 dia(s)'));
  check('pouco estoque sem mínimo/previsão em grupo próprio, sem rótulo errado',
    html.includes('📦 Pouco estoque (1)') && html.includes('Café'));
  check('Jogar na lista continua na seção', html.includes('Jogar na lista'));
  const leite = [...window.document.querySelectorAll('[data-aviso-produto]')]
    .find((r) => r.getAttribute('data-aviso-produto') === 'Leite');
  leite.click();
  check('tocar no item da previsão abre o produto no Estoque',
    md.page === 'estoque' && md.expandedStockCards[md.normText('Leite')] === true);
  window.close();
}

console.log('== Cabeçalho: seletor de mês identificado ==');
{
  const { window, md } = freshDom();
  md.db.settings.monthlyBudget = 900;
  md.addStockLot({ name: 'Arroz', qty: 5, unit: 'kg', place: 'despensa' });
  md.saveData();
  md.render();
  const doc = window.document;
  check('um seletor só, no cabeçalho, com calendário e rótulo',
    doc.querySelectorAll('input[type="month"]').length === 1
    && !!doc.querySelector('header #monthFilter')
    && doc.querySelector('header').textContent.includes('📅')
    && doc.querySelector('header').textContent.includes('Mês consultado'));
  check('mês e ano sempre visíveis por escrito',
    doc.getElementById('monthFilterLabel').textContent === md.monthLabel(md.currentMonth()));
  check('no mês atual, aviso de outro mês escondido',
    doc.getElementById('monthOtherNotice').hidden === true);
  const prev = md.prevMonthStr(md.currentMonth());
  const mf = doc.getElementById('monthFilter');
  mf.value = prev;
  mf.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('mês anterior: aviso discreto aparece e rótulo acompanha',
    doc.getElementById('monthOtherNotice').hidden === false
    && doc.getElementById('monthOtherNotice').textContent.includes('não é o mês atual')
    && doc.getElementById('monthFilterLabel').textContent === md.monthLabel(prev));
  md.page = 'inicio'; md.render();
  check('período indicado no Início com o mês consultado',
    mainHtml(window).includes('Período: ' + md.monthLabel(prev)));
  md.goPage('precos');
  check('período indicado em Preços (título e orçamento-resumo)',
    mainHtml(window).includes('período: ' + md.monthLabel(prev))
    && mainHtml(window).includes('Período: ' + md.monthLabel(prev)));
  doc.getElementById('monthOtherNotice').click();
  check('tocar no aviso volta ao mês atual e o aviso some',
    md.month === md.currentMonth()
    && doc.getElementById('monthOtherNotice').hidden === true
    && doc.getElementById('monthFilter').value === md.currentMonth());
  window.close();
}

console.log('== Voltar: janela → detalhe → padrão ==');
{
  const { window, md } = freshDom();
  const r = md.addRecipe({ name: 'Frango assado', servings: 4,
    ingredients: [{ name: 'Frango', qty: 1, unit: 'kg' }] });
  const rec = r.recipe || md.db.recipes[0];
  md.saveData();
  md.goPage('receitas');
  md.openRecipeDetail(encodeURIComponent(rec.id));
  check('detalhe de receita aberto, botão visual continua',
    md.detailOpen() === true && mainHtml(window).includes('← Voltar para Receitas'));
  window.document.getElementById('confirmModal').classList.add('open');
  check('com janela aberta, voltar fecha a janela e fica no detalhe',
    md.handleAndroidBack() === true
    && !window.document.getElementById('confirmModal').classList.contains('open')
    && md.detailOpen() === true && md.page === 'receitas');
  check('sem janela, voltar retorna à lista da aba',
    md.handleAndroidBack() === true && md.recipeDetailId === ''
    && md.page === 'receitas' && mainHtml(window).includes('Sugestões'));
  check('sem detalhe, voltar é o padrão (false = sair, como já era)',
    md.handleAndroidBack() === false && md.page === 'receitas');
  window.close();
}
{
  const { window, md } = freshDom();
  md.db.priceHistory.push({ id: 'ph1', productName: 'Arroz', market: 'Mercado Bom',
    date: isoPlus(-3), month: md.currentMonth(), qty: 1, unit: 'kg', price: 6,
    packQty: 1, packUnit: 'kg', listType: 'mercado' });
  md.saveData();
  md.goPage('precos');
  md.openPriceProduct(encodeURIComponent('Arroz'));
  check('detalhe de Preços aberto, botão visual continua',
    md.detailOpen() === true && mainHtml(window).includes('← Voltar para Preços'));
  check('voltar retorna às divisões de Preços',
    md.handleAndroidBack() === true && md.pricesProduct === ''
    && mainHtml(window).includes('🔎 Buscar'));
  check('MainActivity pergunta ao JS sem plugin novo (6 plugins)',
    fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/com/marcioconcampos/minhadespensa2/MainActivity.java'), 'utf8')
      .includes('__mdHandleBack')
    && JSON.parse(fs.readFileSync(path.join(ROOT, 'android/app/src/main/assets/capacitor.plugins.json'), 'utf8')).length === 6);
  window.close();
}

console.log('== Deslize no detalhe sem trocar de aba ==');
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Bolo', servings: 4,
    ingredients: [{ name: 'Farinha', qty: 1, unit: 'kg' }] });
  const rec = md.db.recipes[0];
  md.saveData();
  md.goPage('receitas');
  md.openRecipeDetail(encodeURIComponent(rec.id));
  const main = window.document.getElementById('main');
  swipe(window, main, 320, 120);
  check('deslizar para a esquerda no detalhe não pula de aba',
    md.page === 'receitas' && md.detailOpen() === true);
  swipe(window, main, 80, 300);
  check('deslizar para a direita no detalhe volta para a lista',
    md.page === 'receitas' && md.recipeDetailId === '');
  swipe(window, main, 320, 120);
  check('fora do detalhe, deslize no corpo continua trocando de aba',
    md.page === 'precos');
  window.close();
}

console.log('== Proteções intactas: fileiras/caixinha e não salvo ==');
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Sopa', servings: 2,
    ingredients: [{ name: 'Batata', qty: 2, unit: 'un' }] });
  md.saveData();
  md.goPage('receitas');
  const box = window.document.querySelector('.recipe-scrollbox');
  check('caixinha de receitas existe para o teste de gesto', !!box);
  if (box) swipe(window, box, 320, 120);
  check('deslize na caixinha não troca de aba', md.page === 'receitas');
  const chips = window.document.querySelector('.meal-chips');
  if (chips) swipe(window, chips, 320, 120);
  check('deslize na fileira de chips não troca de aba', md.page === 'receitas');
  window.close();
}
{
  const { window, md } = freshDom();
  md.goPage('ajustes');
  const b = window.document.getElementById('budgetInput');
  b.value = '777';
  b.dispatchEvent(new window.Event('input', { bubbles: true }));
  check('alteração não salva continua barrando a troca de aba',
    md.goPage('inicio') === false && md.page === 'ajustes'
    && window.document.getElementById('unsavedModal').classList.contains('open'));
  check('voltar fecha o aviso ficando em Ajustes (Ficar aqui)',
    md.handleAndroidBack() === true && md.page === 'ajustes'
    && !window.document.getElementById('unsavedModal').classList.contains('open'));
  window.close();
}

console.log('== Toast sem cobrir o tocado ==');
{
  const { window, md } = freshDom();
  md.showToast('Guardado no estoque.');
  const t = window.document.getElementById('toast');
  check('mensagem de sucesso clara e visível',
    t.textContent === 'Guardado no estoque.' && t.classList.contains('show'));
  check('toast embaixo (não no centro) e sem bloquear toque',
    /\.toast\{[^}]*bottom:calc\(16px/.test(HTML)
    && /\.toast\{[^}]*pointer-events:none/.test(HTML)
    && !/\.toast\{[^}]*top:50%/.test(HTML));
  window.close();
}

console.log('== Rodapé, identidade e dado antigo ==');
{
  const seed = {
    settings: { ownerName: 'Márcio Campos', theme: 'feira', monthlyBudget: 800 },
    lists: [], purchases: [], stockLots: [], products: [], recipes: [],
    priceHistory: [], movements: [], weeklyMenu: {},
  };
  const { window, md } = freshDom(seed);
  md.addStockLot({ name: 'Arroz', qty: 4, unit: 'kg', place: 'despensa', expires: isoPlus(60) });
  seedPurchase(md, 200, md.currentMonth());
  md.saveData(); md.page = 'inicio'; md.render();
  const html = mainHtml(window);
  check('dado antigo abre igual: orçamento e gasto preservados',
    html.includes('R$ 800,00') && html.includes('R$ 200,00')
    && html.includes('Ainda dá para gastar</span><span class="bv">R$ 600,00'));
  check('tema antigo aplicado (Feira)',
    window.document.documentElement.getAttribute('data-theme') === 'feira');
  const body = window.document.body.innerHTML;
  check('rodapé: privacidade, Criado por com nome em destaque, versão nova',
    body.includes('Seus dados ficam salvos neste aparelho.')
    && body.includes('Criado por <strong>Márcio ConCampos</strong> • 2026')
    && body.includes('Versão 2.4.0 (v42)'));
  check('logo interno igual ao da tela inicial (img/app-icon.png)',
    body.includes('img/app-icon.png'));
  check('atalhos do Início com nomes padronizados',
    html.includes('Ver lista atual') && html.includes('Repetir compra do mês passado'));
  check('nomes do Marcio intactos no código',
    HTML.includes('Lista do mês') && HTML.includes('O resto deste mês')
    && HTML.includes('Não tinha'));
  window.close();
}
{
  const { window, md } = freshDom();
  md.page = 'inicio'; md.render();
  check('estado vazio do Início preservado',
    mainHtml(window).includes('Nada por aqui ainda')
    && mainHtml(window).includes('Montar minha primeira lista'));
  window.close();
}

console.log('== Versão 2.4.0 / v42 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github/workflows/build-apk.yml'), 'utf8');
  check('package.json 2.4.0 e npm test inclui esta suíte',
    pkg.version === '2.4.0' && pkg.scripts.test.includes('test-v239.js'));
  check('build.gradle versionCode 42 / versionName 2.4.0',
    /versionCode 42\b/.test(gradle) && /versionName "2\.4\.0"/.test(gradle));
  check('rodapé e APP_VERSION 2.4.0 (v42)',
    HTML.includes('Versão 2.4.0 (v42)') && HTML.includes("APP_VERSION='2.4.0'"));
  check('artefato do workflow minha-despensa-nova-v2.4.0',
    workflow.includes('name: minha-despensa-nova-v2.4.0'));
  check('6 abas, sem sétima', (HTML.match(/\{id:'(inicio|lista|estoque|receitas|precos|ajustes)'/g) || []).length === 6);
}

console.log('\n' + pass + ' passaram, ' + fail + ' falharam');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})();
