/* Testes automatizados — Minha Despensa v2.3.1: categorias de
   refeição nas receitas (café/almoço/janta/lanche/sobremesa) com
   filtro combinável com as abas Todas/Dieta/Favoritas, e estrutura
   mais elaborada para receitas do ChatGPT (description, difficulty,
   tips e note do ingrediente — todos exibidos no app).
   Compatibilidade: receita/JSON/backup antigos sem os campos novos
   continuam funcionando; mesclar backup antigo não apaga os campos
   novos da receita atual. O exemplo real vem do arquivo
   estrutura-receitas-para-chatgpt.txt (extraído na hora).
   Nenhum teste aqui é no aparelho real.
   Uso: node test/test-v220.js   (exit 0 = tudo passando) */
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
function recipe(name, extra) {
  return Object.assign({
    name, servings: 2, prepTime: 30, calories: 320,
    diet: false, noFry: false, freeze: false, favorite: false,
    instructions: '1. Faça.\n2. Sirva.',
    ingredients: [{ name: 'Peito de frango', qty: 400, unit: 'g' }],
  }, extra || {});
}
const ELABORADA = () => recipe('Frango elaborado', {
  meal: 'almoco', difficulty: 'media',
  description: 'Frango dourado com legumes, leve e rápido.',
  tips: 'Deixe descansar 5 minutos antes de fatiar.',
  diet: true,
  ingredients: [
    { name: 'Peito de frango', qty: 400, unit: 'g', note: 'em filés' },
    { name: 'Cebola', qty: 1, unit: 'un', note: 'picada' },
    { name: 'Sal', qty: 5, unit: 'g' },
  ],
});

console.log('== Categoria de refeição: valores e variações toleradas ==');
{
  const { window, md } = freshDom();
  const casos = [
    ['cafe', 'cafe'], ['café', 'cafe'], ['Café da manhã', 'cafe'],
    ['cafe da manha', 'cafe'], ['CAFÉ', 'cafe'],
    ['almoco', 'almoco'], ['almoço', 'almoco'], ['ALMOÇO', 'almoco'],
    ['janta', 'janta'], ['jantar', 'janta'], ['Jantar', 'janta'],
    ['lanche', 'lanche'], ['Lanche da tarde', 'lanche'],
    ['sobremesa', 'sobremesa'], ['Sobremesa', 'sobremesa'],
    ['brunch', ''], ['', ''], [null, ''], [42, ''], ['qualquer', ''],
  ];
  check('normalizeMeal: padrão, acento, maiúscula e variações do ChatGPT',
    casos.every(([v, esp]) => md.normalizeMeal(v) === esp),
    JSON.stringify(casos.map(([v]) => [v, md.normalizeMeal(v)])));
  check('5 categorias na ordem do filtro (café, almoço, janta, lanche, sobremesa)',
    md.RECIPE_MEALS.map((m) => m.id).join(',') === 'cafe,almoco,janta,lanche,sobremesa'
    && md.RECIPE_MEALS.map((m) => m.label).join(',') === 'Café,Almoço,Janta,Lanche,Sobremesa');
  const r = md.normalizeRecipe(recipe('Com variação', { meal: 'Café da manhã' }));
  check('receita com "Café da manhã" normaliza para cafe', r && r.meal === 'cafe');
  const sem = md.normalizeRecipe(recipe('Sem categoria'));
  check('receita sem categoria continua válida, campo ausente',
    !!sem && !('meal' in sem));
  const desconhecida = md.normalizeRecipe(recipe('Categoria estranha', { meal: 'brunch' }));
  check('categoria desconhecida vira sem categoria, sem descartar a receita',
    !!desconhecida && !('meal' in desconhecida) && desconhecida.name === 'Categoria estranha');
  window.close();
}

