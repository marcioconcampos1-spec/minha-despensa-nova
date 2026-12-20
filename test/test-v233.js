/* Testes automatizados — Minha Despensa v2.3.3 (Fase 2 de 9 da
   reorganização de layout: TOPO DA LISTA).
   Os produtos aparecem mais cedo: sub-abas de tipo, área única
   compacta de comandos ("Montar a lista" | "No mercado", rótulos
   visíveis, Pré-lista e Modo mercado em destaque), alerta de
   orçamento quando ativo, "Adicionar item" recolhido logo após os
   comandos, já os itens, e "Orçamento e estimativa" recolhido
   depois dos itens (estado lembrado). Nenhuma função some, nenhum
   cálculo muda, alvos de toque >= 44px, nomes do Marcio intactos.
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real.
   Uso: node test/test-v233.js   (exit 0 = tudo passando) */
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
function mainHtml(window) { return window.document.getElementById('main').innerHTML; }
function ordered(html, parts) {
  let i = -1;
  for (const p of parts) { const j = html.indexOf(p, i + 1); if (j < 0) return false; i = j; }
  return true;
}
function swipe(window, el, x1, x2, y1, y2) {
  function ev(type, x, y) {
    const e = new window.Event(type, { bubbles: true, cancelable: true });
    e.changedTouches = [{ clientX: x, clientY: y }];
    e.touches = type === 'touchend' ? [] : [{ clientX: x, clientY: y }];
    el.dispatchEvent(e);
  }
  ev('touchstart', x1, y1 == null ? 200 : y1);
  ev('touchend', x2, y2 == null ? 200 : y2);
}
function seedList(md) {
  md.addListItem({ name: 'Arroz', qty: 1, unit: 'pacote', price: 10, listType: 'mercado', part: 'mes' });
  md.addListItem({ name: 'Feijão', qty: 2, unit: 'pacote', price: 8, listType: 'mercado', part: 'mes' });
  md.addListItem({ name: 'Leite', qty: 1, unit: 'caixinha', price: 6, listType: 'mercado', part: 'resto' });
}

