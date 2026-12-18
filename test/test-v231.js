/* Testes automatizados — Minha Despensa v2.3.1: os dois pedidos do
   Marcio na tela Receitas.
   1) Marcador de dificuldade para selecionar: chips Todas / Fácil /
      Média / Difícil (com contagens) no mesmo padrão dos de refeição,
      combináveis com as abas (Todas/Dieta/Favoritas) e com o filtro
      de refeição. Receita sem dificuldade aparece em "Todas" e ganha
      o chip "Sem marcar" só quando existe alguma no recorte atual.
   2) Lista de receitas dentro de uma caixinha com rolagem interna
      (altura limitada, umas 4–5 à vista), em vez da tela gigante —
      "O que cozinhar com isto?" e o cardápio ficam logo abaixo.
      Gesto dentro da caixinha ou nos chips de dificuldade nunca
      troca de aba; deslize fora continua trocando.
   Mock/fixture no jsdom, gesto simulado — nenhum teste aqui é no
   aparelho real (a rolagem interna só se confirma no celular).
   Uso: node test/test-v231.js   (exit 0 = tudo passando) */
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
/* Cenário: dificuldades e refeições cruzadas, dieta/favorita e uma
   receita antiga sem dificuldade marcada. */
function seed(md) {
  md.addRecipe({ name: 'Cuscuz fácil do café', meal: 'cafe', difficulty: 'facil', diet: true, ingredientsText: '1 pacote Flocão de milho (cuscuz)' });
  md.addRecipe({ name: 'Frango médio do almoço', meal: 'almoco', difficulty: 'media', diet: true, ingredientsText: '1 kg Peito de frango' });
  md.addRecipe({ name: 'Sopa fácil da janta', meal: 'janta', difficulty: 'facil', ingredientsText: '2 un Tomate' });
  md.addRecipe({ name: 'Bolo difícil do lanche', meal: 'lanche', difficulty: 'dificil', ingredientsText: '1 pacote Farinha de trigo' });
  md.addRecipe({ name: 'Pudim médio', meal: 'sobremesa', difficulty: 'media', ingredientsText: '1 caixinha Leite condensado' });
  md.addRecipe({ name: 'Receita antiga sem marcar', meal: 'almoco', ingredientsText: '2 un Ovos' });
  md.toggleFavorite(md.db.recipes.find((r) => r.name === 'Sopa fácil da janta').id);
  md.toggleFavorite(md.db.recipes.find((r) => r.name === 'Bolo difícil do lanche').id);
}
const nomes = (lista) => lista.map((s) => s.recipe.name).sort();

console.log('== Filtro de dificuldade: lógica combinável ==');
{
  const { window, md } = freshDom();
  seed(md);
  check('sem filtro: as 6, incl. a sem dificuldade marcada',
    md.recipeSuggestions('todas', '', '').length === 6
    && md.recipeSuggestions('todas').length === 6);
  check('fácil: só as 2 fáceis',
    nomes(md.recipeSuggestions('todas', '', 'facil')).join() === 'Cuscuz fácil do café,Sopa fácil da janta');
  check('média: só as 2 médias', md.recipeSuggestions('todas', '', 'media').length === 2);
  check('difícil: só o bolo',
    nomes(md.recipeSuggestions('todas', '', 'dificil')).join() === 'Bolo difícil do lanche');
  check('"sem": só a sem dificuldade marcada',
    nomes(md.recipeSuggestions('todas', '', 'sem')).join() === 'Receita antiga sem marcar');
  check('variações ("Fácil", "medio", "sem marcar") normalizam',
    md.normalizeDifficultyFilter('Fácil') === 'facil'
    && md.normalizeDifficultyFilter('medio') === 'media'
    && md.normalizeDifficultyFilter('sem marcar') === 'sem');
  check('dificuldade desconhecida não esconde nada',
    md.recipeSuggestions('todas', '', 'impossivel').length === 6);
  check('aba Dieta + fácil: só o cuscuz de dieta',
    nomes(md.recipeSuggestions('dieta', '', 'facil')).join() === 'Cuscuz fácil do café');
  check('aba Favoritas + difícil: só o bolo favorito',
    nomes(md.recipeSuggestions('favoritas', '', 'dificil')).join() === 'Bolo difícil do lanche');
  check('refeição + dificuldade: almoço médio é o frango; almoço fácil, nenhum',
    nomes(md.recipeSuggestions('todas', 'almoco', 'media')).join() === 'Frango médio do almoço'
    && md.recipeSuggestions('todas', 'almoco', 'facil').length === 0);
  check('aba + refeição + dificuldade juntos (Dieta, café, fácil)',
    nomes(md.recipeSuggestions('dieta', 'cafe', 'facil')).join() === 'Cuscuz fácil do café');
  window.close();
}

