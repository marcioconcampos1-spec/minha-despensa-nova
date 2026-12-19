/* Testes automatizados — Minha Despensa v2.4.1 (Fase 6 de 9 da
   reorganização de layout: RECEITAS — acabamento).
   Cartão moderadamente menor (sem descrição longa nem selos
   secundários, que ficam no detalhe; desenho, nome, refeição,
   dificuldade, estado, tem x de y, o que falta, custo estimado e
   botões continuam no cartão, alvos de 44px); "O que cozinhar com
   isto?" recolhido inicialmente (abre ao tocar); ordem sugestões →
   o que cozinhar recolhido → cardápio da semana (mais alto);
   atalho "Ver cardápio da semana" na Lista abrindo o cardápio em
   Receitas; botões de faltantes padronizados ("Jogar o que falta
   na lista") em cartão, detalhe e cardápio. Filtros, favoritas,
   dieta, detalhe, porções, fazer receita com baixa, importar JSON
   com conferência e excluir com confirmação idênticos; nenhum
   cálculo alterado (porções, ingredientes, custo, calorias).
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real.
   Uso: node test/test-v237.js   (exit 0 = tudo passando) */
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
function isoPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
let seq = 0;
function seedPrice(md, name, refPrice, refUnit) {
  seq++;
  const date = isoPlus(-2);
  md.db.priceHistory.push({
    id: 'ph-v237-' + seq, productName: name, date, month: date.slice(0, 7),
    price: refPrice, qty: 1, unit: refUnit, packQty: 1, packUnit: refUnit,
    refPrice, refUnit, market: 'Atacadão', listType: 'mercado',
    purchaseId: null, extra: false, updatedAt: date,
  });
}
/* Cenário: receita completa (descrição, dicas, todos os selos),
   faltando 1 ingrediente com preço parcial conhecido. */
function seedCompleta(md) {
  md.addStockLot({ name: 'Arroz', qty: 2, unit: 'kg', place: 'despensa' });
  md.addStockLot({ name: 'Alho', qty: 3, unit: 'un', place: 'despensa' });
  seedPrice(md, 'Arroz', 5, 'kg');
  seedPrice(md, 'Alho', 2, 'un');
  return md.addRecipe({
    name: 'Arroz de forno leve', meal: 'almoco', difficulty: 'media',
    servings: 2, prepTime: 40, calories: 280,
    diet: true, noFry: true, freeze: true,
    description: 'Arroz soltinho de forno com legumes, leve e rápido para o almoço da semana.',
    tips: 'Deixe descansar 5 minutos antes de servir.',
    instructions: '1. Refogue.\n2. Asse.',
    ingredients: [
      { name: 'Arroz', qty: 1, unit: 'kg' },
      { name: 'Alho', qty: 2, unit: 'un' },
      { name: 'Cheiro-verde', qty: 1, unit: 'maço' },
    ],
  }).recipe;
}

