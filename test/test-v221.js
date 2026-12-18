/* Testes automatizados — Minha Despensa v2.3.1: duas correções a
   partir de prints do Marcio.
   1) Topo da tela Receitas organizado em 3 fileiras limpas: abas,
      refeição (rótulo fixo + chips numa fileira ÚNICA rolável na
      horizontal, sem quebrar em várias linhas) e ações lado a lado.
      Mesmo cuidado nas sub-abas vizinhas (Lista, Preços, Estoque).
      Filtro por refeição × abas e contagens intactos.
   2) Rodapé com a ORGANIZAÇÃO do Minhas Finanças (correção dele:
      "não é a cor que é pra você seguir, é a organização do texto.
      A cor ela está seguindo o padrão do tema"): "Criado por" em
      texto comum, "Márcio ConCampos" em destaque (<strong>, negrito)
      e "• 2026" em texto comum. Valores lidos do código do Minhas
      Finanças (www/index.html): .signature 13px, cor var(--muted),
      padding 20px 12px 28px, margin-top 26px, border-top 1px
      var(--line); .signature strong cor var(--accent2) (negrito do
      <strong> = 700); fonte Inter (body 15px Inter,...). A cor NÃO
      é fixa: --muted/--accent2 mudam com o tema do Despensa.
   Nenhum teste aqui é no aparelho real.
   Uso: node test/test-v221.js   (exit 0 = tudo passando) */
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
function rule(sel) {
  const m = HTML.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{[^}]*\\}'));
  return m ? m[0] : '';
}

console.log('== Topo de Receitas: fileira única rolável (CSS) ==');
{
  const chips = rule('.meal-chips');
  check('chips de refeição: nowrap + rolagem horizontal, sem barra visível',
    /flex-wrap:nowrap/.test(chips) && /overflow-x:auto/.test(chips)
    && /scrollbar-width:none/.test(chips)
    && HTML.includes('.meal-chips::-webkit-scrollbar{display:none}'), chips);
  check('chip não encolhe nem quebra o texto, toque >=44px',
    /flex:0 0 auto/.test(rule('.mealchip'))
    && /white-space:nowrap/.test(rule('.mealchip'))
    && /min-height:44px/.test(rule('.mealchip')));
  check('rótulo "Refeição:" fixo (flex:none), fora da rolagem',
    /flex:none/.test(rule('.meal-filter-label'))
    && !/flex-wrap:wrap/.test(rule('.meal-filter')));
  check('ações em fileira própria, lado a lado, toque >=44px',
    /display:flex/.test(rule('.recipe-actions'))
    && /flex:1 1 0/.test(rule('.recipe-actions .btn'))
    && /min-height:44px/.test(rule('.recipe-actions .btn')));
  const subtabs = rule('.subtabs');
  check('sub-abas (Receitas/Lista/Preços/Estoque): fileira única rolável',
    /flex-wrap:nowrap/.test(subtabs) && /overflow-x:auto/.test(subtabs)
    && /scrollbar-width:none/.test(subtabs)
    && HTML.includes('.subtabs::-webkit-scrollbar{display:none}'), subtabs);
  check('sub-aba não encolhe nem quebra o texto, toque >=44px',
    /flex:0 0 auto/.test(rule('.subtab'))
    && /white-space:nowrap/.test(rule('.subtab'))
    && /min-height:44px/.test(rule('.subtab')));
}