console.log('== Dificuldade, descrição, dicas e note: normalização ==');
{
  const { window, md } = freshDom();
  check('normalizeDifficulty aceita acento/maiúscula',
    md.normalizeDifficulty('fácil') === 'facil'
    && md.normalizeDifficulty('Média') === 'media'
    && md.normalizeDifficulty('DIFÍCIL') === 'dificil'
    && md.normalizeDifficulty('media') === 'media'
    && md.normalizeDifficulty('impossível') === ''
    && md.normalizeDifficulty(null) === '');
  const r = md.normalizeRecipe(ELABORADA());
  check('campos elaborados preservados na normalização',
    r.meal === 'almoco' && r.difficulty === 'media'
    && r.description.includes('Frango dourado')
    && r.tips.includes('descansar')
    && r.ingredients[0].note === 'em filés'
    && r.ingredients[1].note === 'picada'
    && !('note' in r.ingredients[2]));
  const invalida = md.normalizeRecipe(recipe('Dificuldade estranha', {
    difficulty: 'impossível', description: 42, tips: { x: 1 },
    ingredients: [{ name: 'Ovos', qty: 2, unit: 'un', note: 99, extra: 'some' }],
  }));
  check('inválidos são descartados sem derrubar a receita',
    !!invalida && !('difficulty' in invalida) && !('description' in invalida)
    && !('tips' in invalida) && !('note' in invalida.ingredients[0])
    && !('extra' in invalida.ingredients[0]));
  const longa = md.normalizeRecipe(recipe('Textos longos', {
    description: 'd'.repeat(500), tips: 't'.repeat(3000),
    ingredients: [{ name: 'Ovos', qty: 2, unit: 'un', note: 'n'.repeat(200) }],
  }));
  check('limites de tamanho: description 240, tips 2000, note 80',
    longa.description.length === 240 && longa.tips.length === 2000
    && longa.ingredients[0].note.length === 80);
  const espacos = md.normalizeRecipe(recipe('Espaços', {
    description: '  só espaços ao redor  ', tips: '   ',
  }));
  check('texto aparado; só espaços vira campo ausente',
    espacos.description === 'só espaços ao redor' && !('tips' in espacos));
  window.close();
}

