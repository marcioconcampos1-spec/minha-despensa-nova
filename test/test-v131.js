/* Testes automatizados — Minha Despensa v1.3.1 (novo logo aprovado).
   Versão só de troca de logo (aprovação de Marcio em 2026-12-17):
   carrinho vazado azul-claro, sacola de papel pardo sem alça, cenouras,
   maçã vermelha e pão; fundo branco removido (transparência), mesma
   arte dentro (cabeçalho) e fora (launcher). Funcionalidades, dados,
   categorias, biblioteca de ícones dos itens e Client ID intactos.
   Os checks de pixel da arte ficam em test/test-icon.js; aqui ficam
   versão, escopo (só o logo) e arquivos da entrega.
   Uso: node test/test-v131.js   (exit 0 = tudo passando) */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
const failures = [];
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; failures.push(name); console.log('  FALHOU  ' + name + (extra ? ' — ' + extra : '')); }
}

const html = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');

console.log('== v1.3.1: versão consistente ==');
check('rodapé marca Versão 2.1.0 (v28)', html.includes('Versão 2.1.0 (v28)'));
check('APP_VERSION 2.1.0', /var APP_VERSION='2\.1\.0'/.test(html));
check('package.json versão 2.1.0', pkg.version === '2.1.0');
check('build.gradle versionCode 28', /versionCode 28\b/.test(gradle));
check('build.gradle versionName 2.1.0', /versionName "2\.1\.0"/.test(gradle));
check('artefato do workflow minha-despensa-nova-v2.1.0', workflow.includes('name: minha-despensa-nova-v2.1.0'));
check('npm test inclui test-v131.js', (pkg.scripts.test || '').includes('node test/test-v131.js'));

console.log('== v1.3.1: só o logo mudou (escopo) ==');
check('Client ID do projeto próprio presente uma vez',
  (html.match(/390543938673-[a-z0-9]+\.apps\.googleusercontent\.com/g) || []).length === 1);
check('nenhum outro Client ID no app',
  (html.match(/[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com/g) || []).length === 1);
check('biblioteca de ícones dos itens intacta (102 SVG)',
  fs.readdirSync(path.join(ROOT, 'www', 'icons')).filter(f => f.endsWith('.svg')).length === 102);
check('4 temas presentes (padrao/horta/feira/fresco)',
  ['data-theme="horta"', 'data-theme="feira"', 'data-theme="fresco"'].every(t => html.includes(t)));
check('cabeçalho sem tile branco (logo transparente nos 4 temas)',
  html.includes('.logo{width:48px;height:48px;background:transparent') &&
  !html.includes('background:#ffffff;display:grid;place-items:center;box-shadow:0 8px 22px'));
check('aria-label do logo novo (sacola, cenouras, maçã e pão)',
  html.includes('aria-label="Minha Despensa — carrinho de compras com sacola de papel, cenouras, maçã e pão"'));
check('pré-lista/categorias intactas (marcadores da v1.3.0 presentes)',
  html.includes('preListExpansionV130') && html.includes('preListRepairV111'));

console.log('== v1.3.1: arquivos da arte ==');
check('arte-mestre transparente versionada', fs.existsSync(path.join(ROOT, 'icon-options', 'logo-aprovado-transparente.png')));
check('prévia do logo na raiz do projeto', fs.existsSync(path.join(ROOT, 'previa-logo-v131.png')));
check('logo do cabeçalho presente (www/img/app-icon.png)', fs.existsSync(path.join(ROOT, 'www', 'img', 'app-icon.png')));
for (const dens of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
  const dir = path.join(ROOT, 'android', 'app', 'src', 'main', 'res', 'mipmap-' + dens);
  check(dens + ': ic_launcher + round + foreground presentes',
    ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png'].every(f => fs.existsSync(path.join(dir, f))));
}

console.log('\n' + pass + ' checks passaram, ' + fail + ' falharam.');
if (fail > 0) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
