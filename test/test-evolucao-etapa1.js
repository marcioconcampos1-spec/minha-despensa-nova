/* Testes automatizados — Minha Despensa, Evolução Etapa 1:
   confiabilidade, segurança e preservação.
   Cobre: restaurar direto do Google Drive (listar com data/tamanho,
   baixar, resumo/confirmação; sem internet, não conectado, nenhum
   backup e arquivo inválido sem alterar nada — tudo com mock, sem
   aparelho real); restauração segura (cópia automática de antes,
   voltar pela cópia, resumo com origem/data/contagens, arquivo
   corrompido/incompleto recusado sem tocar nos dados, modos
   mesclar/substituir, bloqueio do aparelho preservado); PIN com
   espera progressiva persistente e digital como caminho; backup com
   senha opcional (AES-GCM + PBKDF2 via Web Crypto do Node injetado
   no jsdom: round-trip, senha errada, adulteração, importação que
   pede a senha); migração de dados/backup antigos sem campos novos;
   tamanho do APK (abiFilters ARM + shrinkResources no build.gradle).
   Uso: node test/test-evolucao-etapa1.js   (exit 0 = tudo passando) */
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function freshDom() {
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  return { dom, window: dom.window, md: dom.window.__md };
}
function toastText(window) {
  const t = window.document.getElementById('toast');
  return t ? t.textContent : '';
}
function seedBasic(md, prefix) {
  md.addListItem({ name: prefix + ' Arroz', qty: 2, unit: 'kg', listType: 'mercado', part: 'mes' });
  md.addStockLot({ name: prefix + ' Arroz', qty: 2, unit: 'kg', place: 'despensa' });
  md.addRecipe({ name: prefix + ' Receita', servings: 2, ingredientsText: '1 kg arroz' });
  md.db.purchases.push({
    id: 'pur-' + prefix, date: '2026-12-10', month: '2026-12', listType: 'mercado',
    market: 'Mercado ' + prefix, items: [], notFound: [], totalPaid: 10,
    payments: [{ method: 'pix', amount: 10 }], paymentMethod: 'pix', updatedAt: '2026-12-10',
  });
  md.db.settings.onboardingDone = true;
  md.saveData();
}
function backupJsonOf(prefix) {
  const { window, md } = freshDom();
  seedBasic(md, prefix);
  const json = md.buildBackupFile().json;
  window.close();
  return json;
}
/* Mock do login Google + cofre + API do Drive (listar/baixar). */
function mockDrive(window, opts) {
  opts = opts || {};
  const calls = { login: 0, fetch: [] };
  const creds = new Map();
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      SocialLogin: {
        initialize: async () => {},
        login: async () => {
          calls.login++;
          if (opts.loginFails === 'cancel') throw new Error('USER_CANCELLED');
          return {
            provider: 'google',
            result: {
              accessToken: { token: 'tok-teste', expires: new Date(Date.now() + 3600e3).toISOString() },
              profile: { email: 'teste@gmail.com', name: 'Teste' },
            },
          };
        },
        logout: async () => {},
      },
      NativeBiometric: {
        isAvailable: async () => ({ isAvailable: true }),
        setCredentials: async (o) => { creds.set(o.server, { username: o.username, password: o.password }); },
        getCredentials: async (o) => {
          if (!creds.has(o.server)) throw new Error('not found');
          return creds.get(o.server);
        },
        deleteCredentials: async (o) => { creds.delete(o.server); },
      },
    },
  };
  const files = opts.files || [];
  window.__md.__setDriveFetch(async (url, o) => {
    calls.fetch.push({ url, method: (o && o.method) || 'GET' });
    if (opts.failFetch === 'offline') throw new TypeError('Failed to fetch');
    const decoded = decodeURIComponent(url);
    if (decoded.indexOf("mimeType='application/vnd.google-apps.folder'") >= 0) {
      const found = opts.folderExists === false ? [] : [{ id: 'pasta-abc', name: 'Minha Despensa' }];
      return { status: 200, json: async () => ({ files: found }) };
    }
    if (decoded.indexOf("'pasta-abc' in parents") >= 0) {
      return {
        status: 200,
        json: async () => ({
          files: files.map((f) => ({
            id: f.id, name: f.name, size: String(f.size || (f.text || '').length),
            modifiedTime: f.modifiedTime, mimeType: 'application/json',
          })),
        }),
      };
    }
    const dl = url.match(/\/drive\/v3\/files\/([^?]+)\?alt=media/);
    if (dl) {
      const f = files.find((x) => x.id === decodeURIComponent(dl[1]));
      if (!f) return { status: 404, json: async () => ({}) };
      return { status: 200, text: async () => f.text, json: async () => ({}) };
    }
    return { status: 404, json: async () => ({}) };
  });
  return { calls, creds };
}
function setOffline(window, v) {
  Object.defineProperty(window.navigator, 'onLine', { value: v, configurable: true });
}

