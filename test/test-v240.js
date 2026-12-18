/* Testes automatizados — Minha Despensa v2.4.0 (Fase 9 de 9 da
   reorganização de layout: JANELAS E PRÉ-LISTA, fechamento da
   sequência). Busca no topo da janela da pré-lista (só localiza:
   nunca apaga, desmarca, marca ou adiciona sozinha), grupos na ordem
   das sub-abas da Lista com atalhos para os 6 tipos, etapas claras
   na conferência da nota (ler → conferir → guardar no estoque e
   fechar a compra) e revisão das outras janelas longas (rodapé fixo
   de ação, título claro, voltar fechando a janela). Nenhuma função
   removida, nenhum cálculo alterado, nomes do Marcio intactos.
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real
   (busca com o dedo e nota real só confirmam no aparelho).
   Uso: node test/test-v240.js   (exit 0 = tudo passando) */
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
function visibleRows(window) {
  return [...window.document.querySelectorAll('#preListBody [data-prelist-id]')]
    .filter((r) => r.style.display !== 'none');
}
function rowOf(window, md, name) {
  const cat = md.db.preList.find((i) => i.name === name);
  return window.document.querySelector('[data-prelist-id="' + cat.id + '"]');
}
function typeSearch(window, value) {
  const inp = window.document.getElementById('preListSearchInput');
  inp.value = value;
  inp.dispatchEvent(new window.Event('input', { bubbles: true }));
}