console.log('== Chips de dificuldade na tela: contagens e combinação ==');
{
  const { window, md } = freshDom();
  seed(md);
  const html = md.renderReceitas();
  const iMeal = html.indexOf('class="meal-filter"');
  const iDiff = html.indexOf('diff-filter');
  const iActions = html.indexOf('class="recipe-actions"');
  check('ordem do topo: refeição → dificuldade → ações',
    iMeal >= 0 && iMeal < iDiff && iDiff < iActions);
  check('rótulo "Dificuldade:" fora da fileira rolável',
    html.includes('meal-filter-label">Dificuldade:</span><div class="meal-chips diff-chips">'));
  const diffHtml = html.slice(iDiff, iActions);
  check('chips Todas/Fácil/Média/Difícil/Sem marcar com contagens',
    (diffHtml.match(/class="mealchip diffchip/g) || []).length === 5
    && diffHtml.includes('Todas (6)') && diffHtml.includes('Fácil (2)')
    && diffHtml.includes('Média (2)') && diffHtml.includes('Difícil (1)')
    && diffHtml.includes('Sem marcar (1)'));
  md.setRecipeDifficultyFilter('facil');
  const htmlFacil = md.renderReceitas();
  check('tocar em Fácil filtra a lista e marca o chip (active + aria-pressed)',
    htmlFacil.includes('mealchip diffchip active" aria-pressed="true" onclick="setRecipeDifficultyFilter(\'facil\')"')
    && htmlFacil.includes('Cuscuz fácil do café') && htmlFacil.includes('Sopa fácil da janta')
    && !htmlFacil.includes('Bolo difícil do lanche</span>')
    && htmlFacil.includes('Sugestões para você · Fácil'));
  check('contagens da refeição respeitam a dificuldade (Todas 2, Café 1, Lanche 0)',
    htmlFacil.includes('Todas (2)') && htmlFacil.includes('☕ Café (1)')
    && htmlFacil.includes('🥪 Lanche (0)'));
  md.setRecipeMealFilter('almoco');
  const htmlAlmoco = md.renderReceitas();
  check('almoço + fácil: vazio explicado, sem sumir os chips',
    htmlAlmoco.includes('Nenhuma receita de almoço de dificuldade fácil')
    && htmlAlmoco.includes('diff-filter') && htmlAlmoco.includes('meal-filter'));
  check('contagens da dificuldade respeitam a refeição (almoço: Todas 2, Média 1, Sem marcar 1)',
    htmlAlmoco.includes('Todas (2)') && htmlAlmoco.includes('Média (1)')
    && htmlAlmoco.includes('Sem marcar (1)') && htmlAlmoco.includes('Fácil (0)'));
  md.setRecipeDifficultyFilter('sem');
  const htmlSem = md.renderReceitas();
  check('"Sem marcar" + almoço: só a receita antiga, título sinaliza',
    htmlSem.includes('Receita antiga sem marcar')
    && htmlSem.includes('Sugestões para você · 🍽️ Almoço · Sem marcar'));
  md.setRecipeMealFilter('');
  md.setRecipeTab('dieta');
  const htmlDieta = md.renderReceitas();
  check('aba Dieta + Sem marcar: vazio explicado (as de dieta têm dificuldade)',
    htmlDieta.includes('Nenhuma receita sem dificuldade marcada'));
  md.setRecipeDifficultyFilter('');
  check('voltar para Todas/Todas mostra tudo de novo, incl. sem marcar',
    md.renderReceitas().includes('Receita antiga sem marcar'));
  window.close();
}

console.log('== "Sem marcar" só aparece quando existe receita sem dificuldade ==');
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Omelete fácil', meal: 'cafe', difficulty: 'facil', ingredientsText: '2 un Ovos' });
  md.addRecipe({ name: 'Assado difícil', meal: 'almoco', difficulty: 'dificil', ingredientsText: '1 kg Peito de frango' });
  const html = md.renderReceitas();
  check('tudo marcado: sem chip "Sem marcar" morto na fileira',
    !html.includes('Sem marcar (') && html.includes('Fácil (1)') && html.includes('Média (0)'));
  md.setRecipeDifficultyFilter('sem');
  check('filtro "sem" selecionado sem nenhuma: chip continua visível para desfazer',
    md.renderReceitas().includes('Sem marcar (0)'));
  window.close();
}

console.log('== Caixinha de receitas com rolagem interna ==');
{
  const { window, md } = freshDom();
  for (let i = 1; i <= 30; i++) {
    md.addRecipe({ name: 'Receita ' + String(i).padStart(2, '0'), difficulty: i % 3 === 0 ? 'media' : 'facil', ingredientsText: '2 un Tomate' });
  }
  md.page = 'receitas'; md.render();
  const doc = window.document;
  const box = doc.querySelector('.recipe-scrollbox');
  check('lista de sugestões dentro da caixinha', !!box);
  check('todas as 30 receitas estão dentro da caixinha (nada cortado da lista)',
    box && box.querySelectorAll('.list-row').length === 30);
  check('caixinha acessível (tabindex + região rotulada)',
    !!box && box.getAttribute('tabindex') === '0' && box.getAttribute('role') === 'region');
  check('aviso de rolagem com a contagem quando há muitas',
    doc.body.textContent.includes('30 receitas — role dentro da caixinha'));
  const html = md.renderReceitas();
  check('"O que cozinhar com isto?" e cardápio logo depois da caixinha',
    html.indexOf('recipe-scrollbox') < html.indexOf('O que cozinhar com isto?')
    && html.indexOf('O que cozinhar com isto?') < html.indexOf('Cardápio da semana'));
  check('CSS: altura limitada + rolagem vertical interna (Fase 6: 84dvh, cartão menor, 5 inteiras)',
    /\.recipe-scrollbox\{[^}]*max-height:min\(800px,84dvh\)[^}]*overflow-y:auto/.test(HTML));
  check('CSS: só max-height (com poucas receitas encolhe, sem espaço vazio)',
    !/\.recipe-scrollbox\{[^}]*[^-]height:/.test(HTML.replace(/max-height:[^;]+;/g, '')));
  check('CSS: barra de rolagem fina visível como indicação + variáveis dos temas',
    /\.recipe-scrollbox\{[^}]*border:1px solid var\(--line\)[^}]*background:var\(--input-bg\)[^}]*scrollbar-width:thin/.test(HTML)
    && HTML.includes('.recipe-scrollbox::-webkit-scrollbar-thumb{background:var(--accent-border)'));
  window.close();
}
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Única receita', difficulty: 'facil', ingredientsText: '2 un Ovos' });
  const html = md.renderReceitas();
  check('com 1 receita: caixinha presente, sem aviso de rolagem',
    html.includes('recipe-scrollbox') && !html.includes('role dentro da caixinha'));
  window.close();
}
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Tomate', qty: 4, unit: 'un', place: 'geladeira' });
  for (let i = 1; i <= 8; i++) {
    md.addRecipe({ name: 'Com tomate ' + i, difficulty: 'facil', ingredientsText: '2 un Tomate' });
  }
  md.setCookWith('Tomate');
  const html = md.renderReceitas();
  const cookPart = html.slice(html.indexOf('O que cozinhar com isto?'));
  check('"O que cozinhar com isto?" também usa a caixinha (8 resultados)',
    cookPart.includes('recipe-scrollbox') && cookPart.includes('8 receitas — role dentro da caixinha'));
  check('cardápio da semana fora da caixinha (7 dias fixos)',
    html.indexOf('Cardápio da semana') > html.lastIndexOf('recipe-scrollbox'));
  window.close();
}