console.log('== Filtro por refeição combinando com as abas ==');
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Cuscuz do café', meal: 'cafe', diet: true, ingredientsText: '1 pct Flocão de milho (cuscuz)' });
  md.addRecipe({ name: 'Frango do almoço', meal: 'almoco', diet: true, ingredientsText: '1 kg Peito de frango' });
  md.addRecipe({ name: 'Sopa da janta', meal: 'janta', ingredientsText: '2 un Tomate' });
  md.addRecipe({ name: 'Bolo do lanche', meal: 'lanche', ingredientsText: '1 pct Farinha de trigo' });
  md.addRecipe({ name: 'Pudim', meal: 'sobremesa', ingredientsText: '1 un Leite condensado' });
  md.addRecipe({ name: 'Receita antiga sem categoria', ingredientsText: '2 un Ovos' });
  md.toggleFavorite(md.db.recipes.find((r) => r.name === 'Sopa da janta').id);
  md.toggleFavorite(md.db.recipes.find((r) => r.name === 'Pudim').id);

  const nomes = (lista) => lista.map((s) => s.recipe.name);
  check('sem filtro: sugestões trazem as 6 (incl. sem categoria)',
    md.recipeSuggestions('todas', '').length === 6
    && md.recipeSuggestions('todas').length === 6);
  check('filtro café: só a do café',
    nomes(md.recipeSuggestions('todas', 'cafe')).join() === 'Cuscuz do café');
  check('filtro com variação ("jantar") também funciona',
    nomes(md.recipeSuggestions('todas', 'jantar')).join() === 'Sopa da janta');
  check('aba Dieta + almoço: só o frango de dieta do almoço',
    nomes(md.recipeSuggestions('dieta', 'almoco')).join() === 'Frango do almoço');
  check('aba Dieta + sobremesa: nenhuma (pudim não é dieta)',
    md.recipeSuggestions('dieta', 'sobremesa').length === 0);
  check('aba Favoritas + janta: só a sopa favorita',
    nomes(md.recipeSuggestions('favoritas', 'janta')).join() === 'Sopa da janta');
  check('filtro desconhecido não esconde nada',
    md.recipeSuggestions('todas', 'brunch').length === 6);

  const html = md.renderReceitas();
  check('chips Todas/Café/Almoço/Janta/Lanche/Sobremesa com contagem',
    html.includes('meal-filter') && html.includes('Todas (6)')
    && html.includes('☕ Café (1)') && html.includes('🍽️ Almoço (1)')
    && html.includes('🌙 Janta (1)') && html.includes('🥪 Lanche (1)')
    && html.includes('🍰 Sobremesa (1)'));
  md.setRecipeMealFilter('sobremesa');
  const htmlSob = md.renderReceitas();
  check('tocar no chip filtra a lista e marca o chip ativo',
    htmlSob.includes('Pudim') && !htmlSob.includes('☕ Café</span>')
    && htmlSob.includes('Sugestões para você · 🍰 Sobremesa')
    && htmlSob.includes('mealchip active')
    && htmlSob.includes('Sobremesa'));
  check('filtro não quebra "O que cozinhar com isto?" nem o cardápio',
    htmlSob.includes('O que cozinhar com isto?')
    && htmlSob.includes('Cardápio da semana'));
  md.setRecipeTab('dieta');
  const htmlDietaSob = md.renderReceitas();
  check('aba Dieta + sobremesa: vazio explicado, sem sumir os chips',
    htmlDietaSob.includes('Nenhuma receita de sobremesa')
    && htmlDietaSob.includes('meal-filter'));
  check('contagem dos chips respeita a aba (Dieta: Todas 2, Café 1, Sobremesa 0)',
    htmlDietaSob.includes('Todas (2)') && htmlDietaSob.includes('☕ Café (1)')
    && htmlDietaSob.includes('🍰 Sobremesa (0)'));
  md.setRecipeMealFilter('');
  check('voltar para Todas mostra as de dieta de novo',
    md.renderReceitas().includes('Cuscuz do café'));
  check('CSS dos chips só com variáveis dos temas e toque >=44px',
    /\.mealchip\{[^}]*background:var\(--panel2\)[^}]*min-height:44px/.test(HTML)
    && /\.mealchip\.active\{[^}]*var\(--accent-soft\)/.test(HTML));
  window.close();
}