(async () => {

console.log('== Pré-lista: busca no topo, grupos e atalhos ==');
{
  const { window, md } = freshDom();
  md.openPreList();
  const body = window.document.getElementById('preListBody');
  const inp = window.document.getElementById('preListSearchInput');
  check('campo "Buscar produto" no topo da janela', !!inp
    && inp.getAttribute('placeholder').includes('Buscar produto')
    && body.innerHTML.indexOf('preListSearchInput') < body.innerHTML.indexOf('data-prelist-group'));
  check('169 itens no catálogo, todos visíveis sem busca',
    md.db.preList.length === 169 && visibleRows(window).length === 169,
    String(visibleRows(window).length));
  const groupOrder = [...window.document.querySelectorAll('[data-prelist-group]')]
    .map((g) => g.getAttribute('data-prelist-group'));
  check('grupos na ordem das sub-abas da Lista (Mercado, Feira, Farmácia, Açougue, Frios, Limpeza)',
    JSON.stringify(groupOrder) === JSON.stringify(['mercado', 'feira', 'farmacia', 'acougue', 'frios', 'limpeza'])
    && JSON.stringify(md.PRELIST_GROUP_ORDER) === JSON.stringify(groupOrder));
  const chips = [...window.document.querySelectorAll('[data-prelist-shortcut]')];
  check('atalhos para os 6 tipos de compra, com contagem',
    chips.length === 6 && chips.every((c) => /\(\d+\)/.test(c.textContent))
    && chips[0].textContent.includes('Mercado (56)'));
  check('Limpeza com os dois subgrupos visíveis',
    body.textContent.includes('Limpeza da casa') && body.textContent.includes('Higiene pessoal'));
  check('CSS da busca e dos atalhos com alvos de 44px+',
    /\.prelist-search input\{[^}]*min-height:48px/.test(HTML)
    && /\.prelist-shortcut\{[^}]*min-height:44px/.test(HTML));
  check('fileira de atalhos protegida do deslize de aba',
    HTML.includes("classList.contains('prelist-shortcuts')"));
  window.close();
}

console.log('== Busca por nome, com/sem acento e maiúscula ==');
{
  const { window, md } = freshDom();
  md.openPreList();
  typeSearch(window, 'acucar');
  check('busca sem acento acha Açúcar', visibleRows(window).length === 1
    && rowOf(window, md, 'Açúcar').style.display !== 'none');
  const mercado = window.document.querySelector('[data-prelist-group="mercado"]');
  const feira = window.document.querySelector('[data-prelist-group="feira"]');
  check('grupo do resultado visível como contexto, grupo sem resultado some',
    mercado.style.display !== 'none' && mercado.textContent.includes('🛒 Mercado')
    && feira.style.display === 'none');
  check('atalho sem resultado desabilitado, com resultado contando',
    window.document.querySelector('[data-prelist-shortcut="feira"]').disabled
    && window.document.querySelector('[data-prelist-shortcut="mercado"]').textContent.includes('(1)'));
  check('status diz quantos achou e que a busca só mostra',
    window.document.getElementById('preListSearchStatus').textContent.includes('1 item encontrado')
    && window.document.getElementById('preListSearchStatus').textContent.includes('nada foi marcado, desmarcado ou apagado'));
  typeSearch(window, 'LEITE');
  const names = visibleRows(window).map((r) => r.getAttribute('data-prelist-name'));
  check('busca em maiúscula acha os leites (Leite, Leite condensado, Leite em pó, Creme de leite)',
    names.length === 4 && names.includes('leite') && names.includes('creme de leite'),
    names.join(','));
  typeSearch(window, 'sabonete');
  check('resultado na Limpeza mantém subgrupo Higiene pessoal visível e esconde Limpeza da casa',
    window.document.querySelector('[data-prelist-subgroup="higiene"]').style.display !== 'none'
    && window.document.querySelector('[data-prelist-subgroup="casa"]').style.display === 'none');
  typeSearch(window, 'xyzzy-nada');
  check('sem resultado: aviso honesto e nenhum item visível',
    visibleRows(window).length === 0
    && window.document.getElementById('preListSearchStatus').textContent.includes('Nenhum produto encontrado')
    && window.document.getElementById('preListSearchStatus').textContent.includes('nada foi apagado nem desmarcado'));
  check('busca sem resultado não apaga nada do catálogo', md.db.preList.length === 169);
  window.close();
}

console.log('== Seleção intacta ao buscar e limpar ==');
{
  const { window, md } = freshDom();
  md.openPreList();
  const arroz = md.db.preList.find((i) => i.name === 'Arroz');
  const banana = md.db.preList.find((i) => i.name === 'Banana');
  [arroz, banana].forEach((cat) => {
    const cb = window.document.querySelector('[data-pre-check="' + cat.id + '"]');
    cb.checked = true;
    cb.dispatchEvent(new window.Event('change'));
  });
  typeSearch(window, 'arroz');
  check('buscar não desmarca quem ficou fora do resultado',
    md.preListSel[arroz.id] && md.preListSel[banana.id]);
  check('botão de adicionar continua contando os 2 escolhidos',
    window.document.getElementById('preListAddBtn').textContent.includes('2 itens'));
  md.clearPreListSearch();
  check('limpar volta à janela inteira com a seleção intacta',
    visibleRows(window).length === 169 && md.preListSel[arroz.id] && md.preListSel[banana.id]
    && window.document.getElementById('preListSearchInput').value === '');
  check('caixas dos escolhidos continuam marcadas depois de limpar',
    window.document.querySelector('[data-pre-check="' + arroz.id + '"]').checked
    && window.document.querySelector('[data-pre-check="' + banana.id + '"]').checked);
  typeSearch(window, 'banana');
  md.selectPreListGroup('feira');
  const feiraSel = md.preListItems('feira').filter((i) => md.preListSel[i.id]);
  check('"Marcar todos" com busca marca só o que está no resultado',
    feiraSel.length === 1 && feiraSel[0].name === 'Banana', feiraSel.map((i) => i.name).join(','));
  md.clearPreListSearch();
  md.selectPreListGroup('feira');
  check('"Marcar todos" sem busca marca o grupo inteiro',
    md.preListItems('feira').every((i) => md.preListSel[i.id]));
  window.close();
}

console.log('== Regra do dono: desmarcar é só "desta vez não" ==');
{
  const { window, md } = freshDom();
  md.openPreList();
  const cafe = md.db.preList.find((i) => i.name === 'Café');
  md.togglePreListSel(cafe.id, true);
  md.togglePreListSel(cafe.id, false);
  md.closePreList();
  md.openPreList();
  check('desmarcar e reabrir: item continua no catálogo, desmarcado',
    md.db.preList.length === 169 && !!rowOf(window, md, 'Café')
    && !window.document.querySelector('[data-pre-check="' + cafe.id + '"]').checked);
  check('fora do modo edição não há lixeira na pré-lista',
    !window.document.getElementById('preListBody').innerHTML.includes('removePreListItemUi'));
  typeSearch(window, 'cafe');
  check('buscando também não aparece lixeira fora da edição',
    !window.document.getElementById('preListBody').innerHTML.includes('removePreListItemUi'));
  md.togglePreListEditMode();
  check('no Editar pré-lista a lixeira aparece (busca preservada)',
    window.document.getElementById('preListBody').innerHTML.includes('removePreListItemUi')
    && window.document.getElementById('preListSearchInput').value === 'cafe'
    && visibleRows(window).length === 1);
  md.removePreListItemUi(cafe.id);
  check('apagar pede confirmação antes de apagar',
    window.document.getElementById('confirmModal').classList.contains('open')
    && md.db.preList.length === 169);
  window.document.getElementById('confirmYesBtn').click();
  check('confirmando, apaga do catálogo; janela da pré-lista continua aberta e fundo travado',
    md.db.preList.length === 168 && !md.findPreListItem(cafe.id)
    && window.document.getElementById('preListModal').classList.contains('open')
    && window.document.body.classList.contains('modal-open'));
  window.close();
}

console.log('== Adicionar escolhidos sem duplicar, já na lista, edição de qtd/unidade ==');
{
  const { window, md } = freshDom();
  md.addListItem({ name: 'Arroz', qty: 1, unit: 'kg', listType: 'mercado', part: 'mes' });
  md.openPreList();
  typeSearch(window, 'arroz');
  const arrozRow = rowOf(window, md, 'Arroz');
  check('item já na lista sinalizado e desabilitado mesmo buscando',
    arrozRow.textContent.includes('já na lista')
    && arrozRow.querySelector('[data-pre-check]').disabled);
  md.clearPreListSearch();
  const leite = md.db.preList.find((i) => i.name === 'Leite');
  md.updatePreListItem(leite.id, { qty: 12, unit: 'caixinha' });
  md.renderPreListBody();
  md.togglePreListSel(leite.id, true);
  const arroz = md.db.preList.find((i) => i.name === 'Arroz');
  md.togglePreListSel(arroz.id, true);
  const r = md.addPreListSelectedUi();
  const arrozes = md.db.lists.filter((i) => i.name === 'Arroz');
  const leites = md.db.lists.filter((i) => i.name === 'Leite');
  check('adiciona à lista do mês sem duplicar o que já estava',
    r.added.length === 1 && arrozes.length === 1 && leites.length === 1);
  check('quantidade/unidade ajustadas no catálogo valem para a adição',
    leites[0].qty === 12 && leites[0].unit === 'caixinha');
  window.close();
}

console.log('== Conferência da nota: etapas claras, fluxo igual ==');
{
  const { window, md } = freshDom();
  md.openNfceImport();
  let body = window.document.getElementById('nfceBody').innerHTML;
  check('intro mostra as 3 etapas com a 1ª ativa',
    body.includes('Ler a nota') && body.includes('Conferir os itens')
    && body.includes('Guardar no estoque e fechar a compra')
    && body.includes('data-nfce-step="1"') && /nfce-step active" data-nfce-step="1"/.test(body));
  check('intro mantém câmera e alternativa manual',
    body.includes('Abrir a câmera') && body.includes('nfceManualInput'));
  md.nfceReview = md.nfceBuildReview({
    market: 'Mercado Bom', cnpj: '12.345.678/0001-90', date: '2026-12-18', time: '10:00',
    valueToPay: 25.5, discount: 0, surcharge: 0,
    items: [
      { name: 'ARROZ BRANCO 5KG', qty: 1, unit: 'un', price: 20, total: 20 },
      { name: 'LEITE INT 1L', qty: 2, unit: 'un', price: 2.75, total: 5.5 },
    ],
    payments: [{ method: 'pix', amount: 25.5 }],
  }, '25261212345678000190650010000001231000001234', 'https://www.sefaz.pb.gov.br/nfce');
  md.renderNfceReview();
  body = window.document.getElementById('nfceBody').innerHTML;
  check('conferência mostra etapa 1 feita e etapa 2 ativa',
    /nfce-step done" data-nfce-step="1"/.test(body)
    && /nfce-step active" data-nfce-step="2"/.test(body));
  check('seções da conferência nomeadas (Itens da nota / Loja e valores / Como pagou)',
    body.includes('Itens da nota') && body.includes('Loja e valores da nota')
    && body.includes('Como pagou'));
  check('nome abreviado da nota visível e editável, casamento com a pré-lista',
    body.includes('Na nota: ARROZ BRANCO 5KG') && body.includes('data-nfce-name="0"'));
  check('validade sugerida e local continuam na conferência',
    body.includes('data-nfce-expiry="0"') && body.includes('Guardar em'));
  check('nome do mercado editável e lembrado por CNPJ (texto preservado)',
    body.includes('id="nfceMarket"') && body.includes('o app lembra'));
  check('rodapé fixo com total e botão da etapa 3',
    window.document.getElementById('nfceFooterTotal').textContent.includes('R$ 25,50')
    && window.document.getElementById('nfceConfirmBtn').textContent.includes('Guardar no estoque e fechar a compra'));
  const totals = md.nfceReviewTotals(md.nfceReview);
  check('cálculo da conferência inalterado', totals.toPay === 25.5 && totals.count === 2);
  window.close();
}

console.log('== Outras janelas longas: rodapé fixo, título e voltar ==');
{
  const { window, md } = freshDom();
  check('rodapé de ação fixo nas janelas (sticky) sem cobrir o último item (scroll-padding)',
    /\.dialog>\.actions\{position:sticky;bottom:0/.test(HTML)
    && /\.dialog\{[^}]*scroll-padding-bottom/.test(HTML));
  const longModals = ['checkoutModal', 'nextMonthModal', 'recipeImportModal', 'nfceModal', 'preListModal'];
  check('janelas longas com título e rodapé de ação próprios',
    longModals.every((id) => {
      const m = window.document.getElementById(id);
      return m && m.querySelector('.dialog-head h3') && m.querySelector('.dialog > .actions');
    }));
  md.openPreList();
  check('voltar do Android fecha a pré-lista primeiro',
    md.handleAndroidBack() === true
    && !window.document.getElementById('preListModal').classList.contains('open'));
  md.openNfceImport();
  check('voltar do Android fecha a janela da nota',
    md.handleAndroidBack() === true
    && !window.document.getElementById('nfceModal').classList.contains('open'));
  check('sem janela nem detalhe, voltar retorna ao padrão',
    md.handleAndroidBack() === false);
  window.close();
}

console.log('== Dado antigo, nomes do Marcio e versão final ==');
{
  const seed = {
    version: 1,
    settings: { theme: 'feira', monthlyBudget: 800 },
    lists: [{ id: 'l1', name: 'Arroz', qty: 1, unit: 'kg', listType: 'mercado', part: 'mes', state: 'pendente' }],
    preList: [{ id: 'p1', name: 'Café', qty: 2, unit: 'pacote', listType: 'mercado' }],
    stockLots: [], purchases: [], priceHistory: [], recipes: [], products: [],
  };
  const { window, md } = freshDom(seed);
  check('dado antigo abre igual (lista, orçamento e tema)',
    md.db.lists.length === 1 && md.db.settings.monthlyBudget === 800);
  md.openPreList();
  check('catálogo antigo completado para 169 sem perder o item dele',
    md.db.preList.length === 169
    && md.db.preList.find((i) => i.name === 'Café').qty === 2);
  typeSearch(window, 'cafe');
  check('busca acha o item antigo com a quantidade dele',
    visibleRows(window).length === 1
    && rowOf(window, md, 'Café').querySelector('input[type="number"]').value === '2');
  check('nomes do Marcio intactos',
    HTML.includes('Lista do mês') && HTML.includes('O resto deste mês') && HTML.includes('Não tinha'));
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('versão final 2.4.0 / v42 consistente',
    pkg.version === '2.4.0' && /versionCode 42\b/.test(gradle)
    && /versionName "2\.4\.0"/.test(gradle)
    && HTML.includes('Versão 2.4.0 (v42)') && HTML.includes("APP_VERSION='2.4.0'")
    && workflow.includes('name: minha-despensa-nova-v2.4.0')
    && pkg.scripts.test.includes('test-v240.js'));
  check('6 abas principais, sem sétima aba',
    (HTML.match(/\{id:'(inicio|lista|estoque|receitas|precos|ajustes)'/g) || []).length === 6);
  window.close();
}

console.log('\nResultado: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
console.log('v2.4.0 — TODOS OS TESTES PASSARAM');
})();
