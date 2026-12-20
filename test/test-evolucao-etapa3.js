/* Testes automatizados — Minha Despensa, Evolução Etapa 3:
   economia doméstica e planejamento.
   Cobre: ranking de mercados com cobertura (X de Y) e item sem preço
   fora da conta; economia potencial vs. preço médio entre mercados
   (mercado único e por item) e sem base comparável; economia
   acumulada do mês só com base comparável; preço antigo (>60 dias)
   sinalizado com data no ranking, no histórico e no detalhe; lista
   orientada pelo orçamento mensal existente (estimativa com
   cobertura, estouro com diferença, revisão de opcionais, alternativa
   mais barata só como sugestão, total recalculando ao
   marcar/remover/ajustar); classificação essencial/necessário/
   opcional guardada no produto, persistida e no backup; resumo de
   consumo e desperdício por mês/tipo/categoria/produto com valor só
   quando há preço, compras recorrentes e item parado; custo de
   receita e por porção com cobertura parcial, custo do cardápio,
   faltantes sem duplicar (com conversão de unidade); migração de
   dados antigos e mescla de backup sem duplicar.
   Nenhum teste aqui é no aparelho real.
   Uso: node test/test-evolucao-etapa3.js   (exit 0 = tudo passando) */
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
let seq = 0;
/* Registro de preço direto no histórico (como o fechamento grava). */
function seedPrice(md, name, market, refPrice, refUnit, daysAgo, extra) {
  seq++;
  const date = isoPlus(-(daysAgo || 0));
  const packQty = refUnit === 'kg' || refUnit === 'L' ? 1 : 1;
  md.db.priceHistory.push(Object.assign({
    id: 'ph-e3-' + seq, productName: name, date, month: date.slice(0, 7),
    price: refPrice, qty: 1, unit: refUnit, packQty, packUnit: refUnit,
    refPrice, refUnit, market: market || '', listType: 'mercado',
    purchaseId: null, extra: false, updatedAt: date,
  }, extra || {}));
}
function seedMovement(md, name, qty, unit, reason, daysAgo, extra) {
  seq++;
  md.db.movements.push(Object.assign({
    id: 'mov-e3-' + seq, productId: null, productName: name, lotId: null,
    qty, unit: unit || 'un', reason, date: isoPlus(-daysAgo), lotBeforeQty: null,
  }, extra || {}));
}
function mainHtml(window) {
  return window.document.getElementById('main').innerHTML;
}