console.log('== Selo, cartão, tela da receita e formulário ==');
{
  const { window, md } = freshDom();
  const r = md.addRecipe({
    name: 'Frango elaborado', meal: 'almoco', difficulty: 'media',
    description: 'Frango dourado com legumes, leve e rápido.',
    tips: 'Deixe descansar 5 minutos antes de fatiar.',
    instructions: '1. Grelhe.\n2. Sirva.',
    ingredientsText: '400 g Peito de frango — em filés\n1 un Cebola — picada\n5 g Sal',
  }).recipe;
  check('cadastro guarda refeição/dificuldade/descrição/dicas/note',
    r.meal === 'almoco' && r.difficulty === 'media'
    && r.description.includes('dourado') && r.tips.includes('descansar')
    && r.ingredients[0].note === 'em filés' && r.ingredients[1].note === 'picada'
    && r.ingredients[0].name === 'Peito de frango');
  const card = md.recipeCardHtml(r, md.recipeAvailability(r));
  check('cartão: selo da refeição e dificuldade, sem descrição longa (Fase 6; descrição fica no detalhe)',
    card.includes('🍽️ Almoço') && card.includes('>Média<')
    && !card.includes('Frango dourado com legumes'));
  const detalhe = md.renderRecipeDetail(r);
  check('tela da receita: selo, descrição, note junto ao ingrediente e seção Dicas',
    detalhe.includes('🍽️ Almoço') && detalhe.includes('Frango dourado')
    && detalhe.includes('— em filés') && detalhe.includes('— picada')
    && detalhe.includes('💡 Dicas') && detalhe.includes('Deixe descansar'));
  const semCat = md.addRecipe({ name: 'Sem categoria', ingredientsText: '2 un Ovos' }).recipe;
  const cardSem = md.recipeCardHtml(semCat, md.recipeAvailability(semCat));
  check('sem categoria: cartão sem selo de refeição, sem quebrar',
    !/☕|🍽️|🌙|🥪|🍰/.test(cardSem) && cardSem.includes('Sem categoria'));
  check('note sobrevive ao recalcular porções (scaledIngredients)',
    md.scaledIngredients(r, 4)[0].note === 'em filés'
    && md.scaledIngredients(r, 2)[0].qty === 800);

  // Formulário: abrir para editar preenche; salvar mantém tudo.
  md.openRecipeModal(r.id);
  const doc = window.document;
  check('formulário tem seletor de refeição e dificuldade preenchidos',
    doc.getElementById('recipeMeal').value === 'almoco'
    && doc.getElementById('recipeDifficulty').value === 'media'
    && doc.getElementById('recipeDescription').value.includes('dourado')
    && doc.getElementById('recipeTips').value.includes('descansar')
    && doc.getElementById('recipeIngredients').value.includes('— em filés'));
  doc.getElementById('recipeMeal').value = 'janta';
  md.saveRecipeFromForm();
  const editada = md.findRecipe(r.id);
  check('salvar pelo formulário troca a refeição e preserva o resto',
    editada.meal === 'janta' && editada.difficulty === 'media'
    && editada.description.includes('dourado') && editada.tips.includes('descansar')
    && editada.ingredients[0].note === 'em filés');

  // Cadastrar nova pelo formulário escolhendo a refeição.
  md.openRecipeModal();
  doc.getElementById('recipeName').value = 'Vitamina da manhã';
  doc.getElementById('recipeMeal').value = 'cafe';
  doc.getElementById('recipeIngredients').value = '1 un Banana — madura';
  md.saveRecipeFromForm();
  const nova = md.db.recipes.find((x) => x.name === 'Vitamina da manhã');
  check('nova receita pelo formulário entra com categoria café e note',
    !!nova && nova.meal === 'cafe' && nova.ingredients[0].note === 'madura');
  const upd = md.updateRecipe(nova.id, { meal: '', difficulty: 'fácil' });
  check('updateRecipe: limpar refeição e dificuldade com acento',
    upd.ok && !('meal' in md.findRecipe(nova.id))
    && md.findRecipe(nova.id).difficulty === 'facil');
  window.close();
}

