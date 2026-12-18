/* Testes automatizados — Minha Despensa v2.3.2 (Fase 1 de 9 da
   reorganização de layout: NOMES E TEXTOS).
   Só texto de tela muda: nomes repetidos padronizados, abreviações
   por extenso e explicações curtas (Lista do mês × O resto deste
   mês, Total previsto × Estimativa da lista, economia potencial ×
   acumulada, quantidade mínima, média por compra, classificação,
   Acabou × Joguei fora). Nenhum cálculo, fluxo, dado ou navegação
   muda; os nomes do Marcio ("Lista do mês", "O resto deste mês",
   "Não tinha") ficam exatamente assim e nenhum identificador
   interno (unidade 'un', part 'mes'/'resto', state 'nao-tinha',
   chave minhaDespensa_v1) é tocado — dado antigo e backup antigo
   abrem iguais.
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real.
   Uso: node test/test-v232.js   (exit 0 = tudo passando) */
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
function isoPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function pageHtml(window, md, page) {
  md.goPage(page);
  return window.document.getElementById('main').innerHTML;
}
let seq = 0;
function seedPrice(md, name, market, refPrice, refUnit, daysAgo) {
  seq++;
  const date = isoPlus(-(daysAgo || 0));
  md.db.priceHistory.push({
    id: 'ph-v232-' + seq, productName: name, date, month: date.slice(0, 7),
    price: refPrice, qty: 1, unit: refUnit, packQty: 1, packUnit: refUnit,
    refPrice, refUnit, market: market || '', listType: 'mercado',
    purchaseId: null, extra: false, updatedAt: date,
  });
}

console.log('== Nomes do Marcio intactos + diferença explicada ==');
{
  const { window, md } = freshDom();
  md.addListItem({ name: 'Arroz', qty: 1, unit: 'pacote', listType: 'mercado', price: 10 });
  const resto = md.addListItem({ name: 'Leite', qty: 1, unit: 'caixinha', listType: 'mercado', part: 'resto' }).item;
  md.markNotFound(resto.id);
  const html = pageHtml(window, md, 'lista');
  check('"Lista do mês" exatamente assim, com explicação da compra principal',
    html.includes('<h3>Lista do mês</h3>')
    && html.includes('A compra principal do mês — é para cá que os itens novos entram.'));
  check('"O resto deste mês" exatamente assim, com explicação de reposições',
    html.includes('<h3>O resto deste mês</h3>')
    && html.includes('Reposições e o que faltar depois, ainda neste mês.'));
  check('"Não tinha" continua no item e "Voltar para a lista" por extenso',
    md.db.lists.find((it) => it.id === resto.id).state === 'nao-tinha'
    && html.includes('>Voltar para a lista</button>')
    && !html.includes('Voltar p/ lista'));
  const text = md.shareListText('mercado');
  check('texto compartilhado mantém os nomes dele',
    text.includes('Lista do mês:') && text.includes('O resto deste mês:')
    && text.includes('(não tinha)'));
  window.close();
}

console.log('== Nomes repetidos padronizados ==');
{
  const { window, md } = freshDom();
  md.addListItem({ name: 'Arroz', qty: 1, unit: 'pacote', listType: 'mercado' });
  const lista = pageHtml(window, md, 'lista');
  const inicio = pageHtml(window, md, 'inicio');
  check('"Repetir compra do mês passado" igual no Início e na Lista',
    inicio.includes('🔁 Repetir compra do mês passado</button>')
    && lista.includes('🔁 Repetir compra do mês passado</button>')
    && !HTML.includes('>🔁 Repetir mês passado</button>'));
  check('próximo mês: botão diz "à lista do próximo mês" (estático e dinâmico)',
    HTML.includes('id="nextMonthAddBtn" onclick="confirmNextMonthListUi()">Adicionar escolhidos à lista do próximo mês</button>')
    && HTML.includes(":'Adicionar escolhidos à lista do próximo mês';")
    && !HTML.includes(":'Adicionar escolhidos à lista';"));
  window.close();
}
{
  const { window, md } = freshDom();
  const r = md.addRecipe({
    name: 'Sopa de legumes', servings: 4, prepTime: 40, calories: 280,
    ingredients: [{ name: 'Batata', qty: 500, unit: 'g' }],
  }).recipe;
  const card = md.recipeCardHtml(r, md.recipeAvailability(r));
  check('cartão sem ingrediente: "Jogar o que falta na lista" (sem seta/abreviação)',
    card.includes('>Jogar o que falta na lista</button>')
    && !card.includes('Falta → lista'));
  md.recipeDetailId = r.id; md.recipeDetailServings = 4;
  const detail = md.renderReceitas();
  check('detalhe usa o mesmo nome do cartão',
    detail.includes('>Jogar o que falta na lista</button>')
    && !detail.includes('O que falta → lista'));
  check('tempo e calorias por extenso no detalhe; fora do cartão compacto (Fase 6)',
    !card.includes('40 minutos') && !card.includes('280 calorias por porção')
    && detail.includes('Tempo de preparo: 40 minutos.')
    && detail.includes('280 calorias por porção.')
    && !HTML.includes(' kcal por porção'));
  check('cardápio usa o mesmo nome para jogar o que falta na lista',
    HTML.includes('onclick="addMenuMissingUi()">Jogar o que falta na lista</button>')
    && !HTML.includes('Gerar lista do que falta'));
  md.addStockLot({ name: 'Batata', qty: 1, unit: 'kg', place: 'despensa' });
  const cardOk = md.recipeCardHtml(r, md.recipeAvailability(r));
  check('cartão que dá para fazer: "Fazer receita" por extenso',
    cardOk.includes('>Fazer receita</button>') && !cardOk.includes('>Fazer</button>'));
  window.close();
}

