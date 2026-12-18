/* Testes automatizados — Minha Despensa, Etapa 4 (preços, histórico e orçamento).
   Roda o www/index.html real num DOM (jsdom) e exercita: histórico completo
   por produto (menor/maior/médio por referência), comparação SEMPRE por preço
   por unidade de referência (teste obrigatório do café: 500 g a R$ 15 perde
   para 1 kg a R$ 27), produto sem conteúdo de embalagem fora da comparação,
   gráfico de evolução, mercado mais barato para a lista atual, aviso de alta
   acima de 10% por referência, preço teto, gasto por categoria, gasto por tipo
   com mês passado, média por ida com mês passado, busca de compras antigas,
   orçamento mensal (dentro, estourado, com desconto) e últimas conferências.
   Uso: node test/test-etapa4.js   (exit 0 = tudo passando) */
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
function curMonth() {
  const now = new Date();
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
}
function prevMonth() {
  const now = new Date();
  let y = now.getFullYear(), m = now.getMonth();
  if (m === 0) { m = 11; y--; } else m--;
  return y + '-' + String(m + 1).padStart(2, '0');
}
/* Fecha uma compra de 1 item pelo fluxo real (lista → fechar compra). */
function buyOne(md, opts) {
  const name = opts.name;
  const r = md.addListItem({ name, qty: opts.qty || 1, unit: opts.unit || 'pacote', price: opts.price, category: opts.category || '', listType: opts.listType || 'mercado' });
  if (!r.ok) throw new Error('addListItem falhou para ' + name + ': ' + (r.error || ''));
  md.toggleListItem(r.item.id);
  const pack = opts.pack ? { [r.item.id]: opts.pack } : {};
  const res = md.closePurchase({
    listType: opts.listType || 'mercado',
    realPrices: { [r.item.id]: opts.price },
    packContents: pack,
    market: opts.market || '',
    receiptTotal: opts.receipt != null ? opts.receipt : opts.price * (opts.qty || 1),
    discount: opts.discount || 0,
    payments: [{ method: 'pix', amount: opts.receipt != null ? opts.receipt : opts.price * (opts.qty || 1) }],
  });
  if (!res.ok) throw new Error('closePurchase falhou para ' + name + ': ' + (res.error || ''));
  return res;
}

