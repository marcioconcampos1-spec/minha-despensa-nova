/* Testes automatizados — Minha Despensa v2.3.1: importar receitas.
   Botão "Importar receitas" na tela Receitas: colar texto JSON ou
   escolher arquivo .json (lista [ ... ] no padrão do app, objeto
   solto e cercas markdown ```json também), conferência com caixinha
   por receita antes de gravar, repetidas (já cadastrada ou repetida
   no arquivo) desmarcadas e sinalizadas, inválidas puladas com
   motivo, cópia de segurança antes de gravar (se falhar, não grava)
   e relatório "X adicionadas, Y puladas". O exemplo real vem do
   arquivo estrutura-receitas-para-chatgpt.txt (extraído na hora).
   Nenhum teste aqui é no aparelho real.
   Uso: node test/test-v210.js   (exit 0 = tudo passando) */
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
function recipe(name, extra) {
  return Object.assign({
    name, servings: 2, prepTime: 30, calories: 320,
    diet: false, noFry: false, freeze: false, favorite: false,
    instructions: '1. Faça.\n2. Sirva.',
    ingredients: [{ name: 'Peito de frango', qty: 400, unit: 'g' }],
  }, extra || {});
}

console.log('== Botão e janela de importar ==');
{
  const { window, md } = freshDom();
  const html = md.renderReceitas();
  check('tela Receitas (vazia) tem "＋ Nova receita" e "Importar receitas"',
    html.includes('＋ Nova receita') && html.includes('Importar receitas')
    && html.includes('openRecipeImport()'));
  md.openRecipeImport();
  const modal = window.document.getElementById('recipeImportModal');
  check('janela abre com caixa para colar o JSON rotulada',
    modal.classList.contains('open')
    && !!window.document.querySelector('label[for="recipeImportText"]')
    && !!window.document.getElementById('recipeImportText'));
  const file = window.document.getElementById('recipeImportFileInput');
  check('janela tem escolher arquivo .json (mesmo mecanismo do backup)',
    !!file && file.accept.includes('.json'));
  check('rodapé fixo Cancelar / Conferir receitas',
    modal.textContent.includes('Cancelar')
    && window.document.getElementById('recipeImportPrimaryBtn').textContent === 'Conferir receitas');
  check('CSS novo só com variáveis dos temas e toque >=44px',
    /\.recipe-import-row\{[^}]*background:var\(--panel2\)[^}]*min-height:44px/.test(HTML)
    && /\.recipe-import-row \.check\{width:26px;height:26px/.test(HTML));
  md.closeRecipeImport();
  check('cancelar fecha sem gravar nada', md.db.recipes.length === 0
    && !modal.classList.contains('open'));
  window.close();
}

console.log('== Leitura do JSON: lista, objeto solto, cercas, espaços ==');
{
  const { window, md } = freshDom();
  const lista = md.parseRecipeImportText(JSON.stringify([
    recipe('Frango grelhado', { diet: true, noFry: true, freeze: true }),
    recipe('Sopa de legumes', { favorite: true, calories: 0 }),
  ]));
  check('lista válida: 2 receitas marcadas', lista.ok && lista.items.length === 2
    && lista.items.every((i) => i.status === 'ok' && i.selected));
  check('campos preservados (dieta/sem fritura/marmita/kcal/porções)',
    lista.items[0].recipe.diet && lista.items[0].recipe.noFry
    && lista.items[0].recipe.freeze && lista.items[0].recipe.calories === 320
    && lista.items[0].recipe.servings === 2);
  const solta = md.parseRecipeImportText('  \n ' + JSON.stringify(recipe('Omelete')) + ' \n ');
  check('objeto solto (uma receita) com espaços ao redor', solta.ok && solta.items.length === 1);
  const cercas = md.parseRecipeImportText('```json\n'
    + JSON.stringify([recipe('Arroz soltinho')]) + '\n```');
  check('cercas markdown ```json removidas', cercas.ok && cercas.items[0].name === 'Arroz soltinho');
  const cercas2 = md.parseRecipeImportText('Aqui está:\n```\n'
    + JSON.stringify([recipe('Feijão preto')]) + '\n```\nEspero que goste!');
  check('cercas simples com texto ao redor também lê', cercas2.ok
    && cercas2.items[0].name === 'Feijão preto');
  check('nada gravado só de ler/conferir', md.db.recipes.length === 0);
  window.close();
}

