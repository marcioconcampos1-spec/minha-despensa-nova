/* Testes automatizados — Minha Despensa v2.3.4 (Fase 3 de 9 da
   reorganização de layout: LINHAS DA LISTA).
   Leitura primeiro, edição ao tocar: a linha normal mostra desenho,
   nome, quantidade + unidade, preço previsto, caixa de marcar, lápis
   evidente e selo discreto da classificação; tocar no lápis (ou no
   nome/detalhe) expande a edição completa na própria linha, com
   todos os campos que já existiam, salvando igual. Informações
   secundárias (preço por unidade, sugestão, alternativa) ficam na
   edição; alerta importante continua visível na leitura. No Modo
   mercado, linha grande e limpa com "Não tinha" visível numa
   segunda linha menor dentro do item, sem Remover e sem formulário.
   Marcar/desmarcar, ordem (marcado vai para o final), corredor,
   fechamento e cálculos idênticos. Nomes do Marcio intactos.
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real.
   Uso: node test/test-v234.js   (exit 0 = tudo passando) */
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
function rows(window) {
  return [...window.document.querySelectorAll('#main .list-sec .item-row')];
}
function rowByName(window, name) {
  return rows(window).find((r) => r.querySelector('.lname').textContent === name);
}
function rowNames(window) {
  return rows(window).map((r) => r.querySelector('.lname').textContent).join(',');
}
function fireChange(window, el, value) {
  el.value = value;
  el.dispatchEvent(new window.Event('change', { bubbles: true }));
}
function seedBasic(md) {
  const arroz = md.addListItem({ name: 'Arroz', qty: 2, unit: 'pacote', price: 10, listType: 'mercado', part: 'mes', priority: 'essencial', corridor: '3' }).item;
  const feijao = md.addListItem({ name: 'Feijão', qty: 1, unit: 'pacote', price: 8, listType: 'mercado', part: 'mes' }).item;
  const leite = md.addListItem({ name: 'Leite', qty: 1, unit: 'caixinha', listType: 'mercado', part: 'resto' }).item;
  return { arroz, feijao, leite };
}

