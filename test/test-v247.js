/* Testes automatizados — Minha Despensa v2.4.7 (organização do Drive).
   Pedido do Marcio (20/12/2026): dentro da pasta "Minha Despensa" do
   Drive, uma subpasta "Backup" onde cai TODO backup novo (sempre a
   mesma pasta, sem duplicar a cada envio); backups antigos soltos na
   raiz de "Minha Despensa" continuam encontráveis na restauração,
   sem mover nem apagar nada. Restaurar não cria pasta à toa.
   Drive simulado (mock com estado) — NÃO é teste no aparelho real
   nem na conta real; o login Google real segue pendente de
   confirmação dele.
   Uso: node test/test-v247.js   (exit 0 = tudo passando) */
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

/* Drive falso com estado: pastas e arquivos com parents de verdade,
   para provar destino, reuso e procura nos dois lugares. */
function mockDrive(window, seed) {
  const state = {
    folders: (seed && seed.folders) || [],   // {id,name,parents:[]}
    files: (seed && seed.files) || [],       // {id,name,parents:[],text,modifiedTime,size}
    seq: 0,
    calls: { login: 0, createFolder: [], upload: [], list: [] },
    failCreateBackup: !!(seed && seed.failCreateBackup),
  };
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      SocialLogin: {
        initialize: async () => {},
        login: async () => {
          state.calls.login++;
          return { provider: 'google', result: {
            accessToken: { token: 'tok-teste', expires: new Date(Date.now() + 3600e3).toISOString() },
            profile: { email: 'teste@gmail.com', name: 'Teste' },
          } };
        },
        logout: async () => {},
      },
      NativeBiometric: {
        isAvailable: async () => ({ isAvailable: true }),
        setCredentials: async () => {},
        getCredentials: async () => { throw new Error('not found'); },
        deleteCredentials: async () => {},
      },
    },
  };
  const fetchMock = async (url, o) => {
    const method = (o && o.method) || 'GET';
    const decoded = decodeURIComponent(url);
    if (url.indexOf('/upload/drive/v3/files') >= 0) {
      const parent = (o.body.match(/"parents":\["([^"]+)"\]/) || [])[1];
      const name = (o.body.match(/"name":"([^"]+)"/) || [])[1];
      state.calls.upload.push({ parent, name });
      if (!state.folders.some((f) => f.id === parent)) {
        return { status: 404, json: async () => ({ error: { message: 'not found' } }) };
      }
      const id = 'arq-up-' + (++state.seq);
      state.files.push({ id, name, parents: [parent], text: '{}',
        modifiedTime: new Date().toISOString(), size: '10' });
      return { status: 200, json: async () => ({ id, name }) };
    }
    if (url === 'https://www.googleapis.com/drive/v3/files' && method === 'POST') {
      const body = JSON.parse(o.body);
      if (state.failCreateBackup && body.name === 'Backup') {
        return { status: 500, json: async () => ({ error: { message: 'boom' } }) };
      }
      const id = 'pasta-' + (++state.seq);
      state.folders.push({ id, name: body.name, parents: body.parents || [] });
      state.calls.createFolder.push({ id, name: body.name, parents: body.parents || [] });
      return { status: 200, json: async () => ({ id, name: body.name }) };
    }
    const dl = url.match(/\/drive\/v3\/files\/([^?]+)\?alt=media/);
    if (dl) {
      const f = state.files.find((x) => x.id === decodeURIComponent(dl[1]));
      if (!f) return { status: 404, json: async () => ({}) };
      return { status: 200, text: async () => f.text, json: async () => ({}) };
    }
    if (decoded.indexOf('/drive/v3/files?q=') >= 0) {
      const q = decoded.split('q=')[1].split('&')[0];
      state.calls.list.push(q);
      const parentM = q.match(/'([^']+)' in parents/);
      const nameM = q.match(/name='([^']+)'/);
      if (q.indexOf("mimeType='application/vnd.google-apps.folder'") >= 0) {
        let found = state.folders.filter((f) => !nameM || f.name === nameM[1]);
        if (parentM) found = found.filter((f) => f.parents.includes(parentM[1]));
        return { status: 200, json: async () => ({ files: found.map((f) => ({ id: f.id, name: f.name })) }) };
      }
      if (parentM) {
        if (!state.folders.some((f) => f.id === parentM[1])) {
          return { status: 404, json: async () => ({ error: { message: 'not found' } }) };
        }
        const found = state.files.filter((f) => f.parents.includes(parentM[1]));
        return { status: 200, json: async () => ({ files: found.map((f) => ({
          id: f.id, name: f.name, size: f.size || String((f.text || '').length),
          modifiedTime: f.modifiedTime, mimeType: 'application/json',
        })) }) };
      }
    }
    return { status: 404, json: async () => ({}) };
  };
  window.__md.__setDriveFetch(fetchMock);
  return state;
}
const modalText = (window) => window.document.getElementById('backupResultBody').textContent;

