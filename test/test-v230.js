/* Testes automatizados — Minha Despensa v2.3.0: unidades com nomes
   do cotidiano (caixinha, garrafa, sachê, bisnaga, bandeja, cartela,
   barra, rolo + colher de chá/sobremesa/sopa, xícara, copo), fim das
   duplicidades (pacote × pct, caixinha × cx, colher de sopa × colher
   genérica, com alias para dado antigo), conteúdo da embalagem para
   baixa fracionada (15 ml / 1 colher de sopa de garrafa de 500 ml),
   pré-lista com embalagens do cotidiano e migração que respeita
   ajuste dele, arquivo de estrutura atualizado e backup/mescla.
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real.
   Uso: node test/test-v230.js   (exit 0 = tudo passando) */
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
const byName = (md, n) => md.db.preList.find((i) => i.name === n);

console.log('== Unidades novas e duplicidades eliminadas ==');
{
  const { window, md } = freshDom();
  const novas = ['caixinha', 'garrafa', 'sachê', 'bisnaga', 'bandeja', 'cartela', 'barra', 'rolo',
    'colher de chá', 'colher de sobremesa', 'colher de sopa', 'xícara', 'copo'];
  check('13 unidades novas no enum', novas.every((u) => md.UNITS.includes(u)), md.UNITS.join(','));
  check('pote continua (não duplicou)', md.UNITS.filter((u) => u === 'pote').length === 1);
  check('duplicados fora do enum: pct, cx, colher genérica',
    !md.UNITS.includes('pct') && !md.UNITS.includes('cx') && !md.UNITS.includes('colher'));
  check('frasco, vidro e envelope não são unidades',
    !md.UNITS.includes('frasco') && !md.UNITS.includes('vidro') && !md.UNITS.includes('envelope'));
  check('canônicos: pacote, caixinha, colher de sopa',
    md.normalizeUnit('pct') === 'pacote' && md.normalizeUnit('cx') === 'caixinha'
    && md.normalizeUnit('colher') === 'colher de sopa');
  check('alias aceita plural/sem acento/maiúscula',
    md.normalizeUnit('Garrafas') === 'garrafa' && md.normalizeUnit('SACHES') === 'sachê'
    && md.normalizeUnit('colheres de sopa') === 'colher de sopa'
    && md.normalizeUnit('xicara') === 'xícara' && md.normalizeUnit('caixas') === 'caixinha');
  check('seletor mostra um nome só (sem pct/cx/colher solta)',
    !md.unitOptions('pct').includes('>pct<') && md.unitOptions('pct').includes('value="pacote" selected')
    && md.unitOptions('garrafa').includes('>garrafa<')
    && md.unitOptions('colher de sopa').includes('>colher de sopa<'));
  check('medidas culinárias em ml: chá 5, sobremesa 10, sopa 15, xícara 240, copo 200',
    md.CULINARY_ML['colher de chá'] === 5 && md.CULINARY_ML['colher de sobremesa'] === 10
    && md.CULINARY_ML['colher de sopa'] === 15 && md.CULINARY_ML['xícara'] === 240
    && md.CULINARY_ML['copo'] === 200);
  check('conversão culinária: 2 colheres de sopa = 30 ml, 1 xícara = 16 colheres de sopa',
    md.toBase(2, 'colher de sopa') === 30
    && Math.abs(md.fromBase(md.toBase(1, 'xícara'), 'colher de sopa') - 16) < 1e-9);
  window.close();
}

