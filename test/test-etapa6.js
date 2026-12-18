/* Testes automatizados — Minha Despensa, Etapa 6 (FINAL): backup, restauração e Excel.
   Roda o www/index.html real num DOM (jsdom) e exercita: nome do arquivo
   com data e hora; JSON completo com todos os dados e sem PIN/bloqueio;
   export com confirmação em 3 passos (ponte simulada: existe, relê,
   valida — e os 3 modos de falha); falha ao salvar NÃO mostra sucesso e
   abre o aviso honesto com passo+erro e Compartilhar/Copiar; gravação ok
   com verificação falha abre o aviso distinto "salvo, mas não conferido"
   (nunca sucesso falso, nunca "não consegui salvar"); sucesso no app
   mostra SÓ o toast do MF, sem modal; download por link dentro
   do app nunca finge sucesso; importar válido (round-trip: exportar →
   limpar → importar → conferir item a item, sem duplicar); importar
   inválido (não-JSON, JSON quebrado, de outro app, versão mais nova)
   recusado sem tocar nos dados; conflitos (idêntico nada muda; mesmo id
   com conteúdo diferente prevalece o mais recente COM aviso de quantos;
   mesmo nome com id diferente pergunta antes de juntar); restauração
   total; Excel .xlsx real (zip PK, 3 abas, números como números, datas
   como datas, aberto com openpyxl quando disponível); compartilhar marca
   backup feito e cancelar não marca; lembrete mensal (nunca fez / mais
   de 30 dias / fez recentemente).
   Uso: node test/test-etapa6.js   (exit 0 = tudo passando) */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
function todayPlus(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const p = (x) => String(x).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
/* Semeia dados em todas as coleções, com updatedAt explícito onde o
   teste de conflito precisa dele. */
function seedData(md) {
  const r1 = md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado', part: 'mes' });
  if (!r1.ok) throw new Error('seed lista: ' + (r1.error || ''));
  const r2 = md.addListItem({ name: 'Sabonete', qty: 3, unit: 'un', listType: 'farmacia', part: 'resto' });
  if (!r2.ok) throw new Error('seed lista 2');
  const lot = md.addStockLot({ name: 'Arroz', qty: 2, unit: 'kg', place: 'despensa', expires: todayPlus(30) });
  if (!lot.ok) throw new Error('seed lote: ' + (lot.error || ''));
  const rec = md.addRecipe({ name: 'Arroz soltinho', servings: 4, ingredientsText: '2 kg arroz\n1 un cebola' });
  if (!rec.ok) throw new Error('seed receita: ' + (rec.error || ''));
  md.db.categories.push({ id: 'cat-1', name: 'Grãos', updatedAt: '2026-12-01' });
  const purchase = {
    id: 'pur-1', date: todayPlus(-2), month: todayPlus(-2).slice(0, 7), listType: 'mercado',
    market: 'Atacadão', items: [{ name: 'Arroz', qty: 2, unit: 'kg', price: 12.5, expected: 12, extra: false, category: 'Grãos' }],
    notFound: [], expected: 25, receiptTotal: 25, discount: 0, difference: 0, totalPaid: 25,
    payments: [{ method: 'pix', amount: 25 }], paymentMethod: 'pix', updatedAt: '2026-12-01',
  };
  md.db.purchases.push(purchase);
  md.db.priceHistory.push({
    id: 'ph-1', productName: 'Arroz', date: todayPlus(-2), month: todayPlus(-2).slice(0, 7),
    price: 12.5, qty: 2, unit: 'kg', packQty: 1000, packUnit: 'g', refPrice: 12.5, refUnit: 'kg',
    unitPrice: 12.5, market: 'Atacadão', listType: 'mercado', purchaseId: 'pur-1', extra: false,
    updatedAt: '2026-12-01',
  });
  md.db.settings.monthlyBudget = 800;
  md.db.settings.ownerName = 'Márcio Campos';
  md.db.settings.onboardingDone = true;
  md.db.settings.lockEnabled = true;
  md.db.settings.pinHash = 'hash-falso-somente-teste';
  md.db.settings.lockBiometric = true;
  md.saveData();
  return { listItem: r1.item, lot: lot.lot, recipe: rec.recipe, purchase };
}
/* Simula o aparelho: window.Capacitor presente + ponte de Documentos
   em memória (Map nome -> base64). Devolve os originais para restaurar. */
function mockApp(window, opts) {
  opts = opts || {};
  const orig = {
    capacitor: window.Capacitor,
    save: window.__capSaveToDocuments,
    stat: window.__capStatDocuments,
    read: window.__capReadFromDocuments,
    share: window.__capShareFile,
  };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {} };
  const files = new Map();
  const bridge = {
    files,
    saveCalls: 0,
    failSave: !!opts.failSave,
    failStat: !!opts.failStat,
    failRead: opts.failRead || null, // 'garbage' | 'wrong-app' | 'error' | null
    failReadUri: !!opts.failReadUri,
    permission: !!opts.permission,
  };
  window.__capSaveToDocuments = async (o) => {
    bridge.saveCalls++;
    if (bridge.failSave) return { ok: false, error: bridge.permission ? 'Permission denied' : 'write failed', permission: bridge.permission };
    files.set(o.name, o.base64);
    return { ok: true, uri: 'file:///Documents/' + o.name };
  };
  window.__capStatDocuments = async (o) => {
    if (bridge.failStat) return { ok: false, error: 'not found' };
    if (!files.has(o.name)) return { ok: false, error: 'not found' };
    return { ok: true, size: 10, uri: 'file:///Documents/' + o.name };
  };
  window.__capReadFromDocuments = async (o) => {
    if (o && o.uri) {
      if (bridge.failReadUri) return { ok: false, error: 'not found' };
      const nm = String(o.uri).split('/').pop();
      if (!files.has(nm)) return { ok: false, error: 'not found' };
      return { ok: true, base64: files.get(nm) };
    }
    if (bridge.failRead === 'error') return { ok: false, error: 'read failed' };
    if (bridge.failRead === 'garbage') return { ok: true, base64: Buffer.from('isto não é json {{{').toString('base64') };
    if (bridge.failRead === 'wrong-app') {
      const wrong = JSON.stringify({ app: 'Outro App', schemaVersion: 1, categories: [], products: [], lists: [], stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [] });
      return { ok: true, base64: Buffer.from(wrong).toString('base64') };
    }
    if (!files.has(o.name)) return { ok: false, error: 'not found' };
    return { ok: true, base64: files.get(o.name) };
  };
  window.__capShareFile = async () => ({ ok: true, shared: true });
  bridge.restore = () => {
    if (orig.capacitor === undefined) delete window.Capacitor; else window.Capacitor = orig.capacitor;
    window.__capSaveToDocuments = orig.save;
    window.__capStatDocuments = orig.stat;
    window.__capReadFromDocuments = orig.read;
    window.__capShareFile = orig.share;
  };
  return bridge;
}
function resultModalTitle(window) {
  const t = window.document.getElementById('backupResultTitle');
  return t ? t.textContent : '';
}
function resultModalText(window) {
  const b = window.document.getElementById('backupResultBody');
  return b ? b.textContent : '';
}

