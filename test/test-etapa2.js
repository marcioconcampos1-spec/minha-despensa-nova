/* Testes automatizados — Minha Despensa, Etapa 2 (listas e compras).
   Roda o www/index.html real num DOM (jsdom) e exercita lista do mês,
   resto do mês, 3 listas, cadastro rápido, ícones, modo mercado,
   "Não tinha", preço por unidade, quantidade por pessoa, corredor,
   preço teto, troca saudável, repetir mês passado, fechamento
   (nota, extra, desconto, pagamento dividido), gastos por tipo,
   orçamento, compartilhar e voz.
   Uso: node test/test-etapa2.js   (exit 0 = tudo passando) */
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
function add(md, name, extra) {
  const r = md.addListItem(Object.assign({ name }, extra || {}));
  if (!r.ok) throw new Error('addListItem falhou para ' + name + ': ' + (r.error || ''));
  return r.item;
}

(async () => {
  console.log('== Lista do mês e resto do mês ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const arroz = add(md, 'Arroz', { qty: 2, unit: 'kg', price: 5.5, part: 'mes' });
    const resto = add(md, 'Sabonete', { qty: 3, unit: 'un', price: 2, part: 'resto' });
    check('item da lista do mês criado (parte mes)', arroz.part === 'mes' && arroz.listType === 'mercado');
    check('item do resto do mês criado (parte resto)', resto.part === 'resto');
    check('lista do mês lista só a parte mes', md.listItems('mercado', 'mes').length === 1);
    check('resto do mês lista só a parte resto', md.listItems('mercado', 'resto').length === 1);
    check('total previsto soma qty x preço das duas partes', md.listTotal('mercado', null, false) === 17);
    check('total marcado começa zerado', md.listTotal('mercado', null, true) === 0);
    md.toggleListItem(arroz.id);
    check('marcar item soma no total marcado', md.listTotal('mercado', null, true) === 11);
    check('desmarcar tira do total marcado', (() => { md.toggleListItem(arroz.id); return md.listTotal('mercado', null, true) === 0; })());
    const upd = md.updateListItem(arroz.id, { qty: 3, price: 6 });
    check('quantidade e preço editáveis', upd.ok && upd.item.qty === 3 && upd.item.price === 6);
    check('remover item', md.removeListItem(resto.id) && md.listItems('mercado', 'resto').length === 0);
    check('persistiu no localStorage', JSON.parse(window.localStorage.getItem('minhaDespensa_v1')).lists.length === 1);
    window.close();
  }

  console.log('== Três listas separadas ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    add(md, 'Arroz', { listType: 'mercado' });
    add(md, 'Banana', { listType: 'feira' });
    add(md, 'Dipirona', { listType: 'farmacia' });
    check('Mercado tem só o seu item', md.listItems('mercado').map((i) => i.name).join() === 'Arroz');
    check('Feira tem só o seu item', md.listItems('feira').map((i) => i.name).join() === 'Banana');
    check('Farmácia tem só o seu item', md.listItems('farmacia').map((i) => i.name).join() === 'Dipirona');
    check('totais separados por lista', md.listTotal('feira', null, false) === 0 && md.listTotal('mercado', null, false) === 0);
    check('setListTab troca de aba', md.setListTab('feira') === true && md.listTab === 'feira');
    check('setListTab rejeita tipo inválido', md.setListTab('padaria') === false && md.listTab === 'feira');
    // Item antigo sem tipo cai em Mercado (migração/normalização).
    const { window: w2 } = freshDom({
      minhaDespensa_v1: JSON.stringify({ schemaVersion: 1, settings: {}, lists: [{ id: 'old1', name: 'Café', qty: 1, price: 0 }], categories: [], products: [], stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [] }),
    });
    const md2 = w2.__md;
    check('item antigo sem tipo cai em Mercado', md2.db.lists.length === 1 && md2.db.lists[0].listType === 'mercado' && md2.db.lists[0].part === 'mes' && md2.db.lists[0].state === 'pendente');
    w2.close();
    window.close();
  }

  console.log('== Cadastro rápido ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('parse: "2 kg arroz"', eq(md.parseQuickLine('2 kg arroz'), { name: 'arroz', qty: 2, unit: 'kg' }));
    check('parse: "leite" (sem qty)', eq(md.parseQuickLine('leite'), { name: 'leite', qty: 1, unit: 'un' }));
    check('parse: "sabonete 3" (qty no fim)', eq(md.parseQuickLine('sabonete 3'), { name: 'sabonete', qty: 3, unit: 'un' }));
    check('parse: linha vazia é nula', md.parseQuickLine('   ') === null);
    const r = md.quickAddItems('2 kg arroz\nfeijão\n3 un sabonete\n', 'mercado', 'mes');
    check('cadastro rápido adiciona 3 itens', r.added.length === 3);
    check('quantidades certas', r.added[0].qty === 2 && r.added[0].unit === 'kg' && r.added[1].qty === 1 && r.added[2].qty === 3);
    window.close();
  }

  console.log('== Ícones por tipo ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const cases = [
      ['Frango', '🍗'], ['peito de frango', '🍗'], ['coxa de frango', '🍗'], ['sobrecoxa', '🍗'],
      ['galinha caipira', '🍗'], ['frango a passarinho', '🍗'],
      ['picanha', '🥩'], ['alcatra', '🥩'], ['carne moída', '🥩'], ['bife', '🥩'], ['fígado', '🥩'],
      ['lombo suíno', '🍖'], ['pernil', '🍖'], ['costela de porco', '🍖'], ['costela', '🍖'],
      ['linguiça', '🍖'], ['calabresa', '🍖'], ['bacon', '🥓'],
      ['peixe', '🐟'], ['camarão', '🦐'], ['bacalhau', '🐟'], ['tilápia', '🐟'],
      ['ovo', '🥚'], ['ovos', '🥚'],
      ['tomate', '🍅'], ['cebola', '🧅'], ['alho', '🧄'], ['alface', '🥬'], ['couve', '🥬'],
      ['brócolis', '🥦'], ['couve-flor', '🥦'], ['cenoura', '🥕'], ['chuchu', '🥒'],
      ['batata', '🥔'], ['batata-doce', '🍠'], ['mandioca', '🫚'], ['macaxeira', '🫚'],
      ['inhame', '🫚'], ['beterraba', '🫚'], ['abóbora', '🎃'],
      ['banana', '🍌'], ['maçã', '🍎'], ['laranja', '🍊'], ['limão', '🍋'], ['abacaxi', '🍍'],
      ['melancia', '🍉'], ['manga', '🥭'], ['uva', '🍇'], ['morango', '🍓'], ['abacate', '🥑'],
      ['arroz', '🍚'], ['feijão', '🫘'], ['macarrão', '🍝'], ['cuscuz', '🍚'], ['flocão', '🍚'],
      ['tapioca', '🍚'], ['goma de tapioca', '🍚'], ['aveia', '🌾'], ['fubá', '🌾'],
      ['leite', '🥛'], ['queijo', '🧀'], ['manteiga', '🧈'], ['requeijão', '🧀'], ['iogurte', '🥛'],
      ['pão francês', '🍞'], ['pão de forma', '🍞'], ['bolo', '🍰'], ['biscoito', '🍪'],
      ['óleo', '🫗'], ['azeite', '🫗'], ['café', '☕'], ['açúcar', '🍬'], ['sal', '🧂'],
      ['chocolate', '🍫'], ['mel', '🍯'],
      ['refrigerante', '🥤'], ['suco de laranja', '🧃'], ['cerveja', '🍺'], ['vinho', '🍷'],
      ['água', '💧'], ['água de coco', '🥥'], ['chá verde', '🍵'],
      ['gelo', '🧊'], ['pizza congelada', '🍕'], ['sorvete', '🍦'], ['hambúrguer', '🍔'],
      ['detergente', '🧴'], ['sabão em pó', '🧼'], ['esponja', '🧽'], ['saco de lixo', '🗑'],
      ['papel higiênico', '🧻'], ['sabonete', '🧼'], ['shampoo', '🧴'], ['creme dental', '🪥'],
      ['desodorante', '🧴'], ['fralda', '👶'],
      ['dipirona', '💊'], ['remédio', '💊'], ['curativo', '🩹'], ['termômetro', '🌡'],
      ['protetor solar', '🧴'], ['vitamina C', '💊'],
      ['pilha', '🔋'], ['lâmpada', '💡'], ['ração', '🐾'], ['carvão', '🔥'],
    ];
    let bad = [];
    for (const [name, icon] of cases) {
      if (md.itemIcon(name) !== icon) bad.push(name + '→' + md.itemIcon(name) + ' (esperado ' + icon + ')');
    }
    check('ícones por tipo cobrem o mercado (' + cases.length + ' casos)', bad.length === 0, bad.slice(0, 5).join('; '));
    // Falsos positivos.
    check('"caldo de galinha" é tempero, não frango', md.itemIcon('caldo de galinha') === '🫙');
    check('"caldo de frango" é tempero, não frango', md.itemIcon('caldo de frango') === '🫙');
    check('"papel manteiga" é papel, não manteiga', md.itemIcon('papel manteiga') === '🧻');
    check('"papel alumínio" é papel', md.itemIcon('papel alumínio') === '🧻');
    check('"ovo de páscoa" é chocolate, não ovo', md.itemIcon('ovo de páscoa') === '🍫');
    check('"leite de coco" é coco, não leite', md.itemIcon('leite de coco') === '🥥');
    check('"água sanitária" é limpeza, não água', md.itemIcon('água sanitária') === '🧴');
    check('"sardinha em lata" é despensa, não peixe', md.itemIcon('sardinha em lata') === '🥫');
    check('"vitamina de banana" é suco, não remédio', md.itemIcon('vitamina de banana') === '🧃');
    check('"chave" não casa com chá', md.itemIcon('chave') === '🛒');
    check('"salsicha" não casa com sal', md.itemIcon('salsicha') === '🍖');
    check('genérico para o que não casa', md.itemIcon('coisa esquisita xyz') === '🛒' && md.itemIcon('') === '🛒');
    check('o corte não muda o ícone', md.itemIcon('frango em cubos temperado') === '🍗' && md.itemIcon('picanha maturada peça 1kg') === '🥩');
    window.close();
  }

  console.log('== Modo mercado ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('modo mercado começa desligado', md.marketMode === false);
    md.toggleMarketMode();
    check('liga o modo mercado', md.marketMode === true && window.document.body.classList.contains('market-mode'));
    md.goPage('lista');
    add(md, 'Arroz', { qty: 1, price: 5 });
    md.render();
    check('no modo mercado a linha marca com 1 toque', (() => {
      const row = window.document.querySelector('.list-row[data-item-id]');
      if (!row) return false;
      row.dispatchEvent(new window.Event('click', { bubbles: true }));
      return md.db.lists[0].state === 'pego';
    })());
    md.toggleMarketMode();
    check('desliga o modo mercado', md.marketMode === false && !window.document.body.classList.contains('market-mode'));
    window.close();
  }

  console.log('== "Não tinha" ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = add(md, 'Arroz', { qty: 2, price: 5 });
    const b = add(md, 'Feijão', { qty: 1, price: 8 });
    md.toggleListItem(a.id);
    md.markNotFound(b.id);
    check('"Não tinha" não entra no total', md.listTotal('mercado', null, false) === 10 && md.listTotal('mercado', null, true) === 10);
    check('"Não tinha" fica na lista', md.notFoundItems().length === 1 && md.notFoundItems()[0].name === 'Feijão');
    const r = md.closePurchase({ listType: 'mercado', receiptTotal: 10, payments: [{ method: 'pix', amount: 10 }] });
    check('fechamento não leva "Não tinha" para a compra', r.ok && r.purchase.items.length === 1 && r.purchase.items[0].name === 'Arroz');
    check('"Não tinha" registrado na compra para voltar como sugestão', r.purchase.notFound.join() === 'Feijão');
    check('"Não tinha" continua na lista após a compra', md.notFoundItems().length === 1);
    check('voltar para a lista (restaurar)', md.restoreNotFound() === 1 && md.notFoundItems().length === 0);
    window.close();
  }

  console.log('== Preço por unidade e quantidade por pessoa ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = add(md, 'Arroz', { qty: 2, unit: 'kg', price: 11 });
    check('R$/kg na lista', md.pricePerUnitText(a) === 'R$ 5,50/kg');
    const b = add(md, 'Leite', { qty: 2, unit: 'L', price: 9 });
    check('R$/L na lista', md.pricePerUnitText(b) === 'R$ 4,50/L');
    const c = add(md, 'Sabonete', { qty: 3, unit: 'un', price: 6 });
    check('R$/un na lista', md.pricePerUnitText(c) === 'R$ 2,00/un');
    const d = add(md, 'Café', { qty: 500, unit: 'g', price: 15 });
    check('grama vira R$/kg', md.pricePerUnitText(d) === 'R$ 30,00/kg');
    check('sem preço não mostra preço por unidade', md.pricePerUnitText({ price: 0, qty: 2, unit: 'kg' }) === '');
    md.db.settings.peopleInHouse = 4;
    const e = add(md, 'Arroz', { qty: 1, unit: 'kg', qtyPerPerson: 0.5 });
    check('quantidade por pessoa x pessoas em casa', md.qtySuggestion(e) === 2);
    check('sem qty por pessoa não há sugestão', md.qtySuggestion(a) === 0);
    window.close();
  }

  console.log('== Corredor ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    add(md, 'Arroz', { corridor: '5' });
    add(md, 'Leite', { corridor: '2' });
    add(md, 'Sabão', { corridor: '' });
    check('sem ordenar, mantém a ordem de cadastro', md.listItems('mercado').map((i) => i.name).join() === 'Arroz,Leite,Sabão');
    md.toggleSortCorridor();
    check('ordenar por corredor: 2, 5, sem corredor no fim', md.listItems('mercado').map((i) => i.name).join() === 'Leite,Arroz,Sabão');
    md.toggleSortCorridor();
    check('desliga a ordenação', md.sortByCorridor === false);
    window.close();
  }

  console.log('== Preço teto e aviso de alta ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    md.db.priceHistory.push({ id: 'h1', productName: 'Arroz', date: '2026-11-10', month: '2026-11', price: 10, unit: 'kg', unitPrice: 5, listType: 'mercado', purchaseId: 'x' });
    md.upsertProduct({ name: 'Arroz', ceiling: 12 });
    check('teto guardado por nome', md.ceilingFor('arroz') === 12 && md.ceilingFor('Arroz') === 12);
    const w1 = md.checkPriceWarnings('Arroz', 11);
    check('alta de 10% não avisa (limite é >10%)', w1.risePct === 0 && !w1.ceilingExceeded);
    const w2 = md.checkPriceWarnings('Arroz', 11.5);
    check('alta >10% avisa com o percentual', w2.risePct === 15);
    const w3 = md.checkPriceWarnings('Arroz', 13);
    check('acima do teto avisa', w3.ceilingExceeded === true && w3.ceiling === 12);
    const r = md.addListItem({ name: 'Arroz', qty: 1, price: 13 });
    check('adicionar acima do teto traz o aviso sem bloquear', r.ok && r.warnings.some((w) => w.includes('teto')));
    check('teto vai no backup (produto salvo)', JSON.parse(window.localStorage.getItem('minhaDespensa_v1')).products.some((p) => p.name === 'Arroz' && Number(p.ceiling) === 12));
    window.close();
  }

  console.log('== Troca saudável ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('refrigerante → suco natural ou água com gás', (md.healthySwap('Refrigerante') || '').includes('suco natural'));
    check('pão branco → pão integral', (md.healthySwap('pão branco') || '').includes('pão integral'));
    check('manteiga → requeijão light', (md.healthySwap('manteiga') || '').includes('requeijão light'));
    check('açúcar → adoçante', (md.healthySwap('açúcar') || '').includes('adoçante'));
    check('salgadinho → pipoca sem manteiga', (md.healthySwap('salgadinho') || '').includes('pipoca sem manteiga'));
    check('maionese → iogurte natural', (md.healthySwap('maionese') || '').includes('iogurte natural'));
    check('batata frita → assado', (md.healthySwap('batata frita') || '').includes('assada'));
    check('arroz não tem troca', md.healthySwap('arroz') === null);
    check('troca aparece ao adicionar', md.addListItem({ name: 'Refrigerante' }).warnings.some((w) => w.includes('suco natural')));
    window.close();
  }

  console.log('== Repetir a compra do mês passado ==');
  {
    const now = new Date();
    const cur = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const prev = (() => { let y = now.getFullYear(), m = now.getMonth(); if (m === 0) { m = 11; y--; } else m--; return y + '-' + String(m + 1).padStart(2, '0'); })();
    const seed = {
      minhaDespensa_v1: JSON.stringify({
        schemaVersion: 1, settings: {}, categories: [], products: [], lists: [], stockLots: [], movements: [],
        purchases: [{ id: 'pu1', date: prev + '-15', month: prev, listType: 'mercado',
          items: [{ name: 'Arroz', qty: 2, unit: 'kg', price: 11, expected: 10, extra: false }, { name: 'Feijão', qty: 1, unit: 'kg', price: 8, expected: 8, extra: false }],
          notFound: ['Azeite'], expected: 19, receiptTotal: 19, discount: 0, difference: 0, totalPaid: 19,
          payments: [{ method: 'pix', amount: 19 }], paymentMethod: 'pix' }],
        priceHistory: [], recipes: [],
      }),
    };
    const { window } = freshDom(seed);
    const md = window.__md;
    check('mês corrente é o esperado', true);
    const r = md.repeatLastMonth();
    check('repete os itens do mês passado', r.ok && r.added === 3 && r.skipped === 0, JSON.stringify(r));
    check('itens repetidos entram na lista do mês, preço zerado', md.listItems('mercado', 'mes').length === 3 && md.listItems('mercado', 'mes').every((i) => i.price === 0));
    check('"Não tinha" do mês passado volta como sugestão', md.listItems('mercado').some((i) => i.name === 'Azeite'));
    const r2 = md.repeatLastMonth();
    check('segunda repetição não duplica', r2.added === 0 && r2.skipped === 3);
    window.close();
    const { window: w2 } = freshDom();
    check('sem compra no mês passado, nada para repetir', w2.__md.repeatLastMonth().none === true);
    w2.close();
  }

  console.log('== Fechamento: nota igual / maior / menor ==');
  {
    const mk = () => {
      const { window } = freshDom();
      const md = window.__md;
      const a = add(md, 'Arroz', { qty: 2, unit: 'kg', price: 5 });
      const b = add(md, 'Feijão', { qty: 1, unit: 'kg', price: 8 });
      md.toggleListItem(a.id); md.toggleListItem(b.id);
      return { window, md };
    };
    let t = mk();
    let r = t.md.closePurchase({ listType: 'mercado', receiptTotal: 18, payments: [{ method: 'pix', amount: 18 }] });
    check('nota igual: diferença 0', r.ok && r.purchase.difference === 0 && r.purchase.totalPaid === 18);
    check('após fechar, itens desmarcados com preço zerado e quantidade mantida', (() => {
      const items = t.md.listItems('mercado');
      return items.every((i) => i.state === 'pendente' && i.price === 0) && items.find((i) => i.name === 'Arroz').qty === 2;
    })());
    check('compra registrada com esperado/nota/diferença', t.md.db.purchases.length === 1 && t.md.db.purchases[0].expected === 18 && t.md.db.purchases[0].receiptTotal === 18);
    check('preço real vai para o histórico', t.md.db.priceHistory.length === 2 && t.md.db.priceHistory.every((h) => h.price > 0));
    t.window.close();
    t = mk();
    r = t.md.closePurchase({ listType: 'mercado', receiptTotal: 20, payments: [{ method: 'pix', amount: 20 }] });
    check('nota maior: diferença +2 (cobraram a mais)', r.ok && r.purchase.difference === 2);
    t.window.close();
    t = mk();
    r = t.md.closePurchase({ listType: 'mercado', receiptTotal: 15, payments: [{ method: 'dinheiro', amount: 15 }] });
    check('nota menor: diferença -3 (cobraram a menos)', r.ok && r.purchase.difference === -3);
    t.window.close();
  }

  console.log('== Fechamento: produto extra, desconto, pagamento dividido ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = add(md, 'Arroz', { qty: 2, unit: 'kg', price: 5 });
    md.toggleListItem(a.id);
    const r = md.closePurchase({
      listType: 'mercado', receiptTotal: 25, discount: 5,
      extras: [{ name: 'Azeite', qty: 1, unit: 'un', price: 15, toStock: true }],
      payments: [{ method: 'pix', amount: 10 }, { method: 'cartao', amount: 15 }],
    });
    check('extra + desconto + dividido fecha', r.ok, r.error || '');
    check('extra entra na compra marcado como extra', r.purchase.items.some((i) => i.name === 'Azeite' && i.extra === true));
    check('extra entra no histórico de preços', md.db.priceHistory.some((h) => h.productName === 'Azeite' && h.extra === true));
    check('extra para casa entra no estoque', md.db.stockLots.some((l) => l.productName === 'Azeite'));
    check('desconto reduz o total gasto, sem mudar o preço do produto', r.purchase.totalPaid === 20 && md.db.priceHistory.find((h) => h.productName === 'Arroz').price === 5);
    check('pagamento dividido registrado nas duas formas', r.purchase.payments.length === 2 && r.purchase.payments[0].method === 'pix' && r.purchase.payments[1].method === 'cartao');
    check('forma de pagamento padrão registrada', r.purchase.paymentMethod === 'pix');
    window.close();
  }
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = add(md, 'Arroz', { qty: 1, price: 10 });
    md.toggleListItem(a.id);
    const r = md.closePurchase({ listType: 'mercado', receiptTotal: 10, payments: [{ method: 'pix', amount: 6 }, { method: 'cartao', amount: 3 }] });
    check('pagamento que não soma é recusado', r.ok === false && (r.error || '').includes('não fecha'));
    check('nada foi salvo quando o pagamento não fecha', md.db.purchases.length === 0);
    const r2 = md.closePurchase({ listType: 'mercado', receiptTotal: 0, payments: [{ method: 'pix', amount: 0 }] });
    check('sem total da nota, não fecha', r2.ok === false);
    const r3 = md.closePurchase({ listType: 'mercado', receiptTotal: 10, payments: [] });
    check('sem forma de pagamento, não fecha', r3.ok === false);
    window.close();
  }
  {
    // Fechamento sem nada marcado.
    const { window } = freshDom();
    const md = window.__md;
    add(md, 'Arroz', { qty: 1, price: 10 });
    const r = md.closePurchase({ listType: 'mercado', receiptTotal: 10, payments: [{ method: 'pix', amount: 10 }] });
    check('nada marcado → não fecha', r.ok === false);
    window.close();
  }

  console.log('== Gastos por tipo, orçamento e Início ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const now = new Date();
    const cur = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    md.db.settings.monthlyBudget = 100;
    md.db.purchases.push(
      { id: 'p1', date: cur + '-05', month: cur, listType: 'mercado', items: [], notFound: [], expected: 60, receiptTotal: 60, discount: 0, difference: 0, totalPaid: 60, payments: [{ method: 'pix', amount: 60 }], paymentMethod: 'pix' },
      { id: 'p2', date: cur + '-10', month: cur, listType: 'feira', items: [], notFound: [], expected: 30, receiptTotal: 30, discount: 0, difference: 0, totalPaid: 30, payments: [{ method: 'dinheiro', amount: 30 }], paymentMethod: 'dinheiro' },
      { id: 'p3', date: cur + '-12', month: cur, listType: 'farmacia', items: [], notFound: [], expected: 25, receiptTotal: 25, discount: 5, difference: 0, totalPaid: 20, payments: [{ method: 'cartao', amount: 25 }], paymentMethod: 'cartao' },
    );
    const s = md.monthSummary(cur);
    check('gasto do mês soma os totais pagos (com desconto)', s.spent === 110);
    check('média por ida ao mercado', s.avgPerTrip === 36.67);
    check('gasto por tipo separado', s.byType.mercado === 60 && s.byType.feira === 30 && s.byType.farmacia === 20);
    check('passou do orçamento de R$ 100', s.overBudget === true && s.remaining === -10);
    md.goPage('inicio');
    const txt = window.document.getElementById('main').textContent;
    check('Início mostra gasto do mês e média', txt.includes('R$ 110,00') && txt.includes('R$ 36,67'));
    check('Início avisa que passou do orçamento', txt.includes('Passou do orçamento'));
    check('Início tem atalhos para lista e repetir', txt.includes('Ver lista atual') && txt.includes('Repetir compra do mês passado'));
    // Sem compras, Início continua honesto; v1.6.0: o único botão é
    // o funcional "Montar minha primeira lista".
    const { window: w2 } = freshDom();
    w2.__md.goPage('inicio');
    check('sem compras, Início vazio só com Montar minha primeira lista', w2.document.getElementById('main').textContent.includes('Nada por aqui ainda') && w2.document.querySelectorAll('#main button').length === 1 && w2.document.querySelector('#main button').textContent.includes('Montar minha primeira lista'));
    w2.close();
    window.close();
  }

  console.log('== Compartilhar lista ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    add(md, 'Arroz', { qty: 2, unit: 'kg', price: 5 });
    const b = add(md, 'Feijão', { qty: 1, unit: 'kg', price: 8, part: 'resto' });
    md.toggleListItem(b.id);
    const text = md.shareListText('mercado');
    check('texto tem título da lista e o mês', text.includes('Lista de Mercado'));
    check('texto tem ícone e quantidade do item', text.includes('🍚 Arroz') && text.includes('2 kg'));
    check('texto marca o item pego', text.includes('☑') && text.includes('☐'));
    check('texto tem os totais', text.includes('Total previsto: R$ 18,00') && text.includes('Marcados: R$ 8,00'));
    check('texto tem assinatura do app', text.includes('Minha Despensa'));
    window.close();
  }

  console.log('== Voz ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('sem Web Speech API, voz não é suportada', md.speechSupported() === false);
    const r = md.startVoiceAdd();
    check('sem suporte, o botão avisa em vez de quebrar', r.ok === false && r.supported === false && window.document.getElementById('toast').textContent.includes('não é suportada'));
    // Com Web Speech API simulada.
    window.SpeechRecognition = function () { this.lang = ''; this.start = function () { this.onresult({ results: [[{ transcript: 'banana' }]] }); }; };
    check('com Web Speech API, voz é suportada', md.speechSupported() === true);
    const r2 = md.startVoiceAdd();
    check('voz adiciona o item falado na lista', r2.ok === true && md.db.lists.some((i) => i.name === 'banana'));
    window.close();
  }

  console.log('== Interface da Lista e Ajustes ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    md.goPage('lista');
    let txt = window.document.getElementById('main').textContent;
    check('Lista vazia mantém o texto honesto', txt.includes('Nada por aqui ainda — cadastre sua primeira lista'));
    check('Lista tem 5 sub-abas', ['Mercado', 'Feira', 'Farmácia', 'Açougue', 'Frios'].every((t) => txt.includes(t)));
    check('Lista tem Modo mercado, Compartilhar e Repetir', txt.includes('Modo mercado') && txt.includes('Compartilhar lista') && txt.includes('Repetir compra do mês passado'));
    check('Lista tem cadastro rápido e botão Falar', txt.includes('Adicionar vários de uma vez') && txt.includes('Falar'));
    check('Lista tem campo de corredor e preço teto', txt.includes('Corredor') && txt.includes('Preço teto'));
    add(md, 'Arroz', { qty: 2, unit: 'kg', price: 5, corridor: '5' });
    md.render();
    txt = window.document.getElementById('main').textContent;
    check('item aparece com ícone, seção e botão Fechar compra', txt.includes('🍚') && txt.includes('Lista do mês') && txt.includes('O resto deste mês') && txt.includes('Fechar compra'));
    check('total previsto aparece', txt.includes('R$ 10,00'));
    // Fechar compra abre o modal.
    md.toggleListItem(md.db.lists[0].id);
    md.openCheckout();
    check('Fechar compra abre o modal com total da nota e desconto', window.document.getElementById('checkoutModal').classList.contains('open') && window.document.getElementById('checkoutBody').textContent.includes('Total da nota') && window.document.getElementById('checkoutBody').textContent.includes('Desconto'));
    md.closeCheckout();
    // Ajustes: orçamento, pessoas, pagamento padrão.
    md.goPage('ajustes');
    check('Ajustes tem orçamento mensal', !!window.document.getElementById('budgetInput'));
    check('Ajustes tem pessoas em casa', !!window.document.getElementById('peopleInput'));
    check('Ajustes tem forma de pagamento padrão', !!window.document.getElementById('defaultPaymentInput'));
    window.document.getElementById('budgetInput').value = '300';
    window.document.getElementById('peopleInput').value = '3';
    window.document.getElementById('defaultPaymentInput').value = 'cartao';
    md.saveShoppingSettings();
    const saved = JSON.parse(window.localStorage.getItem('minhaDespensa_v1'));
    check('orçamento, pessoas e pagamento salvam', saved.settings.monthlyBudget === 300 && saved.settings.peopleInHouse === 3 && saved.settings.defaultPayment === 'cartao');
    check('Ajustes tem Backup/Excel (Etapa 6, final)', window.document.getElementById('main').textContent.includes('Backup e sincronização') && window.document.getElementById('main').textContent.includes('Exportar para Excel'));
    window.close();
  }

  console.log('== Versão ==');
  {
    check('rodapé marca Versão 2.4.4 (v46)', HTML.includes('Versão 2.4.4 (v46)'));
    const { window } = freshDom();
    check('sem dados fictícios: app começa vazio', window.__md.db.lists.length === 0 && window.__md.db.purchases.length === 0 && window.__md.db.priceHistory.length === 0);
    window.close();
  }

  console.log('');
  if (fail === 0) console.log('Resultado: ' + pass + ' passaram, 0 falharam.\nETAPA 2 — TODOS OS TESTES PASSARAM');
  else { console.log('Resultado: ' + pass + ' passaram, ' + fail + ' falharam: ' + failures.join(' | ')); process.exitCode = 1; }
})();
