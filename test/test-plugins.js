/* Testes de regressão — Minha Despensa v1.0.9: plugins Capacitor no APK.
   Causa raiz da v1.0.1: o android/.gitignore re-ignorava
   app/src/main/assets/capacitor.config.json e capacitor.plugins.json
   (linhas sem "!" depois das negações), então os dois arquivos nunca
   foram commitados e o APK saiu sem capacitor.plugins.json — sem ele o
   BridgeActivity não registra NENHUM plugin nativo (Filesystem, Share,
   LocalNotifications, NativeBiometric) e o backup falha com
   "no-filesystem". Este teste garante que isso não volta:
   (a) git check-ignore NÃO ignora os dois JSONs;
   (b) os dois JSONs existem em android/app/src/main/assets/ e o
       plugins.json lista os 6 plugins (v1.0.5: + SocialLogin, do Google;
   v1.4.0: + ML Kit Barcode Scanning, do QR code da nota);
   (c) o workflow roda "npx cap sync android" e verifica os JSONs
       dentro do APK gerado;
   (d) a MainActivity está modificada para o escopo drive.file e o
       capacitor.config.json só liga o Google no SocialLogin.
   Uso: node test/test-plugins.js   (exit 0 = tudo passando) */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'android', 'app', 'src', 'main', 'assets');

let pass = 0, fail = 0;
const failures = [];
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; failures.push(name); console.log('  FALHOU  ' + name + (extra ? ' — ' + extra : '')); }
}

const EXPECTED_PLUGINS = [
  '@capacitor/filesystem',
  '@capacitor/local-notifications',
  '@capacitor/share',
  '@capgo/capacitor-native-biometric',
  '@capgo/capacitor-social-login',
  '@capacitor-mlkit/barcode-scanning',
];

console.log('== gitignore não ignora os JSONs do Capacitor ==');
{
  const gitignore = fs.readFileSync(path.join(ROOT, 'android', '.gitignore'), 'utf8');
  const lines = gitignore.split('\n');
  const bad = lines.filter((l) => {
    const t = l.trim();
    return !t.startsWith('!') && !t.startsWith('#') &&
      (t === 'app/src/main/assets/capacitor.config.json' ||
       t === 'app/src/main/assets/capacitor.plugins.json');
  });
  check('gitignore sem linha que re-ignore os JSONs', bad.length === 0, JSON.stringify(bad));
  check('gitignore mantém as negações "!" dos JSONs',
    lines.some((l) => l.trim() === '!app/src/main/assets/capacitor.config.json') &&
    lines.some((l) => l.trim() === '!app/src/main/assets/capacitor.plugins.json'));
  for (const f of ['capacitor.config.json', 'capacitor.plugins.json']) {
    const r = spawnSync('git', ['check-ignore', '-q', 'android/app/src/main/assets/' + f], { cwd: ROOT });
    check('git check-ignore não ignora ' + f, r.status !== 0, 'exit=' + r.status);
  }
  const ls = spawnSync('git', ['ls-files', 'android/app/src/main/assets/capacitor.config.json', 'android/app/src/main/assets/capacitor.plugins.json'], { cwd: ROOT, encoding: 'utf8' });
  check('os dois JSONs estão rastreados pelo git', ls.stdout.trim().split('\n').length === 2, ls.stdout);
}

console.log('== capacitor.plugins.json / capacitor.config.json ==');
{
  const pluginsPath = path.join(ASSETS, 'capacitor.plugins.json');
  const configPath = path.join(ASSETS, 'capacitor.config.json');
  check('capacitor.plugins.json existe', fs.existsSync(pluginsPath));
  check('capacitor.config.json existe', fs.existsSync(configPath));
  if (fs.existsSync(pluginsPath)) {
    const plugins = JSON.parse(fs.readFileSync(pluginsPath, 'utf8'));
    const pkgs = plugins.map((p) => p.pkg);
    for (const p of EXPECTED_PLUGINS) check('plugin registrado: ' + p, pkgs.includes(p), JSON.stringify(pkgs));
    check('exatamente os 6 plugins esperados', pkgs.length === EXPECTED_PLUGINS.length, JSON.stringify(pkgs));
  }
  if (fs.existsSync(configPath)) {
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    check('config.json appId com.marcioconcampos.minhadespensa2', cfg.appId === 'com.marcioconcampos.minhadespensa2');
    const rootCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
    check('config.json dos assets igual ao da raiz', JSON.stringify(cfg) === JSON.stringify(rootCfg));
  }
}

console.log('== workflow: cap sync + verificação dentro do APK ==');
{
  const wf = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
  check('workflow roda "npx cap sync android" depois do npm ci',
    wf.indexOf('npx cap sync android') > wf.indexOf('npm ci'));
  check('workflow usa Node 24 (o CLI do Capacitor 9 exige >= 24)',
    /node-version:\s*'24'/.test(wf));
  check('workflow verifica capacitor.plugins.json dentro do APK',
    wf.includes('assets/capacitor.plugins.json'));
  check('workflow verifica capacitor.config.json dentro do APK',
    wf.includes('assets/capacitor.config.json'));
  check('workflow verifica os 6 plugins dentro do APK',
    EXPECTED_PLUGINS.every((p) => wf.includes(p)));
  check('workflow falha se os JSONs não estiverem no APK',
    /grep.*capacitor\.plugins\.json|fail|exit 1/.test(wf));
}

console.log('== versão 2.0.1 / v27 consistente ==');
{
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');
  check('package.json versão 2.0.1', pkg.version === '2.0.1');
  check('build.gradle versionCode 27', /versionCode 27\b/.test(gradle));
  check('build.gradle versionName 2.0.1', /versionName "2\.0\.1"/.test(gradle));
  check('rodapé "Versão 2.0.1 (v27)"', html.includes('Versão 2.0.1 (v27)'));
  check('APP_VERSION 2.0.1', /var APP_VERSION='2\.0\.1'/.test(html));
}

console.log('== login Google (v1.0.9): MainActivity + config ==');
{
  const main = fs.readFileSync(path.join(ROOT, 'android', 'app', 'src', 'main', 'java', 'com', 'marcioconcampos', 'minhadespensa2', 'MainActivity.java'), 'utf8');
  check('MainActivity implementa ModifiedMainActivityForSocialLoginPlugin', main.indexOf('implements ModifiedMainActivityForSocialLoginPlugin') >= 0);
  check('MainActivity repassa onActivityResult ao SocialLogin', main.indexOf('handleGoogleLoginIntent') >= 0);
  const rootCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
  const prov = rootCfg.plugins && rootCfg.plugins.SocialLogin && rootCfg.plugins.SocialLogin.providers;
  check('capacitor.config.json: só Google ligado no SocialLogin', !!prov && prov.google === true && prov.facebook === false && prov.apple === false && prov.twitter === false);
  const assetsCfg = JSON.parse(fs.readFileSync(path.join(ASSETS, 'capacitor.config.json'), 'utf8'));
  check('config.json dos assets igual ao da raiz', JSON.stringify(assetsCfg) === JSON.stringify(rootCfg));
}

console.log('\nPlugins: ' + pass + ' passaram, ' + fail + ' falharam.');
if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