console.log('== Unidades novas em lista, estoque, pré-lista e receita ==');
{
  const { window, md } = freshDom();
  const li = md.addListItem({ name: 'Leite', qty: 2, unit: 'caixinha', listType: 'mercado' });
  check('lista aceita caixinha', li.ok && li.item.unit === 'caixinha');
  const li2 = md.addListItem({ name: 'Café', qty: 1, unit: 'pct', listType: 'mercado' });
  check('lista com pct antigo grava pacote', li2.ok && li2.item.unit === 'pacote');
  const st = md.addStockLot({ name: 'Morango', qty: 1, unit: 'bandeja' });
  check('estoque aceita bandeja', st.ok && st.lot.unit === 'bandeja');
  const pre = md.addPreListItem({ name: 'Ovos caipira', qty: 1, unit: 'cartela', listType: 'mercado' });
  check('pré-lista aceita cartela', pre.ok && pre.item.unit === 'cartela');
  const rec = md.addRecipe({ name: 'Vitamina', servings: 1, ingredients: [
    { name: 'Leite', qty: 1, unit: 'copo' }, { name: 'Açúcar', qty: 1, unit: 'colher de sobremesa' }] });
  check('receita aceita copo e colher de sobremesa',
    rec.ok && rec.recipe.ingredients[0].unit === 'copo'
    && rec.recipe.ingredients[1].unit === 'colher de sobremesa');
  check('cadastro rápido entende garrafa e colher de sopa',
    md.parseQuickLine('1 garrafa Azeite').unit === 'garrafa'
    && md.parseQuickLine('2 colheres de sopa de Azeite').unit === 'colher de sopa'
    && md.parseQuickLine('2 colheres de sopa de Azeite').name === 'Azeite'
    && md.parseQuickLine('3 sachês Gelatina').unit === 'sachê');
  check('ingrediente em texto com unidade nova',
    md.parseRecipeIngredients('1 xícara Leite\n2 colheres de chá Sal')[0].unit === 'xícara'
    && md.parseRecipeIngredients('1 xícara Leite\n2 colheres de chá Sal')[1].unit === 'colher de chá');
  window.close();
}

console.log('== Conteúdo da embalagem: cruzamento e baixa fracionada ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Azeite', qty: 1, unit: 'garrafa', contentQty: 500, contentUnit: 'ml' });
  check('garrafa de 500 ml vale 500 ml no cruzamento', md.stockHaveFor('Azeite', 'ml') === 500);
  check('garrafa de 500 ml vale 33,33 colheres de sopa',
    Math.abs(md.stockHaveFor('Azeite', 'colher de sopa') - 33.33) < 0.01);
  const rec = md.addRecipe({ name: 'Salada', servings: 1, ingredients: [
    { name: 'Azeite', qty: 15, unit: 'ml' }] }).recipe;
  check('receita pede 15 ml e tem (garrafa de 500 ml)',
    md.recipeAvailability(rec).missing.length === 0);
  const cook = md.cookRecipe(rec.id);
  check('fazer a receita baixa a fração certa: sobra 0,97 garrafa',
    cook.ok && md.db.stockLots[0].qty === 0.97 && md.db.stockLots[0].unit === 'garrafa',
    JSON.stringify(md.db.stockLots));
  const rec2 = md.addRecipe({ name: 'Refogado', servings: 1, ingredients: [
    { name: 'Azeite', qty: 1, unit: 'colher de sopa' }] }).recipe;
  check('colher de sopa de azeite também tem', md.recipeAvailability(rec2).missing.length === 0);
  md.cookRecipe(rec2.id);
  check('colher de sopa baixa outros 0,03: sobra 0,94', md.db.stockLots[0].qty === 0.94);
  check('movimentação registra a fração e o pedido em ml/colher',
    md.db.movements.some((m) => m.reason === 'receita' && m.qty === 0.03 && m.unit === 'garrafa'));
  // Caixinha de leite 1 L x xícara
  md.addStockLot({ name: 'Leite', qty: 1, unit: 'caixinha', contentQty: 1, contentUnit: 'L' });
  check('caixinha de 1 L vale 4,17 xícaras', Math.abs(md.stockHaveFor('Leite', 'xícara') - 4.17) < 0.01);
  const rLeite = md.consumeStock('Leite', 1, 'copo', 'uso');
  check('1 copo (200 ml) baixa 0,2 da caixinha de 1 L',
    rLeite.ok && md.stockLotsFor('Leite')[0].qty === 0.8);
  // Sachê de gelatina 50 g x gramas
  md.addStockLot({ name: 'Gelatina', qty: 2, unit: 'sachê', contentQty: 50, contentUnit: 'g' });
  check('2 sachês de 50 g valem 100 g', md.stockHaveFor('Gelatina', 'g') === 100);
  const rGel = md.consumeStock('Gelatina', 25, 'g', 'receita');
  check('25 g baixa meio sachê do primeiro lote (FIFO)',
    rGel.ok && md.stockLotsFor('Gelatina').reduce((a, l) => a + l.qty, 0) === 1.5);
  // Bisnaga 200 g
  md.addStockLot({ name: 'Ketchup', qty: 1, unit: 'bisnaga', contentQty: 200, contentUnit: 'g' });
  check('bisnaga de 200 g cruza com colher de sopa via gramas? não: volume x peso não cruza',
    md.stockHaveFor('Ketchup', 'g') === 200 && md.stockHaveFor('Ketchup', 'ml') === 0);
  window.close();
}