console.log('== Topo de Receitas: estrutura, contagens e filtro × abas ==');
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Cuscuz do café', meal: 'cafe', diet: true, ingredientsText: '1 pct Flocão de milho (cuscuz)' });
  md.addRecipe({ name: 'Frango do almoço', meal: 'almoco', diet: true, ingredientsText: '1 kg Peito de frango' });
  md.addRecipe({ name: 'Sopa da janta', meal: 'janta', ingredientsText: '2 un Tomate' });
  md.addRecipe({ name: 'Bolo do lanche', meal: 'lanche', ingredientsText: '1 pct Farinha de trigo' });
  md.addRecipe({ name: 'Pudim', meal: 'sobremesa', ingredientsText: '1 un Leite condensado' });
  md.addRecipe({ name: 'Receita antiga sem categoria', ingredientsText: '2 un Ovos' });
  md.toggleFavorite(md.db.recipes.find((r) => r.name === 'Sopa da janta').id);

  const html = md.renderReceitas();
  const iTabs = html.indexOf('class="subtabs"');
  const iMeal = html.indexOf('class="meal-filter"');
  const iChips = html.indexOf('class="meal-chips"');
  const iActions = html.indexOf('class="recipe-actions"');
  const iSugg = html.indexOf('Sugestões para você');
  check('ordem do topo: abas → refeição/chips → ações → sugestões',
    iTabs >= 0 && iTabs < iMeal && iMeal < iChips && iChips < iActions && iActions < iSugg);
  check('rótulo "Refeição:" fora da fileira rolável de chips',
    html.indexOf('meal-filter-label">Refeição:</span><div class="meal-chips">') >= 0);
  /* v2.3.1: a fileira de dificuldade fica entre a de refeição e as
     ações; o recorte dos 6 chips de refeição vai até ela. */
  const chipsHtml = html.slice(iChips, html.indexOf('diff-filter'));
  check('6 chips dentro da fileira rolável, com contagens',
    (chipsHtml.match(/class="mealchip/g) || []).length === 6
    && chipsHtml.includes('Todas (6)') && chipsHtml.includes('☕ Café (1)')
    && chipsHtml.includes('🍽️ Almoço (1)') && chipsHtml.includes('🌙 Janta (1)')
    && chipsHtml.includes('🥪 Lanche (1)') && chipsHtml.includes('🍰 Sobremesa (1)'));
  check('abas com contagens (Todas/Dieta/Favoritas)',
    html.includes('Todas (6)') && html.includes('Dieta (2)') && html.includes('Favoritas (1)'));
  const actionsHtml = html.slice(iActions, iSugg);
  check('ações visíveis e secundárias: Nova receita + Importar receitas',
    actionsHtml.includes('class="btn secondary" onclick="openRecipeModal()">＋ Nova receita')
    && actionsHtml.includes('class="btn secondary" onclick="openRecipeImport()">⬆️ Importar receitas'));

  md.setRecipeMealFilter('sobremesa');
  const htmlSob = md.renderReceitas();
  check('chip ativo marcado (active + aria-pressed) e lista filtrada',
    htmlSob.includes('mealchip active" aria-pressed="true" onclick="setRecipeMealFilter(\'sobremesa\')"')
    && htmlSob.includes('Pudim') && htmlSob.includes('Sugestões para você · 🍰 Sobremesa'));
  md.setRecipeTab('dieta');
  const htmlDieta = md.renderReceitas();
  check('aba Dieta + sobremesa: vazio explicado, chips e contagens da aba',
    htmlDieta.includes('Nenhuma receita de sobremesa')
    && htmlDieta.includes('Todas (2)') && htmlDieta.includes('🍰 Sobremesa (0)'));
  md.setRecipeMealFilter('almoco');
  check('aba Dieta + almoço: só o frango de dieta do almoço',
    md.renderReceitas().includes('Frango do almoço')
    && md.recipeSuggestions('dieta', 'almoco').length === 1);
  md.setRecipeTab('favoritas');
  md.setRecipeMealFilter('janta');
  check('aba Favoritas + janta: só a sopa favorita',
    md.recipeSuggestions('favoritas', 'janta').length === 1
    && md.renderReceitas().includes('Sopa da janta'));
  md.setRecipeTab('todas');
  md.setRecipeMealFilter('');
  check('voltar para Todas/Todas mostra tudo de novo',
    md.renderReceitas().includes('Receita antiga sem categoria'));
  window.close();
}

console.log('== Item ativo rolado para a vista (só horizontal) ==');
{
  const { window, md } = freshDom();
  function fakeRow(offsetLeft, offsetWidth, clientWidth, scrollLeft) {
    const box = { clientWidth, scrollLeft };
    const el = { offsetLeft, offsetWidth, parentElement: box };
    return { box, root: { querySelectorAll: () => [el] } };
  }
  let r = fakeRow(500, 120, 300, 0); // ativo fora à direita
  md.scrollActiveRowsIntoView(r.root);
  check('ativo fora à direita: fileira rola até ele aparecer',
    r.box.scrollLeft === 500 + 120 - 300 + 6, String(r.box.scrollLeft));
  r = fakeRow(10, 100, 300, 200); // ativo fora à esquerda
  md.scrollActiveRowsIntoView(r.root);
  check('ativo fora à esquerda: fileira volta até ele aparecer',
    r.box.scrollLeft === 4, String(r.box.scrollLeft));
  r = fakeRow(50, 100, 300, 0); // já visível
  md.scrollActiveRowsIntoView(r.root);
  check('ativo já visível: fileira não se mexe', r.box.scrollLeft === 0);
  check('render() chama a rolagem do item ativo',
    HTML.includes('scrollActiveRowsIntoView(main)'));
  window.close();
}

console.log('== Telas vizinhas conferidas (mesmo cuidado) ==');
{
  const { window, md } = freshDom();
  md.page = 'lista'; md.render();
  const lista = window.document.getElementById('main').innerHTML;
  check('Lista: 6 tipos de compra na fileira única de sub-abas',
    (lista.match(/class="subtab[ "]/g) || []).length === 6
    && lista.includes('Mercado') && lista.includes('Limpeza'));
  const precos = md.cheapestMarketHtml();
  check('Preços (mercado mais barato): 6 tipos na mesma fileira',
    (precos.match(/class="subtab[ "]/g) || []).length === 6);
  md.addStockLot({ name: 'Tomate', qty: 2, unit: 'un', place: 'geladeira' });
  const estoque = md.renderEstoque();
  check('Estoque: filtros de local (Todos/Geladeira/Congelador/Despensa) na fileira',
    (estoque.match(/data-place-filter=/g) || []).length === 4
    && estoque.includes('class="subtabs"'));
  window.close();
}

