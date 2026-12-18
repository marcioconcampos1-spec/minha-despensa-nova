/* Testes automatizados — Minha Despensa, Etapa 5 (receitas).
   Roda o www/index.html real num DOM (jsdom) e exercita: o app começa
   sem nenhuma receita (sem receita pronta ou embutida); cadastro, edição
   e remoção de receita; sugestões "Dá para fazer" / "Quase lá" /
   "Falta muito" com priorização do que vence primeiro; "O que cozinhar
   com isto?"; o que falta vai para a lista com quantidade ajustada;
   porções recalculam os ingredientes; fazer receita baixa do estoque
   (FIFO, com movimentação de motivo "receita") e recusa quando falta
   ingrediente; favoritas; cardápio da semana gerando lista só do que
   falta; aba Dieta (só receitas de dieta, calorias, selo sem fritura,
   marmitas para congelar); troca saudável na receita.
   Uso: node test/test-etapa5.js   (exit 0 = tudo passando) */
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
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

function freshDom(storageSeed) {
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  const { window } = dom;
  if (storageSeed) {
    for (const [k, v] of Object.entries(storageSeed)) window.localStorage.setItem(k, v);
    window.__md.db = window.__md.loadData();
  }
  return { dom, window };
}
function todayPlus(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const p = (x) => String(x).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function lot(md, name, extra) {
  const r = md.addStockLot(Object.assign({ name, qty: 1, unit: 'un', place: 'despensa' }, extra || {}));
  if (!r.ok) throw new Error('addStockLot falhou para ' + name + ': ' + (r.error || ''));
  return r.lot;
}
function recipe(md, data) {
  const r = md.addRecipe(Object.assign({ name: 'Receita teste', servings: 4, ingredientsText: '2 un tomate' }, data || {}));
  if (!r.ok) throw new Error('addRecipe falhou: ' + (r.error || ''));
  return r.recipe;
}

(async () => {
  console.log('== App começa sem nenhuma receita ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('nenhuma receita cadastrada', md.db.recipes.length === 0);
    check('cardápio da semana vazio', md.menuPlan().every((s) => s.recipe === null));
    const html = md.renderReceitas();
    check('aba vazia mostra só o convite para cadastrar a primeira', html.indexOf('Nenhuma receita cadastrada') >= 0 && html.indexOf('Cadastre suas receitas') >= 0);
    check('aba vazia não inventa receita', html.indexOf('Dá para fazer') < 0 && html.indexOf('Quase lá') < 0);
    window.close();
  }

  console.log('== Cadastro, edição e remoção de receita ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const noName = md.addRecipe({ name: '', ingredientsText: '2 un tomate' });
    check('sem nome recusa', noName.ok === false);
    const noIng = md.addRecipe({ name: 'Sem nada', ingredientsText: '' });
    check('sem ingrediente recusa', noIng.ok === false);
    const r = recipe(md, {
      name: 'Frango assado', servings: 4, prepTime: 40, calories: 350,
      diet: true, noFry: true, freeze: true,
      ingredientsText: '1 kg frango\n500 g batata\n2 un tomate',
      instructions: 'Tempere e asse por 40 minutos.',
    });
    check('receita cadastrada', md.db.recipes.length === 1);
    check('nome, porções, tempo e calorias guardados', r.name === 'Frango assado' && r.servings === 4 && r.prepTime === 40 && r.calories === 350);
    check('marcas de dieta, sem fritura e congelar guardadas', r.diet === true && r.noFry === true && r.freeze === true);
    check('3 ingredientes com quantidade e unidade', r.ingredients.length === 3 && r.ingredients[0].name === 'frango' && r.ingredients[0].qty === 1 && r.ingredients[0].unit === 'kg');
    check('modo de preparo guardado', r.instructions.indexOf('asse') >= 0);
    check('não começa favorita', r.favorite === false);
    const up = md.updateRecipe(r.id, { name: 'Frango assado com batata', servings: 2, calories: 300 });
    check('edição ok', up.ok === true && up.recipe.name === 'Frango assado com batata' && up.recipe.servings === 2 && up.recipe.calories === 300);
    check('edição mantém ingredientes', up.recipe.ingredients.length === 3);
    check('remoção ok', md.removeRecipe(r.id) === true && md.db.recipes.length === 0);
    window.close();
  }

  console.log('== Sugestões: dá para fazer, quase lá, falta muito ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Tomate', { qty: 4, place: 'geladeira', expires: todayPlus(1) });
    lot(md, 'Arroz', { qty: 2, unit: 'kg', place: 'despensa' });
    const ok1 = recipe(md, { name: 'Salada de tomate', servings: 2, ingredientsText: '2 un tomate' });
    const ok2 = recipe(md, { name: 'Molho de tomate', servings: 2, ingredientsText: '2 un tomate\n1 un alho\n1 un cebola' });
    const ok3 = recipe(md, { name: 'Feijoada', servings: 4, ingredientsText: '1 kg feijao\n500 g carne\n1 un alho\n1 un cebola\n1 un laranja' });
    const av1 = md.recipeAvailability(ok1);
    check('"Dá para fazer" com tudo em casa', av1.status === 'fazer' && md.recipeStatusLabel(av1) === 'Dá para fazer');
    const av2 = md.recipeAvailability(ok2);
    check('"Quase lá" faltando 2 ingredientes', av2.status === 'quase' && md.recipeStatusLabel(av2) === 'Quase lá' && av2.missing.length === 2);
    const av3 = md.recipeAvailability(ok3);
    check('"Falta muito" faltando mais de 2', av3.status === 'falta' && md.recipeStatusLabel(av3) === 'Falta muito' && av3.missing.length === 5);
    const sugg = md.recipeSuggestions('todas');
    check('ordem: dá para fazer primeiro', sugg[0].recipe.id === ok1.id);
    check('ordem: quase lá antes de falta muito', sugg[1].recipe.id === ok2.id && sugg[2].recipe.id === ok3.id);
    check('contagem tem/total', av2.have === 1 && av2.total === 3);
    window.close();
  }

  console.log('== Priorização do que vence primeiro ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Tomate', { qty: 4, place: 'geladeira', expires: todayPlus(1) });
    lot(md, 'Cenoura', { qty: 4, place: 'geladeira', expires: todayPlus(20) });
    const a = recipe(md, { name: 'Sopa de cenoura', servings: 2, ingredientsText: '2 un cenoura' });
    const b = recipe(md, { name: 'Salada de tomate', servings: 2, ingredientsText: '2 un tomate' });
    const sugg = md.recipeSuggestions('todas');
    check('receita com item que vence antes vem primeiro', sugg[0].recipe.id === b.id && sugg[1].recipe.id === a.id);
    check('urgência registrada na disponibilidade', sugg[0].availability.earliestExpiry === 1 && sugg[1].availability.earliestExpiry === 20);
    window.close();
  }

  console.log('== "O que cozinhar com isto?" ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = recipe(md, { name: 'Salada de tomate', servings: 2, ingredientsText: '2 un tomate' });
    recipe(md, { name: 'Sopa de cenoura', servings: 2, ingredientsText: '2 un cenoura' });
    const withTomato = md.recipesByIngredient('Tomate');
    check('tomate casa com a receita sem acento', withTomato.length === 1 && withTomato[0].id === a.id);
    check('item sem receita não casa', md.recipesByIngredient('Arroz').length === 0);
    const html = md.renderReceitas();
    check('seção "O que cozinhar com isto?" na aba', html.indexOf('O que cozinhar com isto?') >= 0);
    window.close();
  }

  console.log('== O que falta vai para a lista com quantidade ajustada ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Tomate', { qty: 1, place: 'geladeira' });
    const r = recipe(md, { name: 'Molho', servings: 2, ingredientsText: '2 un tomate\n1 un alho\n500 g cebola' });
    const res = md.addMissingToList(r);
    check('falta 3 ingredientes (1 tomate parcial + alho + cebola)', res.missing === 3);
    check('3 itens entram na lista', md.db.lists.length === 3);
    const tomatoItem = md.db.lists.find((it) => it.name === 'tomate');
    check('quantidade ajustada: só o que falta (1 tomate)', tomatoItem && tomatoItem.qty === 1 && tomatoItem.unit === 'un');
    const onionItem = md.db.lists.find((it) => it.name === 'cebola');
    check('cebola com 500 g na lista', onionItem && onionItem.qty === 500 && onionItem.unit === 'g');
    const res2 = md.addMissingToList(r);
    check('segunda vez soma na quantidade em vez de duplicar', res2.added === 0 && res2.updated === 3 && md.db.lists.length === 3);
    check('tomate agora com 2 na lista', md.db.lists.find((it) => it.name === 'tomate').qty === 2);
    window.close();
  }

  console.log('== Porções ajustáveis recalculam os ingredientes ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const r = recipe(md, { name: 'Arroz soltinho', servings: 2, ingredientsText: '1 kg arroz\n2 un alho' });
    const half = md.scaledIngredients(r, 1);
    check('metade das porções, metade dos ingredientes', half[0].qty === 0.5 && half[1].qty === 1);
    const double = md.scaledIngredients(r, 4);
    check('dobro das porções, dobro dos ingredientes', double[0].qty === 2 && double[1].qty === 4);
    const base = md.scaledIngredients(r, 2);
    check('porções base não mudam nada', base[0].qty === 1 && base[1].qty === 2);
    const av = md.recipeAvailability(r, 4);
    check('disponibilidade respeita as porções ajustadas', av.ingredients[0].qty === 2);
    window.close();
  }

  console.log('== Fazer receita: baixa FIFO com motivo "receita" ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Ovo', { qty: 6, expires: todayPlus(2) });
    lot(md, 'Ovo', { qty: 6, expires: todayPlus(9) });
    lot(md, 'Tomate', { qty: 2, expires: todayPlus(5) });
    const r = recipe(md, { name: 'Omelete', servings: 2, ingredientsText: '8 un ovo\n1 un tomate' });
    const before = md.db.movements.length;
    const res = md.cookRecipe(r.id, 2);
    check('fazer receita ok', res.ok === true);
    check('baixa parcial FIFO: lote que vence antes some', md.stockLotsFor('Ovo').length === 1 && md.stockLotsFor('Ovo')[0].qty === 4);
    check('tomate baixou de 2 para 1', md.stockTotal('Tomate').qty === 1);
    const newMovs = md.db.movements.slice(before);
    check('movimentações com motivo receita', newMovs.length >= 2 && newMovs.every((m) => m.reason === 'receita'));
    check('movimentação de receita aparece no histórico', md.movementHistory('Ovo').some((m) => m.reason === 'receita'));
    check('lotes zerados saem do estoque ativo', md.stockLotsFor('Ovo').every((l) => l.qty > 0));
    window.close();
  }

  console.log('== Fazer receita recusa quando falta ingrediente ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Ovo', { qty: 2, expires: todayPlus(5) });
    const r = recipe(md, { name: 'Omelete', servings: 2, ingredientsText: '4 un ovo\n1 un tomate' });
    const res = md.cookRecipe(r.id, 2);
    check('recusa sem baixar nada', res.ok === false && res.error === 'falta');
    check('lista o que falta', res.missing.length === 2 && res.missing.some((m) => m.name === 'tomate'));
    check('estoque intacto após a recusa', md.stockTotal('Ovo').qty === 2);
    check('nenhuma movimentação nova', md.db.movements.filter((m) => m.reason === 'receita').length === 0);
    window.close();
  }

  console.log('== Favoritas ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = recipe(md, { name: 'Salada', servings: 2, ingredientsText: '2 un tomate' });
    recipe(md, { name: 'Sopa', servings: 2, ingredientsText: '2 un cenoura' });
    const fav = md.toggleFavorite(a.id);
    check('marca favorita', fav.favorite === true);
    check('aba Favoritas só com a marcada', md.favoriteRecipes().length === 1 && md.favoriteRecipes()[0].id === a.id);
    check('sugestões da aba favoritas filtram', md.recipeSuggestions('favoritas').length === 1);
    const unfav = md.toggleFavorite(a.id);
    check('desmarca favorita', unfav.favorite === false && md.favoriteRecipes().length === 0);
    window.close();
  }

  console.log('== Cardápio da semana: lista só do que falta ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Tomate', { qty: 2, place: 'geladeira' });
    lot(md, 'Arroz', { qty: 1, unit: 'kg', place: 'despensa' });
    const a = recipe(md, { name: 'Salada de tomate', servings: 2, ingredientsText: '2 un tomate' });
    const b = recipe(md, { name: 'Arroz com alho', servings: 2, ingredientsText: '1 kg arroz\n2 un alho' });
    check('cardápio começa vazio', md.menuPlan().every((s) => s.recipe === null));
    md.setMenuDay('seg', a.id);
    md.setMenuDay('ter', b.id);
    md.setMenuDay('qua', b.id);
    check('dia inválido recusa', md.setMenuDay('x', a.id) === false);
    const plan = md.menuPlan();
    check('segunda e terça com prato', plan[0].recipe.id === a.id && plan[1].recipe.id === b.id);
    check('quarta editável: troca o prato', (md.setMenuDay('qua', a.id), md.menuPlan()[2].recipe.id === a.id));
    const missing = md.menuMissing();
    check('só falta tomate e alho (arroz já tem; quarta virou salada, pede 4 tomates)', missing.length === 2 && missing.some((m) => m.name === 'alho' && m.qty === 2) && missing.some((m) => m.name === 'tomate' && m.qty === 2));
    const res = md.addMenuMissingToList();
    check('lista do cardápio só com o que falta', res.added === 2 && md.db.lists.length === 2 && md.db.lists.some((it) => it.name === 'alho') && md.db.lists.some((it) => it.name === 'tomate'));
    check('remover receita limpa o cardápio', (md.removeRecipe(a.id), md.menuPlan()[0].recipe === null && md.menuPlan()[2].recipe === null));
    window.close();
  }

  console.log('== Aba Dieta: só dieta, calorias, selo e marmitas ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const d = recipe(md, {
      name: 'Frango grelhado', servings: 2, diet: true, noFry: true, freeze: true,
      calories: 280, ingredientsText: '500 g frango\n1 un tomate',
    });
    recipe(md, { name: 'Feijoada', servings: 4, ingredientsText: '1 kg feijao\n500 g carne' });
    check('aba Dieta só com receitas de dieta', md.dietRecipes().length === 1 && md.dietRecipes()[0].id === d.id);
    check('sugestões da aba dieta filtram', md.recipeSuggestions('dieta').length === 1);
    check('aba Todas mostra todas', md.recipeSuggestions('todas').length === 2);
    const detail = md.renderRecipeDetail(d);
    check('detalhe mostra calorias por porção', detail.indexOf('280') >= 0 && detail.indexOf('calorias por porção') >= 0);
    check('detalhe mostra selo leve/sem fritura', detail.indexOf('sem fritura') >= 0);
    check('detalhe mostra marmita para congelar', detail.indexOf('congelar') >= 0);
    check('detalhe marca que é receita de dieta', detail.indexOf('Dieta') >= 0);
    const html = md.renderReceitas();
    check('aba Dieta existe com contagem', html.indexOf('Dieta (1)') >= 0);
    check('receita normal não aparece na aba dieta', md.recipeSuggestions('dieta').every((s) => s.recipe.diet === true));
    window.close();
  }

  console.log('== Troca saudável na receita ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const r = recipe(md, { name: 'Molho branco', servings: 2, diet: true, ingredientsText: '200 g manteiga\n1 un alho' });
    const swaps = md.recipeSwaps(r);
    check('manteiga tem troca leve cadastrada', swaps.length === 1 && swaps[0].ingredient === 'manteiga' && swaps[0].tip.indexOf('requeijão light') >= 0);
    const detail = md.renderRecipeDetail(r);
    check('detalhe da dieta mostra a troca', detail.indexOf('requeijão light') >= 0);
    const plain = recipe(md, { name: 'Salada', servings: 2, ingredientsText: '2 un tomate' });
    check('receita sem ingrediente com troca não sugere nada', md.recipeSwaps(plain).length === 0);
    window.close();
  }

  console.log('== Estoque com unidade diferente não inventa equivalência ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    lot(md, 'Tomate', { qty: 1, unit: 'kg', place: 'geladeira' });
    const r = recipe(md, { name: 'Salada', servings: 2, ingredientsText: '2 un tomate' });
    const av = md.recipeAvailability(r);
    check('kg no estoque não cobre un na receita', av.status !== 'fazer' && av.missing.length === 1);
    const r2 = recipe(md, { name: 'Molho', servings: 2, ingredientsText: '500 g tomate' });
    check('g na receita converte com kg do estoque', md.recipeAvailability(r2).status === 'fazer');
    window.close();
  }

  console.log('\n' + pass + ' ok, ' + fail + ' falhou' + (failures.length ? ' — ' + failures.join('; ') : ''));
  process.exit(fail ? 1 : 0);
})();