console.log('== JSON quebrado, vazio e tipo errado: erro claro, nada gravado ==');
{
  const { window, md } = freshDom();
  const casos = [
    ['quebrado', '[{ "name": "Frango", ', 'invalid-json'],
    ['vazio', '', 'empty'],
    ['só espaços', '   \n  ', 'empty'],
    ['número solto', '42', 'wrong-type'],
    ['texto solto', '"frango"', 'wrong-type'],
    ['lista vazia', '[]', 'empty-list'],
  ];
  for (const [nome, texto, erro] of casos) {
    const r = md.parseRecipeImportText(texto);
    check('erro claro: ' + nome, !r.ok && r.error === erro && !!r.message,
      JSON.stringify(r));
  }
  md.openRecipeImport();
  window.document.getElementById('recipeImportText').value = '[{quebrado';
  const r = md.recipeImportPrimaryUi();
  check('colar JSON quebrado mostra o erro na janela e não grava',
    !r.ok && md.recipeImportState.step === 'paste'
    && window.document.getElementById('recipeImportBody').textContent.includes('Não consegui ler')
    && md.db.recipes.length === 0);
  check('texto colado continua na caixa para corrigir',
    window.document.getElementById('recipeImportText').value === '[{quebrado');
  window.close();
}

console.log('== Inválidas puladas com motivo ==');
{
  const { window, md } = freshDom();
  const r = md.parseRecipeImportText(JSON.stringify([
    recipe('Válida'),
    { servings: 2, ingredients: [{ name: 'Ovos', qty: 2, unit: 'un' }] },
    recipe('Sem ingredientes', { ingredients: [] }),
    recipe('Ingrediente sem nome', { ingredients: [{ qty: 1, unit: 'un' }] }),
    'não é receita',
    42,
  ]));
  check('válida entra marcada; 5 inválidas puladas',
    r.ok && r.items[0].status === 'ok' && r.items[0].selected
    && r.items.slice(1).every((i) => i.status === 'invalid' && !i.selected && !i.recipe));
  check('motivos simples: sem nome / sem ingrediente válido',
    r.items[1].reason === 'sem nome'
    && r.items[2].reason === 'sem ingrediente válido'
    && r.items[3].reason === 'sem ingrediente válido'
    && /não é uma receita/.test(r.items[4].reason));
  md.openRecipeImport();
  window.document.getElementById('recipeImportText').value = JSON.stringify([
    recipe('Válida'), recipe('Sem ingredientes', { ingredients: [] }),
  ]);
  md.recipeImportFromPaste();
  const body = window.document.getElementById('recipeImportBody').innerHTML;
  check('conferência lista a pulada com o motivo e caixinha desabilitada',
    body.includes('Pulada — sem ingrediente válido') && body.includes('disabled'));
  window.close();
}

console.log('== Duplicadas: já cadastrada e repetida no arquivo ==');
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Frango Grelhado!', ingredients: [{ name: 'Peito de frango', qty: 1, unit: 'un' }] });
  const r = md.parseRecipeImportText(JSON.stringify([
    recipe('frango grelhado'),           // mesma, sem acento/caixa/pontuação
    recipe('Sopa de abóbora'),
    recipe('Sopa de abobora'),           // repetida dentro do lote
    recipe('Sopa de abóbora'),           // idem
  ]));
  check('já cadastrada vem desmarcada e sinalizada "já existe"',
    r.items[0].status === 'duplicate' && !r.items[0].selected
    && r.items[0].reason === 'já existe');
  check('primeira do lote marcada; repetidas no arquivo desmarcadas',
    r.items[1].status === 'ok' && r.items[1].selected
    && r.items[2].status === 'duplicate-batch' && !r.items[2].selected
    && r.items[3].status === 'duplicate-batch' && !r.items[3].selected);
  md.openRecipeImport();
  window.document.getElementById('recipeImportText').value = JSON.stringify([
    recipe('frango grelhado'), recipe('Sopa de abóbora'), recipe('Sopa de abobora'),
  ]);
  md.recipeImportFromPaste();
  const body = window.document.getElementById('recipeImportBody').innerHTML;
  check('conferência mostra selos "Já existe" e "Repetida no arquivo"',
    body.includes('Já existe') && body.includes('Repetida no arquivo'));
  check('rodapé conta só as marcadas: Importar 1 receita',
    window.document.getElementById('recipeImportPrimaryBtn').textContent === 'Importar 1 receita');
  window.close();
}