console.log('== Cartão compacto: essencial visível, secundário só no detalhe ==');
{
  const { window, md } = freshDom();
  const r = seedCompleta(md);
  md.toggleFavorite(r.id);
  const av = md.recipeAvailability(r);
  const card = md.recipeCardHtml(r, av);
  check('cartão: desenho, nome e estado (Quase lá)',
    card.includes('🍲') && card.includes('Arroz de forno leve') && card.includes('Quase lá'));
  check('cartão: refeição e dificuldade visíveis',
    card.includes('🍽️ Almoço') && card.includes('>Média<'));
  check('cartão: ingredientes disponíveis x de y e o que falta',
    card.includes('Tem 2 de 3 ingredientes') && card.includes('Falta: Cheiro-verde (1 maço)'));
  check('cartão: custo estimado curto, mesmos números (R$ 9,00 · R$ 4,50 por porção · parcial)',
    card.includes('Custo estimado: R$ 9,00 (R$ 4,50 por porção) · parcial.')
    && md.recipeCardCostText(r) === 'Custo estimado: R$ 9,00 (R$ 4,50 por porção) · parcial.');
  check('cartão: sem descrição longa',
    !card.includes('Arroz soltinho de forno') && !card.includes('recipe-desc'));
  check('cartão: sem selos secundários (dieta/favorita/leve/congelar/calorias/tempo)',
    !card.includes('🥗 Dieta') && !card.includes('⭐ Favorita')
    && !card.includes('sem fritura') && !card.includes('congelar')
    && !card.includes('calorias por porção') && !card.includes('40 minutos'));
  check('cartão: botões de ação (faltantes em destaque, Ver receita, Favorita)',
    card.includes('class="rowbtn primary"') && card.includes('>Jogar o que falta na lista</button>')
    && card.includes('>Ver receita</button>') && card.includes('★ Favorita'));
  check('cartão: estrutura em linhas curtas (head/meta/linhas/ações)',
    card.includes('recipe-card-head') && card.includes('recipe-card-meta')
    && card.includes('recipe-card-line') && card.includes('recipe-card-actions'));
  check('CSS: botões do cartão com alvo de 44px e caixinha 84dvh',
    /\.recipe-card-actions \.rowbtn\{[^}]*min-height:44px/.test(HTML)
    && /\.recipe-scrollbox\{[^}]*max-height:min\(800px,84dvh\)/.test(HTML));
  const detail = md.renderRecipeDetail(r);
  check('detalhe: descrição, dicas e modo de preparo completos',
    detail.includes('Arroz soltinho de forno') && detail.includes('💡 Dicas')
    && detail.includes('Deixe descansar') && detail.includes('Modo de preparo'));
  check('detalhe: todos os selos secundários de volta',
    detail.includes('🥗 Dieta') && detail.includes('⭐ Favorita')
    && detail.includes('sem fritura') && detail.includes('congelar')
    && detail.includes('280 calorias por porção.') && detail.includes('Tempo de preparo: 40 minutos.'));
  check('detalhe: custo completo com cobertura (2 de 3 com preço, quem falta)',
    detail.includes('Custo estimado: R$ 9,00') && detail.includes('2 de 3 ingredientes com preço')
    && detail.includes('custo parcial') && detail.includes('Cheiro-verde'));
  window.close();
}

console.log('== Estados do cartão e custo sem preço ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Ovos', qty: 12, unit: 'un', place: 'geladeira', expires: isoPlus(1) });
  const ok = md.addRecipe({ name: 'Omelete', meal: 'cafe', difficulty: 'facil', ingredientsText: '3 un Ovos' }).recipe;
  const cardOk = md.recipeCardHtml(ok, md.recipeAvailability(ok));
  check('dá para fazer: estado, Fazer receita e aviso curto de validade',
    cardOk.includes('Dá para fazer') && cardOk.includes('>Fazer receita</button>')
    && cardOk.includes('Tem 1 de 1 ingredientes · item vence amanhã')
    && !cardOk.includes('Falta:'));
  check('sem preço conhecido: cartão diz, sem inventar valor',
    cardOk.includes('Custo estimado: sem preço conhecido dos ingredientes.'));
  const falta = md.addRecipe({
    name: 'Banquete', ingredientsText: '1 kg Peito de frango\n500 g Batata\n1 un Cebola\n2 un Alho',
  }).recipe;
  const cardFalta = md.recipeCardHtml(falta, md.recipeAvailability(falta));
  check('falta muito: estado e lista do que falta com quantidades',
    cardFalta.includes('Falta muito') && cardFalta.includes('Tem 0 de 4 ingredientes')
    && cardFalta.includes('Peito de frango (1 kg)') && cardFalta.includes('Alho (2 un)'));
  window.close();
}

