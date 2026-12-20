/* Testes automatizados — Minha Despensa v1.3.0.
   Feedback de Marcio sobre a v1.2.0: linguiça, salsicha e peito de
   frango refeitos; mamão fechado (revogou o cortado); ícones novos
   para cupim (marmorizado), picanha (capinha de gordura), óleo de
   soja e azeite (garrafas de verdade); e EXPANSÃO da pré-lista com
   permissão expressa ("você pode adicionar outras frutas. aumente
   essa lista. Como coentro, salsa... eu estou te dando a permissão
   para criar mais"): 88 itens novos somados aos 81 originais, sem
   duplicar e preservando edições/exclusões (flag preListExpansionV130).
   Uso: node test/test-v130.js   (exit 0 = tudo passando) */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');
const ICONS_DIR = path.join(ROOT, 'www', 'icons');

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

/* Itens com ícone próprio da biblioteca no catálogo expandido
   (103 itens, 102 arquivos — linguiça calabresa e toscana compartilham). */
const BIBLIOTECA = {
  // Originais (v1.2.0 + cupim/picanha/azeite/óleo na v1.3.0)
  'Aipim': 'aipim', 'Mandarina': 'tangerina', 'Mamão': 'mamao',
  'Asinha de frango': 'asinha-frango',
  'Coxa e sobrecoxa de frango': 'coxa-sobrecoxa',
  'Peito de frango': 'peito-frango', 'Cupim': 'cupim', 'Picanha': 'picanha',
  'Linguiça calabresa': 'linguica', 'Linguiça toscana': 'linguica',
  'Margarina': 'margarina', 'Queijo ralado': 'queijo-ralado',
  'Requeijão': 'requeijao', 'Salsicha': 'salsicha',
  'Achocolatado': 'achocolatado', 'Açúcar': 'acucar',
  'Água com gás': 'agua-com-gas', 'Azeite': 'azeite', 'Carvão': 'carvao',
  'Creme de leite': 'creme-de-leite',
  'Farinha de mandioca': 'farinha-mandioca',
  'Farinha de trigo': 'farinha-trigo',
  'Flocão de milho (cuscuz)': 'flocao-milho',
  'Ketchup': 'ketchup', 'Leite condensado': 'leite-condensado',
  'Macarrão para lasanha': 'macarrao-lasanha',
  'Macarrão para sopa': 'macarrao-sopa',
  'Macarrão tradicional': 'macarrao-tradicional',
  'Maionese': 'maionese', 'Mostarda': 'mostarda',
  'Óleo de soja': 'oleo-de-soja',
  'Proteína de soja': 'proteina-soja', 'Whey protein': 'whey-protein',
  'Álcool': 'alcool', 'Amaciante': 'amaciante',
  'Água sanitária': 'agua-sanitaria', 'Desinfetante': 'desinfetante',
  'Detergente': 'detergente', 'Pano de chão': 'pano-de-chao',
  'Sabão em pó': 'sabao-em-po', 'Creme dental': 'creme-dental',
  // Expansão v1.3.0 — feira
  'Abóbora': 'abobora', 'Abobrinha': 'abobrinha', 'Beterraba': 'beterraba',
  'Chuchu': 'chuchu', 'Coentro': 'coentro', 'Couve-flor': 'couve-flor',
  'Goiaba': 'goiaba', 'Inhame': 'inhame', 'Quiabo': 'quiabo',
  'Repolho': 'repolho', 'Salsa': 'salsa', 'Vagem': 'vagem',
  // Expansão — açougue
  'Costelinha suína': 'costelinha-suina', 'Fígado': 'figado',
  'Frango inteiro': 'frango-inteiro', 'Músculo': 'musculo',
  // Expansão — frios
  'Iogurte': 'iogurte', 'Mortadela': 'mortadela', 'Mussarela': 'mussarela',
  'Presunto': 'presunto', 'Queijo coalho': 'queijo-coalho',
  'Queijo minas': 'queijo-minas', 'Salame': 'salame',
  // Expansão — mercado
  'Atum em lata': 'atum-lata', 'Canela': 'canela', 'Chá': 'cha',
  'Coco ralado': 'coco-ralado', 'Colorau': 'colorau', 'Cominho': 'cominho',
  'Farinha de rosca': 'farinha-rosca', 'Fermento': 'fermento',
  'Gelatina': 'gelatina', 'Goiabada': 'goiabada', 'Leite': 'leite',
  'Leite em pó': 'leite-em-po', 'Lentilha': 'lentilha',
  'Milho de pipoca': 'milho-pipoca', 'Molho de tomate': 'molho-tomate',
  'Orégano': 'oregano', 'Pimenta-do-reino': 'pimenta-do-reino',
  'Polvilho': 'polvilho', 'Refrigerante': 'refrigerante',
  'Sardinha em lata': 'sardinha-lata', 'Tapioca (goma)': 'tapioca',
  'Vinagre': 'vinagre',
  // Expansão — farmácia, limpeza e higiene
  'Gaze': 'gaze', 'Desengordurante': 'desengordurante',
  'Flanela': 'flanela', 'Inseticida': 'inseticida',
  'Limpa-vidros': 'limpa-vidros', 'Palha de aço': 'palha-de-aco',
  'Papel toalha': 'papel-toalha', 'Saco de lixo': 'saco-de-lixo',
  'Absorvente': 'absorvente', 'Algodão': 'algodao',
  'Condicionador': 'condicionador', 'Cotonete': 'cotonete',
  'Desodorante': 'desodorante', 'Fio dental': 'fio-dental',
  'Hidratante': 'hidratante', 'Lenço umedecido': 'lenco-umedecido',
  'Protetor solar': 'protetor-solar',
};