console.log('== Conferência: informações, marcar/desmarcar e contador ==');
{
  const { window, md } = freshDom();
  md.openRecipeImport();
  window.document.getElementById('recipeImportText').value = JSON.stringify([
    recipe('Frango de dieta', {
      diet: true, noFry: true, freeze: true, servings: 3, calories: 280,
      ingredients: [
        { name: 'Peito de frango', qty: 600, unit: 'g' },
        { name: 'Abobrinha', qty: 300, unit: 'g' },
      ],
    }),
    recipe('Bolo simples', { calories: 0 }),
  ]);
  md.recipeImportFromPaste();
  const body = window.document.getElementById('recipeImportBody').innerHTML;
  check('conferência: nome, porções, calorias/porção, nº de ingredientes',
    body.includes('Frango de dieta') && body.includes('3 porções')
    && body.includes('280 calorias por porção') && body.includes('2 ingredientes'));
  check('conferência: selos dieta/sem fritura/marmita',
    body.includes('Dieta') && body.includes('sem fritura') && body.includes('marmita'));
  check('sem kcal não inventa kcal', !/(^|[^0-9])0 kcal/.test(body));
  check('rodapé: Importar 2 receitas',
    window.document.getElementById('recipeImportPrimaryBtn').textContent === 'Importar 2 receitas');
  md.toggleRecipeImportItem(1, false);
  check('desmarcar atualiza o contador do botão',
    md.recipeImportSelectedCount() === 1
    && window.document.getElementById('recipeImportPrimaryBtn').textContent === 'Importar 1 receita');
  md.toggleRecipeImportItem(1, true);
  check('marcar de novo volta o contador',
    window.document.getElementById('recipeImportPrimaryBtn').textContent === 'Importar 2 receitas');
  check('nada gravado antes de confirmar', md.db.recipes.length === 0);
  window.close();
}

console.log('== Confirmar: grava uma vez, id novo, cópia de antes, relatório ==');
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Receita antiga', ingredients: [{ name: 'Ovos', qty: 2, unit: 'un' }] });
  md.openRecipeImport();
  window.document.getElementById('recipeImportText').value = JSON.stringify([
    recipe('Nova de dieta', { diet: true, id: 'id-do-arquivo', updatedAt: '2000-01-01' }),
    recipe('Nova favorita', { favorite: true }),
    recipe('Receita antiga'),
    recipe('Quebrada', { ingredients: [] }),
  ]);
  md.recipeImportFromPaste();
  const r = md.confirmRecipeImport();
  check('relatório: 2 adicionadas, 2 puladas (1 repetida, 1 inválida)',
    r.ok && r.added === 2 && r.skipped === 2
    && r.duplicatesSkipped === 1 && r.invalid === 1, JSON.stringify(r));
  check('receitas gravadas no banco (3 no total)', md.db.recipes.length === 3);
  const novas = md.db.recipes.filter((x) => x.name.startsWith('Nova'));
  check('id novo gerado pelo app (não o do arquivo) e único',
    novas.every((x) => x.id && x.id !== 'id-do-arquivo')
    && novas[0].id !== novas[1].id);
  check('updatedAt gerado pelo app (não o do arquivo)',
    novas.every((x) => x.updatedAt && x.updatedAt !== '2000-01-01'));
  const pre = md.loadPreRestoreBackup();
  check('cópia de segurança de antes guardada, com o estado anterior (1 receita)',
    !!pre && pre.data.recipes.length === 1
    && /importar receitas/i.test(pre.origin || ''));
  const saved = JSON.parse(window.localStorage.getItem(md.KEY));
  check('gravado no armazenamento do aparelho', saved.recipes.length === 3);
  check('aviso final honesto com adicionadas/puladas',
    /2 receitas adicionadas, 2 puladas/.test(
      window.document.getElementById('toast').textContent));
  check('entram nas abas certas: Dieta e Favoritas',
    md.dietRecipes().some((x) => x.name === 'Nova de dieta')
    && md.favoriteRecipes().some((x) => x.name === 'Nova favorita')
    && md.renderReceitas().includes('Dieta (1)')
    && md.renderReceitas().includes('Favoritas (1)'));
  window.close();
}