console.log('== Ordem da tela e "O que cozinhar com isto?" recolhido ==');
{
  const { window, md } = freshDom();
  const r = seedCompleta(md);
  md.addStockLot({ name: 'Tomate', qty: 4, unit: 'un', place: 'geladeira' });
  md.addRecipe({ name: 'Molho de tomate', meal: 'janta', difficulty: 'facil', ingredientsText: '2 un Tomate' });
  md.setMenuDay('seg', r.id);
  md.goPage('receitas');
  const html = mainHtml(window);
  check('ordem: filtros/ações → Sugestões → O que cozinhar recolhido → Cardápio',
    ordered(html, ['Todas (2)', '＋ Nova receita', '🍲 Sugestões para você',
      'recipe-scrollbox', 'id="cookWithPanel"', '🍅 O que cozinhar com isto?',
      'id="cardapioSemana"', '🗓️ Cardápio da semana']));
  const panel = window.document.getElementById('cookWithPanel');
  check('recolhido inicialmente (details sem open, estado fechado)',
    !!panel && panel.tagName === 'DETAILS' && !panel.open && md.cookWithOpen === false);
  check('função intacta dentro do recolhido (seletor de item do estoque)',
    panel.innerHTML.includes('Escolha um item do estoque')
    && panel.innerHTML.includes('onchange="setCookWith(this.value)"')
    && panel.innerHTML.includes('>Tomate</option>'));
  check('sugestões gerais continuam primeiro (antes do recolhido e do cardápio)',
    html.indexOf('🍲 Sugestões para você') < html.indexOf('id="cookWithPanel"')
    && html.indexOf('id="cookWithPanel"') < html.indexOf('id="cardapioSemana"'));
  /* Abrir ao tocar: summary alterna o estado e o details abre. */
  panel.querySelector('summary').click();
  check('tocar no título abre (estado aberto, details open)',
    md.cookWithOpen === true && window.document.getElementById('cookWithPanel').open === true);
  md.setCookWith('Tomate');
  const html2 = mainHtml(window);
  check('escolher item mostra as receitas dele, painel continua aberto',
    md.cookWithOpen === true && html2.includes('Receitas que usam Tomate:')
    && html2.includes('Molho de tomate')
    && window.document.getElementById('cookWithPanel').open === true);
  check('re-render preserva o painel aberto e a escolha',
    (md.render(), window.document.getElementById('cookWithPanel').open === true)
    && mainHtml(window).includes('Receitas que usam Tomate:'));
  window.document.getElementById('cookWithPanel').querySelector('summary').click();
  check('tocar de novo recolhe, sem apagar a escolha',
    md.cookWithOpen === false && md.cookWith === 'Tomate');
  window.close();
}

console.log('== Atalho do cardápio na Lista ==');
{
  const { window, md } = freshDom();
  const r = seedCompleta(md);
  md.setMenuDay('ter', r.id);
  md.addListItem({ name: 'Batata', qty: 1, unit: 'kg', listType: 'mercado' });
  md.goPage('lista');
  const lista = mainHtml(window);
  check('atalho visível na Lista, logo depois dos comandos',
    lista.includes('class="btn secondary menu-shortcut" onclick="goToWeeklyMenu()">🗓️ Ver cardápio da semana</button>')
    && lista.indexOf('Montar a lista') < lista.indexOf('Ver cardápio da semana')
    && lista.indexOf('Ver cardápio da semana') < lista.indexOf('Adicionar item'));
  check('sem formulário do cardápio duplicado na Lista',
    !lista.includes('id="cardapioSemana"') && !lista.includes('setMenuDayUi')
    && !lista.includes('Um prato por dia'));
  const btn = [...window.document.querySelectorAll('button')]
    .find((b) => b.textContent.includes('Ver cardápio da semana'));
  btn.click();
  check('tocar no atalho troca para Receitas e mostra o cardápio',
    md.page === 'receitas' && mainHtml(window).includes('id="cardapioSemana"')
    && mainHtml(window).includes('🗓️ Cardápio da semana'));
  check('cardápio destacado ao chegar (menu-highlight)',
    window.document.getElementById('cardapioSemana').classList.contains('menu-highlight'));
  check('cardápio aberto é o de sempre (dias, prato escolhido, faltantes)',
    mainHtml(window).includes('Terça-feira') && mainHtml(window).includes('Arroz de forno leve')
    && mainHtml(window).includes('Falta para a semana: Cheiro-verde (1 maço)'));
  /* Lista vazia também tem o atalho (antes do aviso de lista vazia). */
  const vazio = freshDom();
  vazio.md.goPage('lista');
  check('atalho também com a lista vazia',
    mainHtml(vazio.window).includes('Ver cardápio da semana'));
  vazio.window.close();
  window.close();
}