console.log('== Abreviações por extenso, identificador intacto ==');
{
  const { window, md } = freshDom();
  const opts = md.unitOptions('un');
  check('seletor mostra "unidade" mas o value continua "un"',
    opts.includes('<option value="un" selected>unidade</option>')
    && !opts.includes('>un</option>'));
  check('kg/g/L/ml ficam (símbolos do rótulo da embalagem)',
    opts.includes('<option value="kg">kg</option>')
    && opts.includes('<option value="ml">ml</option>'));
  check('conteúdo da embalagem também mostra "unidade" com value "un"',
    md.contentUnitOptions('un').includes('<option value="un" selected>unidade</option>'));
  check('normalizeUnit não mudou: "unidade" continua virando "un"',
    md.normalizeUnit('unidade') === 'un' && md.normalizeUnit('un') === 'un');
  const it = md.addListItem({ name: 'Ovos', qty: 30, unit: 'un', listType: 'mercado' }).item;
  check('item gravado continua com unit "un" (dado não muda)',
    it.unit === 'un'
    && JSON.parse(window.localStorage.getItem('minhaDespensa_v1')).lists[0].unit === 'un');
  check('formulário de receita: minutos e calorias por extenso',
    HTML.includes('<label>Tempo de preparo (minutos)</label>')
    && HTML.includes('<label>Calorias por porção</label>')
    && !HTML.includes('Tempo de preparo (min)'));
  window.close();
}

console.log('== Total previsto × Estimativa da lista (explicação e contas iguais) ==');
{
  const { window, md } = freshDom();
  seedPrice(md, 'Feijão', 'Atacadão', 8, 'kg', 1);
  md.db.lists.length = 0;
  md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado', price: 5 });
  md.addListItem({ name: 'Feijão', qty: 1, unit: 'kg', listType: 'mercado' });
  md.addListItem({ name: 'Azeite', qty: 1, unit: 'garrafa', listType: 'mercado' });
  md.saveData();
  // Total previsto: só preço digitado (2 x 5). Estimativa: digitado +
  // último preço registrado do Feijão (8); Azeite sem preço fica fora.
  check('contas inalteradas: total previsto 10, estimativa 18',
    md.listTotal('mercado', null, false) === 10
    && md.listBudgetSummary('mercado').estimated === 18);
  const html = md.listBudgetHtml('mercado');
  check('painel explica a diferença dos dois totais',
    html.includes('<b>Total previsto</b> (na barra de baixo) soma só os preços que você digitou na lista.')
    && html.includes('<b>Estimativa da lista</b> usa o preço digitado e, onde não tem, o último preço registrado'));
  check('painel explica a classificação essencial/necessário/opcional',
    html.includes('Classificação de cada item:')
    && html.includes('<b>essencial</b> = não pode faltar')
    && html.includes('<b>opcional</b> = dá para cortar se passar do orçamento'));
  window.close();
}

console.log('== Economia potencial (antes) × acumulada (já comprado) ==');
{
  const { window, md } = freshDom();
  seedPrice(md, 'Arroz', 'Atacadão', 4, 'kg', 1);
  seedPrice(md, 'Arroz', 'Mercado Bom', 6, 'kg', 1);
  md.db.lists.length = 0;
  md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado' });
  md.saveData();
  const html = md.cheapestMarketHtml();
  check('potencial rotulada "antes de comprar" com explicação',
    html.includes('Economia potencial desta lista — antes de comprar')
    && html.includes('Quanto você ainda pode economizar nesta lista'));
  check('acumulada rotulada "já comprado" com explicação',
    html.includes('(já comprado)')
    && html.includes('Compara o que você já pagou nas compras fechadas deste mês'));
  check('conta da economia potencial inalterada (média 10 × melhor 8 = 2)',
    md.marketSavingsForList('mercado').saving === 2);
  const doc = md.buildReport('mercados', { listType: 'mercado' }).doc;
  const headings = doc.sections.map((s) => s.heading).join(' | ');
  check('relatório em PDF usa os mesmos rótulos',
    headings.includes('Economia potencial desta lista — antes de comprar (estimativa)')
    && headings.includes('Economia acumulada do mês — já comprado (estimativa)'));
  window.close();
}

