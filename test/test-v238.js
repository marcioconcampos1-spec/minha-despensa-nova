/* Testes automatizados — Minha Despensa v2.4.1 (Fase 7 de 9 da
   reorganização de layout: AJUSTES — backup no topo, painéis
   recolhíveis). Nova ordem Backup → Compras → Validade e alertas →
   Tema e nome → Bloqueio do aplicativo → Zona de perigo; backup
   aberto mostrando última cópia/situação e as ações principais,
   resto em "Mais opções de backup"; painéis recolhíveis lembrando o
   estado neste aparelho; salvar por painel mantido, com aviso de
   alteração não salva ao trocar de aba (salvar / sair sem salvar /
   ficar); dias de aviso por seletores gravando o mesmo dado e
   lendo configuração antiga. Nenhuma função removida, nenhum
   cálculo/dado alterado, Drive continua opcional.
   Mock/fixture no jsdom — nenhum teste aqui é no aparelho real.
   Uso: node test/test-v238.js   (exit 0 = tudo passando) */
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
function mainHtml(window) { return window.document.getElementById('main').innerHTML; }
function ordered(html, parts) {
  let last = -1;
  for (const part of parts) {
    const i = html.indexOf(part);
    if (i < 0 || i <= last) return false;
    last = i;
  }
  return true;
}
function swipe(window, el, x1, x2) {
  function ev(type, x) {
    const e = new window.Event(type, { bubbles: true, cancelable: true });
    e.changedTouches = [{ clientX: x, clientY: 200 }];
    e.touches = type === 'touchend' ? [] : [{ clientX: x, clientY: 200 }];
    el.dispatchEvent(e);
  }
  ev('touchstart', x1); ev('touchend', x2);
}
function typeIn(window, id, value) {
  const el = window.document.getElementById(id);
  el.value = value;
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
  return el;
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {

console.log('== Ordem dos painéis e estado inicial ==');
{
  const { window, md } = freshDom();
  md.goPage('ajustes');
  const html = mainHtml(window);
  check('ordem: Backup → Compras → Validade → Tema e nome → Bloqueio → Zona de perigo',
    ordered(html, ['💾 Backup e sincronização', '🛒 Compras', '⏰ Validade e alertas',
      '🎨 Tema e nome', '🔒 Bloqueio do aplicativo', '⚠️ Zona de perigo']));
  check('backup aberto no topo (não é painel recolhido)',
    !!window.document.getElementById('backupPanel')
    && window.document.getElementById('backupPanel').tagName === 'SECTION');
  check('estado inicial sensato: Compras aberta, Validade/Tema/Bloqueio recolhidos',
    window.document.getElementById('comprasPanel').open === true
    && window.document.getElementById('validadePanel').open === false
    && window.document.getElementById('temaPanel').open === false
    && window.document.getElementById('bloqueioPanel').open === false);
  check('títulos dizem o que tem dentro (resumo no painel recolhido)',
    html.includes('Orçamento mensal, pessoas em casa e forma de pagamento padrão.')
    && html.includes('Avisos de vencimento (3 dias antes, 1 dia antes, no dia)')
    && html.includes('Tema Padrão e seu nome')
    && html.includes('Bloqueio desligado — o app abre sem pedir PIN.'));
  check('orçamento mensal mora em Ajustes > Compras (campo + salvar)',
    ordered(html, ['🛒 Compras', 'Orçamento mensal de compras (R$)', 'id="budgetInput"', 'Salvar ajustes de compras']));
  check('CSS dos painéis/chips com alvos de 44px',
    /\.expiry-day-chip\{[^}]*min-height:44px/.test(HTML)
    && /\.backup-main-actions \.btn\{[^}]*min-height:48px/.test(HTML)
    && /\.settings-panel>summary\{min-height:56px\}/.test(HTML));
  window.close();
}

console.log('== Recolher/expandir lembrando o estado ==');
{
  const { window, md } = freshDom();
  md.goPage('ajustes');
  const summary = window.document.querySelector('#validadePanel > summary');
  summary.click();
  check('tocar no título expande e grava o estado',
    window.document.getElementById('validadePanel').open === true
    && md.db.settings.settingsPanels.validade === true);
  md.goPage('inicio'); md.goPage('ajustes');
  check('estado lembrado ao voltar para Ajustes',
    window.document.getElementById('validadePanel').open === true);
  const saved = JSON.parse(window.localStorage.getItem('minhaDespensa_v1'));
  check('estado gravado no aparelho (localStorage)',
    saved.settings.settingsPanels.validade === true);
  window.document.querySelector('#comprasPanel > summary').click();
  check('recolher Compras também lembra',
    window.document.getElementById('comprasPanel').open === false
    && md.settingsPanelOpen('compras') === false);
  md.goToBudgetSettings();
  check('atalho Ajustar orçamento reabre Compras',
    md.page === 'ajustes' && window.document.getElementById('comprasPanel').open === true);
  check('estado dos painéis não vai no backup',
    !('settingsPanels' in md.buildBackupData().settings));
  window.close();
}

console.log('== Backup: última cópia, situação e opções ==');
{
  const { window, md } = freshDom();
  md.goPage('ajustes');
  let html = mainHtml(window);
  check('sem registro: estado honesto, sem data inventada',
    html.includes('Última cópia: ainda não registrada neste aparelho.')
    && html.includes('Situação: nenhuma cópia registrada'));
  check('ações principais primeiro: situação → Sincronizar → Exportar → Restaurar',
    ordered(html, ['Situação:', '☁️ Sincronizar com Google Drive', '⬇️ Exportar backup',
      '☁️ Restaurar do Google Drive', 'Mais opções de backup']));
  check('demais opções na área expandida, sem esconder nenhuma',
    ordered(html, ['Mais opções de backup', '⬆️ Importar backup', '🔐 Exportar com senha',
      '📤 Compartilhar backup', '📊 Exportar para Excel'])
    && html.includes('Exportar, importar e Excel funcionam sem conta e sem internet.'));
  md.db.settings.driveAccount = { email: 'teste@gmail.com', name: 'Teste' };
  md.render();
  html = mainHtml(window);
  check('sair da conta Google continua acessível perto do e-mail',
    html.includes('teste@gmail.com')
    && html.indexOf('Sair da conta Google') - html.indexOf('teste@gmail.com') < 220);
  const recent = new Date(); recent.setDate(recent.getDate() - 2);
  md.db.settings.lastBackup = recent.toISOString();
  md.render();
  html = mainHtml(window);
  check('com registro: data da última cópia e situação',
    html.includes('Última cópia: ' + md.backupDisplayBR(recent.toISOString()))
    && html.includes('Situação: cópia registrada neste aparelho, há 2 dias.'));
  const old = new Date(); old.setDate(old.getDate() - 45);
  md.db.settings.lastBackup = old.toISOString();
  md.render();
  check('cópia antiga: situação avisa os dias',
    mainHtml(window).includes('Situação: faz 45 dias desde a última cópia'));
  md.markBackupDone();
  check('exportar/sincronizar continua registrando a data (markBackupDone)',
    Math.abs(Date.now() - new Date(md.db.settings.lastBackup).getTime()) < 60000
    && md.lastCopyInfo().status.includes('cópia feita hoje'));
  window.close();
}

console.log('== Backup funcionando igual (round-trip) ==');
{
  const a = freshDom();
  a.md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado', part: 'mes' });
  a.md.db.settings.monthlyBudget = 900;
  const backup = a.md.buildBackupData();
  check('backup sem PIN/token/painéis',
    !('pinHash' in backup.settings) && !('settingsPanels' in backup.settings)
    && !JSON.stringify(backup).includes('accessToken'));
  const b = freshDom();
  const imp = b.md.mergeBackupData(JSON.parse(JSON.stringify(backup)));
  check('importar/restaurar round-trip traz lista e orçamento',
    imp.ok === true && b.md.db.lists.some((i) => i.name === 'Arroz')
    && b.md.db.settings.monthlyBudget === 900);
  a.window.close(); b.window.close();

  const { window, md } = freshDom();
  Object.defineProperty(window, 'crypto', { value: require('crypto').webcrypto, configurable: true });
  md.addListItem({ name: 'Feijão', qty: 1, unit: 'kg', listType: 'mercado', part: 'mes' });
  const file = await md.buildEncryptedBackupFile('minha frase secreta');
  const dec = await md.decryptBackupEnvelope(JSON.parse(file.json), 'minha frase secreta');
  check('backup com senha round-trip igual', file.ok === true && dec.ok === true
    && dec.data.lists[0].name === 'Feijão');
  window.URL.createObjectURL = () => 'blob:teste';
  window.URL.revokeObjectURL = () => {};
  const xr = await md.exportExcel();
  check('Excel continua exportando sem marcar última cópia',
    xr.ok === true && !md.db.settings.lastBackup);
  const er = await md.exportBackup();
  check('exportar backup continua baixando e registrando a cópia',
    er.ok === true && !!md.db.settings.lastBackup);
  window.close();
}

console.log('== Aviso de alteração não salva ==');
{
  const { window, md } = freshDom();
  md.goPage('ajustes');
  typeIn(window, 'budgetInput', '800');
  check('campo mudado marca o painel como não salvo',
    eq(md.settingsDirtyPanels(), ['compras']));
  check('tentar trocar de aba abre o aviso e fica em Ajustes',
    md.goPage('lista') === false && md.page === 'ajustes'
    && window.document.getElementById('unsavedModal').classList.contains('open')
    && window.document.getElementById('unsavedText').textContent.includes('Compras'));
  check('aviso tem as três escolhas claras',
    ordered(window.document.getElementById('unsavedModal').innerHTML,
      ['Salvar e sair', 'Sair sem salvar', 'Ficar aqui']));
  md.unsavedStay();
  check('Ficar aqui: continua em Ajustes com o valor digitado',
    md.page === 'ajustes' && window.document.getElementById('budgetInput').value === '800'
    && !window.document.getElementById('unsavedModal').classList.contains('open'));
  md.goPage('lista');
  md.unsavedSaveAndLeave();
  check('Salvar e sair: salva o orçamento e troca de aba',
    md.page === 'lista' && md.db.settings.monthlyBudget === 800);
  md.goPage('ajustes');
  typeIn(window, 'budgetInput', '1234');
  md.goPage('inicio');
  md.unsavedLeaveWithoutSaving();
  check('Sair sem salvar: troca de aba e o valor antigo continua valendo',
    md.page === 'inicio' && md.db.settings.monthlyBudget === 800);
  md.goPage('ajustes');
  check('voltar mostra o valor salvo, sem rascunho fantasma',
    window.document.getElementById('budgetInput').value === '800'
    && md.settingsDirtyPanels().length === 0);
  // deslize também passa pelo aviso
  typeIn(window, 'peopleInput', '4');
  swipe(window, window.document.getElementById('main'), 60, 320);
  check('deslize para trocar de aba também avisa',
    md.page === 'ajustes'
    && window.document.getElementById('unsavedModal').classList.contains('open'));
  md.unsavedLeaveWithoutSaving();
  check('deslize + sair sem salvar vai para a aba vizinha (Preços)',
    md.page === 'precos' && md.db.settings.peopleInHouse === 1);
  window.close();
}
{
  const { window, md } = freshDom();
  md.goPage('ajustes');
  // rascunho sobrevive a re-render da própria tela (trocar tema)
  typeIn(window, 'budgetInput', '777');
  md.setTheme('feira');
  check('trocar o tema não apaga o que foi digitado e não salvo',
    window.document.getElementById('budgetInput').value === '777'
    && md.db.settings.theme === 'feira');
  md.goPage('lista');
  md.unsavedSaveAndLeave();
  check('salvar depois do tema grava o orçamento digitado',
    md.db.settings.monthlyBudget === 777 && md.page === 'lista');
  window.close();
}

console.log('== Seletores de dias de aviso ==');
{
  const { window, md } = freshDom();
  md.goPage('ajustes');
  const html = mainHtml(window);
  check('sem campo de números separados por vírgula',
    !html.includes('expiryAlertDaysInput') && !html.includes('separados por vírgula'));
  check('chips padrão marcados conforme a configuração (3, 1, 0)',
    eq(md.expiryDayChipsSelected(), [3, 1, 0])
    && window.document.querySelector('.expiry-day-chip[data-days="3"]').getAttribute('aria-pressed') === 'true'
    && window.document.querySelector('.expiry-day-chip[data-days="7"]').getAttribute('aria-pressed') === 'false'
    && html.includes('No dia') && html.includes('7 dias antes'));
  const chip = (d) => window.document.querySelector('.expiry-day-chip[data-days="' + d + '"]');
  chip(7).click(); chip(3).click();
  check('marcar/desmarcar chip marca Validade como não salvo',
    eq(md.expiryDayChipsSelected(), [7, 1, 0])
    && eq(md.settingsDirtyPanels(), ['validade']));
  md.saveStockSettings();
  check('salvar grava o mesmo dado de antes (expiryAlertDays/expiryWarningDays)',
    eq(md.db.settings.expiryAlertDays, [7, 1, 0]) && md.db.settings.expiryWarningDays === 7
    && eq(md.expiryAlertDays(), [7, 1, 0]));
  chip(7).click(); chip(1).click(); chip(0).click();
  md.saveStockSettings();
  check('nenhum chip marcado volta ao padrão 3, 1, 0 (como campo vazio antes)',
    eq(md.db.settings.expiryAlertDays, [3, 1, 0]));
  window.close();
}
{
  // configuração antiga fora dos chips padrão aparece marcada
  const { window, md } = freshDom();
  md.db.settings.expiryAlertDays = [14, 2];
  md.db.settings.expiryWarningDays = 14;
  md.goPage('ajustes');
  const chip14 = window.document.querySelector('.expiry-day-chip[data-days="14"]');
  check('configuração antiga (14, 2) aparece marcada nos seletores',
    !!chip14 && chip14.classList.contains('active')
    && eq(md.expiryDayChipsSelected(), [14, 2])
    && md.settingsDirtyPanels().length === 0);
  md.saveStockSettings();
  check('salvar sem mexer mantém a configuração antiga equivalente',
    eq(md.db.settings.expiryAlertDays, [14, 2]) && md.db.settings.expiryWarningDays === 14);
  window.close();
}

console.log('== Temas, PIN e zona de perigo intactos ==');
{
  const { window, md } = freshDom();
  md.goPage('ajustes');
  const html = mainHtml(window);
  check('4 temas e salvar nome continuam no painel Tema e nome',
    ['Padrão', 'Horta', 'Feira', 'Fresco'].every((t) => html.includes(t))
    && html.includes('onclick="saveOwnerName()">Salvar nome'));
  check('bloqueio com PIN/digital igual',
    html.includes('onclick="openPinModal(\'setup\')">Ligar bloqueio com PIN')
    && html.includes('a digital, quando ligada, continua funcionando'));
  check('zona de perigo isolada no final, com confirmação',
    html.indexOf('⚠️ Zona de perigo') > html.indexOf('🔒 Bloqueio do aplicativo')
    && html.includes('onclick="askClearAllData()">Apagar todos os dados'));
  md.askClearAllData();
  check('apagar tudo continua pedindo confirmação',
    window.document.getElementById('confirmModal').classList.contains('open'));
  md.setTheme('horta');
  check('trocar tema continua salvando e aplicando',
    md.db.settings.theme === 'horta'
    && window.document.documentElement.getAttribute('data-theme') === 'horta');
  window.close();
}

console.log('== Dado antigo abre igual ==');
{
  const old = {
    schemaVersion: 1,
    settings: {
      ownerName: 'Marcio', theme: 'feira', monthlyBudget: 650, peopleInHouse: 3,
      defaultPayment: 'cartao', expiryAlertDays: [5, 0], expiryWarningDays: 5,
      defaultMinStock: 2, lastBackup: '2026-12-01T10:00:00.000Z',
    },
    categories: [], products: [], lists: [], stockLots: [], movements: [],
    purchases: [], priceHistory: [], recipes: [],
  };
  const { window, md } = freshDom(old);
  md.goPage('ajustes');
  const html = mainHtml(window);
  check('dado antigo: orçamento, pessoas, pagamento e mínimo iguais',
    window.document.getElementById('budgetInput').value === '650'
    && window.document.getElementById('peopleInput').value === '3'
    && window.document.getElementById('defaultPaymentInput').value === 'cartao'
    && window.document.getElementById('defaultMinStockInput').value === '2');
  check('dado antigo: dias (5, 0) marcados e última cópia mostrada',
    eq(md.expiryDayChipsSelected(), [5, 0])
    && html.includes('Última cópia: 01/12/2026 10:00')
    && md.settingsDirtyPanels().length === 0);
  check('dado antigo sem settingsPanels ganha o estado inicial sensato',
    md.settingsPanelOpen('compras') === true && md.settingsPanelOpen('validade') === false);
  window.close();
}

console.log('== Versão 2.4.5 / v47 consistente e nomes do Marcio ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('package.json 2.4.5 e npm test inclui esta suíte',
    pkg.version === '2.4.5' && pkg.scripts.test.includes('test-v238.js'));
  check('build.gradle versionCode 47 / versionName 2.4.5',
    /versionCode 47\b/.test(gradle) && /versionName "2\.4\.5"/.test(gradle));
  check('rodapé e APP_VERSION 2.4.5 (v47)',
    HTML.includes('Versão 2.4.5 (v47)') && HTML.includes("APP_VERSION='2.4.5'"));
  check('artefato do workflow minha-despensa-nova-v2.4.5',
    workflow.includes('name: minha-despensa-nova-v2.4.5'));
  check('nomes do Marcio intactos ("Lista do mês", "O resto deste mês", "Não tinha")',
    HTML.includes('Lista do mês') && HTML.includes('O resto deste mês') && HTML.includes('Não tinha'));
  const { window, md } = freshDom();
  check('continuam 6 abas principais (sem sétima aba)',
    window.document.querySelectorAll('#sidebar .nav').length === 6);
  window.close();
}

console.log('\nv2.4.1: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