console.log('== Sem conteúdo: comportamento atual honesto, tela avisa ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Azeite', qty: 1, unit: 'garrafa' });
  check('sem conteúdo, garrafa não vira ml inventado', md.stockHaveFor('Azeite', 'ml') === 0);
  check('sem conteúdo, garrafa continua valendo 1 garrafa/un',
    md.stockHaveFor('Azeite', 'garrafa') === 1 && md.stockHaveFor('Azeite', 'un') === 1);
  const rec = md.addRecipe({ name: 'Salada', servings: 1, ingredients: [
    { name: 'Azeite', qty: 1, unit: 'colher de sopa' }] }).recipe;
  const av = md.recipeAvailability(rec);
  check('receita em colher aparece como falta, com aviso do conteúdo',
    av.missing.length === 1 && av.missing[0].needsContent === true
    && /conteúdo da embalagem/.test(av.missing[0].hint));
  check('tela da receita mostra o aviso', md.renderRecipeDetail(rec).includes('conteúdo da embalagem'));
  check('cartão do estoque diz que falta cadastrar o conteúdo',
    md.stockCardHtml('Azeite').includes('conteúdo da embalagem não cadastrado'));
  md.setProductContent('Azeite', 500, 'ml');
  check('depois de cadastrar 500 ml, a mesma receita passa a ter',
    md.recipeAvailability(rec).missing.length === 0);
  window.close();
}

console.log('== Estoque antigo em un casa com a embalagem nova ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Azeite', qty: 1, unit: 'un' });
  check('estoque antigo 1 un vale 1 garrafa', md.stockHaveFor('Azeite', 'garrafa') === 1);
  const rec = md.addRecipe({ name: 'Fio de azeite', servings: 1, ingredients: [
    { name: 'Azeite', qty: 0.03, unit: 'un' }] }).recipe;
  check('receita antiga 0,03 un continua tendo', md.recipeAvailability(rec).missing.length === 0);
  md.cookRecipe(rec.id);
  check('baixa antiga continua fracionando o un', md.db.stockLots[0].qty === 0.97);
  md.addStockLot({ name: 'Leite', qty: 2, unit: 'un', contentQty: 1, contentUnit: 'L' });
  check('un antigo com conteúdo cadastrado também vira ml',
    md.stockHaveFor('Leite', 'ml') === 2000);
  window.close();
}

console.log('== Pré-lista com embalagens do cotidiano ==');
{
  const { window, md } = freshDom();
  const espera = { 'Azeite': 'garrafa', 'Óleo de soja': 'garrafa', 'Vinagre': 'garrafa',
    'Água com gás': 'garrafa', 'Mel': 'garrafa', 'Refrigerante': 'garrafa',
    'Gelatina': 'sachê', 'Molho de tomate': 'sachê', 'Canela': 'sachê',
    'Azeitona': 'pote', 'Extrato de tomate': 'pote', 'Margarina': 'pote', 'Requeijão': 'pote',
    'Leite': 'caixinha', 'Leite condensado': 'caixinha', 'Creme de leite': 'caixinha',
    'Suco': 'caixinha', 'Chá': 'caixinha',
    'Ketchup': 'bisnaga', 'Mostarda': 'bisnaga', 'Maionese': 'bisnaga',
    'Café': 'pacote', 'Aveia': 'pacote', 'Pão': 'pacote', 'Chocolate': 'barra',
    'Goiabada': 'barra', 'Manteiga': 'barra', 'Morango': 'bandeja',
    'Sabão em barra': 'barra', 'Sabonete': 'barra', 'Creme dental': 'bisnaga',
    'Papel toalha': 'rolo', 'Saco de lixo': 'rolo', 'Cotonete': 'caixinha',
    'Curativo adesivo': 'caixinha', 'Detergente': 'garrafa', 'Shampoo': 'garrafa' };
  check('embalagens do cotidiano na pré-lista',
    Object.keys(espera).every((n) => byName(md, n) && byName(md, n).unit === espera[n]),
    Object.keys(espera).filter((n) => !byName(md, n) || byName(md, n).unit !== espera[n])
      .map((n) => n + '=' + (byName(md, n) || {}).unit).join(' '));
  check('pré-lista continua com 169 itens, sem duplicar', md.db.preList.length === 169);
  check('nenhum item da pré-lista em pct/cx', md.db.preList.every((i) => i.unit !== 'pct' && i.unit !== 'cx'));
  window.close();
}

