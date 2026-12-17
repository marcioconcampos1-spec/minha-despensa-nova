/* Testes automatizados — Minha Despensa v1.2.0.
   Biblioteca própria de ícones (comando definitivo de Marcio,
   2026-12-14, análise cruzada com o ChatGPT): produtos sem emoji
   adequado ganham desenho próprio em www/icons/*.svg, sem depender
   do emoji do Android. itemIconHtml() devolve o <img> da biblioteca
   quando existe ícone próprio; senão, o emoji reaproveitado.
   Contextos de texto puro (toast, compartilhar) seguem com emoji.
   Tarefa exclusivamente visual: nomes, quantidades, unidades,
   categorias, funcionalidades e dados intactos.
   Uso: node test/test-v120.js   (exit 0 = tudo passando) */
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

/* Itens ORIGINAIS do catálogo com ícone próprio da biblioteca
   (41 itens — os 37 da v1.2.0 + cupim, picanha, azeite e óleo de
   soja na v1.3.0; linguiça calabresa e toscana compartilham).
   A associação do catálogo expandido inteiro é testada em
   test-v130.js. */
const BIBLIOTECA = {
  'Aipim': 'aipim', 'Mandarina': 'tangerina', 'Mamão': 'mamao',
  'Asinha de frango': 'asinha-frango',
  'Coxa e sobrecoxa de frango': 'coxa-sobrecoxa',
  'Peito de frango': 'peito-frango',
  'Linguiça calabresa': 'linguica', 'Linguiça toscana': 'linguica',
  'Margarina': 'margarina', 'Queijo ralado': 'queijo-ralado',
  'Requeijão': 'requeijao', 'Salsicha': 'salsicha',
  'Achocolatado': 'achocolatado', 'Açúcar': 'acucar',
  'Água com gás': 'agua-com-gas', 'Carvão': 'carvao',
  'Creme de leite': 'creme-de-leite',
  'Farinha de mandioca': 'farinha-mandioca',
  'Farinha de trigo': 'farinha-trigo',
  'Flocão de milho (cuscuz)': 'flocao-milho',
  'Ketchup': 'ketchup', 'Leite condensado': 'leite-condensado',
  'Macarrão para lasanha': 'macarrao-lasanha',
  'Macarrão para sopa': 'macarrao-sopa',
  'Macarrão tradicional': 'macarrao-tradicional',
  'Maionese': 'maionese', 'Mostarda': 'mostarda',
  'Proteína de soja': 'proteina-soja', 'Whey protein': 'whey-protein',
  'Cupim': 'cupim', 'Picanha': 'picanha', 'Azeite': 'azeite',
  'Óleo de soja': 'oleo-de-soja',
  'Álcool': 'alcool', 'Amaciante': 'amaciante',
  'Água sanitária': 'agua-sanitaria', 'Desinfetante': 'desinfetante',
  'Detergente': 'detergente', 'Pano de chão': 'pano-de-chao',
  'Sabão em pó': 'sabao-em-po', 'Creme dental': 'creme-dental',
};