console.log('== Gestos: caixinha e chips de dificuldade não trocam de aba ==');
{
  const { window, md } = freshDom();
  seed(md);
  md.page = 'receitas'; md.render();
  const doc = window.document;
  const box = doc.querySelector('.recipe-scrollbox');
  const card = box.querySelector('.list-row');
  swipe(window, card, 320, 100); // horizontal dentro da caixinha
  check('deslizar na horizontal dentro da caixinha: continua em Receitas', md.page === 'receitas', md.page);
  swipe(window, box, 80, 340);
  check('deslizar na caixinha pro outro lado: continua em Receitas', md.page === 'receitas', md.page);
  swipe(window, card, 200, 210, 600, 150); // rolagem vertical da caixinha
  check('rolar a caixinha na vertical: continua em Receitas', md.page === 'receitas', md.page);
  const diffChip = doc.querySelector('.diff-chips .diffchip');
  swipe(window, diffChip, 320, 100);
  check('arrastar chip de dificuldade: continua em Receitas', md.page === 'receitas', md.page);
  swipe(window, doc.querySelector('.diff-chips'), 60, 340);
  check('arrastar a fileira de dificuldade: continua em Receitas', md.page === 'receitas', md.page);
  const chipFacil = [...doc.querySelectorAll('.diffchip')].find((b) => b.textContent.includes('Fácil'));
  chipFacil.click();
  check('toque no chip Fácil seleciona o filtro sem trocar de aba',
    md.recipeDifficultyFilter === 'facil' && md.page === 'receitas', md.recipeDifficultyFilter);
  swipe(window, doc.querySelector('#main h2'), 320, 100);
  check('deslize fora da caixinha/fileiras continua trocando de aba', md.page === 'precos', md.page);
  window.close();
}

console.log('== Versão 2.3.8 / v40 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.3.8 e npm test inclui esta suíte',
    pkg.version === '2.3.8' && pkg.scripts.test.includes('test-v231.js'));
  check('build.gradle versionCode 40 / versionName 2.3.8',
    /versionCode 40\b/.test(gradle) && /versionName "2\.3\.8"/.test(gradle));
  check('rodapé e APP_VERSION 2.3.8 (v40)',
    HTML.includes('Versão 2.3.8 (v40)') && HTML.includes("APP_VERSION='2.3.8'"));
  check('artefato do workflow minha-despensa-nova-v2.3.8',
    workflow.includes('name: minha-despensa-nova-v2.3.8'));
}

console.log('');
console.log('v2.3.1 (dificuldade + caixinha): ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