console.log('== Área única compacta: dois grupos identificados, nada some ==');
{
  const { window, md } = freshDom();
  seedList(md);
  md.goPage('lista');
  const doc = window.document;
  const html = mainHtml(window);
  const areas = doc.querySelectorAll('#main .action-groups');
  check('uma única área de comandos', areas.length === 1);
  const groups = areas[0].querySelectorAll('.action-group');
  check('dois grupos dentro da área, com rótulos visíveis',
    groups.length === 2
    && groups[0].querySelector('h4').textContent === 'Montar a lista'
    && groups[1].querySelector('h4').textContent === 'No mercado');
  check('ordem dos comandos: Pré-lista, próximo mês, repetir | Modo mercado, compartilhar, corredor',
    ordered(html, ['Montar a lista', '📋 Pré-lista', '🗓 Montar lista do próximo mês',
      '🔁 Repetir compra do mês passado', 'No mercado', '🛒 Modo mercado',
      'Compartilhar lista', 'Ordenar por corredor']));
  check('Pré-lista é o botão principal do grupo (destaque, sem esconder)',
    groups[0].querySelector('.toolbar .btn').textContent.includes('📋 Pré-lista')
    && groups[0].querySelector('.toolbar .btn').className === 'btn');
  check('Modo mercado é o primeiro botão do grupo dele (destaque, a um toque)',
    groups[1].querySelector('.toolbar .btn').textContent.includes('🛒 Modo mercado'));
  check('CSS: grupos lado a lado também no celular (sem empilhar em 640px)',
    /\.action-groups\{display:grid;grid-template-columns:1fr 1fr/.test(HTML)
    && !/@media\(max-width:640px\)\{\.action-groups\{grid-template-columns:1fr\}\}/.test(HTML));
  check('CSS: alvos de toque >= 44px e destaque com 48px',
    /\.action-group \.toolbar \.btn\{width:100%;min-height:44px/.test(HTML)
    && /\.action-group \.toolbar \.btn:first-child\{min-height:48px/.test(HTML));
  check('6 sub-abas de tipo continuam no topo',
    doc.querySelectorAll('#main .subtabs .subtab').length === 6);
  window.close();
}

console.log('== Comandos funcionam igual (um toque) ==');
{
  const { window, md } = freshDom();
  seedList(md);
  md.goPage('lista');
  const doc = window.document;
  const btn = (txt) => [...doc.querySelectorAll('#main .action-groups .btn')]
    .find((b) => b.textContent.includes(txt));
  btn('📋 Pré-lista').click();
  check('Pré-lista abre o catálogo', doc.getElementById('preListModal').classList.contains('open'));
  md.closePreList();
  btn('🗓 Montar lista do próximo mês').click();
  check('Montar lista do próximo mês abre a conferência',
    doc.getElementById('nextMonthModal').classList.contains('open'));
  md.closeNextMonthList();
  btn('Ordenar por corredor').click();
  check('Ordenar por corredor liga', md.sortByCorridor === true);
  btn('Ordenar por corredor').click();
  check('Ordenar por corredor desliga', md.sortByCorridor === false);
  check('Compartilhar lista continua ligado ao shareList da aba',
    mainHtml(window).includes('onclick="shareList(\'mercado\')"')
    && md.shareListText('mercado').includes('Lista do mês:'));
  btn('🔁 Repetir compra do mês passado').click();
  check('Repetir compra do mês passado responde sem quebrar a tela',
    md.page === 'lista' && mainHtml(window).includes('Lista do mês'));
  btn('🛒 Modo mercado').click();
  check('Modo mercado liga (classe no body + grupo de montar some)',
    md.marketMode === true && doc.body.classList.contains('market-mode')
    && !mainHtml(window).includes('Montar a lista')
    && mainHtml(window).includes('🛒 Modo mercado'));
  btn('🛒 Modo mercado').click();
  check('Modo mercado desliga e o grupo de montar volta',
    md.marketMode === false && mainHtml(window).includes('📋 Pré-lista'));
  window.close();
}

console.log('== Ordem do topo: itens antes do orçamento/formulário expandidos ==');
{
  const { window, md } = freshDom();
  seedList(md);
  md.goPage('lista');
  const html = mainHtml(window);
  check('sub-abas → comandos → Adicionar item → Lista do mês → item → O resto → orçamento → fechar',
    ordered(html, ['class="subtabs"', 'class="action-groups"', 'id="addItemPanel"',
      '<h3>Lista do mês</h3>', 'Arroz', '<h3>O resto deste mês</h3>', 'Leite',
      'id="listBudgetPanel"', 'class="sticky-checkout"', '✅ Fechar compra']));
  const form = window.document.getElementById('addItemPanel');
  const budget = window.document.getElementById('listBudgetPanel');
  check('formulário recolhido e orçamento recolhido por padrão',
    form.tagName === 'DETAILS' && !form.open && budget.tagName === 'DETAILS' && !budget.open);
  check('resumo do orçamento mostra a estimativa mesmo fechado',
    budget.querySelector('summary').textContent.includes('💰 Orçamento e estimativa da lista — estimativa R$ 32,00'));
  check('nomes do Marcio intactos', html.includes('<h3>Lista do mês</h3>')
    && html.includes('<h3>O resto deste mês</h3>') && html.includes('>Não tinha</button>'));
  window.close();
}

console.log('== Orçamento recolhido: abre, lembra o estado, conteúdo inteiro ==');
{
  const { window, md } = freshDom();
  seedList(md);
  md.goPage('lista');
  const doc = window.document;
  doc.getElementById('listBudgetPanel').querySelector('summary').click();
  check('toque no resumo abre e marca o estado', md.listBudgetOpen === true);
  md.render();
  const budget = doc.getElementById('listBudgetPanel');
  check('continua aberto ao re-renderizar (estado lembrado)', budget.open === true);
  const html = mainHtml(window);
  check('conteúdo completo dentro: estimativa, classificação, campo e salvar',
    html.includes('Estimativa da lista de Mercado: <b>R$ 32,00</b>')
    && html.includes('<b>essencial</b> = não pode faltar')
    && html.includes('Por classificação nesta lista:')
    && html.includes('id="listBudgetInput"')
    && html.includes('Salvar orçamento mensal'));
  check('expandido, o orçamento continua depois dos itens',
    ordered(html, ['Arroz', 'id="listBudgetPanel"', 'Salvar orçamento mensal', 'class="sticky-checkout"']));
  doc.getElementById('listBudgetPanel').querySelector('summary').click();
  md.render();
  check('fecha de novo e lembra fechado',
    md.listBudgetOpen === false && doc.getElementById('listBudgetPanel').open === false);
  window.close();
}

console.log('== Alerta de orçamento visível no topo mesmo recolhido ==');
{
  const { window, md } = freshDom();
  md.db.settings.monthlyBudget = 100;
  md.addListItem({ name: 'Arroz', qty: 1, unit: 'pacote', price: 10, listType: 'mercado' });
  const vinho = md.addListItem({ name: 'Vinho', qty: 2, unit: 'unidade', price: 60, listType: 'mercado' }).item;
  md.setItemPriority(vinho.id, 'opcional');
  md.saveData();
  md.goPage('lista');
  const doc = window.document;
  const html = mainHtml(window);
  const alert = doc.querySelector('#main .budget-alert');
  check('alerta ativo aparece no topo, antes dos itens',
    !!alert && alert.textContent.includes('passa do que resta do orçamento em R$ 30,00')
    && ordered(html, ['class="action-groups"', 'class="budget-alert"', '<h3>Lista do mês</h3>', 'Arroz']));
  check('resumo recolhido também avisa ⚠ acima do orçamento',
    doc.getElementById('listBudgetPanel').querySelector('summary').textContent.includes('⚠ acima do orçamento')
    && !doc.getElementById('listBudgetPanel').open);
  check('cálculo inalterado (estimativa 130, estouro 30)',
    md.listBudgetSummary('mercado').estimated === 130
    && md.listBudgetSummary('mercado').overBy === 30);
  [...alert.querySelectorAll('button')].find((b) => b.textContent.includes('Ver orçamento')).click();
  check('"Ver orçamento" abre a seção recolhida',
    md.listBudgetOpen === true && doc.getElementById('listBudgetPanel').open === true);
  // sem estouro, sem alerta
  md.updateListItem(vinho.id, { qty: 1 });
  md.goPage('lista');
  check('sem estouro o alerta some (nada de aviso morto)',
    !doc.querySelector('#main .budget-alert')
    && !doc.getElementById('listBudgetPanel').querySelector('summary').textContent.includes('⚠'));
  window.close();
}

console.log('== Formulário acessível logo após os comandos ==');
{
  const { window, md } = freshDom();
  seedList(md);
  md.goPage('lista');
  const doc = window.document;
  const form = doc.getElementById('addItemPanel');
  check('botão claro "➕ Adicionar item — Mercado" recolhido',
    form.querySelector('summary').textContent.includes('➕ Adicionar item — Mercado') && !form.open);
  form.querySelector('summary').click();
  md.render();
  check('abre e continua aberto ao re-renderizar',
    md.addFormOpen === true && doc.getElementById('addItemPanel').open === true);
  check('"Mais detalhes" continua recolhido dentro dele',
    !!doc.querySelector('#addItemPanel details.more-details')
    && !doc.querySelector('#addItemPanel details.more-details').open);
  doc.getElementById('newItemName').value = 'Macarrão';
  doc.getElementById('newItemQty').value = '3';
  md.addItemFromForm();
  check('adicionar pelo formulário funciona igual',
    md.db.lists.some((i) => i.name === 'Macarrão' && i.qty === 3));
  window.close();
}

console.log('== Gestos: sub-abas não trocam de aba; corpo troca ==');
{
  const { window, md } = freshDom();
  seedList(md);
  md.goPage('lista');
  const doc = window.document;
  swipe(window, doc.querySelector('#main .subtabs .subtab'), 320, 100);
  check('deslize sobre sub-aba de tipo fica na Lista', md.page === 'lista');
  swipe(window, doc.querySelector('#main .subtabs'), 60, 340);
  check('deslize na fileira das sub-abas fica na Lista', md.page === 'lista');
  swipe(window, doc.querySelector('#main h2'), 320, 100);
  check('deslize no corpo continua trocando de aba', md.page === 'estoque');
  window.close();
}

console.log('== Fechamento intacto e lista vazia igual ==');
{
  const { window, md } = freshDom();
  seedList(md);
  md.toggleListItem(md.db.lists[0].id);
  md.goPage('lista');
  const html = mainHtml(window);
  check('barra fixa com total previsto, estimativa e marcados',
    html.includes('class="sticky-checkout"')
    && html.includes('Total previsto: R$ 32,00')
    && html.includes('Estimativa da lista: R$ 32,00 (3 de 3 com preço)')
    && html.includes('Marcados (1): R$ 10,00')
    && html.includes('✅ Fechar compra'));
  check('CSS do Fechar compra continua sticky embaixo (sem cobrir o último item)',
    /\.sticky-checkout\{position:sticky;bottom:10px/.test(HTML));
  md.openCheckout();
  check('Fechar compra abre a conferência',
    window.document.getElementById('checkoutModal').classList.contains('open'));
  window.close();
}
{
  const { window, md } = freshDom();
  md.goPage('lista');
  const html = mainHtml(window);
  check('lista vazia: comandos e formulário presentes, sem orçamento nem fechar',
    html.includes('Montar a lista') && html.includes('➕ Adicionar item — Mercado')
    && !html.includes('id="listBudgetPanel"') && !html.includes('✅ Fechar compra'));
  window.close();
}

console.log('== Versão 2.4.5 / v47 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.4.5 e npm test inclui esta suíte',
    pkg.version === '2.4.5' && pkg.scripts.test.includes('test-v233.js'));
  check('build.gradle versionCode 47 / versionName 2.4.5',
    /versionCode 47\b/.test(gradle) && /versionName "2\.4\.5"/.test(gradle));
  check('rodapé e APP_VERSION 2.4.5 (v47)',
    HTML.includes('Versão 2.4.5 (v47)') && HTML.includes("APP_VERSION='2.4.5'"));
  check('artefato do workflow minha-despensa-nova-v2.4.5',
    workflow.includes('name: minha-despensa-nova-v2.4.5'));
}

console.log('');
console.log('v2.3.3 (Fase 2 — topo da Lista): ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