console.log('== Migração da pré-lista já gravada (respeita ajuste dele) ==');
{
  // Dados como estavam na v2.2.2: Azeite un, Café pct, Chá cx,
  // Leite ajustado por ele para L (2 L), item apagado (Mel fora).
  const seedDom = freshDom();
  const base = JSON.parse(JSON.stringify(seedDom.md.db));
  seedDom.window.close();
  base.preListUnitsV230 = false;
  base.preList.forEach((i) => {
    if (i.name === 'Azeite') i.unit = 'un';
    if (i.name === 'Café') i.unit = 'pct';
    if (i.name === 'Chá') i.unit = 'cx';
    if (i.name === 'Leite') { i.unit = 'L'; i.qty = 2; }
    if (i.name === 'Ketchup') i.qty = 3;
  });
  base.preList = base.preList.filter((i) => i.name !== 'Mel');
  base.products = [{ id: 'p1', name: 'Azeite', unit: 'un' }, { id: 'p2', name: 'Leite', unit: 'L' }];
  const { window, md } = freshDom(base);
  check('Azeite un vira garrafa na migração', byName(md, 'Azeite').unit === 'garrafa');
  check('Café pct vira pacote', byName(md, 'Café').unit === 'pacote');
  check('Chá cx vira caixinha', byName(md, 'Chá').unit === 'caixinha');
  check('Leite ajustado por ele (2 L) é respeitado',
    byName(md, 'Leite').unit === 'L' && byName(md, 'Leite').qty === 2);
  check('quantidade ajustada respeitada (Ketchup 3 bisnaga)',
    byName(md, 'Ketchup').qty === 3 && byName(md, 'Ketchup').unit === 'bisnaga');
  check('item apagado não volta (Mel continua fora)', !byName(md, 'Mel'));
  check('produto Azeite acompanha a embalagem nova',
    md.productByName('Azeite').unit === 'garrafa');
  check('produto Leite em L não é mexido', md.productByName('Leite').unit === 'L');
  check('flag da migração marcada', md.db.preListUnitsV230 === true);
  window.close();
}

console.log('== Dado antigo gravado: alias normalizado sem virar unidade errada ==');
{
  const seedDom = freshDom();
  const base = JSON.parse(JSON.stringify(seedDom.md.db));
  seedDom.window.close();
  base.lists = [{ id: 'l1', name: 'Café', qty: 2, unit: 'pct', listType: 'mercado', state: 'pendente' },
    { id: 'l2', name: 'Chá', qty: 1, unit: 'cx', listType: 'mercado', state: 'pendente' }];
  base.stockLots = [{ id: 's1', productName: 'Café', qty: 2, unit: 'pct', place: 'despensa', date: '2026-12-01', expires: '' }];
  base.recipes = [{ id: 'r1', name: 'Bolo', servings: 4, ingredients: [
    { name: 'Açúcar', qty: 2, unit: 'colher' }, { name: 'Café', qty: 1, unit: 'pct' }] }];
  const { window, md } = freshDom(base);
  check('lista pct/cx vira pacote/caixinha, quantidade intacta',
    md.db.lists[0].unit === 'pacote' && md.db.lists[0].qty === 2
    && md.db.lists[1].unit === 'caixinha');
  check('lote pct vira pacote', md.db.stockLots[0].unit === 'pacote' && md.db.stockLots[0].qty === 2);
  check('receita colher/pct vira colher de sopa/pacote',
    md.db.recipes[0].ingredients[0].unit === 'colher de sopa'
    && md.db.recipes[0].ingredients[1].unit === 'pacote');
  window.close();
}