async function main() {
  console.log('== v2.4.7: primeiro backup cria Minha Despensa › Backup e cai lá ==');
  {
    const { window, md } = freshDom();
    const st = mockDrive(window);
    const r = await md.syncBackup();
    check('sync ok', r.ok === true && r.mode === 'drive', JSON.stringify(r));
    const root = st.folders.find((f) => f.name === 'Minha Despensa');
    const backup = st.folders.find((f) => f.name === 'Backup');
    check('pasta Minha Despensa criada na raiz', !!root && root.parents.length === 0);
    check('subpasta Backup criada DENTRO de Minha Despensa',
      !!backup && backup.parents.length === 1 && backup.parents[0] === root.id,
      JSON.stringify(st.folders));
    check('upload caiu na subpasta Backup (não na raiz)',
      st.calls.upload.length === 1 && st.calls.upload[0].parent === backup.id);
    check('resultado traz os ids das duas pastas',
      r.folderId === root.id && r.backupFolderId === backup.id && r.backupCreated === true);
    check('ids guardados para reusar',
      md.db.settings.driveFolderId === root.id &&
      md.db.settings.driveBackupFolderId === backup.id &&
      md.db.settings.driveBackupParentId === root.id);
    check('último envio registrado na subpasta',
      md.db.settings.lastDriveBackup.folderId === backup.id &&
      md.db.settings.lastDriveBackup.parentFolderId === root.id);
    check('confirmação mostra Minha Despensa › Backup',
      modalText(window).includes('Minha Despensa › Backup'), modalText(window));
    check('texto do último envio mostra o caminho',
      md.driveLastBackupText().includes('Minha Despensa › Backup'), md.driveLastBackupText());

    const createsBefore = st.calls.createFolder.length;
    const r2 = await md.syncBackup();
    check('segundo backup reusa as pastas (não cria de novo)',
      r2.ok === true && st.calls.createFolder.length === createsBefore &&
      st.folders.length === 2, JSON.stringify(st.folders));
    check('segundo upload também na mesma subpasta Backup',
      st.calls.upload.length === 2 && st.calls.upload[1].parent === backup.id);
    window.close();
  }

  console.log('== v2.4.7: Backup já existente é reutilizada; Backup de outro lugar não ==');
  {
    const { window, md } = freshDom();
    const st = mockDrive(window, {
      folders: [
        { id: 'raiz-1', name: 'Minha Despensa', parents: [] },
        { id: 'backup-1', name: 'Backup', parents: ['raiz-1'] },
        { id: 'backup-outra', name: 'Backup', parents: ['outra-pasta'] },
      ],
      files: [{ id: 'velho-1', name: 'minha-despensa-backup-10-12-2026-09-00.json',
        parents: ['raiz-1'], text: '{}', modifiedTime: '2026-12-10T12:00:00.000Z' }],
    });
    const r = await md.syncBackup();
    check('sync ok sem criar pasta nenhuma',
      r.ok === true && st.calls.createFolder.length === 0, JSON.stringify(st.calls.createFolder));
    check('upload na Backup que já existia dentro de Minha Despensa',
      st.calls.upload[0].parent === 'backup-1' && r.backupCreated === false);
    check('backup antigo solto na raiz não foi movido nem apagado',
      st.files.some((f) => f.id === 'velho-1' && f.parents[0] === 'raiz-1'));
    window.close();
  }
  {
    // Só existe "Backup" fora de Minha Despensa: cria a de dentro.
    const { window, md } = freshDom();
    const st = mockDrive(window, {
      folders: [
        { id: 'raiz-1', name: 'Minha Despensa', parents: [] },
        { id: 'backup-outra', name: 'Backup', parents: ['outra-pasta'] },
      ],
    });
    const r = await md.syncBackup();
    const created = st.calls.createFolder.find((c) => c.name === 'Backup');
    check('Backup de outro lugar é ignorada e a de dentro é criada',
      r.ok === true && !!created && created.parents[0] === 'raiz-1' &&
      st.calls.upload[0].parent === created.id, JSON.stringify(st.calls));
    window.close();
  }

  console.log('== v2.4.7: restaurar acha antigo na raiz E novo na subpasta, sem duplicar ==');
  {
    const { window, md } = freshDom();
    const json = md.buildBackupFile().json;
    const st = mockDrive(window, {
      folders: [
        { id: 'raiz-1', name: 'Minha Despensa', parents: [] },
        { id: 'backup-1', name: 'Backup', parents: ['raiz-1'] },
      ],
      files: [
        { id: 'velho-1', name: 'minha-despensa-backup-10-12-2026-09-00.json',
          parents: ['raiz-1'], text: json, modifiedTime: '2026-12-10T12:00:00.000Z' },
        { id: 'novo-1', name: 'minha-despensa-backup-19-12-2026-09-00.json',
          parents: ['backup-1'], text: json, modifiedTime: '2026-12-19T12:00:00.000Z' },
        { id: 'ambos-1', name: 'minha-despensa-backup-15-12-2026-09-00.json',
          parents: ['raiz-1', 'backup-1'], text: json, modifiedTime: '2026-12-15T12:00:00.000Z' },
        { id: 'outro-1', name: 'foto.json', parents: ['backup-1'],
          text: '{}', modifiedTime: '2026-12-20T12:00:00.000Z' },
      ],
    });
    const listed = await md.listDriveBackups();
    check('lista junta os dois lugares, mais novo primeiro',
      listed.ok === true && listed.files.map((f) => f.id).join(',') === 'novo-1,ambos-1,velho-1',
      JSON.stringify(listed.files && listed.files.map((f) => f.id)));
    check('arquivo nos dois lugares aparece uma vez só (vale a subpasta)',
      listed.files.filter((f) => f.id === 'ambos-1').length === 1 &&
      listed.files.find((f) => f.id === 'ambos-1').location === 'Minha Despensa › Backup');
    check('antigo marcado como solto na Minha Despensa',
      listed.files.find((f) => f.id === 'velho-1').location === 'Minha Despensa');
    check('novo marcado como Minha Despensa › Backup',
      listed.files.find((f) => f.id === 'novo-1').location === 'Minha Despensa › Backup');
    check('restaurar não criou pasta nenhuma', st.calls.createFolder.length === 0);
    const body = window.document.getElementById('driveRestoreBody').textContent;
    check('lista na tela mostra onde cada backup está',
      body.includes('Minha Despensa › Backup') && body.includes('antigos soltos'), body);
    const rOld = await md.restoreDriveBackupById('velho-1');
    check('backup antigo da raiz restaura (origem sem subpasta)',
      rOld.ok === true && rOld.origin.includes('pasta "Minha Despensa"') &&
      !rOld.origin.includes('› Backup'), JSON.stringify(rOld.origin));
    window.close();
  }
  {
    // Sem subpasta Backup ainda: acha o antigo e NÃO cria a subpasta.
    const { window, md } = freshDom();
    const json = md.buildBackupFile().json;
    const st = mockDrive(window, {
      folders: [{ id: 'raiz-1', name: 'Minha Despensa', parents: [] }],
      files: [{ id: 'velho-1', name: 'minha-despensa-backup-10-12-2026-09-00.json',
        parents: ['raiz-1'], text: json, modifiedTime: '2026-12-10T12:00:00.000Z' }],
    });
    const listed = await md.listDriveBackups();
    check('sem subpasta, backup antigo continua encontrável',
      listed.ok === true && listed.files.length === 1 && listed.backupFolderId === null);
    check('listar não criou a subpasta Backup à toa',
      st.calls.createFolder.length === 0 && st.folders.length === 1);
    window.close();
  }

  console.log('== v2.4.7: subpasta apagada por fora é recriada no próximo envio ==');
  {
    const { window, md } = freshDom();
    const st = mockDrive(window);
    const r1 = await md.syncBackup();
    check('primeiro sync ok', r1.ok === true);
    // Apaga a subpasta Backup por fora (o id guardado fica velho).
    st.folders = st.folders.filter((f) => f.id !== r1.backupFolderId);
    const r2 = await md.syncBackup();
    const backup2 = st.folders.find((f) => f.name === 'Backup');
    check('sync seguinte se recupera e recria a subpasta',
      r2.ok === true && !!backup2 && backup2.id !== r1.backupFolderId &&
      backup2.parents[0] === r1.folderId, JSON.stringify(st.folders));
    check('upload do segundo sync caiu na subpasta nova',
      st.calls.upload[st.calls.upload.length - 1].parent === backup2.id);
    window.close();
  }

  console.log('== v2.4.7: falha ao preparar a subpasta não marca sucesso ==');
  {
    const { window, md } = freshDom();
    mockDrive(window, { failCreateBackup: true });
    const r = await md.syncBackup();
    check('falha na subpasta → ok:false', r.ok === false, JSON.stringify(r));
    check('não marcou backup feito nem último envio',
      !md.db.settings.lastBackup && !md.db.settings.lastDriveBackup);
    window.close();
  }

  console.log('== v2.4.7: desconectar limpa ids; restaurar dados preserva ids do aparelho ==');
  {
    const { window, md } = freshDom();
    mockDrive(window);
    const r = await md.syncBackup();
    check('sync ok para o teste de desconectar', r.ok === true);
    await md.driveDisconnect();
    // openConfirm guarda a ação; confirma pelo botão do modal.
    const btn = window.document.querySelector('#confirmModal .actions .btn:not(.secondary)')
      || window.document.getElementById('confirmOkBtn');
    if (btn) btn.click();
    await new Promise((res) => setTimeout(res, 30));
    check('desconectar limpa conta e ids das pastas',
      !md.db.settings.driveAccount && !md.db.settings.driveFolderId &&
      !md.db.settings.driveBackupFolderId && !md.db.settings.driveBackupParentId,
      JSON.stringify(md.db.settings.driveBackupFolderId));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.db.settings.driveAccount = { email: 'teste@gmail.com', name: 'Teste' };
    md.db.settings.driveFolderId = 'raiz-1';
    md.db.settings.driveBackupFolderId = 'backup-1';
    md.db.settings.driveBackupParentId = 'raiz-1';
    md.saveData();
    const json = md.buildBackupFile().json;
    const pv = md.importBackupText(json, 'minha-despensa-backup-20-12-2026-09-00.json');
    const conf = md.confirmBackupImport('replace');
    check('substituir tudo mantém ids das pastas do Drive deste aparelho',
      pv.ok === true && conf.ok === true &&
      md.db.settings.driveFolderId === 'raiz-1' &&
      md.db.settings.driveBackupFolderId === 'backup-1' &&
      md.db.settings.driveBackupParentId === 'raiz-1');
    window.close();
  }

  console.log('== v2.4.7: textos da tela e origem no código ==');
  {
    check('constantes da subpasta no código',
      HTML.includes("DRIVE_BACKUP_FOLDER_NAME = 'Backup'") &&
      HTML.includes('DRIVE_BACKUP_PATH'));
    check('busca da subpasta é dentro da pasta-mãe',
      HTML.includes("' in parents and trashed=false") &&
      HTML.includes('driveFindOrCreateBackupFolder'));
    check('Saiba mais explica Minha Despensa › Backup',
      HTML.includes('Minha Despensa › Backup') &&
      HTML.includes('todo backup novo cai lá'));
    check('Saiba mais explica backup antigo solto continua encontrável',
      HTML.includes('backups antigos que ainda estiverem soltos'));
    const { window, md } = freshDom();
    md.goPage('ajustes');
    const html = window.document.getElementById('main').innerHTML;
    check('Ajustes mostra o caminho Minha Despensa › Backup',
      html.includes('Minha Despensa › Backup'));
    check('constantes expostas', md.DRIVE_BACKUP_FOLDER_NAME === 'Backup' &&
      md.DRIVE_BACKUP_PATH === 'Minha Despensa › Backup');
    window.close();
  }

  console.log('== Versão 2.4.7 / v49 consistente ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    const workflow = fs.readFileSync(
      path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    check('package.json 2.4.7 e npm test inclui esta suíte',
      pkg.version === '2.4.7' && pkg.scripts.test.includes('test-v247.js'));
    check('build.gradle versionCode 49 / versionName 2.4.7',
      /versionCode 49\b/.test(gradle) && /versionName "2\.4\.7"/.test(gradle));
    check('rodapé, APP_VERSION e NFCE_UA 2.4.7 (v49)',
      HTML.includes('Versão 2.4.7 (v49)') && HTML.includes("APP_VERSION='2.4.7'") &&
      HTML.includes('MinhaDespensa/2.4.7'));
    check('artefato do workflow minha-despensa-nova-v2.4.7',
      workflow.includes('name: minha-despensa-nova-v2.4.7'));
  }

  console.log('\nV2.4.7: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