console.log('== Desmarcar tudo e falha da cópia: nada gravado ==');
{
  const { window, md } = freshDom();
  md.openRecipeImport();
  window.document.getElementById('recipeImportText').value
    = JSON.stringify([recipe('Uma'), recipe('Outra')]);
  md.recipeImportFromPaste();
  md.toggleRecipeImportItem(0, false);
  md.toggleRecipeImportItem(1, false);
  const r = md.confirmRecipeImport();
  check('desmarcar tudo: avisa e não grava nada',
    !r.ok && r.error === 'none-selected' && md.db.recipes.length === 0
    && window.document.getElementById('recipeImportBody').textContent
      .includes('Nenhuma receita marcada'));
  check('desmarcar tudo não cria cópia de segurança à toa',
    md.loadPreRestoreBackup() === null);
  // Falha ao guardar a cópia de antes: não grava e avisa com honestidade.
  md.toggleRecipeImportItem(0, true);
  const origSet = md.store.set;
  md.store.set = function (k, v) {
    if (k === md.PRE_RESTORE_KEY) throw new Error('sem espaço');
    return origSet(k, v);
  };
  const r2 = md.confirmRecipeImport();
  md.store.set = origSet;
  check('cópia de segurança falhou: nada gravado, erro honesto',
    !r2.ok && r2.error === 'pre-restore-failed' && md.db.recipes.length === 0
    && window.document.getElementById('recipeImportBody').textContent
      .includes('não importei nada'));
  const r3 = md.confirmRecipeImport();
  check('com a cópia funcionando, a mesma conferência importa',
    r3.ok && r3.added === 1 && md.db.recipes.length === 1);
  window.close();
}

console.log('== Arquivo .json escolhido no celular ==');
(async () => {
  const { window, md } = freshDom();
  md.openRecipeImport();
  const naoJson = md.handleRecipeImportFile({
    target: { files: [{ name: 'receitas.txt' }], value: 'x' },
  });
  check('arquivo que não é .json é recusado com aviso',
    !naoJson.ok && naoJson.error === 'not-json' && md.db.recipes.length === 0);
  const file = new window.File(
    [JSON.stringify([recipe('Do arquivo', { diet: true })])],
    'receitas.json', { type: 'application/json' });
  const r = md.handleRecipeImportFile({ target: { files: [file], value: 'x' } });
  check('arquivo .json aceito para leitura', r.ok === true);
  await new Promise((res) => setTimeout(res, 80));
  check('arquivo lido cai na conferência com o nome do arquivo',
    md.recipeImportState.step === 'review'
    && md.recipeImportState.items.length === 1
    && window.document.getElementById('recipeImportBody').textContent
      .includes('receitas.json'));
  const conf = md.confirmRecipeImport();
  check('confirmar importa a receita do arquivo para a aba Dieta',
    conf.ok && conf.added === 1
    && md.dietRecipes().some((x) => x.name === 'Do arquivo'));
  window.close();

  console.log('== Exemplo real do estrutura-receitas-para-chatgpt.txt ==');
  {
    const { window: w2, md: md2 } = freshDom();
    const txt = fs.readFileSync(
      path.join(ROOT, 'estrutura-receitas-para-chatgpt.txt'), 'utf8');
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
    const parsed = md2.parseRecipeImportText('[' + exemplo + ']');
    check('exemplo do arquivo lê sem erro e vem marcado',
      parsed.ok && parsed.items.length === 1 && parsed.items[0].selected,
      JSON.stringify(parsed).slice(0, 200));
    check('exemplo: nome, dieta, kcal e 7 ingredientes do padrão',
      parsed.items[0].name === 'Frango grelhado com abobrinha e cenoura'
      && parsed.items[0].recipe.diet && parsed.items[0].recipe.calories === 320
      && parsed.items[0].recipe.ingredients.length === 7
      && parsed.items[0].recipe.ingredients[0].name === 'Peito de frango');
    md2.openRecipeImport();
    w2.document.getElementById('recipeImportText').value = '[' + exemplo + ']';
    md2.recipeImportFromPaste();
    const conf2 = md2.confirmRecipeImport();
    check('exemplo importa e entra na aba Dieta',
      conf2.ok && conf2.added === 1 && md2.dietRecipes().length === 1);
    w2.close();
  }

  console.log('== Versão 2.4.4 / v46 consistente ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    check('package.json 2.4.4 e npm test inclui esta suíte',
      pkg.version === '2.4.4' && pkg.scripts.test.includes('test-v210.js'));
    check('build.gradle versionCode 46 / versionName 2.4.4',
      /versionCode 46\b/.test(gradle) && /versionName "2\.4\.4"/.test(gradle));
    check('rodapé e APP_VERSION 2.4.4 (v46)',
      HTML.includes('Versão 2.4.4 (v46)') && HTML.includes("APP_VERSION='2.4.4'"));
    check('artefato do workflow minha-despensa-nova-v2.4.4',
      workflow.includes('name: minha-despensa-nova-v2.4.4'));
  }

  console.log('\nv2.4.1: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})();