(async () => {
  console.log('== 1) Associação dos 81 itens (biblioteca × emoji reaproveitado) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('catálogo tem 169 itens', md.db.preList.length === 169, String(md.db.preList.length));
    check('tabela da biblioteca cobre 41 itens originais', Object.keys(BIBLIOTECA).length === 41);
    const errados = [];
    let comBiblioteca = 0, comEmoji = 0;
    const originais = new Set(Object.values(md.PRELIST_SEED).flat().map((r) => r[0]));
    md.db.preList.filter((it) => originais.has(it.name)).forEach((it) => {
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
    check('41 itens originais com ícone próprio, 40 com emoji reaproveitado',
      comBiblioteca === 41 && comEmoji === 40, comBiblioteca + '/' + comEmoji);
    check('associação item → ícone correta nos 81 originais', errados.length === 0, errados.join(' | '));
    window.close();
  }

  console.log('== 2) Arquivos da biblioteca (existem, SVG válido, sem órfãos) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const arquivos = fs.readdirSync(ICONS_DIR).filter((f) => f.endsWith('.svg')).sort();
    const referenciados = [...new Set(md.ICON_LIBRARY_RULES.filter((r) => r.icon).map((r) => r.icon))].sort();
    check('biblioteca com 102 arquivos SVG (v1.3.0)', arquivos.length === 102, arquivos.join(','));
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
    // Toda regra com ícone aponta para arquivo existente.
    const semArquivo = md.ICON_LIBRARY_RULES
      .filter((r) => r.icon && !fs.existsSync(path.join(ICONS_DIR, r.icon + '.svg')))
      .map((r) => r.icon);
    check('toda regra da biblioteca tem arquivo', semArquivo.length === 0, semArquivo.join(','));
    window.close();
  }

  console.log('== 3) Diferenciações críticas ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const f = md.iconLibraryFile;
    const h = md.itemIconHtml;
    check('mandarina é tangerina, diferente da laranja',
      f('Mandarina') === 'tangerina' && f('Laranja') === null && h('Mandarina') !== h('Laranja'));
    check('linguiça calabresa = toscana (mesmo ícone)',
      f('Linguiça calabresa') === 'linguica' && f('Linguiça toscana') === 'linguica');
    check('salsicha ≠ linguiça', f('Salsicha') === 'salsicha' && f('Salsicha') !== f('Linguiça calabresa'));
    check('aipim ≠ batata-doce', f('Aipim') === 'aipim' && f('Batata-doce') === null);
    check('farinha de mandioca ≠ aipim ≠ farinha de trigo',
      f('Farinha de mandioca') === 'farinha-mandioca'
      && f('Farinha de trigo') === 'farinha-trigo'
      && f('Farinha de mandioca') !== f('Aipim'));
    const massas = [f('Macarrão para lasanha'), f('Macarrão para sopa'), f('Macarrão tradicional')];
    check('3 macarrões distintos', new Set(massas).size === 3, massas.join(','));
    const liquidos = ['Álcool', 'Amaciante', 'Água sanitária', 'Desinfetante', 'Detergente'].map(f);
    check('5 líquidos de limpeza distintos', new Set(liquidos).size === 5, liquidos.join(','));
    check('ketchup ≠ maionese ≠ mostarda',
      new Set([f('Ketchup'), f('Maionese'), f('Mostarda')]).size === 3);
    check('asinha ≠ coxa/sobrecoxa ≠ peito',
      new Set([f('Asinha de frango'), f('Coxa e sobrecoxa de frango'), f('Peito de frango')]).size === 3);
    check('margarina ≠ requeijão ≠ queijo',
      f('Margarina') === 'margarina' && f('Requeijão') === 'requeijao' && f('Queijo') === null);
    check('pano de chão ≠ vassoura', f('Pano de chão') === 'pano-de-chao' && f('Vassoura') === null);
    check('sabão em pó ≠ sabão em barra/sabonete',
      f('Sabão em pó') === 'sabao-em-po' && f('Sabão em barra') === null && f('Sabonete') === null);
    check('creme dental (tubo) ≠ escova', f('Creme dental') === 'creme-dental' && f('Escova de dente') === null);
    check('proteína de soja ≠ feijão', f('Proteína de soja') === 'proteina-soja' && f('Feijão') === null);
    check('flocão ≠ arroz', f('Flocão de milho (cuscuz)') === 'flocao-milho' && f('Arroz') === null);
    window.close();
  }

  console.log('== 4) Guardas e item digitado pelo usuário ==');
  {
    const { window } = freshDom();
    const f = window.__md.iconLibraryFile;
    const guardas = ['Álcool em gel', 'Álcool 70', 'Flocão de arroz',
      'Coxinha', 'Peito de peru', 'Queijo', 'Manteiga', 'Macarrão',
      'Penne', 'Farinha', 'Água', 'Soja', 'Creatina', 'Fósforo',
      'Batata-doce', 'Laranja', 'Óleo de coco', 'Leite de coco',
      'Doce de leite', 'Algodão doce', 'Frango', 'Costela bovina',
      'Pimenta', 'Pipoca'];
    const vazaram = guardas.filter((n) => f(n) !== null).map((n) => n + '→' + f(n));
    check('guardas não herdam desenho errado (usam emoji)', vazaram.length === 0, vazaram.join(' | '));
    const digitados = {
      'TANGERINA': 'tangerina', 'Mexerica': 'tangerina', 'Macaxeira': 'aipim',
      'Mandioca': 'aipim', 'Linguiças': 'linguica', 'Calabresa': 'linguica',
      'Pasta de dente': 'creme-dental', 'Espaguete': 'macarrao-tradicional',
      'Massa de lasanha': 'macarrao-lasanha', 'Whey isolado': 'whey-protein',
      'Água sanitária 2L': 'agua-sanitaria', 'Sabão em pó OMO': 'sabao-em-po',
      'Coxa de frango': 'coxa-sobrecoxa', 'Sobrecoxa': 'coxa-sobrecoxa',
      'Tapioca': 'tapioca', 'Goma de tapioca': 'tapioca',
      'Óleo de soja': 'oleo-de-soja', 'Farinha de rosca': 'farinha-rosca',
      'Leite': 'leite', 'Cupim': 'cupim', 'Picanha': 'picanha',
      'Azeite': 'azeite',
    };
    const errados = Object.entries(digitados)
      .filter(([n, e]) => f(n) !== e).map(([n, e]) => n + ': ' + f(n) + ' ≠ ' + e);
    check('item digitado resolve para o ícone da biblioteca',
      errados.length === 0, errados.join(' | '));
    window.close();
  }

  console.log('== 5) Interface: pré-lista e lista do mês carregam os ícones ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    md.openPreList();
    const body = window.document.getElementById('preListBody').innerHTML;
    check('pop-up da pré-lista usa SVG da biblioteca (aipim, tangerina, linguiça)',
      body.includes('src="icons/aipim.svg"')
      && body.includes('src="icons/tangerina.svg"')
      && body.includes('src="icons/linguica.svg"'));
    check('pop-up mantém emoji reaproveitado (banana 🍌, sal 🧂)',
      body.includes('🍌') && body.includes('🧂'));
    check('pop-up sem cachorro-quente nem saleiro fora do sal',
      !body.includes('🌭') && (body.match(/🧂/g) || []).length === 1);
    const imgs = window.document.querySelectorAll('#preListBody img.item-ico');
    check('103 <img> de ícone no pop-up (um por item da biblioteca)',
      imgs.length === 103, String(imgs.length));
    md.closePreList();
    // Lista do mês: item da biblioteca e item de emoji lado a lado.
    md.addListItem({ name: 'Salsicha', qty: 1, unit: 'kg', listType: 'frios', part: 'mes' });
    md.addListItem({ name: 'Banana', qty: 1, unit: 'kg', listType: 'feira', part: 'mes' });
    md.goPage('lista');
    md.setListTab('frios');
    md.render();
    check('lista do mês (frios) mostra salsicha.svg',
      window.document.getElementById('main').innerHTML.includes('src="icons/salsicha.svg"'));
    md.setListTab('feira');
    md.render();
    check('lista do mês (feira) mantém emoji da banana',
      window.document.getElementById('main').innerHTML.includes('🍌'));
    // Texto puro continua emoji (compartilhar/toast).
    check('itemIcon (texto) continua emoji', md.itemIcon('Salsicha') === '🍖'
      && md.itemIcon('Aipim') === '🫚' && md.itemIcon('Banana') === '🍌');
    window.close();
  }

  console.log('== 6) Dados e backup intactos (tarefa só visual) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const antes = JSON.stringify(md.db.preList.map((i) => [i.name, i.qty, i.unit, i.listType, i.subgroup]));
    const seed = md.PRELIST_SEED;
    const totalSeed = Object.values(seed).reduce((a, r) => a + r.length, 0);
    check('semente da pré-lista continua com 81 itens', totalSeed === 81, String(totalSeed));
    check('nomes/quantidades/unidades/categorias preservados',
      md.db.preList.length === 169 && antes.includes('"Mandarina",1,"kg","feira"')
      && antes.includes('"Ovos",30,"un","mercado"')
      && antes.includes('"Creme dental",1,"bisnaga","limpeza","higiene"'));
    window.close();
  }

  console.log('== 7) Versão 2.3.0 / v32 ==');
  {
    check('rodapé marca Versão 2.3.0 (v32)', HTML.includes('Versão 2.3.0 (v32)'));
    check('APP_VERSION 2.3.0', /var APP_VERSION='2\.3\.0'/.test(HTML));
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    check('package.json versão 2.3.0', pkg.version === '2.3.0');
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    check('build.gradle versionCode 32', /versionCode 32\b/.test(gradle));
    check('build.gradle versionName 2.3.0', /versionName "2\.3\.0"/.test(gradle));
  }

  console.log('\n' + pass + ' passaram, ' + fail + ' falharam');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})();
