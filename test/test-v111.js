/* Testes automatizados — Minha Despensa v1.1.1.
   Duas correções pedidas por Marcio ao testar a v1.1.0:
   1) ÍCONES dos itens: mostarda/maionese estavam com saleiro (🧂, do
      sal), aipim com batata-doce (🍠), salsicha e linguiça calabresa
      com cachorro-quente (🌭). Auditoria completa dos 81 itens do
      catálogo + mapa de palavras-chave: o desenho tem que ser do
      próprio item; sem emoji específico, genérico da família.
   2) PRÉ-LISTA: o ✕ apagava o item do catálogo para sempre, mas para
      ele tirar é só "desta vez não" — o item tem que estar disponível
      de novo ao montar a próxima lista. Agora tirar = desmarcar;
      apagar para sempre só no modo "Editar pré-lista", com lixeira e
      confirmação. Reparo único na atualização: itens originais que o
      ✕ apagou voltam, sem duplicar e preservando itens/edições dele.
   Uso: node test/test-v111.js   (exit 0 = tudo passando) */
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

(async () => {
  console.log('== 1) Ícones citados pelo Marcio ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const ic = md.itemIcon;
    check('aipim não é batata-doce', ic('Aipim') !== ic('Batata-doce'), ic('Aipim'));
    check('aipim é raiz genérica 🫚', ic('Aipim') === '🫚');
    check('batata-doce continua 🍠', ic('Batata-doce') === '🍠');
    check('mostarda não é saleiro', ic('Mostarda') !== '🧂', ic('Mostarda'));
    check('maionese não é saleiro', ic('Maionese') !== '🧂', ic('Maionese'));
    check('sal continua 🧂', ic('Sal') === '🧂');
    check('salsicha não é cachorro-quente', ic('Salsicha') !== '🌭', ic('Salsicha'));
    check('linguiça calabresa não é cachorro-quente', ic('Linguiça calabresa') !== '🌭', ic('Linguiça calabresa'));
    check('linguiça toscana não é cachorro-quente', ic('Linguiça toscana') !== '🌭', ic('Linguiça toscana'));
    window.close();
  }

  console.log('== 2) Auditoria dos 81 itens do catálogo ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const esperado = {
      // Feira
      'Aipim': '🫚', 'Alface': '🥬', 'Alho': '🧄', 'Banana': '🍌',
      'Batata-doce': '🍠', 'Batata inglesa': '🥔', 'Cenoura': '🥕',
      'Cebola': '🧅', 'Cheiro-verde': '🌿', 'Couve': '🥬', 'Laranja': '🍊',
      'Limão': '🍋', 'Mandarina': '🍊', 'Mamão': '🍈', 'Manga': '🥭',
      'Morango congelado': '🍓', 'Pimentão': '🫑', 'Tomate': '🍅', 'Uva': '🍇',
      // Açougue
      'Asinha de frango': '🍗', 'Bisteca suína': '🍖', 'Camarão': '🦐',
      'Costela bovina': '🍖', 'Coxa e sobrecoxa de frango': '🍗',
      'Cupim': '🥩', 'Linguiça calabresa': '🍖', 'Linguiça toscana': '🍖',
      'Peixe': '🐟', 'Peito de frango': '🍗', 'Pernil suíno': '🍖',
      'Picanha': '🥩', 'Ponta de agulha': '🥩',
      // Frios
      'Margarina': '🧈', 'Queijo': '🧀', 'Queijo ralado': '🧀',
      'Requeijão': '🧀', 'Salsicha': '🍖',
      // Mercado
      'Achocolatado': '🍫', 'Açúcar': '🍬', 'Água com gás': '💧',
      'Azeite': '🫗', 'Azeitona': '🫒', 'Arroz': '🍚', 'Aveia': '🌾',
      'Café': '☕', 'Carvão': '🔥', 'Creme de leite': '🥛', 'Ervilha': '🫛',
      'Extrato de tomate': '🥫', 'Farinha de mandioca': '🌾',
      'Farinha de trigo': '🌾', 'Feijão': '🫘',
      'Flocão de milho (cuscuz)': '🍚', 'Ketchup': '🍅',
      'Leite condensado': '🥛', 'Macarrão para lasanha': '🍝',
      'Macarrão para sopa': '🍝', 'Macarrão tradicional': '🍝',
      'Maionese': '🫙', 'Milho verde': '🌽', 'Mostarda': '🫙',
      'Óleo de soja': '🫗', 'Ovos': '🥚', 'Pão': '🍞',
      'Proteína de soja': '🫘', 'Sal': '🧂', 'Whey protein': '🫙',
      // Limpeza da casa
      'Álcool': '🧴', 'Amaciante': '🧴', 'Água sanitária': '🧴',
      'Desinfetante': '🧴', 'Detergente': '🧴', 'Esponja': '🧽',
      'Pano de chão': '🧹', 'Sabão em barra': '🧼', 'Sabão em pó': '🧼',
      'Vassoura': '🧹',
      // Higiene pessoal
      'Creme dental': '🪥', 'Papel higiênico': '🧻', 'Sabonete': '🧼',
      'Shampoo': '🧴',
    };
    check('catálogo tem 169 itens (81 originais + expansão v1.3.0)', md.db.preList.length === 169, String(md.db.preList.length));
    const errados = [];
    md.db.preList.forEach((it) => {
      const got = md.itemIcon(it.name);
      if (!got || got === '🛒') errados.push(it.name + ' sem ícone (' + got + ')');
      else if (esperado[it.name] && got !== esperado[it.name]) {
        errados.push(it.name + ': ' + got + ' ≠ ' + esperado[it.name]);
      }
    });
    check('todo item do catálogo tem ícone próprio (nenhum 🛒 genérico)',
      errados.length === 0, errados.join(' | '));
    check('tabela esperada cobre os 81 originais', Object.keys(esperado).length === 81,
      String(Object.keys(esperado).length));
    // Pop-up mostra os ícones corrigidos (e nenhum cachorro-quente).
    md.openPreList();
    const body = window.document.getElementById('preListBody').innerHTML;
    // v1.2.0: aipim ganhou desenho próprio da biblioteca (aipim.svg).
    check('pop-up sem 🌭 e com o aipim da biblioteca',
      !body.includes('🌭') && body.includes('src="icons/aipim.svg"'));
    md.closePreList();
    window.close();
  }

  console.log('== 3) Mapa de palavras-chave (item digitado) ==');
  {
    const { window } = freshDom();
    const ic = window.__md.itemIcon;
    const casos = {
      'Mandioca': '🫚', 'Macaxeira': '🫚', 'Beterraba': '🫚', 'Inhame': '🫚',
      'Gengibre': '🫚', 'Presunto': '🍖', 'Mortadela': '🍖', 'Salame': '🍖',
      'Bacon': '🥓', 'Tempero': '🫙', 'Caldo de galinha': '🫙',
      'Tempero pronto': '🫙', 'Leite': '🥛', 'Manteiga': '🧈',
      'Chocolate': '🍫', 'Biscoito': '🍪', 'Refrigerante': '🥤',
      'Suco': '🧃', 'Cerveja': '🍺', 'Papel toalha': '🧻',
      'Álcool em gel': '🧴', 'Remédio': '💊', 'Ração': '🐾', 'Vela': '🕯',
      'Pilha': '🔋', 'Lagosta': '🦞', 'Polvo': '🐙', 'Bolo': '🍰',
      'Fermento': '🫙', 'Gelatina': '🍮', 'Bisteca': '🍖', 'Soja': '🫘',
      'Creatina': '🫙', 'Molho de tomate': '🥫', 'Farinha de rosca': '🌾',
      'Cuscuz': '🍚', 'Ketchup': '🍅', 'Extrato de tomate': '🥫',
      'Tomate': '🍅', 'Flocão': '🍚', 'Milho verde': '🌽',
      'Óleo de soja': '🫗', 'Proteína de soja': '🫘',
    };
    const errados = Object.entries(casos)
      .filter(([n, e]) => ic(n) !== e)
      .map(([n, e]) => n + ': ' + ic(n) + ' ≠ ' + e);
    check('itens digitados saem com ícone certo', errados.length === 0, errados.join(' | '));
    check('extrato de tomate ≠ tomate fresco', ic('Extrato de tomate') !== ic('Tomate'));
    check('flocão ≠ milho verde', ic('Flocão de milho (cuscuz)') !== ic('Milho verde'));
    check('farinha de mandioca não é batata-doce', ic('Farinha de mandioca') !== '🍠');
    window.close();
  }

  console.log('== 4) Ícones de categoria inalterados ==');
  {
    const { window } = freshDom();
    const t = window.__md.LIST_TYPES;
    check('feira 🥬 açougue 🥩 frios 🧀 mercado 🛒 limpeza 🧴 farmácia 💊',
      t.feira.icon === '🥬' && t.acougue.icon === '🥩' && t.frios.icon === '🧀'
      && t.mercado.icon === '🛒' && t.limpeza.icon === '🧴' && t.farmacia.icon === '💊');
    window.close();
  }

  console.log('== 5) Pré-lista: tirar é só desmarcar (nada some) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const banana = md.db.preList.find((i) => i.name === 'Banana');
    const arroz = md.db.preList.find((i) => i.name === 'Arroz');
    const picanha = md.db.preList.find((i) => i.name === 'Picanha');
    md.openPreList();
    let body = window.document.getElementById('preListBody').innerHTML;
    check('modo seleção sem ✕ nem lixeira (nada apaga do catálogo)',
      !body.includes('removePreListItemUi') && !body.includes('🗑'));
    check('169 caixas de seleção', window.document.querySelectorAll('[data-pre-check]').length === 169);
    // Marca, tira (desmarca), fecha e reabre: item continua lá.
    md.togglePreListSel(banana.id, true);
    md.togglePreListSel(banana.id, false);
    md.closePreList();
    md.openPreList();
    const cb = window.document.querySelector('[data-pre-check="' + banana.id + '"]');
    check('item tirado continua no catálogo e selecionável ao reabrir',
      !!cb && !cb.disabled && md.db.preList.length === 169);
    // Monta a lista do mês com banana + arroz; reabre: os dois "já na
    // lista", o resto disponível, catálogo inteiro.
    md.togglePreListSel(banana.id, true);
    md.togglePreListSel(arroz.id, true);
    const r = md.addPreListSelectedUi();
    check('escolhidos entraram na lista do mês', r.added.length === 2);
    md.openPreList();
    body = window.document.getElementById('preListBody').innerHTML;
    const cbPicanha = window.document.querySelector('[data-pre-check="' + picanha.id + '"]');
    check('ao montar nova lista, todos os itens estão disponíveis de novo',
      md.db.preList.length === 169 && !!cbPicanha && !cbPicanha.disabled
      && body.includes('já na lista'));
    md.closePreList();
    window.close();
  }

  console.log('== 6) Apagar para sempre: só no modo de edição, com confirmação ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const vassoura = md.db.preList.find((i) => i.name === 'Vassoura');
    md.openPreList();
    check('abre no modo seleção', md.preListEditMode === false);
    md.togglePreListEditMode();
    let body = window.document.getElementById('preListBody').innerHTML;
    check('modo edição mostra a lixeira', md.preListEditMode === true && body.includes('🗑'));
    // Cancelar a confirmação mantém o item.
    md.removePreListItemUi(vassoura.id);
    check('apagar pede confirmação (item continua)',
      window.document.getElementById('confirmModal').classList.contains('open')
      && md.db.preList.some((i) => i.name === 'Vassoura'));
    window.document.querySelector('#confirmModal .btn.secondary').click();
    check('cancelar mantém o item no catálogo',
      md.db.preList.some((i) => i.name === 'Vassoura') && md.db.preList.length === 169);
    // Confirmar apaga.
    md.removePreListItemUi(vassoura.id);
    window.document.getElementById('confirmYesBtn').click();
    check('confirmando, apaga para sempre',
      !md.db.preList.some((i) => i.name === 'Vassoura') && md.db.preList.length === 168);
    md.closePreList();
    md.openPreList();
    check('reabrir volta ao modo seleção', md.preListEditMode === false);
    md.closePreList();
    window.close();
  }

  console.log('== 7) Reparo único na atualização (itens do ✕ voltam) ==');
  {
    // Simula dados da v1.1.0: sem a flag, com itens apagados pelo ✕,
    // um item cadastrado pelo usuário e uma quantidade editada.
    const { window } = freshDom();
    const md = window.__md;
    md.addPreListItem({ name: 'Leite fermentado', qty: 6, unit: 'un', listType: 'mercado' });
    md.updatePreListItem(md.db.preList.find((i) => i.name === 'Banana').id, { qty: 5 });
    ['Vassoura', 'Salsicha', 'Aipim', 'Mostarda'].forEach((n) => {
      md.removePreListItem(md.db.preList.find((i) => i.name === n).id);
    });
    const savedObj = JSON.parse(window.localStorage.getItem('minhaDespensa_v1'));
    delete savedObj.preListRepairV111; // como a v1.1.0 salvava
    window.close();

    const { window: w2 } = freshDom({ minhaDespensa_v1: JSON.stringify(savedObj) });
    const md2 = w2.__md;
    check('itens apagados pelo ✕ voltaram', ['Vassoura', 'Salsicha', 'Aipim', 'Mostarda']
      .every((n) => md2.db.preList.some((i) => i.name === n)));
    check('sem duplicar: catálogo completo + Leite fermentado do usuário = 170',
      md2.db.preList.length === 170, String(md2.db.preList.length));
    check('item do usuário preservado', md2.db.preList.some((i) => i.name === 'Leite fermentado' && i.qty === 6));
    check('edição do usuário preservada (Banana qty 5)',
      md2.db.preList.find((i) => i.name === 'Banana').qty === 5);
    check('aipim volta na posição original da Feira',
      md2.preListItems('feira')[0].name === 'Aipim');
    check('flag do reparo marcada', md2.db.preListRepairV111 === true);
    // Exclusão explícita depois do reparo não é desfeita ao reabrir.
    md2.removePreListItem(md2.db.preList.find((i) => i.name === 'Vassoura').id);
    const saved2 = w2.localStorage.getItem('minhaDespensa_v1');
    w2.close();
    const { window: w3 } = freshDom({ minhaDespensa_v1: saved2 });
    check('reparo é único: exclusão explícita posterior é respeitada',
      !w3.__md.db.preList.some((i) => i.name === 'Vassoura')
      && w3.__md.db.preList.length === 169);
    w3.close();
  }
  {
    // Catálogo esvaziado pelo ✕ na v1.1.0 (sem nenhuma das flags):
    // reparo restaura os 81 originais e a expansão v1.3.0 soma os novos.
    const { window } = freshDom();
    const obj = JSON.parse(window.localStorage.getItem('minhaDespensa_v1') || '{}');
    obj.preList = [];
    delete obj.preListRepairV111;
    delete obj.preListExpansionV130;
    window.close();
    const { window: w2 } = freshDom({ minhaDespensa_v1: JSON.stringify(obj) });
    check('catálogo vazio da v1.1.0 é restaurado (reparo + expansão)',
      w2.__md.db.preList.length === 169, String(w2.__md.db.preList.length));
    w2.close();
  }

  console.log('== 8) Backup com a flag do reparo ==');
  {
    // Round-trip: exclusão explícita não ressuscita ao importar.
    const { window } = freshDom();
    const md = window.__md;
    md.addListItem({ name: 'Café', listType: 'mercado' });
    md.removePreListItem(md.db.preList.find((i) => i.name === 'Vassoura').id);
    const backup = md.buildBackupData();
    check('backup carrega a flag do reparo', backup.preListRepairV111 === true);
    window.close();
    const { window: w2 } = freshDom();
    const r = w2.__md.mergeBackupData(JSON.parse(JSON.stringify(backup)), {});
    check('round-trip: exclusão explícita respeitada (Vassoura fora)',
      r.ok === true && !w2.__md.db.preList.some((i) => i.name === 'Vassoura')
      && w2.__md.db.preList.length === 168, JSON.stringify(r));
    w2.close();
    // Backup antigo (sem flag, com item faltando): reparo na importação.
    const old = JSON.parse(JSON.stringify(backup));
    delete old.preListRepairV111;
    old.preList = old.preList.filter((i) => i.name !== 'Aipim');
    const { window: w3 } = freshDom();
    const r3 = w3.__md.mergeBackupData(old, {});
    check('backup antigo sem flag passa pelo reparo (Aipim e Vassoura voltam)',
      r3.ok === true && w3.__md.db.preList.some((i) => i.name === 'Aipim')
      && w3.__md.db.preList.some((i) => i.name === 'Vassoura')
      && w3.__md.db.preList.length === 169, JSON.stringify(r3));
    w3.close();
  }

  console.log('== Versão ==');
  {
    check('rodapé marca Versão 2.4.0 (v42)', HTML.includes('Versão 2.4.0 (v42)'));
    check('APP_VERSION 2.4.0', /var APP_VERSION='2\.4\.0'/.test(HTML));
  }

  console.log('');
  if (fail === 0) console.log('Resultado: ' + pass + ' passaram, 0 falharam.\nv1.1.1 — TODOS OS TESTES PASSARAM');
  else { console.log('Resultado: ' + pass + ' passaram, ' + fail + ' falharam: ' + failures.join(' | ')); process.exit(1); }
})();
