/* Testes automatizados — Minha Despensa v1.1.0.
   As duas novidades pedidas por Marcio:
   1) nova categoria Limpeza (🧴), espelhando Feira/Farmácia/Açougue/
      Frios em tudo (sub-aba, fechamento, resumo/orçamento, relatório
      por tipo, mercado mais barato, busca, últimas conferências,
      compartilhar, repetir mês passado, histórico, Excel), com
      divisão interna: Limpeza da casa × Higiene pessoal (agrupamento
      na lista + campo no cadastro/edição; o gasto é um tipo só);
   2) pré-lista: botão na Lista abre pop-up com o catálogo agrupado
      por tipo, já carregado com a lista dele (81 itens), caixas de
      seleção, "já na lista" sem duplicar, catálogo editável
      (adicionar/remover/ajustar quantidade e unidade).
   Mais: migração da v1.0.9 sem perder nada e com a pré-lista semeada;
   backup antigo (sem pré-lista) não apaga a pré-lista atual; backup
   novo faz round-trip com pré-lista e Limpeza.
   Uso: node test/test-v110.js   (exit 0 = tudo passando) */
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
  console.log('== 1) Categoria Limpeza em todos os pontos ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('tipos terminam com limpeza', md.LIST_TYPE_IDS.join(',') === 'mercado,feira,farmacia,acougue,frios,limpeza',
      md.LIST_TYPE_IDS.join(','));
    check('Limpeza tem rótulo e ícone 🧴', md.LIST_TYPES.limpeza.label === 'Limpeza' && md.LIST_TYPES.limpeza.icon === '🧴');
    check('unidades: maço, pacote (canônico, sem pct), lata, pote',
      ['maço', 'pacote', 'lata', 'pote'].every((u) => md.UNITS.includes(u)) && !md.UNITS.includes('pct'), md.UNITS.join(','));
    add(md, 'Arroz', { listType: 'mercado' });
    add(md, 'Detergente', { listType: 'limpeza', subgroup: 'casa', qty: 2, unit: 'un', price: 3 });
    add(md, 'Sabonete', { listType: 'limpeza', subgroup: 'higiene', qty: 4, unit: 'un', price: 2 });
    check('Limpeza tem só os seus itens', names(md.listItems('limpeza')) === 'Detergente,Sabonete');
    check('Mercado continua só com o seu', names(md.listItems('mercado')) === 'Arroz');
    check('setListTab aceita limpeza', md.setListTab('limpeza') === true && md.listTab === 'limpeza');
    md.goPage('lista');
    const txt = window.document.getElementById('main').textContent;
    check('Lista mostra as 6 sub-abas', ['🛒 Mercado', '🥬 Feira', '💊 Farmácia', '🥩 Açougue', '🧀 Frios', '🧴 Limpeza']
      .every((t) => txt.includes(t)), txt.slice(0, 240));
    check('formulário da aba Limpeza', txt.includes('Adicionar item — Limpeza'));
    check('formulário tem campo Subdivisão da Limpeza com os dois grupos',
      txt.includes('Subdivisão da Limpeza') && !!window.document.getElementById('newItemSubgroup'));
    const subOpts = [...window.document.getElementById('newItemSubgroup').options].map((o) => o.textContent);
    check('opções da subdivisão: Limpeza da casa e Higiene pessoal',
      subOpts.some((t) => t.includes('Limpeza da casa')) && subOpts.some((t) => t.includes('Higiene pessoal')),
      subOpts.join('|'));
    check('total da aba Limpeza é um só (casa + higiene)', txt.includes('R$ 14,00'), txt.slice(-400));
    // Cadastro pelo formulário, escolhendo Higiene pessoal.
    window.document.getElementById('newItemName').value = 'Shampoo';
    window.document.getElementById('newItemQty').value = '1';
    window.document.getElementById('newItemSubgroup').value = 'higiene';
    md.addItemFromForm();
    const shampoo = md.listItems('limpeza').find((i) => i.name === 'Shampoo');
    check('cadastro pelo formulário grava a subdivisão escolhida', !!shampoo && shampoo.subgroup === 'higiene');
    // Cadastro rápido na Limpeza: subdivisão inferida do catálogo.
    const qr = md.quickAddItems('1 pct papel higiênico\n2 un esponja', 'limpeza', 'mes');
    check('cadastro rápido entra na Limpeza com unidades novas', qr.added.length === 2
      && qr.added[0].unit === 'pacote');
    check('papel higiênico cai em Higiene pessoal (catálogo)', qr.added[0].subgroup === 'higiene');
    check('esponja cai em Limpeza da casa (catálogo)', qr.added[1].subgroup === 'casa');
    check('compartilhar Limpeza tem título e os dois grupos',
      md.shareListText('limpeza').includes('Lista de Limpeza')
      && md.shareListText('limpeza').includes('Limpeza da casa')
      && md.shareListText('limpeza').includes('Higiene pessoal'));
    window.close();
  }
  {
    // Agrupamento na tela: dois títulos, itens sob cada um; marcado
    // vai para o fim do seu grupo; edição troca de grupo.
    const { window } = freshDom();
    const md = window.__md;
    add(md, 'Sabonete', { listType: 'limpeza', subgroup: 'higiene' });
    const det = add(md, 'Detergente', { listType: 'limpeza', subgroup: 'casa' });
    add(md, 'Água sanitária', { listType: 'limpeza', subgroup: 'casa' });
    add(md, 'Creme dental', { listType: 'limpeza', subgroup: 'higiene' });
    md.setListTab('limpeza');
    md.goPage('lista');
    const main = window.document.getElementById('main');
    const titles = [...main.querySelectorAll('.subgroup-title')].map((h) => h.textContent);
    check('aba Limpeza mostra Limpeza da casa e Higiene pessoal (mês + resto)',
      titles.filter((t) => t.includes('Limpeza da casa')).length === 2
      && titles.filter((t) => t.includes('Higiene pessoal')).length === 2, titles.join('|'));
    const rowNames = [...main.querySelectorAll('.list-row')].map((r) => {
      const it = md.db.lists.find((i) => i.id === r.getAttribute('data-item-id'));
      return it ? it.name : '?';
    });
    check('itens agrupados: casa primeiro, depois higiene, apesar da ordem de cadastro',
      rowNames.join(',') === 'Detergente,Água sanitária,Sabonete,Creme dental', rowNames.join(','));
    md.toggleListItem(det.id);
    md.render();
    const rowNames2 = [...window.document.querySelectorAll('#main .list-row')].map((r) => {
      const it = md.db.lists.find((i) => i.id === r.getAttribute('data-item-id'));
      return it ? it.name : '?';
    });
    check('marcado vai para o fim do grupo Limpeza da casa',
      rowNames2.join(',') === 'Água sanitária,Detergente,Sabonete,Creme dental', rowNames2.join(','));
    // Edição pela linha: trocar a subdivisão.
    const sel = window.document.querySelector('[data-item-id="' + det.id + '"] select.subgroup');
    check('linha de limpeza tem seletor de subdivisão', !!sel && sel.value === 'casa');
    md.updateListItem(det.id, { subgroup: 'higiene' });
    check('editar subdivisão move o item de grupo', md.findListItem(det.id).subgroup === 'higiene');
    md.updateListItem(det.id, { listType: 'mercado' });
    check('sair da Limpeza limpa a subdivisão', md.findListItem(det.id).subgroup === '');
    // Aba Limpeza vazia continua mostrando os dois grupos.
    const { window: w2 } = freshDom();
    w2.__md.setListTab('limpeza');
    w2.__md.goPage('lista');
    const t2 = w2.document.getElementById('main').textContent;
    check('Limpeza vazia mostra os dois grupos', t2.includes('Limpeza da casa') && t2.includes('Higiene pessoal'));
    w2.close();
    window.close();
  }
  {
    // Fechamento, resumo/orçamento, relatórios, busca, Excel.
    const { window } = freshDom();
    const md = window.__md;
    const det = add(md, 'Detergente', { listType: 'limpeza', subgroup: 'casa', qty: 2, unit: 'un', price: 3 });
    const sab = add(md, 'Sabonete', { listType: 'limpeza', subgroup: 'higiene', qty: 4, unit: 'un', price: 2 });
    md.toggleListItem(det.id);
    md.toggleListItem(sab.id);
    md.setListTab('limpeza');
    md.openCheckout();
    check('fechamento abre como Limpeza', window.document.getElementById('checkoutTitle').textContent.includes('Limpeza'));
    md.closeCheckout();
    const r = md.closePurchase({ listType: 'limpeza', receiptTotal: 14, payments: [{ method: 'pix', amount: 14 }], market: 'Mercadinho' });
    check('fechar compra da Limpeza ok (um gasto só)', r.ok === true && r.purchase.listType === 'limpeza', r.error || '');
    check('compra guarda a subdivisão de cada item',
      r.purchase.items.find((i) => i.name === 'Detergente').subgroup === 'casa'
      && r.purchase.items.find((i) => i.name === 'Sabonete').subgroup === 'higiene');
    check('preço registrado como limpeza', md.db.priceHistory.every((h) => h.listType === 'limpeza'));
    check('itens de limpeza entram no estoque', md.db.stockLots.length === 2);
    const s = md.monthSummary(curMonth());
    check('resumo do mês tem limpeza separada', s.byType.limpeza === 14 && s.byType.mercado === 0,
      JSON.stringify(s.byType));
    md.db.settings.monthlyBudget = 100;
    md.goPage('inicio');
    const txt = window.document.getElementById('main').textContent;
    check('Início mostra os 6 tipos com nome e valor juntos, Limpeza incluída (v2.3.5)',
      ['🛒 Mercado', '🥬 Feira', '💊 Farmácia', '🥩 Açougue', '🧀 Frios', '🧴 LimpezaR$ 14,00']
        .every((t) => txt.includes(t)));
    check('relatório por tipo inclui Limpeza', md.spendingHtml().includes('🧴') && md.spendingHtml().includes('Limpeza'));
    check('mercado mais barato tem sub-aba Limpeza', md.cheapestMarketHtml().includes('🧴 Limpeza'));
    md.setCheapestListType('limpeza');
    check('filtro do mais barato aceita limpeza', md.cheapestListType === 'limpeza');
    check('últimas conferências mostram Limpeza', md.recentCheckoutsHtml().includes('Limpeza'));
    md.pricesSearch = 'detergente';
    check('busca de compras antigas mostra Limpeza', md.priceSearchResultsHtml().includes('Limpeza'));
    md.openPriceProduct(encodeURIComponent('Detergente'));
    check('histórico do produto mostra Limpeza', window.document.getElementById('main').textContent.includes('Limpeza'));
    const sheets = md.buildExcelSheets();
    check('Excel registra Tipo Limpeza', sheets[0].rows.some((row) => row[1] === 'Limpeza' && row[3] === 'Detergente')
      && sheets[0].rows.some((row) => row[1] === 'Limpeza' && row[3] === 'Sabonete'));
    window.close();
  }
  {
    // Repetir mês passado preserva tipo e subdivisão.
    const { window } = freshDom();
    const md = window.__md;
    const prev = md.prevMonthStr(curMonth());
    md.db.purchases.push({
      id: 'pu-limpeza', date: prev + '-10', month: prev, listType: 'limpeza', market: 'Mercadinho',
      items: [
        { name: 'Detergente', qty: 2, unit: 'un', price: 3, subgroup: 'casa' },
        { name: 'Sabonete', qty: 4, unit: 'un', price: 2, subgroup: 'higiene' },
      ],
      notFound: ['Shampoo'],
      expected: 14, receiptTotal: 14, discount: 0, difference: 0, totalPaid: 14,
      payments: [{ method: 'pix', amount: 14 }], paymentMethod: 'pix',
    });
    const r = md.repeatLastMonth();
    const items = md.listItems('limpeza');
    check('repetir mês passado traz Limpeza para a aba Limpeza', r.added === 3 && items.length === 3,
      JSON.stringify(r));
    check('repetir preserva subdivisões (inclusive "não tinha" via catálogo)',
      items.find((i) => i.name === 'Detergente').subgroup === 'casa'
      && items.find((i) => i.name === 'Sabonete').subgroup === 'higiene'
      && items.find((i) => i.name === 'Shampoo').subgroup === 'higiene');
    window.close();
  }

  console.log('== 2) Pré-lista carregada com a lista do Marcio ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('pré-lista tem 169 itens (81 originais + 88 da expansão v1.3.0)', md.db.preList.length === 169, String(md.db.preList.length));
    check('Feira 42, Açougue 24, Frios 14, Mercado 56, Farmácia 2 (com a expansão v1.3.0)',
      md.preListItems('feira').length === 42 && md.preListItems('acougue').length === 24
      && md.preListItems('frios').length === 14 && md.preListItems('mercado').length === 56
      && md.preListItems('farmacia').length === 2);
    check('Limpeza 31 = 17 casa + 14 higiene (com a expansão v1.3.0)',
      md.preListItems('limpeza').length === 31
      && md.preListItems('limpeza', 'casa').length === 17
      && md.preListItems('limpeza', 'higiene').length === 14);
    const byName = (n) => md.db.preList.find((i) => i.name === n);
    check('quantidades/unidades da lista dele (ovos 30 un, alface 1 maço, ervilha 1 lata, whey 1 pote, morango 1 pct)',
      byName('Ovos').qty === 30 && byName('Ovos').unit === 'un'
      && byName('Alface').unit === 'maço' && byName('Ervilha').unit === 'lata'
      && byName('Whey protein').unit === 'pote' && byName('Morango congelado').unit === 'pacote'
      && byName('Papel higiênico').subgroup === 'higiene'
      && byName('Água sanitária').subgroup === 'casa'
      && byName('Flocão de milho (cuscuz)').listType === 'mercado'
      && byName('Coxa e sobrecoxa de frango').listType === 'acougue');
    check('pré-lista semeada não conta como dados (onboarding/restauração intactos)',
      md.hasAnyData() === false && md.shouldShowOnboarding() === true);
    window.close();
  }

  console.log('== 3) Pop-up da pré-lista: escolher e adicionar ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    md.goPage('lista');
    const btn = [...window.document.querySelectorAll('#main button')]
      .find((b) => b.textContent.includes('Pré-lista'));
    check('botão Pré-lista existe na tela Lista', !!btn);
    btn.click();
    const modal = window.document.getElementById('preListModal');
    check('pop-up abre', modal.classList.contains('open'));
    const bodyTxt = window.document.getElementById('preListBody').textContent;
    check('pop-up agrupa por tipo com Limpeza dividida',
      ['🥬 Feira', '🥩 Açougue', '🧀 Frios', '🛒 Mercado', '🧴 Limpeza', 'Limpeza da casa', 'Higiene pessoal', '💊 Farmácia']
        .every((t) => bodyTxt.includes(t)));
    check('pop-up tem 169 caixas de seleção',
      window.document.querySelectorAll('[data-pre-check]').length === 169);
    // Escolhe itens de tipos diferentes e adiciona.
    const pick = (name) => md.db.preList.find((i) => i.name === name);
    ['Banana', 'Picanha', 'Queijo', 'Arroz', 'Ovos', 'Detergente', 'Sabonete'].forEach((n) => {
      const cb = window.document.querySelector('[data-pre-check="' + pick(n).id + '"]');
      cb.checked = true;
      cb.dispatchEvent(new window.Event('change'));
    });
    check('botão mostra quantos foram escolhidos',
      window.document.getElementById('preListAddBtn').textContent.includes('7 itens'));
    window.document.getElementById('preListAddBtn').click();
    check('pop-up fecha ao adicionar', !modal.classList.contains('open'));
    check('cada item entrou na aba do seu tipo, na lista do mês',
      names(md.listItems('feira', 'mes')) === 'Banana'
      && names(md.listItems('acougue', 'mes')) === 'Picanha'
      && names(md.listItems('frios', 'mes')) === 'Queijo'
      && names(md.listItems('mercado', 'mes')) === 'Arroz,Ovos'
      && names(md.listItems('limpeza', 'mes')) === 'Detergente,Sabonete');
    check('quantidade/unidade vêm do catálogo (ovos 30 un, banana 1 kg)',
      md.listItems('mercado').find((i) => i.name === 'Ovos').qty === 30
      && md.listItems('feira')[0].qty === 1 && md.listItems('feira')[0].unit === 'kg');
    check('subdivisão vem do catálogo', md.listItems('limpeza')[0].subgroup === 'casa'
      && md.listItems('limpeza')[1].subgroup === 'higiene');
    // Reabrir: quem já está na lista aparece sinalizado e não duplica.
    md.openPreList();
    const bananaRow = window.document.querySelector('[data-prelist-id="' + pick('Banana').id + '"]');
    check('"já na lista" sinaliza e desabilita a caixa',
      bananaRow.textContent.includes('já na lista')
      && bananaRow.querySelector('[data-pre-check]').disabled === true);
    const r = md.addPreListToMonth([pick('Banana').id, pick('Tomate').id]);
    check('adicionar de novo não duplica (só entra o novo)',
      r.added.length === 1 && r.skipped.length === 1 && names(md.listItems('feira', 'mes')) === 'Banana,Tomate');
    md.closePreList();
    window.close();
  }
  {
    // Marcar todos de um grupo; ajustar quantidade no pop-up.
    const { window } = freshDom();
    const md = window.__md;
    md.openPreList();
    md.selectPreListGroup('frios');
    check('marcar todos marca os 14 de Frios', Object.keys(md.preListSel).length === 14);
    const queijo = md.db.preList.find((i) => i.name === 'Queijo');
    md.updatePreListItem(queijo.id, { qty: 2 });
    const r = md.addPreListSelectedUi();
    check('adicionar escolhidos joga os 14 na aba Frios', r.added.length === 14 && md.listItems('frios').length === 14);
    check('quantidade ajustada no pop-up vale na lista e no catálogo',
      md.listItems('frios').find((i) => i.name === 'Queijo').qty === 2
      && md.findPreListItem(queijo.id).qty === 2);
    window.close();
  }

  console.log('== 4) Catálogo editável ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const r1 = md.addPreListItem({ name: 'Leite fermentado', qty: 6, unit: 'un', listType: 'mercado' });
    check('adicionar item novo ao catálogo', r1.ok === true && md.preListItems('mercado').length === 57);
    const rDup = md.addPreListItem({ name: 'leite fermentado', qty: 1, unit: 'un', listType: 'mercado' });
    check('não duplica item no catálogo (mesmo tipo)', rDup.ok === false);
    const r2 = md.addPreListItem({ name: 'Dipirona', qty: 1, unit: 'cx', listType: 'farmacia' });
    check('dá para cadastrar item de Farmácia', r2.ok === true && md.preListItems('farmacia').length === 3);
    const r3 = md.addPreListItem({ name: 'Máscara capilar', qty: 1, unit: 'un', listType: 'limpeza', subgroup: 'higiene' });
    check('item novo de Limpeza guarda a subdivisão', r3.ok === true && r3.item.subgroup === 'higiene');
    md.updatePreListItem(r1.item.id, { qty: 12, unit: 'L' });
    check('ajustar quantidade/unidade do catálogo',
      md.findPreListItem(r1.item.id).qty === 12 && md.findPreListItem(r1.item.id).unit === 'L');
    check('remover item do catálogo', md.removePreListItem(r1.item.id) === true
      && md.preListItems('mercado').length === 56);
    // Pelo formulário do pop-up.
    md.setListTab('limpeza');
    md.openPreList();
    window.document.getElementById('preNewName').value = 'Creme para pentear';
    window.document.getElementById('preNewType').value = 'limpeza';
    window.document.getElementById('preNewSubgroup').value = 'higiene';
    md.addPreListFromForm();
    const des = md.db.preList.find((i) => i.name === 'Creme para pentear');
    check('cadastrar pelo formulário do pop-up (Limpeza/Higiene)',
      !!des && des.listType === 'limpeza' && des.subgroup === 'higiene');
    check('item recém-cadastrado já vem marcado para adicionar', !!md.preListSel[des.id]);
    // v1.1.1: apagar pelo pop-up só no modo de edição, com confirmação
    // (o ✕ da v1.1.0 apagava sem querer — tirar é só desmarcar).
    md.removePreListItemUi(des.id);
    check('remover pelo pop-up pede confirmação antes (item continua)',
      md.db.preList.some((i) => i.name === 'Creme para pentear')
      && window.document.getElementById('confirmModal').classList.contains('open'));
    window.document.getElementById('confirmYesBtn').click();
    check('confirmando, item sai do catálogo',
      !md.db.preList.some((i) => i.name === 'Creme para pentear'));
    md.closePreList();
    // Apagar tudo: não semeia de novo ao reabrir.
    md.db.preList.slice().forEach((i) => md.removePreListItem(i.id));
    check('catálogo pode ficar vazio', md.db.preList.length === 0);
    const saved = window.localStorage.getItem('minhaDespensa_v1');
    window.close();
    const { window: w2 } = freshDom({ minhaDespensa_v1: saved });
    check('pré-lista vazia continua vazia ao reabrir (não volta à padrão)',
      w2.__md.db.preList.length === 0);
    w2.close();
  }

  console.log('== 5) Migração da v1.0.9 e backup ==');
  {
    // Dados como a v1.0.9 salvava: sem preList, sem limpeza.
    const v109 = {
      schemaVersion: 1,
      settings: { ownerName: 'Márcio Campos', theme: 'padrao', monthlyBudget: 800, defaultPayment: 'vale-alimentacao', onboardingDone: true },
      categories: [],
      products: [{ id: 'p1', name: 'Arroz', unit: 'kg', updatedAt: '2026-12-01' }],
      lists: [
        { id: 'l1', name: 'Arroz', listType: 'mercado', part: 'mes', qty: 2, unit: 'kg', price: 11, state: 'pendente', updatedAt: '2026-12-01' },
        { id: 'l2', name: 'Picanha', listType: 'acougue', part: 'mes', qty: 1, unit: 'kg', price: 60, state: 'pego', checkedAt: 123, updatedAt: '2026-12-01' },
      ],
      stockLots: [], movements: [],
      purchases: [{
        id: 'pu1', date: curMonth() + '-05', month: curMonth(), listType: 'frios', market: 'Mercadinho',
        items: [{ name: 'Queijo', qty: 1, unit: 'kg', price: 40, expected: 40, extra: false, category: '' }],
        notFound: [], expected: 40, receiptTotal: 40, discount: 0, difference: 0, totalPaid: 40,
        payments: [{ method: 'vale-refeicao', amount: 40 }], paymentMethod: 'vale-refeicao', updatedAt: '2026-12-01',
      }],
      priceHistory: [], recipes: [],
      weeklyMenu: { seg: null, ter: null, qua: null, qui: null, sex: null, sab: null, dom: null },
    };
    const { window } = freshDom({ minhaDespensa_v1: JSON.stringify(v109) });
    const md = window.__md;
    check('migração: dados da v1.0.9 preservados',
      md.db.lists.length === 2 && md.db.purchases.length === 1
      && md.db.settings.monthlyBudget === 800 && md.db.settings.defaultPayment === 'vale-alimentacao');
    check('migração: pré-lista semeada com o catálogo completo (169 itens)', md.db.preList.length === 169);
    check('migração: item marcado continua marcado', md.findListItem('l2').state === 'pego');
    check('migração: resumo ganha limpeza zerada', md.monthSummary(curMonth()).byType.limpeza === 0);
    window.close();
  }
  {
    // Backup antigo (sem preList) NÃO apaga a pré-lista atual do aparelho.
    const { window } = freshDom();
    const md = window.__md;
    add(md, 'Café', { listType: 'mercado' }); // aparelho com dados
    md.addPreListItem({ name: 'Leite fermentado', qty: 6, unit: 'un', listType: 'mercado' });
    md.removePreListItem(md.db.preList.find((i) => i.name === 'Vassoura').id);
    const before = md.db.preList.map((i) => i.name).sort().join(',');
    const oldBackup = {
      app: 'Minha Despensa', schemaVersion: 1, exportedAt: '2026-12-14T12:00:00.000Z',
      settings: { defaultPayment: 'pix' }, weeklyMenu: {},
      categories: [], products: [],
      lists: [{ id: 'old-l1', name: 'Açúcar', listType: 'mercado', part: 'mes', qty: 1, unit: 'kg', price: 5, state: 'pendente', updatedAt: '2026-12-01' }],
      stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [],
    };
    const r = md.mergeBackupData(oldBackup, {});
    check('mesclar backup antigo ok', r.ok === true, JSON.stringify(r));
    check('backup antigo não apaga nem reseta a pré-lista atual',
      md.db.preList.map((i) => i.name).sort().join(',') === before
      && md.db.preList.some((i) => i.name === 'Leite fermentado')
      && !md.db.preList.some((i) => i.name === 'Vassoura'));
    window.close();
    // Restauração total de backup antigo em aparelho "vazio" mas com
    // pré-lista editada: mantém a pré-lista do aparelho.
    const { window: w2 } = freshDom();
    const md2 = w2.__md;
    md2.addPreListItem({ name: 'Leite fermentado', qty: 6, unit: 'un', listType: 'mercado' });
    const r2 = md2.mergeBackupData(oldBackup, {});
    check('restauração total de backup antigo mantém a pré-lista do aparelho',
      r2.ok === true && r2.fullRestore === true
      && md2.db.preList.length === 170 && md2.db.preList.some((i) => i.name === 'Leite fermentado'),
      JSON.stringify(r2) + ' preList=' + md2.db.preList.length);
    w2.close();
  }
  {
    // Backup novo: round-trip com pré-lista editada + Limpeza.
    const { window } = freshDom();
    const md = window.__md;
    md.addPreListItem({ name: 'Leite fermentado', qty: 6, unit: 'un', listType: 'mercado' });
    md.removePreListItem(md.db.preList.find((i) => i.name === 'Vassoura').id);
    const det = add(md, 'Detergente', { listType: 'limpeza', subgroup: 'casa', qty: 2, unit: 'un', price: 3 });
    const sab = add(md, 'Sabonete', { listType: 'limpeza', subgroup: 'higiene', qty: 4, unit: 'un', price: 2 });
    md.toggleListItem(det.id);
    md.toggleListItem(sab.id);
    md.closePurchase({ listType: 'limpeza', receiptTotal: 14, payments: [{ method: 'pix', amount: 14 }] });
    const backup = md.buildBackupData();
    check('backup novo inclui a pré-lista', Array.isArray(backup.preList) && backup.preList.length === 169);
    const json = md.buildBackupFile().json;
    window.close();
    const { window: w2 } = freshDom();
    const md2 = w2.__md;
    const pv = md2.importBackupText(json, 'backup.json');
    check('prévia conta a pré-lista', pv.ok === true && pv.counts.preList === 169, JSON.stringify(pv.counts));
    const r = md2.confirmBackupImport('keep-both');
    check('backup novo importa sem erro', r.ok === true, JSON.stringify(r));
    check('round-trip: pré-lista editada preservada (Leite fermentado dentro, Vassoura fora)',
      md2.db.preList.length === 169
      && md2.db.preList.some((i) => i.name === 'Leite fermentado')
      && !md2.db.preList.some((i) => i.name === 'Vassoura'));
    check('round-trip: compra de Limpeza com subdivisões',
      md2.db.purchases.some((pu) => pu.listType === 'limpeza'
        && pu.items.find((i) => i.name === 'Sabonete').subgroup === 'higiene'));
    check('round-trip: itens de Limpeza na lista com subdivisão',
      names(md2.listItems('limpeza')) === 'Detergente,Sabonete'
      && md2.listItems('limpeza')[1].subgroup === 'higiene');
    w2.close();
  }
  {
    // Mesclar backup novo em aparelho com dados: pré-lista une sem duplicar.
    const { window } = freshDom();
    const md = window.__md;
    add(md, 'Café', { listType: 'mercado' });
    const other = md.buildBackupData();
    other.preList = other.preList.concat([{
      id: 'pre-custom-leite-fermentado', name: 'Leite fermentado', qty: 6, unit: 'un',
      listType: 'mercado', subgroup: '', updatedAt: '2026-12-14T10:00:00.000Z',
    }]);
    other.lists = [];
    const r = md.mergeBackupData(other, {});
    check('mesclar backup novo traz item novo da pré-lista sem duplicar o catálogo',
      r.ok === true && md.db.preList.length === 170
      && md.db.preList.filter((i) => i.name === 'Banana').length === 1, JSON.stringify(r));
    window.close();
  }

  console.log('== Versão ==');
  {
    check('rodapé marca Versão 2.3.5 (v37)', HTML.includes('Versão 2.3.5 (v37)'));
    check('APP_VERSION 2.3.5', /var APP_VERSION='2\.3\.5'/.test(HTML));
  }

  console.log('');
  if (fail === 0) console.log('Resultado: ' + pass + ' passaram, 0 falharam.\nv1.1.0 — TODOS OS TESTES PASSARAM');
  else { console.log('Resultado: ' + pass + ' passaram, ' + fail + ' falharam: ' + failures.join(' | ')); process.exit(1); }
})();