(async () => {
  console.log('== 1) Catálogo expandido (169 itens) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('catálogo tem 169 itens (81 originais + 88 novos)',
      md.db.preList.length === 169, String(md.db.preList.length));
    check('Feira 42, Açougue 24, Frios 14, Mercado 56, Farmácia 2',
      md.preListItems('feira').length === 42 && md.preListItems('acougue').length === 24
      && md.preListItems('frios').length === 14 && md.preListItems('mercado').length === 56
      && md.preListItems('farmacia').length === 2);
    check('Limpeza 31 = 17 casa + 14 higiene',
      md.preListItems('limpeza').length === 31
      && md.preListItems('limpeza', 'casa').length === 17
      && md.preListItems('limpeza', 'higiene').length === 14);
    const nomes = md.db.preList.map((i) => i.name);
    check('coentro, salsa e mais frutas entraram (pedido dele)',
      ['Coentro', 'Salsa', 'Abacaxi', 'Maçã', 'Melancia', 'Melão', 'Morango',
       'Pera', 'Kiwi', 'Goiaba'].every((n) => nomes.includes(n)));
    check('sal e açúcar não duplicaram',
      nomes.filter((n) => n === 'Sal').length === 1
      && nomes.filter((n) => n === 'Açúcar').length === 1);
    check('sem nomes duplicados no mesmo tipo',
      new Set(md.db.preList.map((i) => i.listType + '|' + i.name.toLowerCase())).size === 169);
    // Originais intactos: nome/quantidade/unidade/tipo/subgrupo da semente.
    const seedRows = [];
    const pushSeed = (lt, sg, rows) => (rows || []).forEach((r) => seedRows.push([r[0], r[1], r[2], lt, sg]));
    pushSeed('feira', '', md.PRELIST_SEED.feira);
    pushSeed('acougue', '', md.PRELIST_SEED.acougue);
    pushSeed('frios', '', md.PRELIST_SEED.frios);
    pushSeed('mercado', '', md.PRELIST_SEED.mercado);
    pushSeed('limpeza', 'casa', md.PRELIST_SEED.limpeza_casa);
    pushSeed('limpeza', 'higiene', md.PRELIST_SEED.limpeza_higiene);
    const intactos = seedRows.every(([n, q, u, lt, sg]) => {
      const it = md.db.preList.find((i) => i.name === n && i.listType === lt);
      return it && it.qty === q && it.unit === u && (it.subgroup || '') === sg;
    });
    check('81 originais intactos (nome/quantidade/unidade/categoria)', intactos);
    window.close();
  }

  console.log('== 2) Associação item → ícone nos 169 ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('tabela da biblioteca cobre 103 itens', Object.keys(BIBLIOTECA).length === 103);
    const errados = [];
    let comBiblioteca = 0, comEmoji = 0;
    md.db.preList.forEach((it) => {
      const f = md.iconLibraryFile(it.name);
      const html = md.itemIconHtml(it.name);
      if (BIBLIOTECA[it.name]) {
        comBiblioteca++;
        if (f !== BIBLIOTECA[it.name]) errados.push(it.name + ': arquivo ' + f + ' ≠ ' + BIBLIOTECA[it.name]);
        if (!html.includes('src="icons/' + BIBLIOTECA[it.name] + '.svg"')) {
          errados.push(it.name + ': itemIconHtml não aponta para o SVG');
        }
      } else {
        comEmoji++;
        if (f !== null) errados.push(it.name + ': devia reaproveitar emoji, veio ' + f);
        if (!html || html === '🛒' || html.includes('<img')) {
          errados.push(it.name + ': emoji reaproveitado inválido (' + html + ')');
        }
      }
    });
    check('103 itens com ícone próprio, 66 com emoji reaproveitado',
      comBiblioteca === 103 && comEmoji === 66, comBiblioteca + '/' + comEmoji);
    check('associação correta nos 169', errados.length === 0, errados.join(' | '));
    window.close();
  }

  console.log('== 3) Arquivos da biblioteca (102 SVG válidos, sem órfãos) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const arquivos = fs.readdirSync(ICONS_DIR).filter((f) => f.endsWith('.svg')).sort();
    const referenciados = [...new Set(md.ICON_LIBRARY_RULES.filter((r) => r.icon).map((r) => r.icon))].sort();
    check('102 arquivos SVG na biblioteca', arquivos.length === 102, arquivos.join(','));
    check('arquivos = ícones referenciados pelas regras (sem órfão, sem faltante)',
      JSON.stringify(arquivos) === JSON.stringify(referenciados.map((e) => e + '.svg').sort()),
      arquivos.join(','));
    const problemas = [];
    arquivos.forEach((f) => {
      const p = path.join(ICONS_DIR, f);
      const s = fs.readFileSync(p, 'utf8');
      const bytes = fs.statSync(p).size;
      if (!s.trimStart().startsWith('<svg')) problemas.push(f + ': não começa com <svg');
      if (!s.includes('viewBox="0 0 64 64"')) problemas.push(f + ': viewBox fora do padrão');
      if (!s.includes('xmlns="http://www.w3.org/2000/svg"')) problemas.push(f + ': sem xmlns');
      if (/<image|<script|href=|xlink/.test(s)) problemas.push(f + ': referência externa/script');
      if (/https?:\/\/(?!www\.w3\.org)/.test(s)) problemas.push(f + ': URL externa');
      if (bytes > 6144) problemas.push(f + ': pesado (' + bytes + ' bytes)');
      if (bytes < 200) problemas.push(f + ': suspeito de vazio (' + bytes + ' bytes)');
    });
    check('todos os SVG válidos, leves e autossuficientes',
      problemas.length === 0, problemas.join(' | '));
    window.close();
  }

  console.log('== 4) Diferenciações críticas da v1.3.0 ==');
  {
    const { window } = freshDom();
    const f = window.__md.iconLibraryFile;
    check('linguiça ≠ salsicha (refeitas)', f('Linguiça calabresa') === 'linguica'
      && f('Salsicha') === 'salsicha' && f('Linguiça calabresa') !== f('Salsicha'));
    check('cupim (marmorizado) ≠ picanha (capinha)',
      f('Cupim') === 'cupim' && f('Picanha') === 'picanha' && f('Cupim') !== f('Picanha'));
    check('óleo de soja ≠ azeite (garrafas distintas)',
      f('Óleo de soja') === 'oleo-de-soja' && f('Azeite') === 'azeite');
    check('coentro ≠ salsa ≠ cheiro-verde',
      f('Coentro') === 'coentro' && f('Salsa') === 'salsa' && f('Cheiro-verde') === null);
    check('atum em lata ≠ sardinha em lata',
      f('Atum em lata') === 'atum-lata' && f('Sardinha em lata') === 'sardinha-lata');
    check('leite ≠ leite em pó ≠ leite condensado ≠ creme de leite',
      new Set([f('Leite'), f('Leite em pó'), f('Leite condensado'), f('Creme de leite')]).size === 4);
    check('queijos distintos (ralado/coalho/minas/mussarela/genérico)',
      new Set([f('Queijo ralado'), f('Queijo coalho'), f('Queijo minas'), f('Mussarela')]).size === 4
      && f('Queijo') === null);
    check('mortadela ≠ presunto ≠ salame',
      new Set([f('Mortadela'), f('Presunto'), f('Salame')]).size === 3);
    check('farinhas distintas (mandioca/trigo/rosca)',
      new Set([f('Farinha de mandioca'), f('Farinha de trigo'), f('Farinha de rosca')]).size === 3);
    check('tapioca ≠ polvilho ≠ aipim',
      new Set([f('Tapioca (goma)'), f('Polvilho'), f('Aipim')]).size === 3);
    check('temperos distintos (colorau/cominho/orégano/pimenta-do-reino)',
      new Set([f('Colorau'), f('Cominho'), f('Orégano'), f('Pimenta-do-reino')]).size === 4);
    check('desengordurante ≠ desinfetante ≠ limpa-vidros',
      new Set([f('Desengordurante'), f('Desinfetante'), f('Limpa-vidros')]).size === 3);
    check('papel toalha ≠ papel higiênico',
      f('Papel toalha') === 'papel-toalha' && f('Papel higiênico') === null);
    check('frango inteiro ≠ cortes de frango',
      f('Frango inteiro') === 'frango-inteiro'
      && new Set([f('Frango inteiro'), f('Asinha de frango'),
        f('Coxa e sobrecoxa de frango'), f('Peito de frango')]).size === 4);
    check('couve-flor ≠ brócolis, abobrinha ≠ pepino, repolho ≠ alface',
      f('Couve-flor') === 'couve-flor' && f('Brócolis') === null
      && f('Abobrinha') === 'abobrinha' && f('Pepino') === null
      && f('Repolho') === 'repolho' && f('Alface') === null);
    check('guardas novas usam emoji (óleo de coco, leite de coco, doce de leite, algodão doce)',
      ['Óleo de coco', 'Leite de coco', 'Doce de leite', 'Algodão doce']
        .every((n) => f(n) === null));
    window.close();
  }

  console.log('== 5) Migração: expansão soma sem duplicar e preserva o dele ==');
  {
    // Simula dados da v1.2.0: catálogo de 81 (sem os itens novos), com
    // reparo já feito, uma exclusão explícita (Vassoura), uma edição
    // (Banana qty 5) e um item cadastrado à mão que a expansão também
    // traz (Coentro, qty 3).
    const { window } = freshDom();
    const md = window.__md;
    const obj = JSON.parse(window.localStorage.getItem('minhaDespensa_v1') || '{}');
    obj.preList = md.db.preList
      .filter((i) => Object.values(md.PRELIST_SEED).flat().some((r) => r[0] === i.name))
      .map((i) => JSON.parse(JSON.stringify(i)));
    obj.preList = obj.preList.filter((i) => i.name !== 'Vassoura');
    obj.preList.find((i) => i.name === 'Banana').qty = 5;
    obj.preList.push({
      id: 'pre-custom-coentro', name: 'Coentro', qty: 3, unit: 'maço',
      listType: 'feira', subgroup: '', updatedAt: '2026-12-14',
    });
    obj.preListRepairV111 = true; // reparo já tinha rodado na v1.2.0
    delete obj.preListExpansionV130; // como a v1.2.0 salvava
    window.close();

    const { window: w2 } = freshDom({ minhaDespensa_v1: JSON.stringify(obj) });
    const md2 = w2.__md;
    check('expansão somou os itens novos (81 - 1 excluído + 88 = 168, coentro sem duplicar)',
      md2.db.preList.length === 168, String(md2.db.preList.length));
    check('exclusão explícita anterior preservada (Vassoura continua fora)',
      !md2.db.preList.some((i) => i.name === 'Vassoura'));
    check('edição preservada (Banana qty 5)',
      md2.db.preList.find((i) => i.name === 'Banana').qty === 5);
    const coentros = md2.db.preList.filter((i) => i.name === 'Coentro');
    check('item cadastrado à mão mantido, sem duplicar (Coentro qty 3, um só)',
      coentros.length === 1 && coentros[0].qty === 3);
    check('itens novos presentes (salsa, abacaxi, curativo, gaze)',
      ['Salsa', 'Abacaxi', 'Curativo adesivo', 'Gaze']
        .every((n) => md2.db.preList.some((i) => i.name === n)));
    check('flag da expansão marcada', md2.db.preListExpansionV130 === true);
    // Expansão roda uma vez: apagar item novo e reabrir não traz de volta.
    md2.removePreListItem(md2.db.preList.find((i) => i.name === 'Abacaxi').id);
    const saved = w2.localStorage.getItem('minhaDespensa_v1');
    w2.close();
    const { window: w3 } = freshDom({ minhaDespensa_v1: saved });
    check('expansão é única: exclusão posterior respeitada ao reabrir',
      !w3.__md.db.preList.some((i) => i.name === 'Abacaxi')
      && w3.__md.db.preList.length === 167,
      String(w3.__md.db.preList.length));
    w3.close();
  }

  console.log('== 6) Backup com a expansão (round-trip e backup antigo) ==');
  {
    // Round-trip: exclusão de item da expansão não ressuscita.
    const { window } = freshDom();
    const md = window.__md;
    md.addListItem({ name: 'Café', listType: 'mercado' });
    md.removePreListItem(md.db.preList.find((i) => i.name === 'Abacaxi').id);
    const backup = md.buildBackupData();
    check('backup carrega a flag da expansão', backup.preListExpansionV130 === true);
    window.close();
    const { window: w2 } = freshDom();
    const r = w2.__md.mergeBackupData(JSON.parse(JSON.stringify(backup)), {});
    check('round-trip: catálogo expandido preservado, exclusão respeitada',
      r.ok === true && w2.__md.db.preList.length === 168
      && !w2.__md.db.preList.some((i) => i.name === 'Abacaxi')
      && w2.__md.db.preList.some((i) => i.name === 'Coentro'),
      JSON.stringify(r));
    w2.close();
    // Backup antigo (v1.2.0: 81 itens, sem flag da expansão) em
    // aparelho novo: ganha os itens novos sem duplicar.
    const old = JSON.parse(JSON.stringify(backup));
    delete old.preListExpansionV130;
    const seedNames = new Set(Object.values(md.PRELIST_SEED).flat().map((row) => row[0]));
    old.preList = old.preList.filter((i) => seedNames.has(i.name));
    const { window: w3 } = freshDom();
    const r3 = w3.__md.mergeBackupData(old, {});
    check('backup antigo ganha a expansão sem duplicar (169, Vassoura de volta pelo reparo não roda: flag presente)',
      r3.ok === true && w3.__md.db.preList.length === 169
      && w3.__md.db.preList.filter((i) => i.name === 'Banana').length === 1
      && w3.__md.db.preList.some((i) => i.name === 'Abacaxi'),
      JSON.stringify(r3) + ' total=' + w3.__md.db.preList.length);
    w3.close();
    // Mesclar backup antigo em aparelho atual: nada duplica.
    const { window: w4 } = freshDom();
    const md4 = w4.__md;
    md4.addListItem({ name: 'Café', listType: 'mercado' });
    const r4 = md4.mergeBackupData(JSON.parse(JSON.stringify(old)), {});
    check('mesclar backup antigo não duplica itens',
      r4.ok === true && md4.db.preList.length === 169
      && md4.db.preList.filter((i) => i.name === 'Coentro').length === 1,
      JSON.stringify(r4));
    w4.close();
  }

  console.log('== 7) Interface: pop-up com o catálogo expandido ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    md.openPreList();
    const body = window.document.getElementById('preListBody').innerHTML;
    check('169 caixas de seleção no pop-up',
      window.document.querySelectorAll('[data-pre-check]').length === 169);
    const imgs = window.document.querySelectorAll('#preListBody img.item-ico');
    check('103 <img> de ícone no pop-up', imgs.length === 103, String(imgs.length));
    check('pop-up mostra refeitos e novos (linguiça, salsicha, cupim, picanha, óleo, azeite, coentro, salsa)',
      ['linguica', 'salsicha', 'cupim', 'picanha', 'oleo-de-soja', 'azeite', 'coentro', 'salsa']
        .every((f) => body.includes('src="icons/' + f + '.svg"')));
    check('pop-up sem cachorro-quente nem copo pingando (🌭/🫗 fora)',
      !body.includes('🌭') && !body.includes('🫗'));
    md.closePreList();
    window.close();
  }

  console.log('== 8) Versão 2.4.6 / v48 ==');
  {
    check('rodapé marca Versão 2.4.6 (v48)', HTML.includes('Versão 2.4.6 (v48)'));
    check('APP_VERSION 2.4.6', /var APP_VERSION='2\.4\.6'/.test(HTML));
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    check('package.json versão 2.4.6', pkg.version === '2.4.6');
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    check('build.gradle versionCode 48', /versionCode 48\b/.test(gradle));
    check('build.gradle versionName 2.4.6', /versionName "2\.4\.6"/.test(gradle));
  }

  console.log('\n' + pass + ' passaram, ' + fail + ' falharam');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})();