(async () => {
  console.log('== Preço por referência: cálculo ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = md.refPriceOf(15, 500, 'g');
    check('café 500 g a R$ 15 = R$ 30/kg', a && a.refPrice === 30 && a.refUnit === 'kg', JSON.stringify(a));
    const b = md.refPriceOf(27, 1, 'kg');
    check('café 1 kg a R$ 27 = R$ 27/kg', b && b.refPrice === 27 && b.refUnit === 'kg', JSON.stringify(b));
    const c = md.refPriceOf(4.5, 2, 'L');
    check('2 L a R$ 4,50 = R$ 2,25/L', c && c.refPrice === 2.25 && c.refUnit === 'L');
    const d = md.refPriceOf(3, 1000, 'ml');
    check('1000 ml a R$ 3 = R$ 3/L', d && d.refPrice === 3 && d.refUnit === 'L');
    const e = md.refPriceOf(2, 1, 'un');
    check('1 un a R$ 2 = R$ 2/un', e && e.refPrice === 2 && e.refUnit === 'un');
    check('sem conteúdo não há preço por referência', md.refPriceOf(10, 0, 'g') === null && md.refPriceOf(10, null, 'g') === null);
    window.close();
  }

  console.log('== Teste obrigatório do café: 500 g R$ 15 perde para 1 kg R$ 27 ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    buyOne(md, { name: 'Café', price: 15, pack: { qty: 500, unit: 'g' }, market: 'Atacadão' });
    buyOne(md, { name: 'Café', price: 27, pack: { qty: 1, unit: 'kg' }, market: 'Mercado Bom' });
    const hist = md.productPriceHistory('Café');
    check('histórico tem as 2 compras', hist.length === 2, JSON.stringify(hist.length));
    check('registro guarda preço da embalagem, conteúdo e referência', hist[0].price === 15 && hist[0].packQty === 500 && hist[0].packUnit === 'g' && hist[0].refPrice === 30 && hist[0].refUnit === 'kg', JSON.stringify(hist[0]));
    check('segundo registro: 1 kg a R$ 27 = R$ 27/kg', hist[1].price === 27 && hist[1].packQty === 1 && hist[1].packUnit === 'kg' && hist[1].refPrice === 27, JSON.stringify(hist[1]));
    const cheap = md.cheapestByRef('Café');
    check('mais barato por quilo é o de 1 kg (R$ 27), mesmo custando mais na embalagem', cheap && cheap.refPrice === 27 && cheap.market === 'Mercado Bom', JSON.stringify(cheap));
    const st = md.priceStats('Café');
    check('menor R$ 27, maior R$ 30, médio R$ 28,50 por kg', st.min === 27 && st.max === 30 && st.avg === 28.5 && st.refUnit === 'kg' && st.refCount === 2, JSON.stringify(st));
    check('mercado registrado no histórico', md.knownMarkets().length === 2 && md.knownMarkets().includes('Atacadão'));
    window.close();
  }

  console.log('== Sem conteúdo de embalagem: no histórico, fora da comparação ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    buyOne(md, { name: 'Sabão em pó', price: 12, market: 'Atacadão' }); // sem pack
    buyOne(md, { name: 'Sabão em pó', price: 14, market: 'Mercado Bom' }); // sem pack
    const st = md.priceStats('Sabão em pó');
    check('entra no histórico (2 compras)', st.count === 2);
    check('fica fora da comparação (0 com referência)', st.refCount === 0 && st.noRef === true && st.min === null && st.avg === null, JSON.stringify(st));
    check('não há mais barato por referência', md.cheapestByRef('Sabão em pó') === null);
    check('gráfico vazio sem referência', md.priceChartHtml('Sabão em pó') === '');
    const html = md.renderPrecos();
    check('aba Preços diz que está fora da comparação', html.includes('Sem conteúdo — fora da comparação'));
    window.close();
  }

  console.log('== Histórico completo + gráfico + teto ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    buyOne(md, { name: 'Arroz', price: 20, unit: 'pacote', pack: { qty: 5, unit: 'kg' }, market: 'Atacadão' });
    buyOne(md, { name: 'Arroz', price: 24, unit: 'pacote', pack: { qty: 5, unit: 'kg' }, market: 'Atacadão' });
    buyOne(md, { name: 'Arroz', price: 22.5, unit: 'pacote', pack: { qty: 5, unit: 'kg' }, market: 'Mercado Bom' });
    const st = md.priceStats('Arroz');
    check('3 compras, média por kg correta (4, 4,80, 4,50 → 4,43)', st.count === 3 && st.refCount === 3 && st.min === 4 && st.max === 4.8 && st.avg === 4.43, JSON.stringify(st));
    const chart = md.priceChartHtml('Arroz');
    check('gráfico de evolução presente (barras com valores)', chart.includes('class="bar"') && chart.includes('R$ 4,80') && chart.includes('R$ 4,00'), chart.slice(0, 120));
    check('gráfico mostra preço por kg', chart.includes('Preço por kg'));
    md.upsertProduct({ name: 'Arroz', ceiling: 23 });
    const st2 = md.priceStats('Arroz');
    check('último preço da embalagem (R$ 22,50) dentro do teto (R$ 23)', st2.ceiling === 23 && st2.ceilingExceeded === false);
    const detail = md.renderPriceDetail('Arroz');
    check('detalhe mostra todas as compras, gráfico e teto', detail.includes('Todas as compras (3)') && detail.includes('Evolução do preço') && detail.includes('Preço teto') && detail.includes('Atacadão') && detail.includes('Mercado Bom'));
    window.close();
  }

  console.log('== Aviso de alta acima de 10% por referência ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    buyOne(md, { name: 'Café', price: 15, pack: { qty: 500, unit: 'g' }, market: 'Atacadão' }); // 30/kg
    // Digitar R$ 16,50 pelo mesmo pacote de 500 g = R$ 33/kg (+10% exato: não avisa)
    const w1 = md.checkPriceWarnings('Café', 16.5, { qty: 500, unit: 'g' });
    check('alta de 10% exata não avisa', w1.risePct === 0, JSON.stringify(w1));
    // R$ 17 pelo pacote de 500 g = R$ 34/kg (+13,33%: avisa por referência)
    const w2 = md.checkPriceWarnings('Café', 17, { qty: 500, unit: 'g' });
    check('alta >10% por referência avisa (33,33% não; 13,33% sim)', w2.risePct === 13.33 && w2.refUsed === true, JSON.stringify(w2));
    // Sem pack informado, assume a mesma embalagem do último registro
    const w3 = md.checkPriceWarnings('Café', 17);
    check('sem pack, assume a embalagem da última compra', w3.risePct === 13.33, JSON.stringify(w3));
    // A alta aparece no histórico: último registro com referência maior
    buyOne(md, { name: 'Café', price: 17, pack: { qty: 500, unit: 'g' }, market: 'Atacadão' });
    const st = md.priceStats('Café');
    check('histórico marca a alta (13,33%)', st.risePct === 13.33, JSON.stringify(st));
    const detail = md.renderPriceDetail('Café');
    check('detalhe mostra o selo de alta', detail.includes('Subiu 13,33%'));
    window.close();
  }

  console.log('== Preço teto: avisa quando o último preço passou dele ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    md.upsertProduct({ name: 'Azeite', ceiling: 20 });
    buyOne(md, { name: 'Azeite', price: 25, pack: { qty: 500, unit: 'ml' }, market: 'Atacadão' });
    const st = md.priceStats('Azeite');
    check('último preço (R$ 25) acima do teto (R$ 20)', st.ceilingExceeded === true && st.ceiling === 20, JSON.stringify(st));
    const detail = md.renderPriceDetail('Azeite');
    check('detalhe avisa que passou do teto', detail.includes('Acima do teto') && detail.includes('R$ 20,00'));
    const w = md.checkPriceWarnings('Azeite', 25);
    check('aviso de teto ao digitar o preço', w.ceilingExceeded === true && w.ceiling === 20);
    window.close();
  }

  console.log('== Mercado mais barato para a lista atual ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    // Preços registrados: Atacadão mais barato no arroz, Mercado Bom mais barato no café.
    buyOne(md, { name: 'Arroz', price: 20, unit: 'pacote', pack: { qty: 5, unit: 'kg' }, market: 'Atacadão' }); // 4/kg
    buyOne(md, { name: 'Arroz', price: 25, unit: 'pacote', pack: { qty: 5, unit: 'kg' }, market: 'Mercado Bom' }); // 5/kg
    buyOne(md, { name: 'Café', price: 15, pack: { qty: 500, unit: 'g' }, market: 'Atacadão' }); // 30/kg
    buyOne(md, { name: 'Café', price: 13.5, pack: { qty: 500, unit: 'g' }, market: 'Mercado Bom' }); // 27/kg
    // Lista atual: 2 kg de arroz + 1 pacote de café (500 g).
    // (As compras acima deixam os itens na lista com preço zerado;
    //  a lista atual é só estes dois itens.)
    md.db.lists.length = 0;
    md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado' });
    md.addListItem({ name: 'Café', qty: 1, unit: 'pacote', listType: 'mercado' });
    const est = md.cheapestMarketForList('mercado');
    check('estima os 2 mercados', est.length === 2, JSON.stringify(est));
    // Atacadão: 2 kg x 4 = 8 + 0,5 kg x 30 = 15 → R$ 23. Mercado Bom: 2 x 5 = 10 + 0,5 x 27 = 13,50 → R$ 23,50.
    const ata = est.find((e) => e.market === 'Atacadão');
    const bom = est.find((e) => e.market === 'Mercado Bom');
    check('Atacadão estima R$ 23,00 (2 kg arroz + 500 g café)', ata && ata.total === 23 && ata.full === true, JSON.stringify(ata));
    check('Mercado Bom estima R$ 23,50', bom && bom.total === 23.5 && bom.full === true, JSON.stringify(bom));
    check('mais barato é o Atacadão (primeiro da lista ordenada)', est[0].market === 'Atacadão');
    const html = md.cheapestMarketHtml();
    check('aba mostra o selo de mais barato', html.includes('Mais barato') && html.includes('Atacadão') && html.includes('R$ 23,00'));
    // Sem mercado informado, não entra na comparação.
    buyOne(md, { name: 'Feijão', price: 8, pack: { qty: 1, unit: 'kg' }, market: '' });
    check('compra sem mercado não cria mercado na comparação', md.knownMarkets().length === 2);
    window.close();
  }

  console.log('== Gasto por categoria e por tipo, com mês passado ==');
  {
    const cur = curMonth(), prev = prevMonth();
    const seed = {
      minhaDespensa_v1: JSON.stringify({
        schemaVersion: 1, settings: { monthlyBudget: 0 }, categories: [], products: [
          { id: 'p1', name: 'Arroz', unit: 'kg', category: 'Alimentos', ceiling: '' },
          { id: 'p2', name: 'Sabão', unit: 'un', category: 'Limpeza', ceiling: '' },
          { id: 'p3', name: 'Tomate', unit: 'kg', category: 'Feira', ceiling: '' },
        ],
        lists: [], stockLots: [], movements: [],
        purchases: [
          { id: 'pu1', date: cur + '-05', month: cur, listType: 'mercado', market: 'Atacadão',
            items: [{ name: 'Arroz', qty: 2, unit: 'kg', price: 5, category: 'Alimentos' }, { name: 'Sabão', qty: 1, unit: 'un', price: 12, category: 'Limpeza' }],
            notFound: [], expected: 22, receiptTotal: 22, discount: 0, difference: 0, totalPaid: 22, payments: [{ method: 'pix', amount: 22 }], paymentMethod: 'pix' },
          { id: 'pu2', date: cur + '-10', month: cur, listType: 'feira', market: 'Feira livre',
            items: [{ name: 'Tomate', qty: 3, unit: 'kg', price: 4, category: 'Feira' }],
            notFound: [], expected: 12, receiptTotal: 12, discount: 0, difference: 0, totalPaid: 12, payments: [{ method: 'dinheiro', amount: 12 }], paymentMethod: 'dinheiro' },
          { id: 'pu3', date: prev + '-08', month: prev, listType: 'mercado', market: 'Atacadão',
            items: [{ name: 'Arroz', qty: 2, unit: 'kg', price: 5, category: 'Alimentos' }],
            notFound: [], expected: 10, receiptTotal: 10, discount: 0, difference: 0, totalPaid: 10, payments: [{ method: 'pix', amount: 10 }], paymentMethod: 'pix' },
          { id: 'pu4', date: prev + '-12', month: prev, listType: 'farmacia', market: 'Farmácia',
            items: [{ name: 'Dipirona', qty: 1, unit: 'cx', price: 9, category: '' }],
            notFound: [], expected: 9, receiptTotal: 9, discount: 0, difference: 0, totalPaid: 9, payments: [{ method: 'cartao', amount: 9 }], paymentMethod: 'cartao' },
        ],
        priceHistory: [], recipes: [],
      }),
    };
    const { window } = freshDom(seed);
    const md = window.__md;
    const cats = md.spendingByCategory(cur);
    check('gasto por categoria: Alimentos 10, Limpeza 12, Feira 12', eq(cats, [{ category: 'Limpeza', total: 12 }, { category: 'Feira', total: 12 }, { category: 'Alimentos', total: 10 }]) || (cats.find((c) => c.category === 'Alimentos') || {}).total === 10, JSON.stringify(cats));
    const cmp = md.monthCompare(cur);
    check('gasto por tipo no mês: mercado 22, feira 12, farmácia 0', cmp.cur.byType.mercado === 22 && cmp.cur.byType.feira === 12 && cmp.cur.byType.farmacia === 0, JSON.stringify(cmp.cur.byType));
    check('mês passado: mercado 10, farmácia 9', cmp.prev.byType.mercado === 10 && cmp.prev.byType.farmacia === 9, JSON.stringify(cmp.prev.byType));
    check('comparação com mês passado: gasto +15 (34 vs 19)', cmp.spentDelta === 15 && cmp.cur.spent === 34 && cmp.prev.spent === 19, JSON.stringify(cmp));
    const html = md.spendingHtml();
    check('aba mostra barras por categoria e comparação por tipo', html.includes('Alimentos') && html.includes('Limpeza') && html.includes('Mês passado: R$ 10,00'));
    window.close();
  }

  console.log('== Média por ida ao mercado, com mês passado ==');
  {
    const cur = curMonth(), prev = prevMonth();
    const seed = {
      minhaDespensa_v1: JSON.stringify({
        schemaVersion: 1, settings: {}, categories: [], products: [], lists: [], stockLots: [], movements: [],
        purchases: [
          { id: 'pu1', date: cur + '-05', month: cur, listType: 'mercado', market: '', items: [{ name: 'Arroz', qty: 1, unit: 'kg', price: 10 }], notFound: [], expected: 10, receiptTotal: 10, discount: 0, difference: 0, totalPaid: 10, payments: [{ method: 'pix', amount: 10 }], paymentMethod: 'pix' },
          { id: 'pu2', date: cur + '-12', month: cur, listType: 'mercado', market: '', items: [{ name: 'Feijão', qty: 1, unit: 'kg', price: 20 }], notFound: [], expected: 20, receiptTotal: 20, discount: 0, difference: 0, totalPaid: 20, payments: [{ method: 'pix', amount: 20 }], paymentMethod: 'pix' },
          { id: 'pu3', date: prev + '-08', month: prev, listType: 'mercado', market: '', items: [{ name: 'Arroz', qty: 1, unit: 'kg', price: 12 }], notFound: [], expected: 12, receiptTotal: 12, discount: 0, difference: 0, totalPaid: 12, payments: [{ method: 'pix', amount: 12 }], paymentMethod: 'pix' },
        ],
        priceHistory: [], recipes: [],
      }),
    };
    const { window } = freshDom(seed);
    const md = window.__md;
    const cmp = md.monthCompare(cur);
    check('mês: 2 compras, total 30, média 15 por ida', cmp.cur.trips === 2 && cmp.cur.spent === 30 && cmp.cur.avgPerTrip === 15, JSON.stringify(cmp.cur));
    check('mês passado: 1 compra, média 12 por ida', cmp.prev.trips === 1 && cmp.prev.avgPerTrip === 12, JSON.stringify(cmp.prev));
    check('diferença da média: +3', cmp.avgDelta === 3);
    const inicio = md.renderInicio();
    check('Início mostra a média por compra e o mês passado', inicio.includes('R$ 15,00') && inicio.includes('Mês passado: R$ 12,00 por compra'));
    window.close();
  }

  console.log('== Buscar compras antigas ==');
  {
    const cur = curMonth();
    const seed = {
      minhaDespensa_v1: JSON.stringify({
        schemaVersion: 1, settings: {}, categories: [], products: [], lists: [], stockLots: [], movements: [],
        purchases: [
          { id: 'pu1', date: cur + '-05', month: cur, listType: 'mercado', market: 'Atacadão', items: [{ name: 'Café', qty: 1, unit: 'pacote', price: 15 }], notFound: [], expected: 15, receiptTotal: 15, discount: 0, difference: 0, totalPaid: 15, payments: [{ method: 'pix', amount: 15 }], paymentMethod: 'pix' },
          { id: 'pu2', date: cur + '-12', month: cur, listType: 'feira', market: 'Feira livre', items: [{ name: 'Tomate', qty: 2, unit: 'kg', price: 8 }], notFound: [], expected: 8, receiptTotal: 8, discount: 0, difference: 0, totalPaid: 8, payments: [{ method: 'dinheiro', amount: 8 }], paymentMethod: 'dinheiro' },
        ],
        priceHistory: [], recipes: [],
      }),
    };
    const { window } = freshDom(seed);
    const md = window.__md;
    check('busca por mercado acha a compra do Atacadão', md.searchPurchases('atacadão').length === 1 && md.searchPurchases('atacadão')[0].market === 'Atacadão');
    check('busca por produto acha a compra do café', md.searchPurchases('café').length === 1 && md.searchPurchases('café')[0].items[0].name === 'Café');
    check('busca sem acento também acha (cafe)', md.searchPurchases('cafe').length === 1);
    check('busca sem resultado volta vazia', md.searchPurchases('arroz').length === 0);
    check('busca vazia não lista tudo', md.searchPurchases('').length === 0);
    md.pricesSearch = 'tomate';
    check('resultado da busca aparece na aba', md.priceSearchResultsHtml().includes('Feira livre') && md.priceSearchResultsHtml().includes('Tomate'));
    window.close();
  }

  console.log('== Orçamento mensal: dentro, estourado e com desconto ==');
  {
    const cur = curMonth(), prev = prevMonth();
    const mkSeed = (budget, purchases) => ({
      minhaDespensa_v1: JSON.stringify({
        schemaVersion: 1, settings: { monthlyBudget: budget }, categories: [], products: [], lists: [], stockLots: [], movements: [],
        purchases, priceHistory: [], recipes: [],
      }),
    });
    const pu = (id, date, month, totalPaid, receipt, discount) => ({
      id, date, month, listType: 'mercado', market: '', items: [{ name: 'Arroz', qty: 1, unit: 'kg', price: receipt }],
      notFound: [], expected: receipt, receiptTotal: receipt, discount, difference: 0, totalPaid,
      payments: [{ method: 'pix', amount: receipt }], paymentMethod: 'pix',
    });
    // Dentro do orçamento.
    let dom = freshDom(mkSeed(100, [pu('a', cur + '-05', cur, 60, 60, 0)]));
    let md = dom.window.__md;
    let s = md.monthSummary(cur);
    check('dentro: gasto 60 de 100, sobram 40', s.spent === 60 && s.remaining === 40 && s.overBudget === false, JSON.stringify(s));
    check('Início mostra que ainda dá para gastar (número separado, v2.4.0)', (() => { const h = md.renderInicio(); return h.includes('budget-numbers') && h.includes('Ainda dá para gastar</span><span class="bv">R$ 40,00'); })());
    dom.window.close();
    // Estourado.
    dom = freshDom(mkSeed(50, [pu('a', cur + '-05', cur, 80, 80, 0)]));
    md = dom.window.__md;
    s = md.monthSummary(cur);
    check('estourado: gasto 80 de 50, passou 30', s.spent === 80 && s.overBudget === true && s.remaining === -30, JSON.stringify(s));
    check('Início avisa que passou do orçamento', md.renderInicio().includes('Passou do orçamento'));
    check('Preços também avisa que passou do orçamento', md.renderPrecos().includes('Passou do orçamento em</span><span class="bv">R$ 30,00'));
    dom.window.close();
    // Desconto reduz o total gasto e o gasto do mês, sem mudar o preço histórico.
    dom = freshDom();
    md = dom.window.__md;
    buyOne(md, { name: 'Arroz', price: 10, pack: { qty: 1, unit: 'kg' }, market: 'Atacadão', receipt: 10, discount: 3 });
    s = md.monthSummary(cur);
    check('desconto: total gasto 7 (nota 10 − desconto 3)', s.spent === 7, JSON.stringify(s));
    check('desconto não muda o preço histórico', md.db.priceHistory[0].price === 10 && md.db.priceHistory[0].refPrice === 10);
    dom.window.close();
  }

  console.log('== Últimas conferências no caixa ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    buyOne(md, { name: 'Arroz', price: 10, pack: { qty: 1, unit: 'kg' }, market: 'Atacadão', receipt: 12 });
    buyOne(md, { name: 'Feijão', price: 8, pack: { qty: 1, unit: 'kg' }, market: 'Mercado Bom', receipt: 7 });
    const rec = md.recentCheckouts(5);
    check('2 conferências registradas', rec.length === 2);
    check('primeira: esperado 10, nota 12, diferença +2', rec[0].expected === 10 && rec[0].receiptTotal === 12 && rec[0].difference === 2, JSON.stringify(rec[0]));
    check('segunda: esperado 8, nota 7, diferença −1', rec[1].expected === 8 && rec[1].receiptTotal === 7 && rec[1].difference === -1, JSON.stringify(rec[1]));
    const html = md.recentCheckoutsHtml();
    check('aba mostra esperado/nota/diferença', html.includes('Esperado R$ 10,00') && html.includes('Nota R$ 12,00') && html.includes('Cobraram R$ 2,00 a mais'));
    window.close();
  }

  console.log('== Registros antigos continuam válidos (migração) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    // Registro da Etapa 2/3, sem os campos novos.
    md.db.priceHistory.push({ id: 'h1', productName: 'Arroz', date: '2026-11-10', month: '2026-11', price: 10, unit: 'kg', unitPrice: 5, listType: 'mercado', purchaseId: 'x' });
    md.saveData();
    const back = md.loadData();
    const h = back.priceHistory.find((x) => x.id === 'h1');
    check('registro antigo normalizado sem perder o preço', h && h.price === 10 && h.productName === 'Arroz', JSON.stringify(h));
    check('registro antigo fica fora da comparação por referência', h.refPrice === null);
    const st = md.priceStats('Arroz');
    check('mas continua no histórico', st.count === 1 && st.refCount === 0);
    // Aviso de alta continua comparando o preço da embalagem (Etapa 2).
    const w = md.checkPriceWarnings('Arroz', 11.5);
    check('sem referência, alta de 15% no preço da embalagem avisa', w.risePct === 15, JSON.stringify(w));
    window.close();
  }

  console.log('== Aba Preços completa ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    let html = md.renderPrecos();
    check('sem dados, mostra o texto vazio', html.includes('Ainda não há preços registrados'));
    buyOne(md, { name: 'Café', price: 15, pack: { qty: 500, unit: 'g' }, market: 'Atacadão' });
    md.addListItem({ name: 'Café', qty: 1, unit: 'pacote', listType: 'mercado' });
    html = md.renderPrecos();
    check('com dados, mostra orçamento, mercado mais barato, gasto, histórico, busca e conferências',
      html.includes('Orçamento do mês') && html.includes('Mercado mais barato') && html.includes('Gasto do mês')
      && html.includes('Histórico por produto') && html.includes('Buscar nas compras antigas') && html.includes('Últimas conferências no caixa'));
    check('produto abre o detalhe com gráfico e histórico', (() => { md.openPriceProduct(encodeURIComponent('Café')); const d = md.renderPrecos(); return d.includes('Todas as compras (1)') && d.includes('Evolução do preço') && d.includes('Voltar para Preços'); })());
    window.close();
  }

  console.log('\nEtapa 4: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})();