(async () => {
  console.log('== Interface: botões novos sem remover os antigos ==');
  {
    const { window, md } = freshDom();
    md.goPage('ajustes');
    const html = window.document.getElementById('main').innerHTML;
    check('botão Restaurar do Google Drive em Ajustes > Backup',
      html.includes('onclick="listDriveBackups()"') && html.includes('Restaurar do Google Drive'));
    check('botão Exportar com senha (opcional) em Ajustes',
      html.includes('Exportar com senha'));
    check('Sincronizar/Exportar/Importar/Compartilhar/Excel continuam',
      ['Sincronizar com Google Drive', 'Exportar backup', 'Importar backup', 'Compartilhar backup', 'Exportar para Excel']
        .every((t) => html.includes(t)));
    check('Saiba mais explica restaurar do Drive + cópia de antes + senha',
      html.includes('Restaurar do Google Drive:') && html.includes('Antes de restaurar:')
      && html.includes('sem a senha, esse backup não abre'));
    check('painel de bloqueio documenta a espera do PIN',
      html.includes('começa em 30 segundos') && html.includes('a digital, quando ligada, continua funcionando'));
    check('tela de bloqueio documenta a espera',
      window.document.getElementById('lockWaitInfo').textContent.includes('30 segundos'));
    window.close();
  }

  console.log('== PIN: espera progressiva, persistência e digital ==');
  {
    const { window, md } = freshDom();
    check('escala: 1-2 erros sem espera', md.pinWaitSecondsForFails(1) === 0 && md.pinWaitSecondsForFails(2) === 0);
    check('escala: 3º erro 30s, depois dobra, teto 15 min',
      md.pinWaitSecondsForFails(3) === 30 && md.pinWaitSecondsForFails(4) === 60
      && md.pinWaitSecondsForFails(5) === 120 && md.pinWaitSecondsForFails(6) === 240
      && md.pinWaitSecondsForFails(20) === 900);
    check('texto da espera em português simples',
      md.pinWaitText(30) === '30 segundos' && md.pinWaitText(60) === '1 minuto' && md.pinWaitText(90) === '1 minuto e 30 segundos');
    md.openPinModal('setup');
    window.document.getElementById('pinSetupInput').value = '1234';
    window.document.getElementById('pinSetupConfirm').value = '1234';
    md.savePinSetup();
    md.showLockScreen();
    const inp = window.document.getElementById('lockPinInput');
    const t0 = Date.now();
    inp.value = '0000'; let r = md.unlockWithPin(t0);
    check('1º erro: sem espera, mensagem antiga mantida', r.ok === false && r.waitSeconds === 0
      && window.document.getElementById('lockError').textContent.includes('PIN errado'));
    inp.value = '0000'; r = md.unlockWithPin(t0);
    check('2º erro: ainda sem espera', r.fails === 2 && r.waitSeconds === 0);
    inp.value = '0000'; r = md.unlockWithPin(t0);
    check('3º erro: espera de 30s avisada na tela', r.waitSeconds === 30
      && window.document.getElementById('lockError').textContent.includes('espere 30 segundos'));
    check('contador persistido em chave separada (sobrevive a fechar)',
      !!window.localStorage.getItem(md.PIN_ATTEMPTS_KEY)
      && JSON.parse(window.localStorage.getItem(md.PIN_ATTEMPTS_KEY)).fails === 3);
    check('contador NÃO vai no backup', !md.buildBackupFile().json.includes('pin_tentativas'));
    inp.value = '1234'; r = md.unlockWithPin(t0 + 5000);
    check('durante a espera nem o PIN certo entra pelo PIN', r.ok === false && r.error === 'pin-wait' && r.waitSeconds === 25);
    check('tela continua bloqueada durante a espera',
      window.document.getElementById('lockScreen').style.display === 'flex');
    // Digital continua como caminho durante a espera e zera o contador.
    md.db.settings.lockBiometric = true; md.saveData();
    window.Capacitor = { Plugins: { NativeBiometric: {
      isAvailable: async () => ({ isAvailable: true }),
      verifyIdentity: async () => {},
    } } };
    const bio = await md.tryBiometricUnlock(false);
    check('digital desbloqueia durante a espera do PIN', bio === true
      && window.document.getElementById('lockScreen').style.display === 'none');
    check('digital zera o contador', md.pinLockStatus().fails === 0
      && !window.localStorage.getItem(md.PIN_ATTEMPTS_KEY));
    // Erra 3x de novo e acerta depois da espera: zera.
    md.showLockScreen();
    const t1 = Date.now();
    for (let i = 0; i < 3; i++) { inp.value = '0000'; md.unlockWithPin(t1); }
    check('espera volta após novos erros', md.pinLockStatus(t1).waiting === true);
    inp.value = '1234'; r = md.unlockWithPin(t1 + 31000);
    check('após a espera o PIN certo entra e zera', r.ok === true && md.pinLockStatus().fails === 0);
    window.close();
  }
  {
    // Contador sobrevive a "reabrir o app": nova instância lendo o mesmo storage.
    const a = freshDom();
    a.md.pinRegisterFailure(1000000); a.md.pinRegisterFailure(1000000); a.md.pinRegisterFailure(1000000);
    const saved = a.window.localStorage.getItem(a.md.PIN_ATTEMPTS_KEY);
    a.window.close();
    const b = freshDom();
    b.window.localStorage.setItem(b.md.PIN_ATTEMPTS_KEY, saved);
    const st = b.md.pinLockStatus(1000000 + 10000);
    check('reabrir o app mantém erros e espera restante', st.fails === 3 && st.waiting === true && st.waitSeconds === 20);
    b.window.close();
  }

  console.log('== Restauração segura: resumo, cópia de antes, voltar ==');
  {
    const { window, md } = freshDom();
    seedBasic(md, 'Atual');
    const beforeNames = md.db.lists.map((x) => x.name).join('|');
    const json = backupJsonOf('Novo');
    const pv = md.importBackupText(json, 'minha-despensa-backup-17-12-2026-10-00.json', { origin: 'Arquivo importado' });
    check('prévia válida com origem e contagens', pv.ok === true && pv.origin === 'Arquivo importado'
      && pv.counts.lists === 1 && pv.counts.stockLots === 1 && pv.counts.recipes === 1 && pv.counts.purchases === 1);
    const body = window.document.getElementById('backupModalBody').textContent;
    check('resumo mostra origem, data, itens e total atual',
      body.includes('Origem:') && body.includes('data do backup:') && body.includes('Resumo do backup')
      && body.includes('neste aparelho agora'));
    check('resumo avisa da cópia automática de antes', body.includes('guarda sozinho uma cópia'));
    check('botões mesclar (Importar) e Substituir tudo visíveis',
      !!window.document.getElementById('backupImportKeepBtn')
      && window.document.getElementById('backupImportReplaceBtn').style.display !== 'none');
    const r = md.confirmBackupImport('keep-both');
    check('mesclar continua funcionando', r.ok === true && md.db.lists.length === 2);
    check('cópia de antes criada e recuperável', !!r.preRestore && !!md.loadPreRestoreBackup()
      && md.loadPreRestoreBackup().data.lists.map((x) => x.name).join('|') === beforeNames);
    check('toast avisa onde voltar', toastText(window).includes('Cópia de antes guardada'));
    md.goPage('ajustes');
    check('Ajustes mostra a cópia de antes com botão de voltar',
      window.document.getElementById('main').innerHTML.includes('Restaurar a cópia de antes'));
    // Voltar pela cópia (substituindo) restaura o estado anterior.
    const pv2 = md.restorePreRestoreBackup();
    check('voltar abre o mesmo resumo/confirmação', pv2.ok === true && pv2.origin.includes('antes da última restauração'));
    const r2 = md.confirmBackupImport('replace');
    check('substituir pela cópia volta ao estado anterior', r2.ok === true && r2.replaced === true
      && md.db.lists.map((x) => x.name).join('|') === beforeNames);
    check('nova cópia de antes guarda o estado que foi substituído',
      md.loadPreRestoreBackup().data.lists.length === 2);
    window.close();
  }
  {
    // Substituir tudo preserva bloqueio/tema/conta do aparelho.
    const { window, md } = freshDom();
    seedBasic(md, 'Atual');
    md.db.settings.lockEnabled = true;
    md.db.settings.pinHash = md.hashPin('1234');
    md.db.settings.lockBiometric = true;
    md.db.settings.theme = 'feira';
    md.saveData();
    md.importBackupText(backupJsonOf('Outro'), 'backup.json');
    const r = md.confirmBackupImport('replace');
    check('substituir troca os dados', r.ok === true && md.db.lists.every((x) => x.name.startsWith('Outro')));
    check('substituir NÃO desliga o bloqueio do aparelho',
      md.db.settings.lockEnabled === true && md.db.settings.pinHash === md.hashPin('1234')
      && md.db.settings.lockBiometric === true);
    check('substituir mantém o tema do aparelho', md.db.settings.theme === 'feira');
    window.close();
  }
  {
    // Se a cópia de antes não puder ser guardada, nada é restaurado.
    const { window, md } = freshDom();
    seedBasic(md, 'Atual');
    const before = JSON.stringify(md.db.lists);
    md.importBackupText(backupJsonOf('Novo'), 'backup.json');
    const origSet = md.store.set;
    md.store.set = (k, v) => { if (k === md.PRE_RESTORE_KEY) throw new Error('quota'); return origSet.call(md.store, k, v); };
    const r = md.confirmBackupImport('replace');
    md.store.set = origSet;
    check('sem cópia de antes, restauração é recusada', r.ok === false && r.error === 'pre-restore-failed');
    check('dados intactos quando a cópia falha', JSON.stringify(md.db.lists) === before);
    check('aviso honesto de que nada foi restaurado', toastText(window).includes('não restaurei nada'));
    window.close();
  }

  console.log('== Arquivo corrompido/incompleto recusado sem alterar ==');
  {
    const { window, md } = freshDom();
    seedBasic(md, 'Atual');
    const before = JSON.stringify(md.db);
    const good = JSON.parse(backupJsonOf('Novo'));
    const cases = [
      ['não-JSON', 'isto não é json', 'invalid-json'],
      ['JSON truncado', backupJsonOf('Novo').slice(0, 120), 'invalid-json'],
      ['outro app', JSON.stringify({ ...good, app: 'Outro App' }), 'wrong-app'],
      ['sem coleções', JSON.stringify({ app: 'Minha Despensa', schemaVersion: 1 }), 'missing-collections'],
      ['coleção quebrada', JSON.stringify({ ...good, lists: [null, 42] }), 'bad-records'],
      ['data inválida', JSON.stringify({ ...good, exportedAt: 'não-é-data' }), 'bad-exported-at'],
      ['versão mais nova', JSON.stringify({ ...good, schemaVersion: 99 }), 'newer-version'],
      ['ajustes quebrados', JSON.stringify({ ...good, settings: [] }), 'bad-settings'],
    ];
    for (const [name, text, err] of cases) {
      const r = md.importBackupText(text, 'backup.json');
      check('recusa ' + name, r.ok === false && r.error === err, JSON.stringify(r));
    }
    check('nenhum caso alterou os dados', JSON.stringify(md.db) === before);
    check('nenhum caso criou cópia de antes à toa', !md.loadPreRestoreBackup());
    check('mensagem diz que nada foi alterado', md.importErrorText('bad-records').includes('Nada foi alterado'));
    window.close();
  }

  console.log('== Drive: listar, escolher e restaurar (mock) ==');
  {
    const { window, md } = freshDom();
    seedBasic(md, 'Atual');
    const jsonNovo = backupJsonOf('Drive');
    const jsonVelho = backupJsonOf('Velho');
    const m = mockDrive(window, {
      files: [
        { id: 'arq-velho', name: 'minha-despensa-backup-10-12-2026-09-00.json', text: jsonVelho, modifiedTime: '2026-12-10T12:00:00.000Z' },
        { id: 'arq-novo', name: 'minha-despensa-backup-17-12-2026-10-00.json', text: jsonNovo, modifiedTime: '2026-12-17T13:00:00.000Z' },
        { id: 'arq-outro', name: 'foto-da-familia.json', text: '{}', modifiedTime: '2026-12-17T14:00:00.000Z' },
      ],
    });
    const listed = await md.listDriveBackups();
    check('lista só backups do app, mais novo primeiro', listed.ok === true && listed.files.length === 2
      && listed.files[0].id === 'arq-novo', JSON.stringify(listed.files && listed.files.map((f) => f.id)));
    check('login reaproveitado uma vez', m.calls.login === 1);
    const body = window.document.getElementById('driveRestoreBody').textContent;
    check('lista mostra nome, data e tamanho', body.includes('minha-despensa-backup-17-12-2026-10-00.json')
      && body.includes('17/12/2026') && /KB|B/.test(body));
    check('modal de restauração do Drive aberto',
      window.document.getElementById('driveRestoreModal').classList.contains('open'));
    const r = await md.restoreDriveBackupById('arq-novo');
    check('baixar abre resumo com origem Drive', r.ok === true && r.origin.includes('Google Drive')
      && window.document.getElementById('backupModalBody').textContent.includes('Google Drive'));
    const conf = md.confirmBackupImport('replace');
    check('restaurar do Drive substitui com cópia de antes', conf.ok === true
      && md.db.lists.every((x) => x.name.startsWith('Drive')) && !!md.loadPreRestoreBackup());
    window.close();
  }
  console.log('== Drive: erros honestos sem alterar nada ==');
  {
    // Sem internet.
    const { window, md } = freshDom();
    seedBasic(md, 'Atual');
    const before = JSON.stringify(md.db.lists);
    mockDrive(window, { files: [] });
    setOffline(window, false);
    let r = await md.listDriveBackups();
    check('sem internet: erro claro', r.ok === false && r.error === 'offline'
      && toastText(window).includes('Sem internet') && toastText(window).includes('Nada foi alterado'));
    check('sem internet: dados intactos', JSON.stringify(md.db.lists) === before);
    window.close();
  }
  {
    // Não conectado (login cancelado).
    const { window, md } = freshDom();
    seedBasic(md, 'Atual');
    mockDrive(window, { loginFails: 'cancel', files: [] });
    const r = await md.listDriveBackups();
    check('não conectado/login cancelado: erro claro, nada alterado',
      r.ok === false && toastText(window).includes('Nada foi alterado') && md.db.lists.length === 1);
    window.close();
  }
  {
    // Nenhum backup na pasta / pasta inexistente.
    const a = freshDom();
    mockDrive(a.window, { files: [] });
    let r = await a.md.listDriveBackups();
    check('pasta sem backup: aviso de nenhum backup', r.ok === false && r.error === 'no-backups'
      && a.window.document.getElementById('driveRestoreBody').textContent.includes('Nenhum backup encontrado'));
    a.window.close();
    const b = freshDom();
    mockDrive(b.window, { folderExists: false, files: [] });
    r = await b.md.listDriveBackups();
    check('pasta inexistente: nenhum backup, sem criar pasta à toa', r.ok === false && r.error === 'no-backups');
    b.window.close();
  }
  {
    // Arquivo inválido no Drive.
    const { window, md } = freshDom();
    seedBasic(md, 'Atual');
    const before = JSON.stringify(md.db.lists) + JSON.stringify(md.db.recipes);
    mockDrive(window, {
      files: [{ id: 'arq-ruim', name: 'minha-despensa-backup-17-12-2026-10-00.json', text: '{"app":"Outro"}', modifiedTime: '2026-12-17T13:00:00.000Z' }],
    });
    await md.listDriveBackups();
    const r = await md.restoreDriveBackupById('arq-ruim');
    check('arquivo inválido do Drive recusado', r.ok === false && toastText(window).includes('Nada foi alterado'));
    check('dados intactos após arquivo inválido (só o id da pasta é lembrado)',
      JSON.stringify(md.db.lists) + JSON.stringify(md.db.recipes) === before && !md.loadPreRestoreBackup());
    window.close();
  }

  console.log('== Backup com senha: round-trip e importação ==');
  {
    const { window, md } = freshDom();
    // jsdom não tem Web Crypto: injeta o do Node (no aparelho é o do WebView).
    Object.defineProperty(window, 'crypto', { value: require('crypto').webcrypto, configurable: true });
    seedBasic(md, 'Secreto');
    const file = await md.buildEncryptedBackupFile('minha frase secreta');
    check('arquivo com senha gerado (.json -com-senha)', file.ok === true && /-com-senha\.json$/.test(file.name));
    check('envelope não vaza os dados', !file.json.includes('Secreto Arroz') && md.isEncryptedBackup(JSON.parse(file.json)));
    check('envelope válido (AES-GCM + PBKDF2)', md.validateEncryptedBackup(JSON.parse(file.json)).ok === true
      && JSON.parse(file.json).cipher.name === 'AES-GCM' && JSON.parse(file.json).kdf.iterations >= 100000);
    const dec = await md.decryptBackupEnvelope(JSON.parse(file.json), 'minha frase secreta');
    check('round-trip: senha certa abre com os dados', dec.ok === true && dec.data.lists[0].name === 'Secreto Arroz');
    const wrong = await md.decryptBackupEnvelope(JSON.parse(file.json), 'senha errada');
    check('senha errada não abre', wrong.ok === false && wrong.error === 'wrong-password');
    const tampered = JSON.parse(file.json);
    tampered.data = (tampered.data[0] === 'A' ? 'B' : 'A') + tampered.data.slice(1);
    const tam = await md.decryptBackupEnvelope(tampered, 'minha frase secreta');
    check('arquivo adulterado não abre', tam.ok === false);
    const weak = await md.encryptBackupData(md.buildBackupData(), '123');
    check('senha curta recusada', weak.ok === false && weak.error === 'weak-password');
    // Importação detecta e pede a senha; errada mantém a janela; certa abre o resumo.
    seedBasic(md, 'Atual');
    const beforeLists = md.db.lists.length;
    const pv = md.importBackupText(file.json, file.name);
    check('importar com senha pede a senha antes de tudo', pv.ok === false && pv.encrypted === true
      && window.document.getElementById('backupPasswordModal').classList.contains('open'));
    check('nada mudou antes da senha', md.db.lists.length === beforeLists);
    window.document.getElementById('backupPasswordInput').value = 'errada';
    let sub = await md.submitBackupPassword();
    check('senha errada na janela: erro e nada muda', sub.ok === false
      && window.document.getElementById('backupPasswordError').textContent.includes('Senha errada')
      && md.db.lists.length === beforeLists);
    window.document.getElementById('backupPasswordInput').value = 'minha frase secreta';
    sub = await md.submitBackupPassword();
    check('senha certa abre o resumo de restauração', sub.ok === true
      && window.document.getElementById('backupModal').classList.contains('open'));
    const conf = md.confirmBackupImport('keep-both');
    check('restaurar backup com senha funciona (com cópia de antes)', conf.ok === true && !!md.loadPreRestoreBackup());
    window.close();
  }
  {
    // Sem Web Crypto: erro honesto, sem fingir proteção.
    const { window, md } = freshDom();
    Object.defineProperty(window, 'crypto', { value: {}, configurable: true });
    const r = await md.encryptBackupData(md.buildBackupData(), 'senha longa o bastante');
    check('sem Web Crypto avisa e não gera arquivo', r.ok === false && r.error === 'crypto-unavailable');
    window.close();
  }

  console.log('== Migração: dados e backups antigos sem campos novos ==');
  {
    // Backup antigo (antes de pré-lista/notas/nomes de mercado/campos novos).
    const { window, md } = freshDom();
    seedBasic(md, 'Atual');
    const antigo = {
      app: 'Minha Despensa', schemaVersion: 1, exportedAt: '2026-12-01T12:00:00.000Z',
      settings: { ownerName: 'Márcio Campos', monthlyBudget: 500 },
      categories: ['Grãos'], products: [], lists: [{
        id: 'l-antiga', name: 'Feijão', qty: 1, unit: 'kg', listType: 'mercado', part: 'mes',
        month: '2026-12', done: false, price: 8, updatedAt: '2026-12-01',
      }],
      stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [],
    };
    const pv = md.importBackupText(JSON.stringify(antigo), 'minha-despensa-backup-01-12-2026-09-00.json');
    check('backup antigo é aceito na prévia', pv.ok === true, JSON.stringify(pv));
    const r = md.confirmBackupImport('keep-both');
    check('backup antigo mescla sem perda', r.ok === true && md.db.lists.some((x) => x.name === 'Feijão'));
    check('campos novos ganham padrão seguro', Array.isArray(md.db.preList) && md.db.preList.length > 0
      && Array.isArray(md.db.marketNames) && Array.isArray(md.db.importedNfceKeys));
    window.close();
  }
  {
    // Dados locais da v1.6.0 (sem chaves novas) carregam igual.
    const a = freshDom();
    seedBasic(a.md, 'V160');
    const stored = a.window.localStorage.getItem('minhaDespensa_v1');
    a.window.close();
    const b = freshDom();
    b.window.localStorage.setItem('minhaDespensa_v1', stored);
    b.md.db = b.md.loadData();
    check('dados da v1.6.0 carregam sem perda', b.md.db.lists.length === 1
      && b.md.db.lists[0].name === 'V160 Arroz' && b.md.db.recipes.length === 1);
    check('sem cópia pré-restauração nem contador: padrão seguro',
      b.md.loadPreRestoreBackup() === null && b.md.pinLockStatus().fails === 0);
    b.window.close();
  }

  console.log('== Tamanho do APK (build.gradle) ==');
  {
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    check('abiFilters só ARM (sem x86/x86_64 de emulador)',
      /abiFilters 'arm64-v8a', 'armeabi-v7a'/.test(gradle) && !/abiFilters[^}]*x86/.test(gradle));
    check('shrinkResources ligado junto do minify', /minifyEnabled true/.test(gradle) && /shrinkResources true/.test(gradle));
    check('versão final da evolução (2.3.9 / 41)',
      /versionCode 41/.test(gradle) && /versionName "2\.3\.9"/.test(gradle)
      && HTML.includes("APP_VERSION='2.3.9'"));
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    check('package.json na versão final 2.3.9 e npm test inclui esta suíte',
      pkg.version === '2.3.9' && pkg.scripts.test.includes('test-evolucao-etapa1.js'));
  }

  console.log('\nEvolução etapa 1: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