console.log('== Importação: estrutura nova, antiga e variações ==');
{
  const { window, md } = freshDom();
  const nova = md.parseRecipeImportText(JSON.stringify([ELABORADA()]));
  check('estrutura nova importa com todos os campos',
    nova.ok && nova.items[0].selected
    && nova.items[0].recipe.meal === 'almoco'
    && nova.items[0].recipe.difficulty === 'media'
    && nova.items[0].recipe.description.includes('dourado')
    && nova.items[0].recipe.tips.includes('descansar')
    && nova.items[0].recipe.ingredients[1].note === 'picada');
  const variacoes = md.parseRecipeImportText(JSON.stringify([
    recipe('Café da manhã reforçado', { meal: 'Café da manhã', difficulty: 'fácil' }),
    recipe('Jantar leve', { meal: 'jantar', difficulty: 'DIFÍCIL' }),
    recipe('Categoria inventada', { meal: 'brunch', difficulty: 'impossível' }),
  ]));
  check('variações normalizam; desconhecida não derruba a receita',
    variacoes.items[0].recipe.meal === 'cafe'
    && variacoes.items[0].recipe.difficulty === 'facil'
    && variacoes.items[1].recipe.meal === 'janta'
    && variacoes.items[1].recipe.difficulty === 'dificil'
    && variacoes.items[2].status === 'ok'
    && !('meal' in variacoes.items[2].recipe)
    && !('difficulty' in variacoes.items[2].recipe));
  const antiga = md.parseRecipeImportText(JSON.stringify([recipe('Receita do padrão antigo')]));
  check('JSON antigo (sem campos novos) importa igual, sem categoria',
    antiga.ok && antiga.items[0].selected
    && !('meal' in antiga.items[0].recipe));

  md.openRecipeImport();
  window.document.getElementById('recipeImportText').value
    = JSON.stringify([ELABORADA(), recipe('Antiga sem categoria')]);
  md.recipeImportFromPaste();
  const body = window.document.getElementById('recipeImportBody').innerHTML;
  check('conferência mostra categoria, dificuldade e descrição',
    body.includes('🍽️ Almoço') && body.includes('>Média<')
    && body.includes('Frango dourado com legumes'));
  const conf = md.confirmRecipeImport();
  check('confirmar grava as duas; a elaborada entra no filtro do almoço',
    conf.ok && conf.added === 2
    && md.recipeSuggestions('todas', 'almoco').length === 1
    && md.recipeSuggestions('dieta', 'almoco').length === 1);
  window.close();
}

console.log('== Exemplo elaborado do estrutura-receitas-para-chatgpt.txt ==');
{
  const { window, md } = freshDom();
  const txt = fs.readFileSync(
    path.join(ROOT, 'estrutura-receitas-para-chatgpt.txt'), 'utf8');
  check('arquivo documenta meal/difficulty/tips/note/description e as 5 categorias',
    txt.includes('"meal"') && txt.includes('"difficulty"')
    && txt.includes('"tips"') && txt.includes('"note"')
    && txt.includes('"description"')
    && ['"cafe"', '"almoco"', '"janta"', '"lanche"', '"sobremesa"']
      .every((v) => txt.includes(v)));
  check('texto pronto pede variedade entre as refeições',
    /variedade/i.test(txt) && txt.includes('2 de café')
    && txt.includes('TEXTO PRONTO PARA COLAR NO CHATGPT'));
  const ini = txt.indexOf('EXEMPLO DE RECEITA NO PADRÃO');
  const abre = txt.indexOf('{', ini);
  let prof = 0, fim = -1, emTexto = false, esc2 = false;
  for (let i = abre; i < txt.length; i++) {
    const c = txt[i];
    if (emTexto) {
      if (esc2) esc2 = false;
      else if (c === '\\') esc2 = true;
      else if (c === '"') emTexto = false;
    } else if (c === '"') emTexto = true;
    else if (c === '{') prof++;
    else if (c === '}' && --prof === 0) { fim = i; break; }
  }
  const exemplo = txt.slice(abre, fim + 1);
  const parsed = md.parseRecipeImportText('[' + exemplo + ']');
  const ex = parsed.ok && parsed.items[0].recipe;
  check('exemplo elaborado importa sem erro, com categoria e campos novos',
    !!ex && parsed.items[0].selected && ex.meal === 'almoco'
    && ex.difficulty === 'facil' && !!ex.description && !!ex.tips
    && ex.ingredients.length === 7
    && ex.ingredients.some((i) => i.note),
    JSON.stringify(parsed).slice(0, 200));
  md.openRecipeImport();
  window.document.getElementById('recipeImportText').value = '[' + exemplo + ']';
  md.recipeImportFromPaste();
  const conf = md.confirmRecipeImport();
  check('exemplo importa e aparece no filtro Almoço + aba Dieta',
    conf.ok && conf.added === 1
    && md.recipeSuggestions('dieta', 'almoco').length === 1);
  window.close();
}

