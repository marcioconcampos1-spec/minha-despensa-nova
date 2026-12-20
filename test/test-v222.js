/* Testes automatizados — Minha Despensa v2.3.1: correção do conflito
   entre deslizar as fileiras roláveis horizontais e a navegação por
   deslize entre abas (relato do Marcio no aparelho, v2.2.1: puxar os
   chips de refeição pro lado e soltar mudava de página).
   Gesto que começa sobre .meal-chips/.subtabs (ou outro contêiner com
   rolagem horizontal de verdade) rola só a fileira e nunca troca de
   aba; deslize no resto da tela continua trocando; toque no chip
   continua selecionando. Eventos de toque simulados no jsdom —
   nenhum teste aqui é no aparelho real.
   Uso: node test/test-v222.js   (exit 0 = tudo passando) */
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
function freshDom() {
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  return { dom, window: dom.window, md: dom.window.__md };
}
/* Simula um gesto de toque: touchstart em (x1,y1) e touchend em
   (x2,y2), disparados no elemento (sobem até o #main, onde fica o
   ouvinte do deslize entre abas). */
function swipe(window, el, x1, x2, y1, y2) {
  function ev(type, x, y) {
    const e = new window.Event(type, { bubbles: true, cancelable: true });
    e.changedTouches = [{ clientX: x, clientY: y }];
    e.touches = type === 'touchend' ? [] : [{ clientX: x, clientY: y }];
    el.dispatchEvent(e);
  }
  ev('touchstart', x1, y1 == null ? 200 : y1);
  ev('touchend', x2, y2 == null ? 200 : y2);
}

console.log('== Receitas: arrastar os chips/sub-abas NÃO troca de aba ==');
{
  const { window, md } = freshDom();
  md.page = 'receitas'; md.render();
  const doc = window.document;
  const chip = doc.querySelector('.meal-chips .mealchip');
  check('tela Receitas renderiza a fileira de chips', !!chip);
  swipe(window, chip, 300, 120); // puxa pra esquerda, como no relato
  check('arrastar chip pra esquerda: continua em Receitas', md.page === 'receitas', md.page);
  swipe(window, doc.querySelector('.meal-chips'), 80, 320); // e pra direita, com impulso
  check('arrastar a fileira de chips pra direita: continua em Receitas', md.page === 'receitas', md.page);
  swipe(window, doc.querySelector('.subtabs .subtab'), 300, 100);
  check('arrastar sub-aba (Todas/Dieta/Favoritas): continua em Receitas', md.page === 'receitas', md.page);
  window.close();
}

console.log('== Deslize no resto da tela continua trocando de aba ==');
{
  const { window, md } = freshDom();
  md.page = 'receitas'; md.render();
  const doc = window.document;
  const fora = doc.querySelector('#main h2, #main .card, #main');
  swipe(window, fora, 320, 120);
  check('deslizar pra esquerda fora das fileiras: Receitas → Preços', md.page === 'precos', md.page);
  swipe(window, doc.querySelector('#main h2, #main .card, #main'), 80, 320);
  check('deslizar pra direita fora das fileiras: Preços → Receitas', md.page === 'receitas', md.page);
  swipe(window, doc.querySelector('#main'), 300, 260);
  check('deslize curto (<70px) não troca de aba', md.page === 'receitas', md.page);
  swipe(window, doc.querySelector('#main'), 300, 150, 100, 400);
  check('gesto mais vertical que horizontal não troca de aba', md.page === 'receitas', md.page);
  window.close();
}

console.log('== Toque simples no chip continua selecionando ==');
{
  const { window, md } = freshDom();
  md.addRecipe({ name: 'Cuscuz do café', meal: 'cafe', ingredientsText: '1 pct Flocão de milho (cuscuz)' });
  md.page = 'receitas'; md.render();
  const doc = window.document;
  const chipCafe = [...doc.querySelectorAll('.mealchip')].find((b) => b.textContent.includes('Café'));
  chipCafe.click();
  check('toque no chip Café seleciona o filtro', md.recipeMealFilter === 'cafe', md.recipeMealFilter);
  check('chip Café marcado ativo depois do toque',
    !!doc.querySelector('.mealchip.active') && doc.querySelector('.mealchip.active').textContent.includes('Café'));
  check('toque no chip não troca de aba', md.page === 'receitas', md.page);
  window.close();
}

