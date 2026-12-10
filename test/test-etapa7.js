/* Testes automatizados — Minha Despensa, Etapa 7: Google Drive.
   Roda o www/index.html real num DOM (jsdom) e exercita: plugin de login
   @capgo/capacitor-social-login (Capacitor 9) e MainActivity modificada
   para o escopo drive.file; GOOGLE_CLIENT_ID configurado (v1.0.7) com o
   Client ID da Web do projeto PRÓPRIO "Minha Despensa" (ob8lsehd...),
   nunca o ID antigo do projeto compartilhado com o Minhas Finanças
   (fkrvh02o...); login com Google (perfil + accessToken, escopo drive.file,
   cancelamento honesto, erro 28444 de configuração); busca da pasta
   "Minha Despensa" (cria se não existir, reusa o id guardado);
   upload multipart do JSON com confirmação do Drive; syncBackup completo
   (marca backup feito e registra último envio SÓ com confirmação);
   sem Client ID → explica o que falta sem tentar logar; sem internet →
   avisa e não envia; falha no envio → não marca sucesso; token guardado
   no cofre seguro (NativeBiometric), nunca no backup nem em texto puro;
   desconectar limpa conta/token/pasta; fallback do compartilhamento
   continua existindo em Ajustes.
   Uso: node test/test-etapa7.js   (exit 0 = tudo passando) */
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
  return { dom, window: dom.window };
}
function toastText(window) {
  const t = window.document.getElementById('toast');
  return t ? t.textContent : '';
}
function modalTitle(window) {
  const t = window.document.getElementById('backupResultTitle');
  return t ? t.textContent : '';
}
function modalText(window) {
  const b = window.document.getElementById('backupResultBody');
  return b ? b.textContent : '';
}