console.log('== Importação de receitas com unidades novas e antigas ==');
{
  const { window, md } = freshDom();
  const parsed = md.parseRecipeImportText(JSON.stringify([{
    name: 'Gelatina de morango', meal: 'sobremesa', servings: 4,
    ingredients: [
      { name: 'Gelatina', qty: 1, unit: 'sachê' },
      { name: 'Leite condensado', qty: 1, unit: 'caixinha' },
      { name: 'Creme de leite', qty: 1, unit: 'cx' },
      { name: 'Açúcar', qty: 2, unit: 'colher' },
      { name: 'Café', qty: 1, unit: 'pct' },
      { name: 'Azeite', qty: 1, unit: 'garrafa' },
      { name: 'Ketchup', qty: 2, unit: 'colher de sopa' },
    ],
    instructions: '1. Misture e gele.',
  }]));
  check('importação lê unidades novas e traduz as antigas',
    parsed.ok && parsed.items[0].recipe.ingredients.map((i) => i.unit).join(',')
      === 'sachê,caixinha,caixinha,colher de sopa,pacote,garrafa,colher de sopa',
    JSON.stringify(parsed.items && parsed.items[0] && parsed.items[0].recipe.ingredients));
  window.close();
}

console.log('== Arquivo de estrutura atualizado: exemplo importa sem erro ==');
{
  const txt = fs.readFileSync(path.join(ROOT, 'estrutura-receitas-para-chatgpt.txt'), 'utf8');
  check('arquivo cita a v2.3.0 e as unidades novas',
    txt.includes('v2.3.0') && txt.includes('caixinha, garrafa, sachê, bisnaga, bandeja')
    && txt.includes('colher de chá, colher de sobremesa, colher de sopa, xícara, copo'));
  check('arquivo manda não usar pct/cx/frasco/vidro/envelope',
    txt.includes('NUNCA use "pct"') && txt.includes('"frasco"') && txt.includes('"envelope"'));
  check('arquivo orienta embalagem (garrafa/pote/sachê/caixinha/bisnaga)',
    txt.includes('Garrafa: Azeite') && txt.includes('Caixinha: Leite')
    && txt.includes('Bisnaga: Ketchup') && txt.includes('Sachê: Gelatina')
    && txt.includes('Pote: Azeitona'));
  check('arquivo explica conteúdo da embalagem e medidas em ml',
    txt.includes('CONTEÚDO DA EMBALAGEM') && txt.includes('colher de sopa = 15 ml')
    && txt.includes('garrafa de Azeite de 500 ml'));
  check('pré-lista do arquivo com embalagem de cada item',
    txt.includes('Azeite (garrafa)') && txt.includes('Leite (caixinha)')
    && txt.includes('Gelatina (sachê)') && txt.includes('Ketchup (bisnaga)'));
  // Extrai o exemplo JSON (primeiro objeto balanceado) e importa.
  const abre = txt.indexOf('{');
  let prof = 0, emTexto = false, fim = -1;
  for (let i = abre; i < txt.length; i++) {
    const c = txt[i];
    if (emTexto) {
      if (c === '\\') i++;
      else if (c === '"') emTexto = false;
    } else if (c === '"') emTexto = true;
    else if (c === '{') prof++;
    else if (c === '}' && --prof === 0) { fim = i; break; }
  }
  const exemplo = txt.slice(abre, fim + 1);
  const { window, md } = freshDom();
  const parsed = md.parseRecipeImportText('[' + exemplo + ']');
  check('exemplo do arquivo atualizado importa sem erro',
    parsed.ok && parsed.items.length === 1 && parsed.items[0].selected,
    JSON.stringify(parsed).slice(0, 200));
  check('exemplo usa colher de sopa de Azeite e colher de chá de Sal',
    parsed.items[0].recipe.ingredients.some((i) => i.name === 'Azeite' && i.unit === 'colher de sopa')
    && parsed.items[0].recipe.ingredients.some((i) => i.name === 'Sal' && i.unit === 'colher de chá'));
  window.close();
}