async function main() {
  console.log('== Ranking de mercados com cobertura e item sem preço ==');
  {
    const { window, md } = freshDom();
    // Arroz: Atacadão R$ 4/kg, Mercado Bom R$ 5/kg. Café 500 g: R$ 15 (R$ 30/kg)
    // no Atacadão perde para 1 kg a R$ 27 (R$ 27/kg) no Mercado Bom.
    seedPrice(md, 'Arroz', 'Atacadão', 4, 'kg', 2);
    seedPrice(md, 'Arroz', 'Mercado Bom', 5, 'kg', 2);
    seedPrice(md, 'Café', 'Atacadão', 30, 'kg', 2, { price: 15, unit: 'pacote', packQty: 500, packUnit: 'g' });
    seedPrice(md, 'Café', 'Mercado Bom', 27, 'kg', 2, { price: 13.5, unit: 'pacote', packQty: 500, packUnit: 'g' });
    // Feijão só tem preço no Atacadão; Azeite não tem preço em nenhum.
    seedPrice(md, 'Feijão', 'Atacadão', 8, 'kg', 2);
    md.db.lists.length = 0;
    md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado' });
    md.addListItem({ name: 'Café', qty: 1, unit: 'pacote', listType: 'mercado' });
    md.addListItem({ name: 'Feijão', qty: 1, unit: 'kg', listType: 'mercado' });
    md.addListItem({ name: 'Azeite', qty: 1, unit: 'un', listType: 'mercado' });
    md.saveData();
    const ranking = md.marketRankingForList('mercado');
    const ata = ranking.find((r) => r.market === 'Atacadão');
    const bom = ranking.find((r) => r.market === 'Mercado Bom');
    check('cobertura X de Y por mercado', ata.priced === 3 && ata.totalItems === 4 && ata.coverage === '3 de 4'
      && bom.priced === 2 && bom.coverage === '2 de 4', JSON.stringify(ranking.map((r) => [r.market, r.coverage])));
    check('item sem preço nomeado e fora da conta', ata.missing.includes('Azeite')
      && bom.missing.includes('Feijão') && bom.missing.includes('Azeite'));
    // Atacadão: 2x4 + 0,5x30 + 1x8 = 31. Mercado Bom: 2x5 + 0,5x27 = 23,50 (parcial).
    check('total parcial não finge ser a lista toda', ata.total === 31 && bom.total === 23.5
      && !ata.full && !bom.full);
    check('ranking põe maior cobertura antes do total parcial menor', ranking[0].market === 'Atacadão');
    const html = md.cheapestMarketHtml();
    check('tela mostra cobertura e sem preço', html.includes('cobertura: 3 de 4')
      && html.includes('sem preço: Azeite') && html.includes('só os itens com preço'));
    check('tela não chama parcial de mais barato', !html.includes('>Mais barato<')
      && html.includes('Maior cobertura (parcial)'));
    window.close();
  }

  console.log('== Economia potencial: referência clara e base comparável ==');
  {
    const { window, md } = freshDom();
    seedPrice(md, 'Arroz', 'Atacadão', 4, 'kg', 1);
    seedPrice(md, 'Arroz', 'Mercado Bom', 6, 'kg', 1);
    seedPrice(md, 'Feijão', 'Atacadão', 8, 'kg', 1);
    seedPrice(md, 'Feijão', 'Mercado Bom', 10, 'kg', 1);
    md.db.lists.length = 0;
    md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado' });
    md.addListItem({ name: 'Feijão', qty: 1, unit: 'kg', listType: 'mercado' });
    md.addListItem({ name: 'Azeite', qty: 1, unit: 'un', listType: 'mercado' });
    md.saveData();
    // Nenhum mercado cobre a lista toda (Azeite sem preço): por item.
    // Arroz: média (8+12)/2=10, melhor 8. Feijão: média 9, melhor 8. Economia 3.
    const sav = md.marketSavingsForList('mercado');
    check('economia potencial por item vs. preço médio', sav.mode === 'por-item'
      && sav.saving === 3 && sav.referenceTotal === 19 && sav.bestTotal === 16, JSON.stringify(sav));
    check('base comparável visível e sem preço fora', sav.comparable === 2
      && sav.totalItems === 3 && sav.noPrice.includes('Azeite'));
    // Sem o Azeite, o Atacadão cobre tudo: comprar tudo nele.
    md.db.lists = md.db.lists.filter((it) => it.name !== 'Azeite');
    md.saveData();
    const sav2 = md.marketSavingsForList('mercado');
    check('economia comprando tudo no mercado mais barato', sav2.mode === 'mercado-unico'
      && sav2.market === 'Atacadão' && sav2.saving === 3, JSON.stringify(sav2));
    const html = md.cheapestMarketHtml();
    check('tela diz estimativa, referência e base', html.includes('Economia potencial estimada')
      && html.includes('preço médio entre os mercados') && html.includes('2 de 2 itens comparáveis')
      && html.includes('não gasto efetivo'));
    window.close();
  }
  {
    const { window, md } = freshDom();
    seedPrice(md, 'Arroz', 'Atacadão', 4, 'kg', 1);
    md.db.lists.length = 0;
    md.addListItem({ name: 'Arroz', qty: 1, unit: 'kg', listType: 'mercado' });
    md.saveData();
    const sav = md.marketSavingsForList('mercado');
    check('sem base comparável não inventa economia', sav.saving === null && sav.mode === 'sem-base'
      && sav.singlePrice.includes('Arroz'));
    check('tela explica o que falta', md.cheapestMarketHtml().includes('pelo menos 2 mercados'));
    window.close();
  }

  console.log('== Preço antigo sinalizado ==');
  {
    const { window, md } = freshDom();
    seedPrice(md, 'Arroz', 'Atacadão', 4, 'kg', 90);
    seedPrice(md, 'Arroz', 'Mercado Bom', 5, 'kg', 3);
    md.db.lists.length = 0;
    md.addListItem({ name: 'Arroz', qty: 1, unit: 'kg', listType: 'mercado' });
    md.saveData();
    const old = md.db.priceHistory[0];
    check('preço de 90 dias é antigo; de 3 dias não', md.isOldPrice(old) === true
      && md.isOldPrice(md.db.priceHistory[1]) === false && md.PRICE_OLD_DAYS === 60);
    const ranking = md.marketRankingForList('mercado');
    const ata = ranking.find((r) => r.market === 'Atacadão');
    check('ranking conta preço antigo e guarda a data', ata.oldCount === 1
      && ata.details[0].old === true && ata.oldestDate === isoPlus(-90));
    const html = md.cheapestMarketHtml();
    check('selo preço antigo com data na tela', html.includes('preço antigo')
      && html.includes('não é preço atual'));
    check('histórico por produto ganha selo quando o último é antigo',
      md.priceProductsHtml().includes('preço antigo') === false); // último é o recente
    md.db.priceHistory = md.db.priceHistory.filter((h) => h.market === 'Atacadão');
    md.saveData();
    check('só preço antigo: selo no histórico e aviso no detalhe',
      md.priceProductsHtml().includes('preço antigo')
      && md.renderPriceDetail('Arroz').includes('Último preço antigo'));
    window.close();
  }

  console.log('== Economia acumulada do mês só com base comparável ==');
  {
    const { window, md } = freshDom();
    // Mês passado: Arroz a R$ 6/kg no Mercado Bom (base de comparação).
    seedPrice(md, 'Arroz', 'Mercado Bom', 6, 'kg', 40);
    // Este mês: comprou 2 kg a R$ 4/kg no Atacadão → economia estimada 2x(6-4)=4.
    seedPrice(md, 'Arroz', 'Atacadão', 4, 'kg', 0, { qty: 2 });
    // Feijão comprado sem preço em outro mercado: fora da base.
    seedPrice(md, 'Feijão', 'Atacadão', 8, 'kg', 0);
    md.saveData();
    const acc = md.accumulatedSavings(md.month);
    check('acumulada com cobertura N de M', acc.saving === 4 && acc.comparable === 1
      && acc.totalRecords === 2 && acc.coverage === '1 de 2', JSON.stringify(acc));
    window.close();
  }
  {
    const { window, md } = freshDom();
    seedPrice(md, 'Arroz', 'Atacadão', 4, 'kg', 0);
    md.saveData();
    const acc = md.accumulatedSavings(md.month);
    check('sem outro mercado, acumulada é null (sem inventar)', acc.saving === null && acc.comparable === 0);
    md.addListItem({ name: 'Arroz', qty: 1, unit: 'kg', listType: 'mercado' });
    check('tela explica a falta de base', md.cheapestMarketHtml().includes('Sem base para estimar neste mês'));
    window.close();
  }

  console.log('== Lista orientada pelo orçamento ==');
  {
    const { window, md } = freshDom();
    seedPrice(md, 'Arroz', 'Atacadão', 5, 'kg', 1);
    md.db.settings.monthlyBudget = 100;
    md.db.lists.length = 0;
    const arroz = md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado' }).item; // estimativa 10
    const vinho = md.addListItem({ name: 'Vinho', qty: 2, unit: 'un', price: 60, listType: 'mercado' }).item; // 120
    md.addListItem({ name: 'Azeite', qty: 1, unit: 'un', listType: 'mercado' }); // sem preço
    md.setItemPriority(vinho.id, 'opcional');
    md.setItemPriority(arroz.id, 'essencial');
    md.saveData();
    const sum = md.listBudgetSummary('mercado');
    check('estimativa soma só item com preço e diz cobertura', sum.estimated === 130
      && sum.priced === 2 && sum.totalItems === 3 && sum.noPrice.includes('Azeite'), JSON.stringify(sum.noPrice));
    check('limite é o que resta do orçamento mensal existente', sum.budget === 100
      && sum.spent === 0 && sum.remaining === 100);
    check('estouro com a diferença', sum.over === true && sum.overBy === 30);
    check('revisão destaca opcional primeiro', sum.reviewCandidates.length === 1
      && sum.reviewCandidates[0].item.name === 'Vinho');
    check('totais por classificação', sum.byPriority.essencial.estimated === 10
      && sum.byPriority.opcional.estimated === 120 && sum.byPriority.necessario.count === 1);
    md.goPage('lista');
    const html = mainHtml(window);
    check('painel separa gasto efetivo de estimativa', html.includes('Orçamento e estimativa da lista')
      && html.includes('gasto efetivo do mês') && html.includes('passa do que resta do orçamento em R$ 30,00'));
    check('opcional destacado na lista para revisar', html.includes('optional-review')
      && html.includes('opcional — revisar para caber no orçamento'));
    check('sem preço aparece na linha e no painel', html.includes('sem preço conhecido')
      && html.includes('sem preço, fora da conta: Azeite'));
    // Total em tempo real: ajustar quantidade, marcar, remover.
    md.updateListItem(vinho.id, { qty: 1 });
    check('ajustar quantidade recalcula na hora', md.listBudgetSummary('mercado').estimated === 70
      && md.listBudgetSummary('mercado').over === false);
    md.toggleListItem(arroz.id);
    md.goPage('lista');
    check('marcar atualiza marcados e mantém estimativa da lista',
      mainHtml(window).includes('Marcados (1): R$ 0,00')
      && mainHtml(window).includes('Estimativa da lista: R$ 70,00 (2 de 3 com preço)'));
    md.removeListItem(vinho.id);
    check('remover recalcula a estimativa', md.listBudgetSummary('mercado').estimated === 10);
    md.markNotFound(arroz.id);
    check('não tinha sai da estimativa', md.listBudgetSummary('mercado').estimated === 0);
    window.close();
  }
  {
    const { window, md } = freshDom();
    // Alternativa: mesmo produto mais barato em outro mercado + parecido.
    seedPrice(md, 'Arroz branco', 'Mercado Bom', 6, 'kg', 1);
    seedPrice(md, 'Arroz branco', 'Atacadão', 4, 'kg', 5);
    seedPrice(md, 'Arroz integral', 'Atacadão', 3, 'kg', 1);
    md.db.lists.length = 0;
    const it = md.addListItem({ name: 'Arroz branco', qty: 2, unit: 'kg', listType: 'mercado' }).item;
    md.saveData();
    // Último preço é do Mercado Bom (ontem); Atacadão tinha 4/kg há 5 dias.
    const alt = md.cheaperAlternativeForItem(it);
    check('alternativa reconhecida nos preços registrados', !!alt && alt.saving > 0
      && (alt.market === 'Atacadão'), JSON.stringify(alt));
    const html = md.listBudgetHtml('mercado');
    check('alternativa é sugestão, nunca troca sozinho', html.includes('Alternativas mais baratas')
      && html.includes('o app não troca sozinho'));
    check('item não foi trocado', md.db.lists[0].name === 'Arroz branco');
    const semAlt = md.cheaperAlternativeForItem({ name: 'Produto Sem Preço', qty: 1, unit: 'un' });
    check('sem equivalente reconhecido, sem sugestão inventada', semAlt === null);
    window.close();
  }

  console.log('== Classificação guardada, persistida e no backup ==');
  {
    const { window, md } = freshDom();
    const it = md.addListItem({ name: 'Café', qty: 1, unit: 'pacote', listType: 'mercado' }).item;
    check('padrão seguro é necessário', it.priority === 'necessario'
      && md.productByName('Café').priority === 'necessario');
    const r = md.setItemPriority(it.id, 'essencial');
    check('classificar guarda no produto e no item', r.ok
      && md.productByName('Café').priority === 'essencial'
      && md.findListItem(it.id).priority === 'essencial');
    check('classificação inválida é recusada', md.setItemPriority(it.id, 'luxo').ok === false);
    // Volta sozinha na próxima lista.
    md.db.lists.length = 0; md.saveData();
    const again = md.addListItem({ name: 'Café', qty: 1, unit: 'pacote', listType: 'mercado' }).item;
    check('classificação volta na próxima lista', again.priority === 'essencial');
    // Persiste ao fechar e abrir.
    const raw = window.localStorage.getItem('minhaDespensa_v1');
    const re = freshDom({ minhaDespensa_v1: raw });
    check('classificação sobrevive a fechar e abrir',
      re.md.productByName('Café').priority === 'essencial'
      && re.md.db.lists[0].priority === 'essencial');
    re.window.close();
    // Backup: round-trip e mescla sem duplicar.
    const backup = md.buildBackupData();
    check('backup leva a classificação', backup.products.some((p) => p.name === 'Café' && p.priority === 'essencial')
      && backup.lists[0].priority === 'essencial');
    const other = freshDom();
    other.md.db.products.push({ id: 'p-cafe', name: 'Café', unit: 'pacote', updatedAt: '2020-01-01' });
    other.md.saveData();
    const merge = other.md.mergeBackupData(JSON.parse(JSON.stringify(backup)), { mergeNameDuplicates: true });
    check('mescla traz classificação sem duplicar produto', merge.ok
      && other.md.db.products.filter((p) => p.name === 'Café').length === 1
      && other.md.productByName('Café').priority === 'essencial');
    const countBefore = other.md.db.lists.length;
    other.md.mergeBackupData(JSON.parse(JSON.stringify(backup)));
    check('mesclar de novo não duplica item da lista', other.md.db.lists.length === countBefore);
    other.window.close();
    window.close();
  }

  console.log('== Consumo e desperdício por mês, tipo, categoria e produto ==');
  {
    const { window, md } = freshDom();
    md.upsertProduct({ name: 'Tomate', unit: 'kg', listType: 'feira', category: 'Verduras' });
    md.upsertProduct({ name: 'Leite', unit: 'un', listType: 'mercado', category: 'Frios' });
    seedPrice(md, 'Tomate', 'Feira livre', 6, 'kg', 3);
    // Consumo e desperdício deste mês; um descarte do mês passado fora.
    seedMovement(md, 'Tomate', 1, 'kg', 'uso', 1);
    seedMovement(md, 'Tomate', 0.5, 'kg', 'descartado', 1, { wasteReason: 'estragou' });
    seedMovement(md, 'Leite', 2, 'un', 'acabou', 2);
    seedMovement(md, 'Leite', 1, 'un', 'descartado', 2, { wasteReason: 'venceu' }); // sem preço
    seedMovement(md, 'Tomate', 3, 'kg', 'descartado', 45, { wasteReason: 'venceu' });
    // Compras recorrentes: Tomate em 2 meses.
    md.db.purchases.push(
      { id: 'pu1', date: isoPlus(-40), month: isoPlus(-40).slice(0, 7), listType: 'feira', market: 'Feira livre', items: [{ name: 'Tomate', qty: 1, unit: 'kg', price: 6 }], totalPaid: 6 },
      { id: 'pu2', date: isoPlus(-1), month: isoPlus(-1).slice(0, 7), listType: 'feira', market: 'Feira livre', items: [{ name: 'Tomate', qty: 2, unit: 'kg', price: 6 }], totalPaid: 12 },
    );
    // Item parado: estoque antigo sem movimentação.
    md.db.stockLots.push({ id: 'lot-parado', productId: null, productName: 'Farinha', qty: 1, unit: 'kg', place: 'despensa', date: isoPlus(-90), expires: '' });
    md.saveData();
    const sum = md.consumptionSummary(md.month);
    check('consumo do mês conta só baixas de uso/acabou/receita', sum.consumedCount === 2, JSON.stringify(sum.consumedCount));
    check('desperdício do mês com motivo da etapa 2', sum.wasteCount === 2
      && sum.byReason.some((r) => r.reason === 'estragou' && r.count === 1)
      && sum.byReason.some((r) => r.reason === 'venceu' && r.count === 1));
    check('valor do desperdício só com preço conhecido (parcial sinalizado)',
      sum.wasteValue === 3 && sum.wastePriced === 1 && sum.wasteNoPrice === 1, JSON.stringify(sum.wasteValue));
    const feira = sum.byType.find((t) => t.listType === 'feira');
    const mercado = sum.byType.find((t) => t.listType === 'mercado');
    check('resumo por tipo', feira && feira.consumedCount === 1 && feira.wasteValue === 3
      && mercado && mercado.wasteNoPrice === 1);
    check('resumo por categoria', sum.byCategory.some((c) => c.category === 'Verduras' && c.wasteValue === 3));
    const tomate = sum.byProduct.find((p) => p.name === 'Tomate');
    check('resumo por produto com quantidades', tomate && tomate.consumedQty === 1 && tomate.wasteQty === 0.5);
    check('compras recorrentes detectadas', sum.recurring.some((r) => r.name === 'Tomate' && r.months >= 2));
    check('item parado detectado pelas datas', sum.stopped.some((s) => s.name === 'Farinha' && s.daysStopped > 60));
    check('gasto efetivo separado no resumo', sum.spent === 12);
    const html = md.consumptionSummaryHtml();
    check('painel recolhido em Preços separa gasto, consumo e desperdício',
      html.includes('Consumo e desperdício') && html.includes('Gasto efetivo do mês')
      && html.includes('parcial') && html.includes('Parado no estoque'));
    md.goPage('precos');
    check('painel em Relatórios depois do Gasto do mês (Fase 5; conferências subiram para Buscar)',
      mainHtml(window).indexOf('🧾 Últimas conferências') < mainHtml(window).indexOf('📊 Gasto do mês')
      && mainHtml(window).indexOf('📊 Gasto do mês') < mainHtml(window).indexOf('Consumo e desperdício'));
    window.close();
  }
  {
    const { window, md } = freshDom();
    seedMovement(md, 'Leite', 1, 'un', 'descartado', 0, { wasteReason: 'venceu' });
    md.saveData();
    const sum = md.consumptionSummary(md.month);
    check('desperdício sem nenhum preço: valor null, quantidade mostrada',
      sum.wasteValue === null && sum.byProduct[0].wasteQty === 1);
    check('tela diz que falta preço em vez de estimar',
      md.consumptionSummaryHtml().includes('sem preço conhecido para estimar'));
    window.close();
  }

  console.log('== Custo de receita, por porção e cardápio ==');
  {
    const { window, md } = freshDom();
    seedPrice(md, 'Arroz', 'Atacadão', 5, 'kg', 1);
    seedPrice(md, 'Alho', 'Atacadão', 2, 'un', 1);
    const r = md.addRecipe({
      name: 'Arroz soltinho', servings: 2,
      ingredients: [
        { name: 'Arroz', qty: 1, unit: 'kg' },
        { name: 'Alho', qty: 2, unit: 'un' },
        { name: 'Cheiro-verde', qty: 1, unit: 'maço' }, // sem preço
      ],
    }).recipe;
    const cost = md.recipeCost(r);
    check('custo parcial com cobertura', cost.total === 9 && cost.perServing === 4.5
      && cost.priced === 2 && cost.totalIngredients === 3 && cost.partial === true
      && cost.noPrice.includes('Cheiro-verde'), JSON.stringify(cost));
    const cost4 = md.recipeCost(r, 4);
    check('custo recalcula com porções', cost4.total === 18 && cost4.perServing === 4.5);
    check('texto do custo sinaliza parcial e sem preço',
      md.recipeCostText(r).includes('custo parcial') && md.recipeCostText(r).includes('Cheiro-verde'));
    const card = md.recipeCardHtml(r, md.recipeAvailability(r));
    check('cartão mostra custo estimado curto com parcial sinalizado (Fase 6; cobertura completa no detalhe)',
      card.includes('Custo estimado: R$ 9,00') && card.includes('R$ 4,50 por porção')
      && card.includes('· parcial') && !card.includes('2 de 3 ingredientes com preço'));
    md.recipeDetailId = r.id; md.recipeDetailServings = 2;
    const detail = md.renderReceitas();
    check('detalhe mostra custo por porção e por ingrediente',
      detail.includes('R$ 4,50 por porção') && detail.includes('sem preço conhecido'));
    // Cardápio da semana com custo.
    md.recipeDetailId = '';
    md.setMenuDay('seg', r.id);
    md.setMenuDay('ter', r.id);
    const mc = md.menuCost();
    check('custo do cardápio soma os dias planejados', mc.total === 18 && mc.plannedDays === 2
      && mc.pricedIngredients === 4 && mc.totalIngredients === 6 && mc.partial === true);
    check('cardápio mostra custo da semana como estimativa',
      md.menuHtml().includes('Custo estimado do cardápio da semana')
      && md.menuHtml().includes('não gasto efetivo'));
    window.close();
  }
  {
    const { window, md } = freshDom();
    const r = md.addRecipe({
      name: 'Sopa', servings: 4,
      ingredients: [{ name: 'Abóbora', qty: 1, unit: 'kg' }],
    }).recipe;
    const cost = md.recipeCost(r);
    check('receita sem preço nenhum: custo null, sem inventar',
      cost.total === null && cost.perServing === null && cost.priced === 0);
    check('texto explica a falta de preço', md.recipeCostText(r).includes('sem preço conhecido'));
    window.close();
  }

  console.log('== Faltantes sem duplicar, com conversão de unidade ==');
  {
    const { window, md } = freshDom();
    md.addStockLot({ name: 'Arroz', qty: 500, unit: 'g', place: 'despensa' });
    const r = md.addRecipe({
      name: 'Arroz com alho', servings: 2,
      ingredients: [{ name: 'Arroz', qty: 1, unit: 'kg' }, { name: 'Alho', qty: 2, unit: 'un' }],
    }).recipe;
    // Já há Arroz na lista em gramas: falta 500 g soma convertido, sem duplicar.
    md.addListItem({ name: 'Arroz', qty: 200, unit: 'g', listType: 'mercado' });
    const res = md.addMissingToList(r);
    const arrozItems = md.db.lists.filter((it) => it.name === 'Arroz');
    check('faltante soma no item existente convertido (200 g + 500 g)',
      arrozItems.length === 1 && arrozItems[0].qty === 700 && res.updated === 1 && res.added === 1,
      JSON.stringify(arrozItems));
    // Cardápio: mesmo ingrediente em kg e g agrega e desconta estoque uma vez.
    const r2 = md.addRecipe({
      name: 'Arroz de forno', servings: 2,
      ingredients: [{ name: 'Arroz', qty: 500, unit: 'g' }],
    }).recipe;
    md.setMenuDay('seg', r.id);
    md.setMenuDay('ter', r2.id);
    const missing = md.menuMissing();
    const arrozMissing = missing.find((m) => m.name === 'Arroz');
    check('cardápio agrega kg+g e desconta o estoque uma vez (1,5 kg - 0,5 kg)',
      arrozMissing && arrozMissing.qty === 1 && arrozMissing.unit === 'kg', JSON.stringify(missing));
    window.close();
  }

  console.log('== Migração de dados antigos ==');
  {
    const old = {
      schemaVersion: 1,
      settings: { monthlyBudget: 300 },
      categories: [],
      products: [{ id: 'p1', name: 'Arroz', unit: 'kg' }],
      lists: [{ id: 'l1', name: 'Arroz', listType: 'mercado', part: 'mes', qty: 2, unit: 'kg', price: 0, state: 'pendente' }],
      stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [],
    };
    const { window, md } = freshDom({ minhaDespensa_v1: JSON.stringify(old) });
    check('dados antigos ganham classificação padrão sem perder nada',
      md.db.lists.length === 1 && md.db.lists[0].priority === 'necessario'
      && md.productByName('Arroz').priority === 'necessario'
      && md.db.settings.monthlyBudget === 300);
    check('pré-lista antiga também ganha padrão',
      md.db.preList.length > 0 && md.db.preList.every((it) => it.priority === 'necessario'));
    // Backup antigo (sem priority) mescla sem apagar a classificação atual.
    md.setItemPriority('l1', 'opcional');
    const oldBackup = md.buildBackupData();
    oldBackup.products.forEach((p) => delete p.priority);
    oldBackup.lists.forEach((it) => delete it.priority);
    oldBackup.preList.forEach((it) => delete it.priority);
    const merge = md.mergeBackupData(JSON.parse(JSON.stringify(oldBackup)));
    check('backup antigo mescla sem apagar classificação nem duplicar',
      merge.ok && md.productByName('Arroz').priority === 'opcional'
      && md.db.lists.filter((it) => it.name === 'Arroz').length === 1);
    window.close();
  }

  console.log('== Versão e cadeia de testes ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    check('versão final da evolução (2.4.6)', pkg.version === '2.4.6');
    check('npm test inclui esta suíte', pkg.scripts.test.includes('test-evolucao-etapa3.js'));
  }

  console.log('\nEvolução etapa 3: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) {
    console.log('Falhas: ' + failures.join(' | '));
    process.exit(1);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