console.log('== Backup: campos novos vão e voltam; backup antigo não apaga ==');
{
  const { window, md } = freshDom();
  const r = md.addRecipe({
    name: 'Frango elaborado', meal: 'almoco', difficulty: 'media',
    description: 'Descrição guardada.', tips: 'Dica guardada.',
    ingredientsText: '400 g Peito de frango — em filés',
  }).recipe;
  const backup = md.buildBackupData();
  const noBackup = backup.recipes.find((x) => x.id === r.id);
  check('backup carrega meal/difficulty/description/tips/note',
    noBackup.meal === 'almoco' && noBackup.difficulty === 'media'
    && noBackup.description === 'Descrição guardada.'
    && noBackup.tips === 'Dica guardada.'
    && noBackup.ingredients[0].note === 'em filés');

  // Round-trip: aparelho vazio restaura o backup com os campos novos.
  const vazio = freshDom();
  const rest = vazio.md.mergeBackupData(JSON.parse(JSON.stringify(backup)), {});
  const restaurada = vazio.md.db.recipes.find((x) => x.name === 'Frango elaborado');
  check('restauração traz os campos novos de volta',
    rest.ok && !!restaurada && restaurada.meal === 'almoco'
    && restaurada.difficulty === 'media' && restaurada.tips === 'Dica guardada.'
    && restaurada.ingredients[0].note === 'em filés');
  vazio.window.close();

  // Mescla de backup ANTIGO (mesma receita, sem campos novos, mais
  // recente): não apaga os campos atuais.
  const antigo = JSON.parse(JSON.stringify(backup));
  const recAntiga = antigo.recipes.find((x) => x.id === r.id);
  delete recAntiga.meal; delete recAntiga.difficulty;
  delete recAntiga.description; delete recAntiga.tips;
  recAntiga.ingredients.forEach((i) => delete i.note);
  recAntiga.updatedAt = '2999-01-01T00:00:00.000Z';
  const mescla = md.mergeBackupData(antigo, {});
  const depois = md.findRecipe(r.id);
  check('mesclar backup antigo não apaga categoria/campos atuais',
    mescla.ok && depois.meal === 'almoco' && depois.difficulty === 'media'
    && depois.description === 'Descrição guardada.'
    && depois.tips === 'Dica guardada.'
    && depois.ingredients[0].note === 'em filés',
    JSON.stringify(depois));

  // Dados salvos por versão antiga (sem os campos) abrem normal.
  const seedAntigo = {
    recipes: [{
      id: 'rec-antiga', name: 'Receita da v2.1.0', servings: 2,
      prepTime: 10, calories: 0, diet: false, favorite: false,
      freeze: false, noFry: false, instructions: 'Faça.',
      ingredients: [{ name: 'Ovos', qty: 2, unit: 'un' }],
      updatedAt: '2026-12-17',
    }],
  };
  const antigoDom = freshDom(seedAntigo);
  check('dados antigos sem categoria abrem e aparecem em Todas',
    antigoDom.md.db.recipes.length === 1
    && antigoDom.md.renderReceitas().includes('Receita da v2.1.0')
    && antigoDom.md.recipeSuggestions('todas', '').length === 1
    && antigoDom.md.recipeSuggestions('todas', 'cafe').length === 0);
  antigoDom.window.close();
  window.close();
}

console.log('== Versão 2.4.5 / v47 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.4.5 e npm test inclui esta suíte',
    pkg.version === '2.4.5' && pkg.scripts.test.includes('test-v220.js'));
  check('build.gradle versionCode 47 / versionName 2.4.5',
    /versionCode 47\b/.test(gradle) && /versionName "2\.4\.5"/.test(gradle));
  check('rodapé e APP_VERSION 2.4.5 (v47)',
    HTML.includes('Versão 2.4.5 (v47)') && HTML.includes("APP_VERSION='2.4.5'"));
  check('artefato do workflow minha-despensa-nova-v2.4.5',
    workflow.includes('name: minha-despensa-nova-v2.4.5'));
}

console.log('\nv2.4.1: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