(async () => {
  console.log('== Nome do arquivo com data e hora ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const stamp = md.backupStamp(new Date(2026, 11, 10, 8, 8));
    check('carimbo DD-MM-AAAA-HH-MM', stamp === '10-12-2026-08-08', stamp);
    const name = md.backupFileName(new Date(2026, 11, 10, 8, 8));
    check('nome do backup', name === 'minha-despensa-backup-10-12-2026-08-08.json', name);
    check('nome sem dois pontos', name.indexOf(':') < 0);
    const xname = md.excelFileName(new Date(2026, 11, 10, 8, 8));
    check('nome do Excel', xname === 'minha-despensa-10-12-2026-08-08.xlsx', xname);
    window.close();
  }

  console.log('== JSON completo com todos os dados e sem PIN/bloqueio ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const file = md.buildBackupFile();
    const data = JSON.parse(file.json);
    check('identificação do app', data.app === 'Minha Despensa');
    check('versão do formato', data.schemaVersion === md.SCHEMA_VERSION);
    check('data e hora da exportação', typeof data.exportedAt === 'string' && data.exportedAt.length > 10);
    const cols = ['categories', 'products', 'lists', 'stockLots', 'movements', 'purchases', 'priceHistory', 'recipes'];
    check('todas as coleções presentes', cols.every((c) => Array.isArray(data[c])));
    check('listas no backup', data.lists.length === 2);
    check('lotes no backup', data.stockLots.length >= 1 && data.stockLots[0].expires === todayPlus(30));
    check('movimentações no backup', data.movements.length >= 1);
    check('compras no backup', data.purchases.length === 1 && data.purchases[0].market === 'Atacadão');
    check('preços no backup', data.priceHistory.length === 1 && data.priceHistory[0].refPrice === 12.5);
    check('receitas no backup', data.recipes.length === 1);
    check('categorias no backup', data.categories.length === 1);
    check('ajustes no backup (orçamento)', data.settings.monthlyBudget === 800);
    check('onboardingDone vai no backup', data.settings.onboardingDone === true);
    check('PIN não vai no backup', file.json.indexOf('pinHash') < 0 && file.json.indexOf('hash-falso-somente-teste') < 0);
    check('bloqueio não vai no backup', file.json.indexOf('lockEnabled') < 0 && file.json.indexOf('lockBiometric') < 0);
    check('todo registro tem updatedAt', cols.every((c) => data[c].every((r) => typeof r.updatedAt === 'string' && r.updatedAt.length >= 10)));
    check('validação do próprio backup passa', md.validateBackupData(data).ok === true);
    window.close();
  }

  console.log('== Export com confirmação em 3 passos (ponte simulada) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window);
    const r = await md.exportBackup();
    check('export no app salva em Documentos', r.ok === true && r.mode === 'documents', JSON.stringify(r));
    check('arquivo existe no Documents simulado', bridge.files.size === 1 && [...bridge.files.keys()][0] === r.name);
    check('backup marcado como feito', !!md.db.settings.lastBackup);
    check('sucesso NÃO abre modal (só toast)', window.document.getElementById('backupResultModal').classList.contains('open') === false);
    check('toast exato do MF no sucesso', window.document.getElementById('toast').textContent === 'Backup salvo em Documentos: ' + r.name + '. Abra o app Arquivos para ver.', window.document.getElementById('toast').textContent);
    bridge.restore();
    window.close();
  }
  {
    // stat falha (quirk do Android) mas a releitura por caminho confirma → sucesso.
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window, { failStat: true });
    const r = await md.exportBackup();
    check('stat falha mas releitura confirma: sucesso', r.ok === true && r.mode === 'documents', JSON.stringify(r));
    check('stat falha mas releitura confirma: marcado como feito', !!md.db.settings.lastBackup);
    check('stat falha mas releitura confirma: toast exato', window.document.getElementById('toast').textContent === 'Backup salvo em Documentos: ' + r.name + '. Abra o app Arquivos para ver.');
    check('stat falha mas releitura confirma: sem modal', window.document.getElementById('backupResultModal').classList.contains('open') === false);
    bridge.restore();
    window.close();
  }
  {
    // stat E releitura por caminho falham, mas a releitura pela URI confirma → sucesso.
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window, { failStat: true, failRead: 'error' });
    const r = await md.exportBackup();
    check('releitura pela URI confirma: sucesso', r.ok === true && r.mode === 'documents', JSON.stringify(r));
    check('releitura pela URI confirma: marcado como feito', !!md.db.settings.lastBackup);
    check('releitura pela URI confirma: toast exato', window.document.getElementById('toast').textContent === 'Backup salvo em Documentos: ' + r.name + '. Abra o app Arquivos para ver.');
    bridge.restore();
    window.close();
  }

  console.log('== Falha ao salvar: sem aviso falso, aviso honesto com Compartilhar/Copiar ==');
  {
    // (a) gravação falha
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window, { failSave: true });
    const r = await md.exportBackup();
    check('falha na gravação retorna erro', r.ok === false, JSON.stringify(r));
    check('falha na gravação informa o passo', r.step === 'gravar', JSON.stringify(r));
    check('backup NÃO marcado como feito (gravação)', !md.db.settings.lastBackup);
    check('aviso honesto (gravação)', resultModalTitle(window) === 'Não consegui salvar em Documentos');
    check('aviso mostra o passo (gravar)', resultModalText(window).indexOf('gravar') >= 0);
    check('aviso mostra o erro da gravação', resultModalText(window).indexOf('write failed') >= 0);
    check('aviso oferece Compartilhar', resultModalText(window).indexOf('Compartilhar') >= 0);
    check('aviso oferece Copiar', resultModalText(window).indexOf('Copiar backup') >= 0);
    check('botão Compartilhar visível', window.document.getElementById('backupShareBtn').style.display !== 'none');
    check('botão Copiar visível', window.document.getElementById('backupCopyBtn').style.display !== 'none');
    bridge.restore();
    window.close();
  }
  {
    // (b) gravação ok, mas nem stat, nem leitura por caminho, nem leitura pela URI confirmam
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window, { failStat: true, failRead: 'error', failReadUri: true });
    const r = await md.exportBackup();
    check('verificação toda falha retorna erro (não sucesso)', r.ok === false, JSON.stringify(r));
    check('verificação toda falha: arquivo foi salvo', r.saved === true, JSON.stringify(r));
    check('verificação toda falha informa o passo', r.step === 'conferir-existe', JSON.stringify(r));
    check('backup NÃO marcado como feito (nada confirmado)', !md.db.settings.lastBackup);
    check('aviso distinto: salvo, mas não conferido', resultModalTitle(window) === 'Backup salvo, mas não consegui conferir');
    check('aviso distinto NÃO diz "não consegui salvar"', resultModalText(window).indexOf('Não consegui salvar') < 0 && resultModalTitle(window).indexOf('Não consegui salvar') < 0);
    check('aviso distinto mostra o passo', resultModalText(window).indexOf('conferir-existe') >= 0);
    check('aviso distinto oferece Compartilhar', resultModalText(window).indexOf('Compartilhar') >= 0);
    check('aviso distinto oferece Copiar', resultModalText(window).indexOf('Copiar backup') >= 0);
    check('botão Compartilhar visível (não conferido)', window.document.getElementById('backupShareBtn').style.display !== 'none');
    check('botão Copiar visível (não conferido)', window.document.getElementById('backupCopyBtn').style.display !== 'none');
    bridge.restore();
    window.close();
  }
  {
    // (c) relê lixo (passo 2/3: JSON inválido) — stat confirmou, então marca como feito
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window, { failRead: 'garbage' });
    const r = await md.exportBackup();
    check('falha na releitura/validação retorna erro (não sucesso)', r.ok === false, JSON.stringify(r));
    check('releitura inválida: arquivo foi salvo', r.saved === true, JSON.stringify(r));
    check('releitura inválida informa o passo', r.step === 'conferir-conteudo', JSON.stringify(r));
    check('releitura inválida: marcado (stat confirmou size>0)', !!md.db.settings.lastBackup);
    check('aviso distinto (releitura)', resultModalTitle(window) === 'Backup salvo, mas não consegui conferir');
    check('aviso distinto (releitura) NÃO diz "não consegui salvar"', resultModalText(window).indexOf('Não consegui salvar') < 0);
    check('aviso distinto (releitura) mostra o erro', resultModalText(window).indexOf('invalid-json') >= 0);
    bridge.restore();
    window.close();
  }
  {
    // (d) relê conteúdo de outro app (passo 3: validação) — stat confirmou, então marca como feito
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window, { failRead: 'wrong-app' });
    const r = await md.exportBackup();
    check('conteúdo inválido na validação retorna erro (não sucesso)', r.ok === false, JSON.stringify(r));
    check('conteúdo inválido: arquivo foi salvo', r.saved === true, JSON.stringify(r));
    check('conteúdo inválido informa o passo', r.step === 'conferir-conteudo', JSON.stringify(r));
    check('conteúdo inválido: marcado (stat confirmou size>0)', !!md.db.settings.lastBackup);
    check('aviso distinto (validação)', resultModalTitle(window) === 'Backup salvo, mas não consegui conferir');
    bridge.restore();
    window.close();
  }
  {
    // (e) falta de permissão explica o caminho
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window, { failSave: true, permission: true });
    const r = await md.exportBackup();
    check('falha por permissão retorna erro', r.ok === false && r.permission === true, JSON.stringify(r));
    check('falha por permissão informa o passo', r.step === 'gravar', JSON.stringify(r));
    check('aviso explica o caminho das permissões', resultModalText(window).indexOf('Configurações do celular > Apps > Minha Despensa > Permissões') >= 0);
    check('aviso de permissão mostra o erro', resultModalText(window).indexOf('Permission denied') >= 0);
    bridge.restore();
    window.close();
  }

  console.log('== Download por link dentro do app nunca finge sucesso ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window);
    md.buildBackupFile();
    check('downloadBlob dentro do app retorna falso', md.downloadBlob(md.lastResultFile.blob, md.lastResultFile.name) === false);
    const dl = md.downloadLastFile();
    check('Baixar novamente dentro do app não finge sucesso', dl.ok === false && dl.inApp === true, JSON.stringify(dl));
    check('aviso honesto do download no app', window.document.getElementById('toast').textContent.indexOf('não funciona dentro do aplicativo') >= 0);
    bridge.restore();
    window.close();
  }
  {
    // Fora do app (navegador): download funciona e avisa Downloads.
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    window.URL.createObjectURL = () => 'blob:teste';
    window.URL.revokeObjectURL = () => {};
    const r = await md.exportBackup();
    check('export no navegador baixa', r.ok === true && r.mode === 'download', JSON.stringify(r));
    check('navegador marca backup feito', !!md.db.settings.lastBackup);
    check('aviso aponta a pasta Downloads', window.document.getElementById('toast').textContent.indexOf('Downloads') >= 0);
    window.close();
  }

  console.log('== Importar válido: round-trip sem duplicar, item a item ==');
  {
    const { window: wA } = freshDom();
    const mdA = wA.__md;
    const seed = seedData(mdA);
    const json = mdA.buildBackupFile().json;
    const lotId = seed.lot.id;
    const recipeId = seed.recipe.id;
    wA.close();

    const { window } = freshDom();
    const md = window.__md;
    md.setTheme('feira');
    const pv = md.importBackupText(json, 'minha-despensa-backup-10-12-2026-08-08.json');
    check('prévia válida', pv.ok === true, JSON.stringify(pv));
    check('restauração total detectada (app vazio)', pv.fullRestore === true);
    check('prévia conta produtos', pv.counts.products >= 1);
    check('prévia conta listas', pv.counts.lists === 2);
    check('prévia conta lotes', pv.counts.stockLots === 1);
    check('prévia conta movimentações', pv.counts.movements >= 1);
    check('prévia conta compras', pv.counts.purchases === 1);
    check('prévia conta preços', pv.counts.priceHistory === 1);
    check('prévia conta receitas', pv.counts.recipes === 1);
    check('prévia conta categorias', pv.counts.categories === 1);
    check('prévia mostra o total (inclui a pré-lista da v1.1.0)', pv.total === pv.counts.products + pv.counts.lists + pv.counts.stockLots + pv.counts.movements + pv.counts.purchases + pv.counts.priceHistory + pv.counts.recipes + pv.counts.categories + pv.counts.preList);
    check('modal avisa restauração total', window.document.getElementById('backupModalBody').textContent.indexOf('Restauração total') >= 0);
    check('modal declara que o tema não muda', window.document.getElementById('backupModalBody').textContent.indexOf('tema deste aparelho não muda') >= 0);
    const r = md.confirmBackupImport('keep-both');
    check('importação total ok', r.ok === true && r.fullRestore === true && r.added === pv.total, JSON.stringify(r));
    check('listas restauradas', md.db.lists.length === 2 && md.db.lists.some((x) => x.name === 'Arroz'));
    check('lote restaurado com validade', md.db.stockLots.length === 1 && md.db.stockLots[0].id === lotId && md.db.stockLots[0].expires === todayPlus(30));
    check('movimentações restauradas', md.db.movements.length >= 1);
    check('compra restaurada', md.db.purchases.length === 1 && md.db.purchases[0].market === 'Atacadão');
    check('histórico de preços restaurado', md.db.priceHistory.length === 1 && md.db.priceHistory[0].refPrice === 12.5);
    check('receita restaurada', md.db.recipes.length === 1 && md.db.recipes[0].id === recipeId);
    check('categoria restaurada', md.db.categories.length === 1 && md.db.categories[0].name === 'Grãos');
    check('ajustes restaurados (orçamento)', md.db.settings.monthlyBudget === 800);
    check('tema do aparelho NÃO muda na importação', md.db.settings.theme === 'feira');
    check('PIN continua desligado após importar', md.db.settings.lockEnabled === false && !md.db.settings.pinHash);
    // Reimportar o mesmo backup não duplica nada.
    const pv2 = md.importBackupText(json, 'minha-despensa-backup-10-12-2026-08-08.json');
    const r2 = md.confirmBackupImport('keep-both');
    check('reimportar não duplica', r2.ok === true && r2.added === 0 && r2.updated === 0, JSON.stringify(r2));
    check('listas continuam 2 após reimportar', md.db.lists.length === 2);
    check('lotes continuam 1 após reimportar', md.db.stockLots.length === 1);
    void pv2;
    window.close();
  }

  console.log('== Importar inválido recusado sem tocar nos dados ==');
  {
    const cases = [
      ['texto que não é JSON', 'isto não é json {{{'],
      ['JSON quebrado', '{"app":"Minha Despensa",'],
      ['objeto vazio', '{}'],
      ['backup de outro app', JSON.stringify({ app: 'Minhas Finanças', schemaVersion: 1, categories: [], products: [], lists: [], stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [] })],
      ['versão de formato mais nova', JSON.stringify({ app: 'Minha Despensa', schemaVersion: 99, categories: [], products: [], lists: [], stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [] })],
      ['backup incompleto (sem coleções)', JSON.stringify({ app: 'Minha Despensa', schemaVersion: 1 })],
    ];
    for (const [label, text] of cases) {
      const { window } = freshDom();
      const md = window.__md;
      seedData(md);
      const before = JSON.stringify(md.db);
      const r = md.importBackupText(text, 'backup.json');
      check('recusado: ' + label, r.ok === false, JSON.stringify(r));
      check('dados intactos: ' + label, JSON.stringify(md.db) === before);
      check('nenhum backup pendente: ' + label, md.pendingBackup === null);
      window.close();
    }
  }

  console.log('== Conflitos: prevalece o mais recente, com aviso de quantos ==');
  {
    // Backup mais recente vence.
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const prod = md.db.products.find((p) => p.name === 'Arroz');
    prod.updatedAt = '2026-12-01';
    prod.minStock = 1;
    md.saveData();
    const backup = JSON.parse(md.buildBackupFile().json);
    const bp = backup.products.find((p) => p.name === 'Arroz');
    bp.updatedAt = '2026-12-10';
    bp.minStock = 5;
    const r = md.mergeBackupData(backup, {});
    check('registro mais recente do backup atualiza', r.ok === true && r.updated === 1, JSON.stringify(r));
    check('valor novo aplicado', md.db.products.find((p) => p.name === 'Arroz').minStock === 5);
    window.close();
  }
  {
    // Backup mais antigo NÃO sobrescreve.
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const prod = md.db.products.find((p) => p.name === 'Arroz');
    prod.updatedAt = '2026-12-10';
    prod.minStock = 9;
    md.saveData();
    const backup = JSON.parse(md.buildBackupFile().json);
    const bp = backup.products.find((p) => p.name === 'Arroz');
    bp.updatedAt = '2026-12-01';
    bp.minStock = 2;
    const r = md.mergeBackupData(backup, {});
    check('registro mais antigo não sobrescreve', r.ok === true && r.updated === 0, JSON.stringify(r));
    check('valor local mantido', md.db.products.find((p) => p.name === 'Arroz').minStock === 9);
    window.close();
  }
  {
    // Registro idêntico: nada muda.
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const json = md.buildBackupFile().json;
    const before = JSON.stringify(md.db);
    const r = md.mergeBackupData(JSON.parse(json), {});
    check('idêntico: nada atualizado', r.ok === true && r.updated === 0 && r.added === 0, JSON.stringify(r));
    check('idêntico: dados iguais', JSON.stringify(md.db) === before);
    window.close();
  }
  {
    // Mesmo nome, id diferente: pergunta antes de juntar; sem confirmar, mantém os dois.
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const backup = JSON.parse(md.buildBackupFile().json);
    const bp = backup.products.find((p) => p.name === 'Arroz');
    bp.id = 'id-outro-aparelho';
    const pv = md.previewImport(backup);
    check('duplicidade por nome detectada na prévia', pv.ok === true && pv.duplicates.length === 1 && pv.duplicates[0].name === 'Arroz', JSON.stringify(pv.duplicates));
    const rKeep = md.mergeBackupData(backup, { mergeNameDuplicates: false });
    check('sem confirmar junção, mantém os dois', rKeep.ok === true && md.db.products.filter((p) => p.name === 'Arroz').length === 2, JSON.stringify(rKeep));
    window.close();
  }
  {
    // Mesmo nome, id diferente, COM confirmação: junta num só e religa o lote.
    const { window } = freshDom();
    const md = window.__md;
    const seed = seedData(md);
    const backup = JSON.parse(md.buildBackupFile().json);
    const bp = backup.products.find((p) => p.name === 'Arroz');
    bp.id = 'id-outro-aparelho';
    const bl = backup.stockLots.find((l) => l.productName === 'Arroz');
    bl.id = 'lote-outro-aparelho';
    bl.productId = 'id-outro-aparelho';
    const r = md.mergeBackupData(backup, { mergeNameDuplicates: true });
    check('com confirmação, junta os iguais', r.ok === true && r.mergedDuplicates === 1, JSON.stringify(r));
    check('só um produto Arroz após juntar', md.db.products.filter((p) => p.name === 'Arroz').length === 1);
    const mergedLot = md.db.stockLots.find((l) => l.id === 'lote-outro-aparelho');
    check('lote importado religa ao produto mantido', !!mergedLot && mergedLot.productId === seed.lot.productId, JSON.stringify(mergedLot && mergedLot.productId));
    window.close();
  }

  console.log('== Excel .xlsx real ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const sheets = md.buildExcelSheets();
    check('Excel tem 3 abas', sheets.map((s) => s.name).join(',') === 'Compras,Estoque,Preços');
    check('aba Compras tem o item', sheets[0].rows.some((r) => r[3] === 'Arroz'));
    check('aba Estoque tem o lote', sheets[1].rows.some((r) => r[0] === 'Arroz'));
    check('aba Preços tem o registro', sheets[2].rows.some((r) => r[0] === 'Arroz'));
    const bytes = md.buildXlsxBytes(sheets);
    check('arquivo começa com PK (zip)', bytes[0] === 0x50 && bytes[1] === 0x4b);
    check('número de série da data', md.excelSerial('2026-12-10') === 46366, String(md.excelSerial('2026-12-10')));
    const tmpXlsx = path.join('/tmp', 'minha-despensa-etapa6-teste.xlsx');
    fs.writeFileSync(tmpXlsx, Buffer.from(bytes));
    const py = [
      'import sys, openpyxl',
      'wb = openpyxl.load_workbook(sys.argv[1])',
      'assert wb.sheetnames == ["Compras", "Estoque", "Preços"], wb.sheetnames',
      'c = wb["Compras"]',
      'assert c.cell(1, 1).value == "Data" and c.cell(1, 4).value == "Item"',
      'row = [c.cell(2, i).value for i in range(1, 10)]',
      'import datetime',
      'assert isinstance(row[0], datetime.datetime), type(row[0])',
      'assert isinstance(row[4], (int, float)) and row[4] == 2, row[4]',
      'assert isinstance(row[6], (int, float)) and abs(row[6] - 12.5) < 1e-9, row[6]',
      'assert isinstance(row[7], (int, float)) and abs(row[7] - 12.5) < 1e-9, row[7]',
      'assert row[3] == "Arroz" and row[2] == "Atacadão"',
      'e = wb["Estoque"]',
      'assert e.cell(1, 1).value == "Produto" and e.cell(1, 5).value == "Validade"',
      'assert isinstance(e.cell(2, 5).value, datetime.datetime), type(e.cell(2, 5).value)',
      'assert isinstance(e.cell(2, 4).value, (int, float)) and e.cell(2, 4).value == 2',
      'p = wb["Preços"]',
      'assert p.cell(1, 1).value == "Produto" and p.cell(1, 3).value == "Data"',
      'assert isinstance(p.cell(2, 3).value, datetime.datetime)',
      'assert isinstance(p.cell(2, 4).value, (int, float)) and abs(p.cell(2, 4).value - 12.5) < 1e-9',
      'assert isinstance(p.cell(2, 5).value, (int, float)) and abs(p.cell(2, 5).value - 12.5) < 1e-9',
      'print("OPENPYXL OK")',
    ].join('\n');
    const res = spawnSync('python3', ['-c', py, tmpXlsx], { encoding: 'utf8' });
    if (res.status === 0 && String(res.stdout).indexOf('OPENPYXL OK') >= 0) {
      check('xlsx abre em programa compatível (openpyxl): 3 abas, números como números, datas como datas', true);
    } else if (String(res.stderr).indexOf('ModuleNotFoundError') >= 0 || String(res.stderr).indexOf('No module named') >= 0) {
      console.log('  LIMITAÇÃO: openpyxl indisponível neste ambiente — validação estrutural do zip feita, abertura em programa compatível NÃO validada aqui');
      check('xlsx: validação estrutural do zip (PK + 3 abas nas partes)', Buffer.from(bytes).toString('latin1').indexOf('xl/worksheets/sheet3.xml') >= 0);
    } else {
      check('xlsx abre em programa compatível (openpyxl): 3 abas, números como números, datas como datas', false, (res.stdout || '') + (res.stderr || ''));
    }
    // Exportar pelo botão: no navegador baixa; no app salva em Documentos.
    window.URL.createObjectURL = () => 'blob:teste';
    window.URL.revokeObjectURL = () => {};
    const xr = await md.exportExcel();
    check('exportar Excel no navegador baixa', xr.ok === true && xr.mode === 'download', JSON.stringify(xr));
    check('Excel não marca lastBackup', md.db.settings.lastBackup === null || md.db.settings.lastBackup === undefined);
    window.close();
  }

  console.log('== Excel no app: salvo, não conferido e falha de gravação ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window);
    const xr = await md.exportExcel();
    check('exportar Excel no app salva em Documentos', xr.ok === true && xr.mode === 'documents', JSON.stringify(xr));
    check('Excel no app: toast exato', window.document.getElementById('toast').textContent === 'Excel salvo em Documentos: ' + xr.name + '. Abra o app Arquivos para ver.', window.document.getElementById('toast').textContent);
    check('Excel no app: sucesso NÃO abre modal', window.document.getElementById('backupResultModal').classList.contains('open') === false);
    check('Excel no app não marca lastBackup', md.db.settings.lastBackup === null || md.db.settings.lastBackup === undefined);
    bridge.restore();
    window.close();
  }
  {
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window, { failStat: true });
    const xr = await md.exportExcel();
    check('Excel salvo mas não conferido retorna erro (não sucesso)', xr.ok === false, JSON.stringify(xr));
    check('Excel não conferido: arquivo foi salvo', xr.saved === true, JSON.stringify(xr));
    check('Excel não conferido: passo informado', xr.step === 'conferir-existe', JSON.stringify(xr));
    check('Excel não conferido: aviso distinto', resultModalTitle(window) === 'Backup salvo, mas não consegui conferir');
    check('Excel não conferido: aviso NÃO diz "não consegui salvar"', resultModalText(window).indexOf('Não consegui salvar') < 0);
    bridge.restore();
    window.close();
  }
  {
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window, { failSave: true });
    const xr = await md.exportExcel();
    check('Excel com gravação falha retorna erro', xr.ok === false, JSON.stringify(xr));
    check('Excel com gravação falha informa o passo', xr.step === 'gravar', JSON.stringify(xr));
    check('Excel com gravação falha: aviso de falha', resultModalTitle(window) === 'Não consegui salvar em Documentos');
    check('Excel com gravação falha: aviso mostra o erro', resultModalText(window).indexOf('write failed') >= 0);
    bridge.restore();
    window.close();
  }

  console.log('== Compartilhar marca backup feito; cancelar não marca ==');
  /* v1.0.7: o botão Sincronizar virou login+Drive (ver test-etapa7.js);
     a folha de compartilhamento continua como fallback sem login, agora
     pelo botão "Compartilhar backup" (shareBackupFile). */
  {
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window);
    window.__capShareFile = async () => ({ ok: true, shared: true });
    const r = await md.shareBackupFile('drive');
    check('compartilhar (Drive) com sucesso', r.ok === true && r.shared === true, JSON.stringify(r));
    check('compartilhar marca backup feito', !!md.db.settings.lastBackup);
    bridge.restore();
    window.close();
  }
  {
    const { window } = freshDom();
    const md = window.__md;
    seedData(md);
    const bridge = mockApp(window);
    window.__capShareFile = async () => ({ ok: false, cancelled: true });
    const r = await md.shareBackupFile('drive');
    check('cancelar retorna cancelado', r.ok === false && r.cancelled === true, JSON.stringify(r));
    check('cancelar NÃO marca backup feito', !md.db.settings.lastBackup);
    check('aviso de cancelamento', window.document.getElementById('toast').textContent.indexOf('Compartilhamento cancelado. Nenhuma cópia foi enviada.') >= 0);
    bridge.restore();
    window.close();
  }

  console.log('== Lembrete mensal de backup ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const never = md.backupReminderInfo(null);
    check('nunca fez backup: never', never.never === true && never.overdue === false);
    check('nunca fez: mensagem pede o primeiro backup', never.message.indexOf('ainda não fez backup') >= 0);
    const old = new Date(Date.now() - 40 * 86400000).toISOString();
    const overdue = md.backupReminderInfo(old);
    check('mais de 30 dias: vencido', overdue.overdue === true && overdue.days >= 40);
    const recent = new Date(Date.now() - 5 * 86400000).toISOString();
    const ok = md.backupReminderInfo(recent);
    check('fez recentemente: em dia', ok.overdue === false && ok.never === false && ok.days === 5);
    check('limite: 30 dias não vence', md.backupReminderInfo(new Date(Date.now() - 30 * 86400000).toISOString()).overdue === false);
    check('limite: 31 dias vence', md.backupReminderInfo(new Date(Date.now() - 31 * 86400000).toISOString()).overdue === true);
    // Aviso na tela (Início e Ajustes).
    seedData(md);
    md.db.settings.lastBackup = old;
    md.saveData();
    const htmlInicio = md.renderInicio();
    check('aviso de backup vencido no Início', htmlInicio.indexOf('Faz 40 dias') >= 0 || htmlInicio.indexOf('dias desde o seu último backup') >= 0);
    md.page = 'ajustes';
    const htmlAjustes = md.renderAjustes();
    check('seção Backup e sincronização em Ajustes', htmlAjustes.indexOf('Backup e sincronização') >= 0);
    check('botão grande laranja Sincronizar com Google Drive (primário)', htmlAjustes.indexOf('<button class="btn" type="button" onclick="syncBackup()">☁️ Sincronizar com Google Drive</button>') >= 0);
    check('Exportar nas ações principais e Importar em Mais opções (v2.4.0)', (() => {
      const mainIdx = htmlAjustes.indexOf('class="backup-main-actions"');
      if (mainIdx < 0) return false;
      const expIdx = htmlAjustes.indexOf('Exportar backup', mainIdx);
      const impIdx = htmlAjustes.indexOf('Importar backup', mainIdx);
      const maisIdx = htmlAjustes.indexOf('Mais opções de backup', mainIdx);
      return expIdx > mainIdx && maisIdx > expIdx && impIdx > maisIdx;
    })());
    check('botão Exportar para Excel (secundário)', htmlAjustes.indexOf('onclick="exportExcel()">📊 Exportar para Excel</button>') >= 0);
    check('Saiba mais (details) na seção', htmlAjustes.indexOf('<details><summary>Saiba mais</summary>') >= 0);
    check('sem botão separado Enviar por e-mail', htmlAjustes.indexOf('Enviar por e-mail') < 0);
    check('sem botão separado Salvar no Google Drive', htmlAjustes.indexOf('Salvar no Google Drive') < 0);
    check('nota do destino em Documentos', htmlAjustes.indexOf('minha-despensa-backup-DD-MM-AAAA-HH-MM.json') >= 0);
    check('linha da última cópia (v2.4.0)', htmlAjustes.indexOf('Última cópia:') >= 0);
    check('aviso de backup vencido em Ajustes', htmlAjustes.indexOf('dias desde o seu último backup') >= 0);
    check('Excel declarado só para consulta', htmlAjustes.indexOf('só para consulta fora do app') >= 0);
    md.db.settings.lastBackup = recent;
    md.saveData();
    check('backup em dia: sem aviso no Início', md.renderInicio().indexOf('dias desde o seu último backup') < 0);
    // Agendar/cancelar o lembrete (sem plugin no jsdom, retorna falso sem quebrar).
    const sched = await md.scheduleBackupReminder();
    check('agendar lembrete sem plugin não quebra', sched === false);
    window.close();
  }

  console.log('== Seção de backup: ponte Capacitor presente no HTML ==');
  {
    check('__capSaveToDocuments no HTML', HTML.indexOf('__capSaveToDocuments') >= 0);
    check('__capShareFile no HTML', HTML.indexOf('__capShareFile') >= 0);
    check('__capPlugins no HTML', HTML.indexOf('__capPlugins') >= 0);
    check('__isCapacitorApp no HTML', HTML.indexOf('__isCapacitorApp') >= 0);
    check('__blobToBase64 no HTML', HTML.indexOf('__blobToBase64') >= 0);
    check('versão final v32 no rodapé', HTML.indexOf('Versão 2.4.0 (v42)') >= 0);
    const { window } = freshDom();
    check('ponte exposta em runtime', typeof window.__capSaveToDocuments === 'function' && typeof window.__capShareFile === 'function' && typeof window.__isCapacitorApp === 'function' && typeof window.__blobToBase64 === 'function');
    window.close();
  }

  console.log('\nEtapa 6: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})();