console.log('== Mesma proteção nas outras fileiras (Lista, Estoque, Preços) ==');
{
  const { window, md } = freshDom();
  const doc = window.document;
  md.addStockLot({ name: 'Tomate', qty: 2, unit: 'un', place: 'geladeira' });
  for (const pagina of ['lista', 'estoque', 'precos']) {
    md.page = pagina; md.render();
    const sub = doc.querySelector('#main .subtabs .subtab');
    check(pagina + ': tem fileira de sub-abas', !!sub);
    if (sub) {
      swipe(window, sub, 320, 100);
      check(pagina + ': arrastar sub-aba pra esquerda não troca de aba', md.page === pagina, md.page);
      swipe(window, doc.querySelector('#main .subtabs'), 60, 340);
      check(pagina + ': arrastar a fileira pra direita não troca de aba', md.page === pagina, md.page);
    }
  }
  window.close();
}

console.log('== Contêiner genérico com rolagem horizontal / campos ==');
{
  const { window, md } = freshDom();
  md.page = 'receitas'; md.render();
  const doc = window.document;
  const main = doc.getElementById('main');
  // Contêiner qualquer com overflow-x auto e conteúdo mais largo:
  const box = doc.createElement('div');
  box.style.overflowX = 'auto';
  box.innerHTML = '<span id="dentro">conteúdo largo</span>';
  Object.defineProperty(box, 'scrollWidth', { value: 600, configurable: true });
  Object.defineProperty(box, 'clientWidth', { value: 300, configurable: true });
  main.appendChild(box);
  swipe(window, doc.getElementById('dentro'), 320, 100);
  check('arrastar dentro de contêiner rolável genérico não troca de aba', md.page === 'receitas', md.page);
  // Mesmo contêiner sem nada pra rolar: o deslize volta a trocar de aba.
  Object.defineProperty(box, 'scrollWidth', { value: 300, configurable: true });
  swipe(window, doc.getElementById('dentro'), 320, 100);
  check('contêiner genérico sem rolagem: deslize troca de aba (decisão documentada)', md.page === 'precos', md.page);
  // Campo de texto: gesto começando nele nunca trocou de aba (já era assim).
  md.page = 'lista'; md.render();
  const input = doc.querySelector('#main input, #main select, #main textarea');
  check('tela tem campo para conferir', !!input);
  if (input) {
    swipe(window, input, 320, 100);
    check('arrastar a partir de campo não troca de aba', md.page === 'lista', md.page);
  }
  // touchcancel no meio do gesto: o touchend seguinte não troca.
  const alvo = doc.querySelector('#main');
  const start = new window.Event('touchstart', { bubbles: true });
  start.changedTouches = [{ clientX: 320, clientY: 200 }];
  start.touches = [{ clientX: 320, clientY: 200 }];
  alvo.dispatchEvent(start);
  alvo.dispatchEvent(new window.Event('touchcancel', { bubbles: true }));
  const end = new window.Event('touchend', { bubbles: true });
  end.changedTouches = [{ clientX: 100, clientY: 200 }];
  end.touches = [];
  alvo.dispatchEvent(end);
  check('gesto cancelado (touchcancel) não troca de aba ao soltar', md.page === 'lista', md.page);
  window.close();
}

console.log('== Versão 2.4.6 / v48 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.4.6 e npm test inclui esta suíte',
    pkg.version === '2.4.6' && pkg.scripts.test.includes('test-v222.js'));
  check('build.gradle versionCode 48 / versionName 2.4.6',
    /versionCode 48\b/.test(gradle) && /versionName "2\.4\.6"/.test(gradle));
  check('rodapé e APP_VERSION 2.4.6 (v48)',
    HTML.includes('Versão 2.4.6 (v48)') && HTML.includes("APP_VERSION='2.4.6'"));
  check('artefato do workflow minha-despensa-nova-v2.4.6',
    workflow.includes('name: minha-despensa-nova-v2.4.6'));
}

console.log('\nv2.4.1: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