console.log('== Rodapé: organização do Minhas Finanças, cor do tema ==');
{
  const { window } = freshDom();
  const doc = window.document;
  const sig = doc.querySelector('footer.signature');
  check('linha de dados acima, como estava',
    !!sig && sig.textContent.includes('Seus dados ficam salvos neste aparelho.'));
  check('organização exata: "Criado por" comum + nome em <strong> + "• 2026" comum',
    HTML.includes('Criado por <strong>Márcio ConCampos</strong> • 2026')
    && !HTML.includes('<strong>Criado por'));
  const strong = sig && sig.querySelector('strong');
  check('só o nome está em destaque (strong = Márcio ConCampos)',
    !!strong && strong.textContent === 'Márcio ConCampos'
    && sig.textContent.includes('Criado por Márcio ConCampos • 2026'));
  const cs = strong && window.getComputedStyle(strong);
  check('destaque tipográfico: negrito (700) no nome',
    !!cs && (cs.fontWeight === '700' || cs.fontWeight === 'bold'),
    cs && cs.fontWeight);
  // Valores lidos do Minhas Finanças (www/index.html, .signature):
  check('tipografia igual à do Minhas Finanças: 13px, padding/margem/borda idênticos',
    rule('.signature') === '.signature{text-align:center;color:var(--muted);font-size:13px;padding:20px 12px 28px;margin-top:26px;border-top:1px solid var(--line)}',
    rule('.signature'));
  check('fonte Inter igual à do Minhas Finanças (body 15px Inter,...)',
    /body\{[^}]*font:15px Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif/.test(HTML));
  // Correção do Marcio: cor segue o tema, sem cor fixa hardcoded.
  check('cor do nome vem do tema: var(--accent2), sem hex fixo na assinatura',
    rule('.signature strong') === '.signature strong{color:var(--accent2)}'
    && !/#[0-9a-fA-F]{3,8}/.test(rule('.signature') + rule('.signature strong')));
  const accent2 = {};
  for (const tema of ['horta', 'feira', 'fresco']) {
    const bloco = HTML.match(new RegExp('html\\[data-theme="' + tema + '"\\]\\{[^}]*\\}'));
    const m = bloco && bloco[0].match(/--accent2:([^;]+)/);
    accent2[tema] = m && m[1];
  }
  const padrao = HTML.match(/:root\{[^}]*--accent2:([^;]+)/);
  accent2.padrao = padrao && padrao[1];
  check('--accent2 muda nos 4 temas (nome acompanha o tema)',
    accent2.padrao === '#ffa14d' && accent2.horta === '#FF8A3D'
    && accent2.feira === '#8A6100' && accent2.fresco === '#C93A26',
    JSON.stringify(accent2));
  check('assinatura aparece uma vez só (sem duplicar em PDF/bloqueio/começo guiado)',
    (HTML.match(/Criado por <strong>/g) || []).length === 1);
  window.close();
}

console.log('== Versão 2.3.7 / v39 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.3.7 e npm test inclui esta suíte',
    pkg.version === '2.3.7' && pkg.scripts.test.includes('test-v221.js'));
  check('build.gradle versionCode 39 / versionName 2.3.7',
    /versionCode 39\b/.test(gradle) && /versionName "2\.3\.7"/.test(gradle));
  check('rodapé e APP_VERSION 2.3.7 (v39)',
    HTML.includes('Versão 2.3.7 (v39)') && HTML.includes("APP_VERSION='2.3.7'"));
  check('artefato do workflow minha-despensa-nova-v2.3.7',
    workflow.includes('name: minha-despensa-nova-v2.3.7'));
}

console.log('\nv2.3.7: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