console.log('== Linha de leitura: desenho, nome, quantidade, preço, caixa e lápis ==');
{
  const { window, md } = freshDom();
  seedBasic(md);
  md.goPage('lista');
  const arroz = rowByName(window, 'Arroz');
  check('linha de leitura existe com desenho do item e nome',
    !!arroz && !!arroz.querySelector('.item-read .lic')
    && arroz.querySelector('.item-read .lic').innerHTML.length > 0
    && arroz.querySelector('.lname').textContent === 'Arroz');
  check('detalhe mostra quantidade + unidade e preço previsto total',
    arroz.querySelector('.item-detail').textContent.includes('2 pacote')
    && arroz.querySelector('.item-detail').textContent.includes('previsto R$ 20,00'));
  check('corredor continua visível no detalhe',
    arroz.querySelector('.item-detail').textContent.includes('Corredor 3'));
  check('classificação como selo discreto ao lado do nome',
    arroz.querySelector('.priority-seal').textContent === 'Essencial');
  check('caixa de marcar e lápis evidente (44px, com nome acessível)',
    !!arroz.querySelector('.item-read input.check')
    && arroz.querySelector('.edit-btn').textContent.includes('✏️')
    && arroz.querySelector('.edit-btn').getAttribute('aria-label') === 'Editar Arroz'
    && /\.edit-btn\{flex:none;width:44px;height:44px/.test(HTML)
    && /\.item-read \.check-wrap\{[^}]*width:44px;height:44px/.test(HTML));
  check('leitura sem formulário: nenhum campo editável fora da edição recolhida',
    arroz.querySelectorAll('.item-read input:not(.check), .item-read select').length === 0
    && arroz.querySelector('.item-edit').hidden === true
    && /\.item-edit\[hidden\]\{display:none\}/.test(HTML));
  const leite = rowByName(window, 'Leite');
  check('sem preço previsto, detalhe diz "sem preço conhecido" (como já era)',
    leite.querySelector('.item-detail').textContent.includes('1 caixinha')
    && leite.querySelector('.item-detail').textContent.includes('sem preço conhecido'));
  check('nomes do Marcio intactos na tela',
    window.document.getElementById('main').innerHTML.includes('<h3>Lista do mês</h3>')
    && window.document.getElementById('main').innerHTML.includes('<h3>O resto deste mês</h3>'));
  window.close();
}

console.log('== Lápis expande e fecha a edição na própria linha ==');
{
  const { window, md } = freshDom();
  const { arroz, feijao } = seedBasic(md);
  md.goPage('lista');
  rowByName(window, 'Arroz').querySelector('.edit-btn').click();
  let row = rowByName(window, 'Arroz');
  check('toque no lápis expande a edição na linha (aria-expanded)',
    md.editingListItemId === arroz.id
    && row.querySelector('.item-edit').hidden === false
    && row.classList.contains('editing')
    && row.querySelector('.edit-btn').getAttribute('aria-expanded') === 'true');
  check('edição completa: quantidade, unidade, preço e classificação com valores',
    row.querySelector('[aria-label="Quantidade de Arroz"]').value === '2'
    && row.querySelector('[aria-label="Unidade de Arroz"]').value === 'pacote'
    && row.querySelector('[aria-label="Preço de Arroz"]').value === '10'
    && row.querySelector('[aria-label="Classificação de Arroz"]').value === 'essencial');
  check('informações secundárias na edição (preço por unidade)',
    row.querySelector('.item-edit .ppu').textContent.includes('Preço por unidade: R$ 5,00/pacote'));
  check('ações da edição: Não tinha, Fechar edição e Remover (longe, com texto)',
    row.querySelector('.item-edit-actions').textContent.includes('Não tinha')
    && row.querySelector('.item-edit-actions').textContent.includes('Fechar edição')
    && row.querySelector('.item-edit-actions .remove-btn').textContent === 'Remover');
  // tocar no nome/detalhe de outro item expande ele e fecha o anterior
  rowByName(window, 'Feijão').querySelector('.item-main').click();
  check('toque no nome/detalhe expande; um item editando de cada vez',
    md.editingListItemId === feijao.id
    && rowByName(window, 'Feijão').querySelector('.item-edit').hidden === false
    && rowByName(window, 'Arroz').querySelector('.item-edit').hidden === true);
  // fechar pelo botão e pelo lápis
  [...rowByName(window, 'Feijão').querySelectorAll('.item-edit-actions .rowbtn')]
    .find((b) => b.textContent === 'Fechar edição').click();
  check('"Fechar edição" volta à leitura',
    md.editingListItemId === ''
    && rowByName(window, 'Feijão').querySelector('.item-edit').hidden === true);
  rowByName(window, 'Arroz').querySelector('.edit-btn').click();
  rowByName(window, 'Arroz').querySelector('.edit-btn').click();
  check('lápis abre e fecha (alterna)',
    md.editingListItemId === ''
    && rowByName(window, 'Arroz').querySelector('.item-edit').hidden === true);
  window.close();
}

console.log('== Editar salva igual (mesma lógica e validação) ==');
{
  const { window, md } = freshDom();
  const { arroz } = seedBasic(md);
  md.goPage('lista');
  rowByName(window, 'Arroz').querySelector('.edit-btn').click();
  let row = rowByName(window, 'Arroz');
  fireChange(window, row.querySelector('[aria-label="Quantidade de Arroz"]'), '3');
  check('quantidade salva e detalhe recalcula o previsto; edição continua aberta',
    md.findListItem(arroz.id).qty === 3
    && rowByName(window, 'Arroz').querySelector('.item-detail').textContent.includes('3 pacote')
    && rowByName(window, 'Arroz').querySelector('.item-detail').textContent.includes('previsto R$ 30,00')
    && md.editingListItemId === arroz.id);
  row = rowByName(window, 'Arroz');
  fireChange(window, row.querySelector('[aria-label="Unidade de Arroz"]'), 'kg');
  check('unidade salva', md.findListItem(arroz.id).unit === 'kg'
    && rowByName(window, 'Arroz').querySelector('.item-detail').textContent.includes('3 kg'));
  row = rowByName(window, 'Arroz');
  fireChange(window, row.querySelector('[aria-label="Preço de Arroz"]'), '12.5');
  check('preço salva pela mesma lógica (priceChanged) e total acompanha',
    md.findListItem(arroz.id).price === 12.5
    && md.listTotal('mercado', 'mes', false) === 45.5);
  row = rowByName(window, 'Arroz');
  fireChange(window, row.querySelector('[aria-label="Quantidade de Arroz"]'), '0');
  check('validação igual: quantidade 0 não apaga a quantidade',
    md.findListItem(arroz.id).qty === 3);
  row = rowByName(window, 'Arroz');
  fireChange(window, row.querySelector('[aria-label="Classificação de Arroz"]'), 'opcional');
  check('classificação salva, selo acompanha e fica guardada no produto',
    md.findListItem(arroz.id).priority === 'opcional'
    && rowByName(window, 'Arroz').querySelector('.priority-seal').textContent === 'Opcional'
    && md.productByName('Arroz').priority === 'opcional');
  window.close();
}
{
  const { window, md } = freshDom();
  const sabao = md.addListItem({ name: 'Sabão em pó', qty: 1, unit: 'pacote', price: 15, listType: 'limpeza', part: 'mes' }).item;
  md.goPage('lista');
  md.setListTab('limpeza');
  rowByName(window, 'Sabão em pó').querySelector('.edit-btn').click();
  const row = rowByName(window, 'Sabão em pó');
  check('Limpeza: subdivisão continua editável na linha expandida',
    !!row.querySelector('[aria-label="Subdivisão de Sabão em pó"]'));
  fireChange(window, row.querySelector('[aria-label="Subdivisão de Sabão em pó"]'), 'higiene');
  check('subdivisão salva igual', md.findListItem(sabao.id).subgroup === 'higiene');
  window.close();
}

console.log('== Alerta importante visível na leitura; secundário na edição ==');
{
  const { window, md } = freshDom();
  md.upsertProduct({ name: 'Azeite', unit: 'garrafa', ceiling: 20 });
  md.addListItem({ name: 'Azeite', qty: 1, unit: 'garrafa', price: 30, listType: 'mercado', part: 'mes' });
  md.goPage('lista');
  const row = rowByName(window, 'Azeite');
  check('alerta de teto aparece na leitura, sem precisar expandir',
    row.querySelector('.item-read .warnline') !== null
    && row.querySelector('.item-read .warnline').textContent.includes('Acima do teto de R$ 20,00'));
  check('preço por unidade só na edição expandida',
    row.querySelector('.item-read .ppu') === null
    && row.querySelector('.item-edit .ppu').textContent.includes('R$ 30,00/garrafa'));
  window.close();
}

console.log('== Marcar/desmarcar, ordem e corredor idênticos ==');
{
  const { window, md } = freshDom();
  seedBasic(md);
  md.goPage('lista');
  check('ordem inicial de cadastro', rowNames(window) === 'Arroz,Feijão,Leite');
  rowByName(window, 'Arroz').querySelector('input.check').click();
  check('marcar pela caixa: marcado vai para o final da seção',
    md.db.lists[0].state === 'pego' && rowNames(window) === 'Feijão,Arroz,Leite');
  rowByName(window, 'Arroz').querySelector('input.check').click();
  check('desmarcar devolve à posição original',
    md.db.lists[0].state === 'pendente' && rowNames(window) === 'Arroz,Feijão,Leite');
  // "Não tinha" fica com os não marcados
  rowByName(window, 'Feijão').querySelector('.edit-btn').click();
  [...rowByName(window, 'Feijão').querySelectorAll('.item-edit-actions .rowbtn')]
    .find((b) => b.textContent === 'Não tinha').click();
  rowByName(window, 'Arroz').querySelector('input.check').click();
  check('"Não tinha" fica com os não marcados (não afunda com o marcado)',
    rowNames(window) === 'Feijão,Arroz,Leite'
    && md.db.lists.find((i) => i.name === 'Feijão').state === 'nao-tinha');
  check('item "Não tinha" oferece "Voltar para a lista" na edição',
    rowByName(window, 'Feijão').querySelector('.item-edit-actions').textContent.includes('Voltar para a lista'));
  window.close();
}
{
  const { window, md } = freshDom();
  md.addListItem({ name: 'Arroz', qty: 1, unit: 'pacote', price: 10, listType: 'mercado', corridor: '5' });
  md.addListItem({ name: 'Feijão', qty: 1, unit: 'pacote', price: 8, listType: 'mercado', corridor: '2' });
  md.addListItem({ name: 'Leite', qty: 1, unit: 'caixinha', price: 6, listType: 'mercado', corridor: '2' });
  md.goPage('lista');
  md.toggleSortCorridor();
  check('ordenar por corredor vale para os abertos',
    rowNames(window) === 'Feijão,Leite,Arroz');
  rowByName(window, 'Feijão').querySelector('input.check').click();
  check('com corredor ligado, marcado continua indo para o final',
    rowNames(window) === 'Leite,Arroz,Feijão');
  window.close();
}

console.log('== Modo mercado: linha limpa com "Não tinha" visível no item ==');
{
  const { window, md } = freshDom();
  const { arroz, feijao } = seedBasic(md);
  md.goPage('lista');
  rowByName(window, 'Arroz').querySelector('.edit-btn').click();
  md.toggleMarketMode();
  const html = window.document.getElementById('main').innerHTML;
  const row = rowByName(window, 'Arroz');
  check('Modo mercado: sem formulário, sem lápis e sem Remover na linha',
    md.marketMode === true && md.editingListItemId === ''
    && row.querySelector('.item-edit') === null
    && row.querySelector('.edit-btn') === null
    && !html.includes('>Remover</button>')
    && row.querySelectorAll('input:not(.check), select').length === 0);
  check('"Não tinha" visível numa segunda linha menor dentro do item',
    !!row.querySelector('.market-notfound .notfound-btn')
    && row.querySelector('.market-notfound .notfound-btn').textContent === 'Não tinha'
    && /body\.market-mode \.list-row \.rowbtn\.notfound-btn\{display:inline-flex/.test(HTML)
    && /\.market-notfound \.rowbtn\{min-height:44px/.test(HTML));
  check('leitura continua completa no mercado (nome, quantidade, preço)',
    row.querySelector('.lname').textContent === 'Arroz'
    && row.querySelector('.item-detail').textContent.includes('2 pacote')
    && row.querySelector('.item-detail').textContent.includes('previsto R$ 20,00'));
  // tocar na linha marca; tocar de novo desmarca
  row.querySelector('.item-main').click();
  check('toque na linha marca (1 toque, como já era)',
    md.findListItem(arroz.id).state === 'pego');
  rowByName(window, 'Arroz').querySelector('.item-main').click();
  check('toque de novo desmarca', md.findListItem(arroz.id).state === 'pendente');
  // caixa de marcar no mercado marca uma vez só (sem alternar duas vezes)
  rowByName(window, 'Arroz').querySelector('input.check').click();
  check('caixa de marcar no mercado alterna uma vez só',
    md.findListItem(arroz.id).state === 'pego');
  rowByName(window, 'Arroz').querySelector('input.check').click();
  // "Não tinha" registra a falta sem remover e sem marcar como pego
  rowByName(window, 'Feijão').querySelector('.notfound-btn').click();
  check('"Não tinha" no mercado registra a falta sem remover o item',
    md.findListItem(feijao.id) !== null
    && md.findListItem(feijao.id).state === 'nao-tinha'
    && md.notFoundItems().length === 1
    && md.marketMode === true);
  check('item que faltou oferece "Voltar para a lista" no próprio item',
    rowByName(window, 'Feijão').querySelector('.notfound-btn').textContent === 'Voltar para a lista');
  rowByName(window, 'Feijão').querySelector('.notfound-btn').click();
  check('"Voltar para a lista" desfaz a falta sem sair do Modo mercado',
    md.findListItem(feijao.id).state === 'pendente' && md.marketMode === true);
  md.toggleMarketMode();
  check('fora do Modo mercado, Remover volta (dentro da edição, com texto)',
    window.document.getElementById('main').innerHTML.includes('>Remover</button>')
    && !!rowByName(window, 'Arroz').querySelector('.item-edit .remove-btn'));
  window.close();
}

console.log('== Remover fora do Modo mercado funciona como já era ==');
{
  const { window, md } = freshDom();
  const { feijao } = seedBasic(md);
  md.goPage('lista');
  rowByName(window, 'Feijão').querySelector('.edit-btn').click();
  rowByName(window, 'Feijão').querySelector('.remove-btn').click();
  check('Remover tira o item da lista e os outros ficam',
    md.findListItem(feijao.id) === null && md.db.lists.length === 2
    && rowNames(window) === 'Arroz,Leite');
  window.close();
}

console.log('== Fechamento, total dos marcados e cálculo inalterados ==');
{
  const { window, md } = freshDom();
  seedBasic(md);
  md.toggleListItem(md.db.lists[0].id);
  md.goPage('lista');
  const html = window.document.getElementById('main').innerHTML;
  check('barra fixa com total previsto, estimativa e marcados iguais',
    html.includes('class="sticky-checkout"')
    && html.includes('Total previsto: R$ 28,00')
    && html.includes('Marcados (1): R$ 20,00')
    && html.includes('✅ Fechar compra'));
  check('cálculo inalterado (total, marcados e estimativa)',
    md.listTotal('mercado', null, false) === 28
    && md.listTotal('mercado', null, true) === 20
    && md.listBudgetSummary('mercado').estimated === 28);
  md.openCheckout();
  check('Fechar compra abre a conferência como já era',
    window.document.getElementById('checkoutModal').classList.contains('open'));
  window.close();
}

console.log('== Dado antigo abre igual na linha nova ==');
{
  const old = {
    settings: { ownerName: 'Marcio', monthlyBudget: 300 },
    lists: [
      { id: 'old1', name: 'Arroz', listType: 'mercado', part: 'mes', qty: 1, unit: 'un', price: 10, state: 'pego' },
      { id: 'old2', name: 'Leite', listType: 'mercado', part: 'resto', qty: 2, unit: 'caixinha', price: 0, state: 'nao-tinha' },
    ],
  };
  const { window, md } = freshDom({ minhaDespensa_v1: JSON.stringify(old) });
  md.goPage('lista');
  const arroz = rowByName(window, 'Arroz');
  check('item antigo marcado abre marcado, com selo padrão e detalhe',
    !!arroz && arroz.querySelector('input.check').checked === true
    && arroz.querySelector('.priority-seal').textContent === 'Necessário'
    && arroz.querySelector('.item-detail').textContent.includes('previsto R$ 10,00'));
  check('item antigo "não tinha" abre no resto, sem sumir',
    md.db.lists[1].state === 'nao-tinha' && !!rowByName(window, 'Leite')
    && rowNames(window) === 'Arroz,Leite');
  check('identificadores antigos preservados (un, mes/resto, nao-tinha)',
    md.db.lists[0].unit === 'un' && md.db.lists[0].part === 'mes'
    && md.db.lists[1].part === 'resto');
  window.close();
}

console.log('== Versão 2.3.9 / v41 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.3.9 e npm test inclui esta suíte',
    pkg.version === '2.3.9' && pkg.scripts.test.includes('test-v234.js'));
  check('build.gradle versionCode 41 / versionName 2.3.9',
    /versionCode 41\b/.test(gradle) && /versionName "2\.3\.9"/.test(gradle));
  check('rodapé e APP_VERSION 2.3.9 (v41)',
    HTML.includes('Versão 2.3.9 (v41)') && HTML.includes("APP_VERSION='2.3.9'"));
  check('artefato do workflow minha-despensa-nova-v2.3.9',
    workflow.includes('name: minha-despensa-nova-v2.3.9'));
}

console.log('');
console.log('v2.3.4 (Fase 3 — linhas da Lista): ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