console.log('== Backup: unidades novas e conteúdo vão e voltam; antigo não apaga ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Azeite', qty: 1, unit: 'garrafa', contentQty: 500, contentUnit: 'ml' });
  const pre = byName(md, 'Azeite');
  md.updatePreListItem(pre.id, { contentQty: 500, contentUnit: 'ml' });
  md.addRecipe({ name: 'Salada', servings: 1, ingredients: [
    { name: 'Azeite', qty: 1, unit: 'colher de sopa' }] });
  const backup = md.buildBackupData();
  check('backup leva flag, conteúdo do produto/lote/pré-lista e unidade nova',
    backup.preListUnitsV230 === true
    && backup.products.some((p) => p.name === 'Azeite' && p.packQty === 500 && p.packUnit === 'ml')
    && backup.stockLots[0].unit === 'garrafa' && backup.stockLots[0].contentQty === 500
    && backup.preList.find((i) => i.name === 'Azeite').contentQty === 500
    && backup.recipes[0].ingredients[0].unit === 'colher de sopa');
  // Round-trip em aparelho vazio
  const vazio = freshDom();
  const r = vazio.md.mergeBackupData(JSON.parse(JSON.stringify(backup)), {});
  check('restauração traz conteúdo e conversão funcionando',
    r.ok && vazio.md.stockHaveFor('Azeite', 'ml') === 500
    && vazio.md.recipeAvailability(vazio.md.db.recipes[0]).missing.length === 0);
  vazio.window.close();
  // Mescla com backup antigo (sem conteúdo, unidades pct/cx/un, sem flag)
  const antigo = JSON.parse(JSON.stringify(backup));
  delete antigo.preListUnitsV230;
  antigo.products.forEach((p) => { delete p.packQty; delete p.packUnit; p.updatedAt = '2099-01-01'; });
  antigo.preList.forEach((i) => {
    delete i.contentQty; delete i.contentUnit; i.updatedAt = '2099-01-01';
    if (i.name === 'Azeite') i.unit = 'un';
    if (i.name === 'Café') i.unit = 'pct';
  });
  const r2 = md.mergeBackupData(antigo, {});
  check('mescla com backup antigo não apaga o conteúdo atual',
    r2.ok && md.contentOf('Azeite', null) && md.contentOf('Azeite', null).qty === 500
    && byName(md, 'Azeite').contentQty === 500);
  check('mescla com backup antigo não volta pct para a tela',
    byName(md, 'Café').unit === 'pacote');
  window.close();
}

console.log('== Fechamento e pré-lista alimentam o conteúdo ==');
{
  const { window, md } = freshDom();
  const pre = byName(md, 'Azeite');
  md.updatePreListItem(pre.id, { contentQty: 500, contentUnit: 'ml' });
  check('conteúdo na pré-lista já vale para o produto',
    md.contentOf('Azeite', null) && md.contentOf('Azeite', null).qty === 500);
  const add = md.addPreListToMonth([pre.id]);
  const item = md.db.lists.find((i) => i.name === 'Azeite');
  check('pré-lista joga 1 garrafa na lista', add.added.length === 1 && item.unit === 'garrafa');
  md.updateListItem(item.id, { state: 'pego', price: 25 });
  const close = md.closePurchase({ listType: 'mercado', receiptTotal: 25,
    payments: [{ method: 'pix', amount: 25 }],
    packContents: { [item.id]: { qty: 500, unit: 'ml' } } });
  check('fechamento guarda lote em garrafa com conteúdo',
    close.ok && md.db.stockLots[0].unit === 'garrafa' && md.db.stockLots[0].contentQty === 500
    && md.stockHaveFor('Azeite', 'colher de sopa') > 33);
  window.close();
}

console.log('== Versão 2.3.4 / v36 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.3.4 e npm test inclui esta suíte',
    pkg.version === '2.3.4' && pkg.scripts.test.includes('test-v230.js'));
  check('build.gradle versionCode 36 / versionName 2.3.4',
    /versionCode 36\b/.test(gradle) && /versionName "2\.3\.4"/.test(gradle));
  check('rodapé e APP_VERSION 2.3.4 (v36)',
    HTML.includes('Versão 2.3.4 (v36)') && HTML.includes("APP_VERSION='2.3.4'"));
  check('artefato do workflow minha-despensa-nova-v2.3.4',
    workflow.includes('name: minha-despensa-nova-v2.3.4'));
}

console.log('\nv2.3.4: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