console.log('== Botões de faltantes padronizados (cartão, detalhe, cardápio) ==');
{
  const { window, md } = freshDom();
  const r = seedCompleta(md);
  md.setMenuDay('seg', r.id);
  const card = md.recipeCardHtml(r, md.recipeAvailability(r));
  const detail = md.renderRecipeDetail(r);
  const menu = md.menuHtml();
  check('mesmo nome nos três: "Jogar o que falta na lista"',
    card.includes('>Jogar o que falta na lista</button>')
    && detail.includes('>Jogar o que falta na lista</button>')
    && menu.includes('>Jogar o que falta na lista</button>'));
  check('mesma ação nos três (addMissingToListUi / addMenuMissingUi), sem nome antigo',
    card.includes('onclick="addMissingToListUi(') && detail.includes('onclick="addMissingToListUi(')
    && menu.includes('onclick="addMenuMissingUi()"')
    && !HTML.includes('Falta → lista') && !HTML.includes('Gerar lista do que falta'));
  const res = md.addMissingToList(r);
  check('jogar faltantes continua igual (só o que falta, sem duplicar)',
    res.added === 1 && res.missing === 1
    && md.db.lists.filter((i) => i.name === 'Cheiro-verde').length === 1);
  window.close();
}

console.log('== Filtros combinando, favoritas e dieta idênticos ==');
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Cuscuz do café', meal: 'cafe', difficulty: 'facil', diet: true, ingredientsText: '1 pacote Flocão' });
  md.addRecipe({ name: 'Frango do almoço', meal: 'almoco', difficulty: 'media', diet: true, ingredientsText: '1 kg Peito de frango' });
  const sopa = md.addRecipe({ name: 'Sopa da janta', meal: 'janta', difficulty: 'facil', ingredientsText: '2 un Tomate' }).recipe;
  md.toggleFavorite(sopa.id);
  const nomes = (lista) => lista.map((s) => s.recipe.name).sort().join('|');
  check('aba + refeição + dificuldade combinando',
    nomes(md.recipeSuggestions('dieta', 'almoco', 'media')) === 'Frango do almoço'
    && md.recipeSuggestions('dieta', 'almoco', 'facil').length === 0
    && nomes(md.recipeSuggestions('favoritas', '', 'facil')) === 'Sopa da janta'
    && md.recipeSuggestions('todas', '', '').length === 3);
  md.goPage('receitas');
  md.setRecipeTab('dieta');
  const caixaDieta = window.document.querySelector('.recipe-scrollbox').innerHTML;
  check('aba Dieta mostra só dieta na caixinha, com ordem nova preservada',
    mainHtml(window).includes('🥗 Receitas de dieta')
    && caixaDieta.includes('Cuscuz do café') && caixaDieta.includes('Frango do almoço')
    && !caixaDieta.includes('Sopa da janta')
    && ordered(mainHtml(window), ['🥗 Receitas de dieta', 'id="cookWithPanel"', 'id="cardapioSemana"']));
  window.close();
}