/* Simula o plugin de login + o cofre seguro + a API do Drive. */
function mockDrive(window, opts) {
  opts = opts || {};
  const calls = { login: 0, initialize: 0, logout: 0, fetch: [] };
  const creds = new Map();
  if (opts.seedToken) {
    creds.set('minha-despensa-google-drive', {
      username: opts.seedEmail || 'teste@gmail.com',
      password: JSON.stringify({ token: opts.seedToken, expiresAt: Date.now() + 3600 * 1000 }),
    });
  }
  const loginResult = {
    provider: 'google',
    result: {
      accessToken: { token: opts.token || 'tok-teste-123', expires: new Date(Date.now() + 3600 * 1000).toISOString() },
      idToken: 'id-tok-teste',
      profile: { email: opts.email || 'teste@gmail.com', name: 'Teste', id: '123', givenName: 'Teste', familyName: '', imageUrl: null },
    },
  };
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      SocialLogin: {
        initialize: async (o) => { calls.initialize++; calls.initOpts = o; },
        login: async (o) => {
          calls.login++;
          calls.loginOpts = o;
          if (opts.loginFails === 'cancel') throw new Error('USER_CANCELLED');
          if (opts.loginFails === 'config') throw new Error('[28444] Developer console is not set up correctly');
          if (opts.loginFails === 'nocred') throw new Error('NoCredentialException: No credentials available');
          if (opts.loginNoToken) return { provider: 'google', result: { accessToken: null, idToken: 'x', profile: { email: 'teste@gmail.com', name: 'Teste' } } };
          return loginResult;
        },
        logout: async () => { calls.logout++; },
        isLoggedIn: async () => ({ isLoggedIn: calls.login > 0 }),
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
  const fetchMock = async (url, o) => {
    calls.fetch.push({ url, method: (o && o.method) || 'GET', body: (o && o.body) || null });
    if (opts.failFetch === 'offline') throw new TypeError('Failed to fetch');
    if (url.indexOf('/drive/v3/files?q=') >= 0) {
      if (opts.failList) return { status: 500, json: async () => ({ error: { message: 'boom' } }) };
      const files = opts.folderExists === false ? [] : [{ id: opts.folderId || 'pasta-abc', name: 'Minha Despensa' }];
      return { status: 200, json: async () => ({ files }) };
    }
    if (url === 'https://www.googleapis.com/drive/v3/files' && o.method === 'POST') {
      return { status: 200, json: async () => ({ id: opts.createdFolderId || 'pasta-nova-1', name: 'Minha Despensa' }) };
    }
    if (url.indexOf('/upload/drive/v3/files') >= 0) {
      if (opts.failUpload) return { status: 500, json: async () => ({ error: { message: 'upload falhou' } }) };
      if (opts.upload404) return { status: 404, json: async () => ({ error: { message: 'not found' } }) };
      return { status: 200, json: async () => ({ id: 'arquivo-xyz', name: 'minha-despensa-backup.json' }) };
    }
    return { status: 404, json: async () => ({}) };
  };
  window.__md.__setDriveFetch(fetchMock);
  window.__md.GOOGLE_CLIENT_ID = opts.clientId === undefined ? 'teste-web.apps.googleusercontent.com' : opts.clientId;
  return { calls, creds };
}
function setOffline(window, v) {
  Object.defineProperty(window.navigator, 'onLine', { value: v, configurable: true });
}

(async () => {
  console.log('== Configuração estática: plugin, MainActivity, Client ID ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    check('plugin @capgo/capacitor-social-login instalado (Capacitor 9)', pkg.dependencies['@capgo/capacitor-social-login'] === '^9.0.2', pkg.dependencies['@capgo/capacitor-social-login']);
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
    check('capacitor.config: só Google ligado no SocialLogin',
      cfg.plugins && cfg.plugins.SocialLogin && cfg.plugins.SocialLogin.providers.google === true &&
      cfg.plugins.SocialLogin.providers.facebook === false && cfg.plugins.SocialLogin.providers.apple === false);
    const main = fs.readFileSync(path.join(ROOT, 'android', 'app', 'src', 'main', 'java', 'com', 'marcioconcampos', 'minhadespensa2', 'MainActivity.java'), 'utf8');
    check('MainActivity implementa ModifiedMainActivityForSocialLoginPlugin', main.indexOf('implements ModifiedMainActivityForSocialLoginPlugin') >= 0);
    check('MainActivity repassa onActivityResult ao plugin', main.indexOf('handleGoogleLoginIntent') >= 0 && main.indexOf('REQUEST_AUTHORIZE_GOOGLE_MIN') >= 0);
    check('GOOGLE_CLIENT_ID configurado com o Client ID da Web do projeto próprio (ob8lsehd...)',
      /var GOOGLE_CLIENT_ID = '390543938673-ob8lsehd8escef44926dai3k0mre2bqb\.apps\.googleusercontent\.com'/.test(HTML));
    check('Client ID antigo do projeto compartilhado (fkrvh02o...) NÃO está no app',
      HTML.indexOf('448045848545-fkrvh02oc2a92phrpp9c2nkqannd1n1v.apps.googleusercontent.com') < 0);
    check('Client ID duplicado (6m44in6p...) NÃO está no app',
      HTML.indexOf('448045848545-6m44in6ph3rbfknj7ltga6pvcn8qju6c.apps.googleusercontent.com') < 0);
    check('escopo drive.file no código', HTML.indexOf('https://www.googleapis.com/auth/drive.file') >= 0);
    check('pasta "Minha Despensa" no código', HTML.indexOf("DRIVE_FOLDER_NAME = 'Minha Despensa'") >= 0);
    check('Saiba mais explica conta própria / pasta própria', HTML.indexOf('PRÓPRIA conta') >= 0 && HTML.indexOf('PRÓPRIA pasta') >= 0);
    check('Saiba mais cita usuários de teste', HTML.indexOf('usuários de teste') >= 0);
    check('Saiba mais cita que o Drive precisa de internet', HTML.indexOf('O Drive precisa de internet') >= 0);
  }

  console.log('== Mensagens de erro do login ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('cancelar → "Login cancelado"', md.driveLoginErrorText(new Error('USER_CANCELLED')).indexOf('Login cancelado') === 0);
    check('28444 → configuração (Client ID ou SHA-1)', md.driveLoginErrorText(new Error('[28444] Developer console is not set up correctly')).indexOf('Client ID ou SHA-1') >= 0);
    check('sem conta Google → orientar adicionar conta', md.driveLoginErrorText(new Error('NoCredentialException')).indexOf('Adicione uma conta Google') >= 0);
    check('erro genérico → tentar de novo', md.driveLoginErrorText(new Error('boom')).indexOf('Tente de novo') >= 0 || md.driveLoginErrorText(new Error('boom')).indexOf('tente de novo') >= 0);
    window.close();
  }

  console.log('== Login + pasta existente + upload ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const m = mockDrive(window, { folderExists: true });
    const lg = await md.driveLogin();
    check('login ok com conta', lg.ok && lg.account.email === 'teste@gmail.com', JSON.stringify(lg));
    check('login pediu o escopo drive.file', Array.isArray(m.calls.loginOpts.options.scopes) && m.calls.loginOpts.options.scopes[0] === md.DRIVE_SCOPE);
    check('initialize recebeu o Client ID da Web', m.calls.initOpts.google.webClientId === 'teste-web.apps.googleusercontent.com' && m.calls.initOpts.google.mode === 'online');
    const f = await md.driveFindOrCreateFolder('tok-teste-123');
    check('pasta existente reutilizada (não criada)', f.ok && f.id === 'pasta-abc' && f.created === false, JSON.stringify(f));
    const listCall = m.calls.fetch.find((c) => c.url.indexOf('/drive/v3/files?q=') >= 0);
    check('busca filtra por nome + tipo pasta', listCall && decodeURIComponent(listCall.url).indexOf("name='Minha Despensa'") >= 0 && decodeURIComponent(listCall.url).indexOf('application/vnd.google-apps.folder') >= 0);
    const file = md.buildBackupFile();
    const up = await md.driveUploadBackup('tok-teste-123', 'pasta-abc', file);
    check('upload confirmado pelo Drive (id)', up.ok && up.id === 'arquivo-xyz', JSON.stringify(up));
    const upCall = m.calls.fetch.find((c) => c.url.indexOf('/upload/drive/v3/files') >= 0);
    check('upload multipart leva nome do arquivo e pasta', upCall && upCall.body.indexOf(file.name) >= 0 && upCall.body.indexOf('pasta-abc') >= 0);
    check('upload leva o JSON do backup', upCall && upCall.body.indexOf('"app"') >= 0);
    window.close();
  }

  console.log('== Pasta inexistente → cria ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const m = mockDrive(window, { folderExists: false });
    const f = await md.driveFindOrCreateFolder('tok-teste-123');
    check('pasta criada quando não existe', f.ok && f.created === true && f.id === 'pasta-nova-1', JSON.stringify(f));
    const createCall = m.calls.fetch.find((c) => c.url === 'https://www.googleapis.com/drive/v3/files' && c.method === 'POST');
    const body = createCall ? JSON.parse(createCall.body) : {};
    check('criação com nome + mimeType de pasta', body.name === 'Minha Despensa' && body.mimeType === 'application/vnd.google-apps.folder', createCall && createCall.body);
    window.close();
  }

  console.log('== syncBackup completo ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const m = mockDrive(window, { folderExists: false });
    const r = await md.syncBackup();
    check('sync ok', r.ok === true && r.mode === 'drive', JSON.stringify(r));
    check('modal confirma arquivo + pasta', modalTitle(window) === 'Backup enviado ao Google Drive' && modalText(window).indexOf('Minha Despensa') >= 0 && modalText(window).indexOf('minha-despensa-backup-') >= 0, modalTitle(window) + ' | ' + modalText(window));
    check('conta mostrada na confirmação', modalText(window).indexOf('teste@gmail.com') >= 0);
    check('último backup marcado', !!md.db.settings.lastBackup);
    check('último envio ao Drive registrado', !!md.db.settings.lastDriveBackup && !!md.db.settings.lastDriveBackup.fileName && md.db.settings.lastDriveBackup.fileName === r.name, JSON.stringify(md.db.settings.lastDriveBackup));
    check('pasta guardada para reusar', md.db.settings.driveFolderId === 'pasta-nova-1');
    const listsBefore = m.calls.fetch.filter((c) => c.url.indexOf('/drive/v3/files?q=') >= 0).length;
    const r2 = await md.syncBackup();
    const listsAfter = m.calls.fetch.filter((c) => c.url.indexOf('/drive/v3/files?q=') >= 0).length;
    check('segundo sync reusa a pasta guardada (sem nova busca)', r2.ok && listsAfter === listsBefore, listsBefore + ' -> ' + listsAfter);
    window.close();
  }

  console.log('== syncBackup sem Client ID configurado ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const m = mockDrive(window, { clientId: '' });
    const r = await md.syncBackup();
    check('retorna not-configured', r.ok === false && r.error === 'not-configured', JSON.stringify(r));
    check('explica que falta o Client ID da Web', modalTitle(window).indexOf('ainda não configurado') >= 0 && modalText(window).indexOf('Client ID da Web') >= 0);
    check('não chamou login nem Drive', m.calls.login === 0 && m.calls.fetch.length === 0);
    check('não marcou backup feito', !md.db.settings.lastBackup);
    window.close();
  }

  console.log('== syncBackup com o Client ID real configurado (v1.0.7) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const realId = md.GOOGLE_CLIENT_ID; // vem do www/index.html, sem override
    check('o ID que o app carrega é o da Web do projeto próprio (ob8lsehd...)',
      realId === '390543938673-ob8lsehd8escef44926dai3k0mre2bqb.apps.googleusercontent.com', String(realId));
    check('o ID carregado não é o antigo do projeto compartilhado',
      realId !== '448045848545-fkrvh02oc2a92phrpp9c2nkqannd1n1v.apps.googleusercontent.com');
    const m = mockDrive(window, { folderExists: true, clientId: realId });
    const r = await md.syncBackup();
    check('sync com o ID real: ok, modo drive', r.ok === true && r.mode === 'drive', JSON.stringify(r));
    check('initialize recebeu o Client ID real da Web', m.calls.initOpts.google.webClientId === realId);
    check('login foi chamado (não bloqueado por falta de ID)', m.calls.login === 1);
    check('não caiu no aviso de "ainda não configurado"', modalTitle(window) === 'Backup enviado ao Google Drive', modalTitle(window));
    check('último envio ao Drive registrado', !!md.db.settings.lastDriveBackup);
    window.close();
  }

  console.log('== syncBackup sem internet ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const m = mockDrive(window, {});
    setOffline(window, false);
    const r = await md.syncBackup();
    check('retorna offline', r.ok === false && r.error === 'offline', JSON.stringify(r));
    check('avisa sem internet e que nada foi enviado', toastText(window).indexOf('Sem internet') >= 0 && toastText(window).indexOf('Nada foi enviado') >= 0, toastText(window));
    check('não chamou o Drive', m.calls.fetch.length === 0);
    check('não marcou backup feito', !md.db.settings.lastBackup);
    window.close();
  }

  console.log('== syncBackup com login cancelado ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    mockDrive(window, { loginFails: 'cancel' });
    const r = await md.syncBackup();
    check('retorna login-failed', r.ok === false, JSON.stringify(r));
    check('toast diz que foi cancelado', toastText(window).indexOf('cancelado') >= 0, toastText(window));
    check('não marcou backup feito', !md.db.settings.lastBackup);
    window.close();
  }

  console.log('== syncBackup com login sem accessToken ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    mockDrive(window, { loginNoToken: true });
    const r = await md.syncBackup();
    check('sem accessToken não é sucesso', r.ok === false, JSON.stringify(r));
    check('não marcou backup feito', !md.db.settings.lastBackup);
    window.close();
  }

  console.log('== syncBackup com falha no envio ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    mockDrive(window, { folderExists: true, failUpload: true });
    const r = await md.syncBackup();
    check('falha no upload → ok:false', r.ok === false && r.error === 'drive-error', JSON.stringify(r));
    check('não marcou backup feito', !md.db.settings.lastBackup);
    check('não mostrou modal de sucesso', modalTitle(window) !== 'Backup enviado ao Google Drive');
    window.close();
  }

  console.log('== 401 → login de novo e repete ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const m = mockDrive(window, { folderExists: true });
    let n = 0;
    window.__md.__setDriveFetch(async (url, o) => {
      m.calls.fetch.push({ url, method: (o && o.method) || 'GET', body: (o && o.body) || null });
      if (url.indexOf('/drive/v3/files?q=') >= 0) {
        n++;
        if (n === 1) return { status: 401, json: async () => ({ error: { message: 'unauthorized' } }) };
        return { status: 200, json: async () => ({ files: [{ id: 'pasta-abc', name: 'Minha Despensa' }] }) };
      }
      return { status: 200, json: async () => ({}) };
    });
    const f = await md.driveFindOrCreateFolder('tok-expirado');
    check('após 401, repetiu com novo login e achou a pasta', f.ok && f.id === 'pasta-abc', JSON.stringify(f));
    check('login foi chamado de novo no 401', m.calls.login === 1);
    window.close();
  }

  console.log('== Token no cofre seguro (nunca no backup) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const m = mockDrive(window, { seedToken: 'tok-cofre-999' });
    const loaded = await md.driveLoadTokenSecure();
    check('token restaurado do cofre', loaded.ok && loaded.token === 'tok-cofre-999', JSON.stringify(loaded));
    const ensured = await md.driveEnsureToken();
    check('token do cofre usado sem novo login', ensured.ok && ensured.token === 'tok-cofre-999' && m.calls.login === 0, JSON.stringify(ensured) + ' logins=' + m.calls.login);
    const saved = await md.driveSaveTokenSecure('tok-novo-111', Date.now() + 3600 * 1000);
    check('salvar no cofre ok', saved.ok === true);
    const loaded2 = await md.driveLoadTokenSecure();
    check('novo token lido do cofre', loaded2.ok && loaded2.token === 'tok-novo-111');
    md.driveState.accessToken = 'tok-secreto-123';
    const file = md.buildBackupFile();
    check('backup NÃO contém o token', file.json.indexOf('tok-secreto-123') < 0);
    check('backup NÃO contém servidor do cofre', file.json.indexOf('minha-despensa-google-drive') < 0);
    const cleared = await md.driveClearTokenSecure();
    const loaded3 = await md.driveLoadTokenSecure();
    check('limpar o cofre apaga o token', cleared.ok === true && loaded3.ok === false);
    window.close();
  }

  console.log('== Desconectar ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const m = mockDrive(window, { folderExists: true });
    await md.driveLogin();
    check('conta guardada após login', md.db.settings.driveAccount && md.db.settings.driveAccount.email === 'teste@gmail.com');
    await md.driveDisconnect();
    const yes = window.document.getElementById('confirmYesBtn');
    check('pediu confirmação antes de sair', !!yes && window.document.getElementById('confirmModal').classList.contains('open'));
    yes.click();
    await sleep(50);
    check('logout chamado no plugin', m.calls.logout === 1);
    check('conta apagada', !md.db.settings.driveAccount && !md.db.settings.driveFolderId);
    check('token do cofre apagado', !(await md.driveLoadTokenSecure()).ok);
    check('toast de desconectada', toastText(window).indexOf('desconectada') >= 0, toastText(window));
    window.close();
  }

  console.log('== Ajustes mostra status + fallback do compartilhamento ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    window.goPage('ajustes');
    const body = window.document.body.textContent;
    check('Ajustes tem o botão Sincronizar', body.indexOf('Sincronizar com Google Drive') >= 0);
    check('Ajustes mostra "não conectado"', body.indexOf('não conectado') >= 0);
    check('Ajustes tem Compartilhar backup (sem login)', body.indexOf('Compartilhar backup') >= 0);
    check('Exportar/Importar/Excel continuam em Ajustes', body.indexOf('Exportar backup') >= 0 && body.indexOf('Importar backup') >= 0 && body.indexOf('Exportar para Excel') >= 0);
    md.db.settings.driveAccount = { email: 'teste@gmail.com', name: 'Teste' };
    md.saveData();
    window.goPage('ajustes');
    const body2 = window.document.body.textContent;
    check('conectado: mostra o e-mail e o botão Sair', body2.indexOf('teste@gmail.com') >= 0 && body2.indexOf('Sair da conta Google') >= 0);
    md.db.settings.driveAccount = null;
    md.saveData();
    check('desconectado: driveAccountHtml mostra "não conectado"', md.driveAccountHtml().indexOf('não conectado') >= 0);
    window.close();
  }

  console.log('\nEtapa 7 (Drive): ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
})();