console.log('== Quantidade mínima explicada ==');
{
  const { window, md } = freshDom();
  md.addStockLot({ name: 'Café', qty: 1, unit: 'pacote', place: 'despensa' });
  md.setMinStock('Café', 2);
  const estoque = md.renderEstoque();
  check('Estoque explica a quantidade mínima uma vez, no topo da lista',
    estoque.includes('<b>Quantidade mínima</b> é o ponto de reposição de cada produto')
    && estoque.includes('aparece em “Está acabando” no Início'));
  check('Estoque explica Acabou (consumo) × Joguei fora (perda)',
    estoque.includes('<b>“Acabou”</b> é consumo (usou até o fim)')
    && estoque.includes('<b>“Joguei fora”</b> é perda'));
  const card = md.stockCardHtml('Café');
  check('cartão rotula "Quantidade mínima" e mantém o selo "Abaixo do mínimo"',
    card.includes('Quantidade mínima <input class="min-stock-input"')
    && card.includes('Abaixo do mínimo'));
  check('valor do mínimo inalterado (identificador e conta iguais)',
    md.minStockFor('Café') === 2);
  const ajustes = md.renderAjustes();
  check('Ajustes: "Quantidade mínima padrão no estoque" explicado',
    ajustes.includes('Quantidade mínima padrão no estoque')
    && ajustes.includes('Vale para produto sem quantidade mínima própria'));
  check('Ajustes: seletores dos dias de aviso explicados (v2.4.0)',
    ajustes.includes('Dias de aviso antes de vencer')
    && ajustes.includes('Se nenhum ficar marcado, volta o padrão: 3 dias antes, 1 dia antes e no dia.'));
  check('Ajustes: "Seu nome" no lugar de "Nome do proprietário"',
    ajustes.includes('👤 Seu nome')
    && ajustes.includes('na saudação do Início')
    && !ajustes.includes('Nome do proprietário'));
  window.close();
}

console.log('== Média por compra ==');
{
  const { window, md } = freshDom();
  const m = isoPlus(0).slice(0, 7);
  md.db.purchases.push(
    { id: 'pu1', month: m, listType: 'mercado', totalPaid: 100, items: [] },
    { id: 'pu2', month: m, listType: 'feira', totalPaid: 50, items: [] },
  );
  md.saveData();
  const s = md.monthSummary(m);
  check('conta inalterada: 150 em 2 compras = média 75', s.avgPerTrip === 75 && s.trips === 2);
  const inicio = pageHtml(window, md, 'inicio');
  check('Início: "Média por compra" com a conta dita por extenso',
    inicio.includes('Média por compra (gasto do mês dividido por 2 compras fechadas)')
    && !inicio.includes('Média por ida'));
  const precos = md.renderPrecos();
  check('Preços: mesma média, mesmo nome',
    precos.includes('Média por compra:') && !precos.includes('Média por ida'));
  window.close();
}

console.log('== Dado antigo e backup antigo abrem iguais ==');
{
  const old = {
    schemaVersion: 1,
    settings: { monthlyBudget: 300, defaultMinStock: 2, ownerName: 'Marcio' },
    categories: [],
    products: [{ id: 'p1', name: 'Ovos', unit: 'un', ceiling: 20 }],
    lists: [
      { id: 'l1', name: 'Ovos', listType: 'mercado', part: 'mes', qty: 30, unit: 'un', price: 18, state: 'pendente' },
      { id: 'l2', name: 'Leite', listType: 'mercado', part: 'resto', qty: 1, unit: 'un', price: 0, state: 'nao-tinha' },
    ],
    stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [],
  };
  const { window, md } = freshDom({ minhaDespensa_v1: JSON.stringify(old) });
  check('identificadores antigos preservados (un, mes/resto, nao-tinha)',
    md.db.lists[0].unit === 'un' && md.db.lists[0].part === 'mes'
    && md.db.lists[1].part === 'resto' && md.db.lists[1].state === 'nao-tinha');
  check('ajustes antigos preservados (mínimo padrão, orçamento, nome)',
    md.db.settings.defaultMinStock === 2
    && md.db.settings.monthlyBudget === 300
    && md.db.settings.ownerName === 'Marcio');
  check('tela da lista antiga mostra os nomes dele e o item do resto',
    pageHtml(window, md, 'lista').includes('O resto deste mês')
    && pageHtml(window, md, 'lista').includes('Leite'));
  window.close();
}

console.log('== Versão 2.4.0 / v42 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.4.0 e npm test inclui esta suíte',
    pkg.version === '2.4.0' && pkg.scripts.test.includes('test-v232.js'));
  check('build.gradle versionCode 42 / versionName 2.4.0',
    /versionCode 42\b/.test(gradle) && /versionName "2\.4\.0"/.test(gradle));
  check('rodapé e APP_VERSION 2.4.0 (v42)',
    HTML.includes('Versão 2.4.0 (v42)') && HTML.includes("APP_VERSION='2.4.0'"));
  check('artefato do workflow minha-despensa-nova-v2.4.0',
    workflow.includes('name: minha-despensa-nova-v2.4.0'));
}

console.log('');
console.log('v2.3.2 (Fase 1 — nomes e textos): ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