console.log('== Importar JSON com conferência, cálculos e fazer receita ==');
{
  const { window, md } = freshDom();
  md.openRecipeImport();
  window.document.getElementById('recipeImportText').value = JSON.stringify([{
    name: 'Frango importado', servings: 2, meal: 'almoco', difficulty: 'facil',
    description: 'Descrição vinda do JSON, longa o bastante para o cartão não mostrar.',
    ingredients: [{ name: 'Peito de frango', qty: 500, unit: 'g' }],
  }]);
  md.recipeImportFromPaste();
  check('conferência antes de gravar: nada gravado ainda',
    md.db.recipes.length === 0
    && window.document.getElementById('recipeImportBody').innerHTML.includes('Frango importado'));
  const r = md.confirmRecipeImport();
  check('confirmar grava 1 receita, formato JSON intacto',
    r.ok && r.added === 1 && md.db.recipes.length === 1
    && md.db.recipes[0].meal === 'almoco' && md.db.recipes[0].difficulty === 'facil');
  const card = md.recipeCardHtml(md.db.recipes[0], md.recipeAvailability(md.db.recipes[0]));
  check('receita importada no cartão compacto (sem a descrição do JSON)',
    card.includes('Frango importado') && !card.includes('Descrição vinda do JSON'));
  window.close();
}
{
  const { window, md } = freshDom();
  const r = seedCompleta(md);
  check('cálculos idênticos: custo, por porção, cobertura e parcial',
    (() => { const c = md.recipeCost(r); return c.total === 9 && c.perServing === 4.5
      && c.priced === 2 && c.totalIngredients === 3 && c.partial === true; })());
  check('porções recalculam igual (dobrar dobra quantidades e custo)',
    md.scaledIngredients(r, 4)[0].qty === 2 && md.recipeCost(r, 4).total === 18
    && md.recipeCost(r, 4).perServing === 4.5);
  check('calorias guardadas e mostradas no detalhe (280 por porção)',
    r.calories === 280 && md.renderRecipeDetail(r).includes('280 calorias por porção.'));
  md.addStockLot({ name: 'Cheiro-verde', qty: 2, unit: 'maço', place: 'geladeira' });
  const antes = { arroz: md.stockHaveFor('Arroz', 'kg'), alho: md.stockHaveFor('Alho', 'un') };
  const feito = md.cookRecipe(r.id, 2);
  check('fazer receita baixa o estoque igual (FIFO, motivo receita)',
    feito.ok && md.stockHaveFor('Arroz', 'kg') === antes.arroz - 1
    && md.stockHaveFor('Alho', 'un') === antes.alho - 2
    && md.db.movements.some((m) => m.reason === 'receita'));
  const falta = md.cookRecipe(r.id, 4);
  check('fazer sem ingrediente recusa sem baixar nada',
    !falta.ok && falta.error === 'falta' && md.stockHaveFor('Arroz', 'kg') === 1);
  window.close();
}

console.log('== Excluir com confirmação e gesto na caixinha ==');
{
  const { window, md } = freshDom();
  const r = seedCompleta(md);
  md.goPage('receitas');
  md.deleteRecipeUi(encodeURIComponent(r.id));
  check('excluir pede confirmação antes (receita continua lá)',
    window.document.getElementById('confirmModal').classList.contains('open')
    && md.db.recipes.length === 1);
  window.document.getElementById('confirmYesBtn').click();
  check('confirmar exclui a receita', md.db.recipes.length === 0);
  window.close();
}
{
  const { window, md } = freshDom();
  for (let i = 1; i <= 8; i++) {
    md.addRecipe({ name: 'Receita ' + i, meal: 'almoco', difficulty: 'facil', ingredientsText: '2 un Tomate' });
  }
  md.goPage('receitas');
  const box = window.document.querySelector('.recipe-scrollbox');
  const card = box.querySelector('.recipe-card');
  swipe(window, card, 320, 100);
  check('deslize dentro da caixinha não troca de aba', md.page === 'receitas', md.page);
  swipe(window, box, 80, 340);
  check('deslize na caixinha pro outro lado também não', md.page === 'receitas', md.page);
  swipe(window, window.document.querySelector('#main h2'), 320, 100);
  check('deslize no corpo continua trocando de aba', md.page === 'precos', md.page);
  window.close();
}

console.log('== Versão 2.4.3 / v45 consistente e nomes do Marcio ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.4.3 e npm test inclui esta suíte',
    pkg.version === '2.4.3' && pkg.scripts.test.includes('test-v237.js'));
  check('build.gradle versionCode 45 / versionName 2.4.3',
    /versionCode 45\b/.test(gradle) && /versionName "2\.4\.3"/.test(gradle));
  check('rodapé e APP_VERSION 2.4.3 (v45)',
    HTML.includes('Versão 2.4.3 (v45)') && HTML.includes("APP_VERSION='2.4.3'"));
  check('artefato do workflow minha-despensa-nova-v2.4.3',
    workflow.includes('name: minha-despensa-nova-v2.4.3'));
  check('nomes do Marcio intactos ("Lista do mês", "O resto deste mês", "Não tinha")',
    HTML.includes('Lista do mês') && HTML.includes('O resto deste mês') && HTML.includes('Não tinha'));
  check('continuam 6 abas principais (sem sétima aba)',
    (() => { const { window, md } = freshDom(); md.goPage('receitas');
      const n = window.document.querySelectorAll('#sidebar .nav').length;
      window.close(); return n === 6; })());
}

console.log('\nv2.4.1: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
