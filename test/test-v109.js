/* Testes automatizados — Minha Despensa v1.0.9.
   As três mudanças pedidas por Marcio:
   1) item já marcado na lista vai para o final (desmarcar volta à
      posição original; ordem estável e salva ao fechar/abrir);
   2) Açougue e Frios separados, do mesmo jeito que Feira e Farmácia
      (sub-abas, fechamento, orçamento/resumo, relatórios, filtros,
      compartilhar, Excel);
   3) vale alimentação e vale refeição nas formas de pagamento
      (fechamento, pagamento dividido, forma padrão, Excel).
   Mais: backup antigo (sem os tipos/formas novos) continua importando.
   Uso: node test/test-v109.js   (exit 0 = tudo passando) */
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
function names(items) { return items.map((i) => i.name).join(','); }
function curMonth() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

(async () => {
  console.log('== 1) Item marcado vai para o final da lista ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const a = add(md, 'Arroz');
    const b = add(md, 'Feijão');
    const c = add(md, 'Leite');
    const d = add(md, 'Café');
    check('ordem inicial é a de cadastro', names(md.listItems('mercado', 'mes')) === 'Arroz,Feijão,Leite,Café');
    md.toggleListItem(b.id);
    check('marcar o 2º item manda ele para o final', names(md.listItems('mercado', 'mes')) === 'Arroz,Leite,Café,Feijão',
      names(md.listItems('mercado', 'mes')));
    md.toggleListItem(d.id);
    check('marcar outro: ele vai para depois do já marcado', names(md.listItems('mercado', 'mes')) === 'Arroz,Leite,Feijão,Café',
      names(md.listItems('mercado', 'mes')));
    md.toggleListItem(a.id);
    check('marcados ficam na ordem em que foram marcados', names(md.listItems('mercado', 'mes')) === 'Leite,Feijão,Café,Arroz',
      names(md.listItems('mercado', 'mes')));
    md.toggleListItem(d.id); // desmarca o Café
    check('desmarcar volta para o grupo dos não marcados, na posição original',
      names(md.listItems('mercado', 'mes')) === 'Leite,Café,Feijão,Arroz', names(md.listItems('mercado', 'mes')));
    check('desmarcado perde o carimbo de marcação', md.findListItem(d.id).checkedAt === null);
    md.toggleListItem(b.id);
    md.toggleListItem(a.id);
    check('desmarcar todos restaura a ordem de cadastro', names(md.listItems('mercado', 'mes')) === 'Arroz,Feijão,Leite,Café',
      names(md.listItems('mercado', 'mes')));
    // A ordem de cadastro guardada nunca muda — só a exibição.
    check('ordem guardada em db.lists não muda ao marcar', names(md.db.lists) === 'Arroz,Feijão,Leite,Café');
    window.close();
  }
  {
    // Na tela (DOM) e dentro de cada seção: marcado não pula de seção.
    const { window } = freshDom();
    const md = window.__md;
    const x = add(md, 'Arroz', { part: 'mes' });
    add(md, 'Leite', { part: 'mes' });
    add(md, 'Sabão', { part: 'resto' });
    md.toggleListItem(x.id);
    check('marcado vai para o fim da SUA seção (mês)', names(md.listItems('mercado', 'mes')) === 'Leite,Arroz');
    check('seção do resto não é afetada', names(md.listItems('mercado', 'resto')) === 'Sabão');
    md.goPage('lista');
    const rowNames = [...window.document.querySelectorAll('.list-row')].map((r) => {
      const it = md.db.lists.find((i) => i.id === r.getAttribute('data-item-id'));
      return it ? it.name : '?';
    });
    check('na tela: Leite, Arroz (marcado, fim do mês), Sabão (resto)', rowNames.join(',') === 'Leite,Arroz,Sabão', rowNames.join(','));
    const checkedRow = window.document.querySelector('.list-row.checked');
    check('linha marcada continua com a classe checked', !!checkedRow && checkedRow.getAttribute('data-item-id') === x.id);
    window.close();
  }
  {
    // Estado marcado + ordem sobrevivem a fechar/abrir (localStorage).
    const { window } = freshDom();
    const md = window.__md;
    const a = add(md, 'Arroz');
    const b = add(md, 'Feijão');
    add(md, 'Leite');
    md.toggleListItem(b.id);
    md.toggleListItem(a.id);
    const saved = window.localStorage.getItem('minhaDespensa_v1');
    const savedB = JSON.parse(saved).lists.find((i) => i.name === 'Feijão');
    check('carimbo de marcação fica salvo no aparelho', savedB.state === 'pego' && savedB.checkedAt > 0);
    window.close();
    const { window: w2 } = freshDom({ minhaDespensa_v1: saved });
    const md2 = w2.__md;
    check('ao reabrir, marcados continuam no fim, na mesma ordem',
      names(md2.listItems('mercado', 'mes')) === 'Leite,Feijão,Arroz', names(md2.listItems('mercado', 'mes')));
    check('ao reabrir, estado marcado continua marcado',
      md2.listItems('mercado', 'mes').filter((i) => i.state === 'pego').length === 2);
    w2.close();
  }
  {
    // "Não tinha" fica com os não marcados; corredor continua valendo p/ os abertos.
    const { window } = freshDom();
    const md = window.__md;
    const a = add(md, 'Arroz', { corridor: '5' });
    const b = add(md, 'Leite', { corridor: '2' });
    add(md, 'Sabão', { corridor: '9' });
    md.toggleListItem(b.id); // Leite marcado
    md.markNotFound(a.id);   // Arroz não tinha
    check('"Não tinha" não afunda com os marcados', names(md.listItems('mercado', 'mes')) === 'Arroz,Sabão,Leite',
      names(md.listItems('mercado', 'mes')));
    md.unmarkNotFound(a.id);
    md.toggleSortCorridor();
    check('ordenar por corredor: abertos por corredor, marcado por último',
      names(md.listItems('mercado', 'mes')) === 'Arroz,Sabão,Leite', names(md.listItems('mercado', 'mes')));
    md.toggleSortCorridor();
    // updateListItem com state também afunda/volta.
    md.updateListItem(a.id, { state: 'pego' });
    check('marcar via updateListItem também vai para o final',
      names(md.listItems('mercado', 'mes')) === 'Sabão,Leite,Arroz', names(md.listItems('mercado', 'mes')));
    md.updateListItem(a.id, { state: 'pendente' });
    check('desmarcar via updateListItem volta à posição original',
      names(md.listItems('mercado', 'mes')) === 'Arroz,Sabão,Leite', names(md.listItems('mercado', 'mes')));
    window.close();
  }
  {
    // Item antigo já marcado, sem carimbo (backup/versão anterior).
    const seed = {
      minhaDespensa_v1: JSON.stringify({
        schemaVersion: 1, settings: {}, categories: [], products: [],
        lists: [
          { id: 'l1', name: 'Arroz', listType: 'mercado', part: 'mes', qty: 1, unit: 'kg', price: 5, state: 'pego' },
          { id: 'l2', name: 'Feijão', listType: 'mercado', part: 'mes', qty: 1, unit: 'kg', price: 8, state: 'pendente' },
          { id: 'l3', name: 'Leite', listType: 'mercado', part: 'mes', qty: 1, unit: 'L', price: 4, state: 'pego' },
          { id: 'l4', name: 'Café', listType: 'mercado', part: 'mes', qty: 1, unit: 'un', price: 15, state: 'pendente' },
        ],
        stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [],
      }),
    };
    const { window } = freshDom(seed);
    const md = window.__md;
    check('item antigo marcado (sem carimbo) já abre no fim, ordem de cadastro entre marcados',
      names(md.listItems('mercado', 'mes')) === 'Feijão,Café,Arroz,Leite', names(md.listItems('mercado', 'mes')));
    md.toggleListItem('l2');
    check('marcar um novo manda ele para depois dos marcados antigos',
      names(md.listItems('mercado', 'mes')) === 'Café,Arroz,Leite,Feijão', names(md.listItems('mercado', 'mes')));
    md.toggleListItem('l1');
    check('desmarcar marcado antigo volta à posição original',
      names(md.listItems('mercado', 'mes')) === 'Arroz,Café,Leite,Feijão', names(md.listItems('mercado', 'mes')));
    window.close();
  }
  {
    // Fechar a compra desmarca tudo (carimbo limpo) e a ordem volta.
    const { window } = freshDom();
    const md = window.__md;
    const a = add(md, 'Arroz', { price: 10 });
    const b = add(md, 'Feijão', { price: 8 });
    md.toggleListItem(b.id);
    md.toggleListItem(a.id);
    const r = md.closePurchase({ listType: 'mercado', receiptTotal: 18, payments: [{ method: 'pix', amount: 18 }] });
    check('fechamento ok', r.ok === true, r.error || '');
    check('após fechar, ordem de cadastro de volta e sem carimbo',
      names(md.listItems('mercado', 'mes')) === 'Arroz,Feijão' && md.db.lists.every((i) => i.state === 'pendente' && i.checkedAt === null));
    // Compartilhar: marcado no fim da seção.
    const c = add(md, 'Leite', { price: 4 });
    md.toggleListItem(a.id);
    const text = md.shareListText('mercado');
    check('texto compartilhado: marcado depois dos não marcados',
      text.indexOf('Feijão') < text.indexOf('Arroz') && text.indexOf('Leite') < text.indexOf('Arroz'), text);
    void c;
    window.close();
  }

  console.log('== 2) Açougue e Frios separados (como Feira e Farmácia) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('tipos são mercado, feira, farmacia, acougue, frios, limpeza (v1.1.0)',
      md.LIST_TYPE_IDS.join(',') === 'mercado,feira,farmacia,acougue,frios,limpeza', md.LIST_TYPE_IDS.join(','));
    check('Açougue tem rótulo e ícone', md.LIST_TYPES.acougue.label === 'Açougue' && md.LIST_TYPES.acougue.icon === '🥩');
    check('Frios tem rótulo e ícone', md.LIST_TYPES.frios.label === 'Frios' && md.LIST_TYPES.frios.icon === '🧀');
    add(md, 'Arroz', { listType: 'mercado' });
    add(md, 'Banana', { listType: 'feira' });
    add(md, 'Dipirona', { listType: 'farmacia' });
    add(md, 'Picanha', { listType: 'acougue', qty: 1, unit: 'kg', price: 60 });
    add(md, 'Queijo mussarela', { listType: 'frios', qty: 500, unit: 'g', price: 20 });
    check('Açougue tem só o seu item', names(md.listItems('acougue')) === 'Picanha');
    check('Frios tem só o seu item', names(md.listItems('frios')) === 'Queijo mussarela');
    check('Mercado continua só com o seu', names(md.listItems('mercado')) === 'Arroz');
    check('setListTab aceita acougue e frios', md.setListTab('acougue') === true && md.listTab === 'acougue'
      && md.setListTab('frios') === true && md.listTab === 'frios');
    check('setListTab continua rejeitando tipo inválido', md.setListTab('padaria') === false && md.listTab === 'frios');
    // Sub-abas e formulário na tela.
    md.goPage('lista');
    let txt = window.document.getElementById('main').textContent;
    check('Lista mostra as sub-abas com ícones (5 da v1.0.9 + Limpeza)',
      ['🛒 Mercado', '🥬 Feira', '💊 Farmácia', '🥩 Açougue', '🧀 Frios'].every((t) => txt.includes(t)), txt.slice(0, 200));
    check('formulário da aba Frios', txt.includes('Adicionar item — Frios'));
    md.setListTab('acougue');
    txt = window.document.getElementById('main').textContent;
    check('formulário da aba Açougue e item visível', txt.includes('Adicionar item — Açougue') && txt.includes('Picanha'));
    check('total da aba Açougue separado', txt.includes('R$ 60,00'));
    // Cadastro rápido no açougue.
    const qr = md.quickAddItems('1 kg alcatra\nlinguiça', 'acougue', 'mes');
    check('cadastro rápido entra no Açougue', qr.added.length === 2 && md.listItems('acougue').length === 3);
    // Compartilhar por tipo.
    check('compartilhar Açougue tem título próprio', md.shareListText('acougue').includes('Lista de Açougue'));
    check('compartilhar Frios tem título próprio', md.shareListText('frios').includes('Lista de Frios'));
    window.close();
  }
  {
    // Fechamento, resumo/orçamento e relatórios com os tipos novos.
    const { window } = freshDom();
    const md = window.__md;
    const carne = add(md, 'Picanha', { listType: 'acougue', qty: 1, unit: 'kg', price: 60 });
    md.toggleListItem(carne.id);
    const r1 = md.closePurchase({ listType: 'acougue', receiptTotal: 60, payments: [{ method: 'vale-alimentacao', amount: 60 }], market: 'Açougue do Zé' });
    check('fechar compra do Açougue ok', r1.ok === true, r1.error || '');
    check('compra registrada como acougue', r1.purchase.listType === 'acougue');
    check('preço registrado como acougue', md.db.priceHistory.some((h) => h.productName === 'Picanha' && h.listType === 'acougue'));
    check('carne comprada entra no estoque', md.db.stockLots.some((l) => l.productName === 'Picanha'));
    const queijo = add(md, 'Queijo mussarela', { listType: 'frios', qty: 1, unit: 'un', price: 20 });
    md.toggleListItem(queijo.id);
    const r2 = md.closePurchase({ listType: 'frios', receiptTotal: 20, payments: [{ method: 'pix', amount: 20 }] });
    check('fechar compra de Frios ok', r2.ok === true && r2.purchase.listType === 'frios', r2.error || '');
    const s = md.monthSummary(curMonth());
    check('resumo do mês separa açougue e frios', s.byType.acougue === 60 && s.byType.frios === 20
      && s.byType.mercado === 0 && s.byType.feira === 0 && s.byType.farmacia === 0, JSON.stringify(s.byType));
    check('gasto do mês soma os tipos novos', s.spent === 80 && s.trips === 2);
    md.db.settings.monthlyBudget = 100;
    md.goPage('inicio');
    const txt = window.document.getElementById('main').textContent;
    check('Início mostra os 6 tipos, cada um com nome e valor juntos (v2.4.1)',
      ['🛒 MercadoR$ 0,00', '🥬 FeiraR$ 0,00', '💊 FarmáciaR$ 0,00',
       '🥩 AçougueR$ 60,00', '🧀 FriosR$ 20,00', '🧴 LimpezaR$ 0,00']
        .every((t) => txt.includes(t)), txt.slice(0, 400));
    check('Início mostra os valores por tipo', txt.includes('R$ 60,00') && txt.includes('R$ 20,00'));
    const spend = md.spendingHtml();
    check('relatório por tipo inclui Açougue e Frios', spend.includes('🥩') && spend.includes('Açougue')
      && spend.includes('🧀') && spend.includes('Frios'));
    const cheap = md.cheapestMarketHtml();
    check('mercado mais barato tem sub-abas Açougue e Frios', cheap.includes('🥩 Açougue') && cheap.includes('🧀 Frios'));
    md.setCheapestListType('frios');
    check('filtro do mais barato aceita frios', md.cheapestListType === 'frios');
    md.setCheapestListType('acougue');
    check('filtro do mais barato aceita acougue', md.cheapestListType === 'acougue');
    const recent = md.recentCheckoutsHtml();
    check('últimas conferências mostram o tipo Açougue', recent.includes('Açougue'));
    md.pricesSearch = 'picanha';
    check('busca de compras antigas mostra Açougue', md.priceSearchResultsHtml().includes('Açougue'));
    // Excel: coluna Tipo com os rótulos novos.
    const sheets = md.buildExcelSheets();
    check('Excel registra Tipo Açougue', sheets[0].rows.some((row) => row[1] === 'Açougue' && row[3] === 'Picanha'));
    check('Excel registra Tipo Frios', sheets[0].rows.some((row) => row[1] === 'Frios' && row[3] === 'Queijo mussarela'));
    window.close();
  }
  {
    // Repetir mês passado preserva o tipo novo; lista vazia cita os 5 tipos.
    const { window } = freshDom();
    const md = window.__md;
    const prev = md.prevMonthStr(curMonth());
    md.db.purchases.push({
      id: 'pu-acougue', date: prev + '-10', month: prev, listType: 'acougue', market: 'Açougue do Zé',
      items: [{ name: 'Alcatra', qty: 1, unit: 'kg', price: 45 }], notFound: ['Costela'],
      expected: 45, receiptTotal: 45, discount: 0, difference: 0, totalPaid: 45,
      payments: [{ method: 'pix', amount: 45 }], paymentMethod: 'pix',
    });
    const r = md.repeatLastMonth();
    check('repetir mês passado traz item do açougue para o Açougue',
      r.added === 2 && names(md.listItems('acougue')) === 'Alcatra,Costela', JSON.stringify(r) + ' ' + names(md.listItems('acougue')));
    const { window: w2 } = freshDom();
    w2.__md.goPage('lista');
    check('lista vazia cita Mercado, Feira, Farmácia, Açougue, Frios e Limpeza',
      w2.document.getElementById('main').textContent.includes('listas de Mercado, Feira, Farmácia, Açougue, Frios e Limpeza'));
    w2.close();
    window.close();
  }

  console.log('== 3) Vale alimentação e vale refeição ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('formas de pagamento: pix, dinheiro, cartao, vale-alimentacao, vale-refeicao',
      md.PAYMENT_METHODS.map((m) => m.id).join(',') === 'pix,dinheiro,cartao,vale-alimentacao,vale-refeicao',
      md.PAYMENT_METHODS.map((m) => m.id).join(','));
    check('rótulos dos vales', md.PAYMENT_METHODS[3].label === 'Vale alimentação'
      && md.PAYMENT_METHODS[4].label === 'Vale refeição');
    // Forma padrão em Ajustes.
    md.goPage('ajustes');
    const sel = window.document.getElementById('defaultPaymentInput');
    const optVals = [...sel.options].map((o) => o.value);
    check('Ajustes oferece os dois vales como forma padrão',
      optVals.includes('vale-alimentacao') && optVals.includes('vale-refeicao'), optVals.join(','));
    sel.value = 'vale-alimentacao';
    md.saveShoppingSettings();
    check('vale alimentação salva como forma padrão', md.db.settings.defaultPayment === 'vale-alimentacao');
    const saved = window.localStorage.getItem('minhaDespensa_v1');
    window.close();
    const { window: w2 } = freshDom({ minhaDespensa_v1: saved });
    check('forma padrão vale alimentação sobrevive a reabrir', w2.__md.db.settings.defaultPayment === 'vale-alimentacao');
    w2.close();
  }
  {
    // Fechamento: dividido com os dois vales + pix; e só vale refeição.
    const { window } = freshDom();
    const md = window.__md;
    const a = add(md, 'Arroz', { price: 50 });
    md.toggleListItem(a.id);
    const r = md.closePurchase({
      listType: 'mercado', receiptTotal: 50,
      payments: [
        { method: 'vale-alimentacao', amount: 20 },
        { method: 'vale-refeicao', amount: 20 },
        { method: 'pix', amount: 10 },
      ],
    });
    check('pagamento dividido com os dois vales fecha', r.ok === true, r.error || '');
    check('dividido registrado nas três formas', r.purchase.payments.map((p) => p.method).join(',')
      === 'vale-alimentacao,vale-refeicao,pix');
    check('forma principal é a primeira (vale alimentação)', r.purchase.paymentMethod === 'vale-alimentacao');
    const b = add(md, 'Feijão', { price: 30 });
    md.toggleListItem(b.id);
    const r2 = md.closePurchase({ listType: 'mercado', receiptTotal: 30, payments: [{ method: 'vale-refeicao', amount: 30 }] });
    check('pagar só com vale refeição fecha', r2.ok === true && r2.purchase.paymentMethod === 'vale-refeicao', r2.error || '');
    // Sem forma de pagamento: erro cita os vales.
    const c = add(md, 'Leite', { price: 5 });
    md.toggleListItem(c.id);
    const r3 = md.closePurchase({ listType: 'mercado', receiptTotal: 5, payments: [] });
    check('erro sem pagamento cita vale alimentação e refeição',
      r3.ok === false && r3.error.includes('vale alimentação') && r3.error.includes('vale refeição'), r3.error || '');
    // Excel: forma de pagamento com os rótulos dos vales.
    const sheets = md.buildExcelSheets();
    const payCol = sheets[0].rows.map((row) => row[8]).join(' | ');
    check('Excel mostra Vale alimentação e Vale refeição com valores',
      payCol.includes('Vale alimentação R$ 20,00') && payCol.includes('Vale refeição R$ 20,00')
      && payCol.includes('Vale refeição R$ 30,00'), payCol);
    window.close();
  }
  {
    // Modal de fechamento: opções dos vales em cada linha do dividido.
    const { window } = freshDom();
    const md = window.__md;
    md.db.settings.defaultPayment = 'vale-refeicao';
    const a = add(md, 'Arroz', { price: 50 });
    md.toggleListItem(a.id);
    md.openCheckout();
    const selects = [...window.document.querySelectorAll('select[data-pay-method]')];
    check('fechamento abre com 1 linha de pagamento', selects.length === 1);
    check('linha abre na forma padrão (vale refeição)', selects[0] && selects[0].value === 'vale-refeicao',
      selects[0] && selects[0].value);
    const vals = selects.length ? [...selects[0].options].map((o) => o.value) : [];
    check('opções do fechamento incluem os dois vales',
      vals.includes('vale-alimentacao') && vals.includes('vale-refeicao'), vals.join(','));
    const addBtn = [...window.document.querySelectorAll('#checkoutBody button')]
      .find((btn) => btn.textContent.includes('Outra forma de pagamento'));
    check('botão de outra forma existe', !!addBtn);
    if (addBtn) addBtn.click();
    const selects2 = [...window.document.querySelectorAll('select[data-pay-method]')];
    check('dividido ganha 2ª linha também com os vales', selects2.length === 2
      && [...selects2[1].options].map((o) => o.value).includes('vale-alimentacao'));
    md.closeCheckout();
    window.close();
  }

  console.log('== Backup antigo (sem tipos/formas novos) continua importando ==');
  {
    // Backup no formato da v1.0.8: só mercado/feira/farmacia, pix/dinheiro/cartao,
    // item marcado sem checkedAt.
    const oldBackup = {
      app: 'Minha Despensa', schemaVersion: 1, exportedAt: '2026-12-10T12:00:00.000Z',
      settings: { ownerName: 'Márcio Campos', theme: 'padrao', monthlyBudget: 500, defaultPayment: 'cartao', onboardingDone: true },
      weeklyMenu: { seg: null, ter: null, qua: null, qui: null, sex: null, sab: null, dom: null },
      categories: [],
      products: [{ id: 'p1', name: 'Arroz', unit: 'kg', updatedAt: '2026-12-01' }],
      lists: [
        { id: 'l1', name: 'Arroz', listType: 'mercado', part: 'mes', qty: 2, unit: 'kg', price: 11, state: 'pego', updatedAt: '2026-12-01' },
        { id: 'l2', name: 'Feijão', listType: 'mercado', part: 'mes', qty: 1, unit: 'kg', price: 8, state: 'pendente', updatedAt: '2026-12-01' },
        { id: 'l3', name: 'Banana', listType: 'feira', part: 'mes', qty: 1, unit: 'kg', price: 6, state: 'pendente', updatedAt: '2026-12-01' },
        { id: 'l4', name: 'Dipirona', listType: 'farmacia', part: 'resto', qty: 1, unit: 'un', price: 9, state: 'pendente', updatedAt: '2026-12-01' },
      ],
      stockLots: [], movements: [],
      purchases: [{
        id: 'pu1', date: curMonth() + '-05', month: curMonth(), listType: 'feira', market: 'Feira livre',
        items: [{ name: 'Tomate', qty: 2, unit: 'kg', price: 8, expected: 8, extra: false, category: '' }],
        notFound: [], expected: 16, receiptTotal: 16, discount: 0, difference: 0, totalPaid: 16,
        payments: [{ method: 'dinheiro', amount: 16 }], paymentMethod: 'dinheiro', updatedAt: '2026-12-01',
      }],
      priceHistory: [{
        id: 'ph1', productName: 'Tomate', date: curMonth() + '-05', month: curMonth(), price: 8, qty: 2, unit: 'kg',
        packQty: 1, packUnit: 'kg', refPrice: 8, refUnit: 'kg', unitPrice: 8, market: 'Feira livre',
        listType: 'feira', purchaseId: 'pu1', extra: false, updatedAt: '2026-12-01',
      }],
      recipes: [],
    };
    const { window } = freshDom();
    const md = window.__md;
    const pv = md.importBackupText(JSON.stringify(oldBackup), 'minha-despensa-backup-10-12-2026-09-00.json');
    check('prévia do backup antigo é válida', pv.ok === true, JSON.stringify(pv));
    const r = md.confirmBackupImport('keep-both');
    check('backup antigo importa sem erro', r.ok === true, JSON.stringify(r));
    check('itens antigos preservados nos tipos antigos',
      names(md.listItems('feira')) === 'Banana' && names(md.listItems('farmacia')) === 'Dipirona');
    check('item antigo marcado abre no fim da lista do mercado',
      names(md.listItems('mercado', 'mes')) === 'Feijão,Arroz', names(md.listItems('mercado', 'mes')));
    const s = md.monthSummary(curMonth());
    check('resumo com backup antigo: feira 16, açougue/frios zerados',
      s.byType.feira === 16 && s.byType.acougue === 0 && s.byType.frios === 0, JSON.stringify(s.byType));
    check('forma padrão antiga (cartão) preservada', md.db.settings.defaultPayment === 'cartao');
    // E o app novo continua funcionando por cima do backup antigo.
    const carne = add(md, 'Alcatra', { listType: 'acougue', price: 45 });
    md.toggleListItem(carne.id);
    const r2 = md.closePurchase({ listType: 'acougue', receiptTotal: 45, payments: [{ method: 'vale-alimentacao', amount: 45 }] });
    check('depois do backup antigo, açougue + vale alimentação funcionam', r2.ok === true, r2.error || '');
    // Backup NOVO (com tipos/formas novos) faz round-trip.
    const json = md.buildBackupFile().json;
    window.close();
    const { window: w2 } = freshDom();
    const md2 = w2.__md;
    const pv2 = md2.importBackupText(json, 'backup.json');
    const r3 = md2.confirmBackupImport('keep-both');
    check('backup novo importa sem erro', pv2.ok === true && r3.ok === true, JSON.stringify(r3));
    check('round-trip preserva compra do açougue paga com vale',
      md2.db.purchases.some((pu) => pu.listType === 'acougue' && pu.paymentMethod === 'vale-alimentacao'));
    check('round-trip preserva item marcado no fim',
      names(md2.listItems('mercado', 'mes')) === 'Feijão,Arroz', names(md2.listItems('mercado', 'mes')));
    w2.close();
  }
  {
    // Importação mesclada (app já com dados) de backup antigo também não quebra.
    const { window } = freshDom();
    const md = window.__md;
    add(md, 'Café', { listType: 'mercado' });
    const oldBackup = {
      app: 'Minha Despensa', schemaVersion: 1,
      settings: { defaultPayment: 'pix' },
      weeklyMenu: {}, categories: [], products: [],
      lists: [{ id: 'old-l1', name: 'Açúcar', listType: 'mercado', part: 'mes', qty: 1, unit: 'kg', price: 5, state: 'pendente', updatedAt: '2026-12-01' }],
      stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [],
    };
    const r = md.mergeBackupData(oldBackup, {});
    check('mesclar backup antigo em app com dados ok', r.ok === true && md.db.lists.length === 2, JSON.stringify(r));
    window.close();
  }

  console.log('== Versão ==');
  {
    check('rodapé marca Versão 2.4.3 (v45)', HTML.includes('Versão 2.4.3 (v45)'));
    check('APP_VERSION 2.4.3', /var APP_VERSION='2\.4\.3'/.test(HTML));
  }

  console.log('');
  if (fail === 0) console.log('Resultado: ' + pass + ' passaram, 0 falharam.\nv1.0.9 — TODOS OS TESTES PASSARAM');
  else { console.log('Resultado: ' + pass + ' passaram, ' + fail + ' falharam: ' + failures.join(' | ')); process.exit(1); }
})();
