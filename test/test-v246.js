/* Testes automatizados — Minha Despensa v2.4.6 (botão 🎤 Falar).
   Relato dele: tocava no botão de falar, o app dizia que não
   escutou, mas na verdade não ativava nada. Causa: o botão usava a
   Web Speech API (window.SpeechRecognition), que a WebView do
   Android não implementa de forma utilizável — o microfone nunca
   abria e o erro virava "não consegui ouvir".
   Correção: plugin local VoiceInput com o reconhecedor nativo do
   Android (pt-BR, RECORD_AUDIO pedida na hora do uso), estados
   claros na tela (abrindo/ouindo/parcial/cancelar) e mensagem
   própria para permissão negada, aparelho sem reconhecedor, falta
   de internet, silêncio e não-entendeu. A Web Speech API fica só
   como reserva fora do app.
   Reconhecedor simulado (mock) — NÃO é teste no aparelho real; o
   microfone de verdade só o celular dele confirma.
   Uso: node test/test-v246.js   (exit 0 = tudo passando) */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');
const JAVA_DIR = path.join(ROOT, 'android', 'app', 'src', 'main', 'java',
  'com', 'marcioconcampos', 'minhadespensa2');
const VOICE_JAVA = fs.readFileSync(path.join(JAVA_DIR, 'VoiceInputPlugin.java'), 'utf8');
const MAIN_JAVA = fs.readFileSync(path.join(JAVA_DIR, 'MainActivity.java'), 'utf8');
const MANIFEST = fs.readFileSync(path.join(ROOT, 'android', 'app', 'src', 'main',
  'AndroidManifest.xml'), 'utf8');
const WORKFLOW = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');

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
function openAddForm(md) {
  md.goPage('lista');
  md.addFormOpen = true;
  md.render();
}
/* Reconhecedor nativo simulado, no mesmo contrato do plugin. */
function mockVoice(behavior) {
  const calls = { start: [], cancel: 0, listeners: 0, removed: 0 };
  let handler = null;
  const plugin = {
    addListener: async (event, fn) => {
      calls.listeners++;
      handler = fn;
      return { remove: async () => { calls.removed++; } };
    },
    start: (opts) => {
      calls.start.push(opts);
      return behavior({ emit: (ev) => handler && handler(ev), calls });
    },
    cancel: async () => { calls.cancel++; },
  };
  return { plugin, calls };
}
const toast = (window) => window.document.getElementById('toast').textContent;

async function main() {
  console.log('== v2.4.6: sucesso — parcial no campo, final entra na lista ==');
  {
    const { window, md } = freshDom();
    openAddForm(md);
    check('botão 🎤 Falar com id e área de estado na Lista',
      !!window.document.getElementById('voiceAddBtn') &&
      !!window.document.getElementById('voiceStatus') &&
      window.document.getElementById('voiceAddBtn').textContent.includes('🎤 Falar'));
    let seenPartialField = '', seenButton = '', seenStatus = '';
    const { plugin, calls } = mockVoice(async ({ emit }) => {
      emit({ state: 'listening' });
      seenButton = window.document.getElementById('voiceAddBtn').textContent;
      seenStatus = window.document.getElementById('voiceStatus').textContent;
      emit({ state: 'partial', text: 'arroz' });
      seenPartialField = window.document.getElementById('newItemName').value;
      return { text: 'arroz', alternatives: ['arroz'] };
    });
    md.__setVoice(plugin);
    check('com plugin nativo, voz é suportada', md.speechSupported() === true);
    const r = await md.startVoiceAdd();
    check('start chamado em pt-BR', calls.start.length === 1 && calls.start[0].language === 'pt-BR');
    check('ouvindo visível no botão e no estado',
      seenButton.includes('Ouvindo') && seenButton.includes('cancelar') && seenStatus.includes('Ouvindo'));
    check('texto parcial preenche o campo Item', seenPartialField === 'arroz');
    check('item falado entra na lista da aba aberta',
      r.ok === true && md.db.lists.some((i) => i.name === 'arroz'));
    check('toast confirma a entrada', toast(window).includes('arroz') && toast(window).includes('entrou na lista'));
    check('listener removido e estado limpo ao terminar',
      calls.removed === 1 && md.voiceListening === false);
    window.close();
  }

  console.log('== v2.4.6: permissão negada não vira "não entendi" ==');
  {
    const { window, md } = freshDom();
    openAddForm(md);
    const { plugin } = mockVoice(async () => {
      const e = new Error('Permissão do microfone negada.'); e.code = 'PERMISSION_DENIED'; throw e;
    });
    md.__setVoice(plugin);
    const r = await md.startVoiceAdd();
    check('resultado marca permissão negada', r.ok === false && r.error === 'permission_denied');
    check('mensagem explica como liberar o microfone',
      toast(window).includes('microfone está bloqueado') &&
      toast(window).includes('Permissões') && toast(window).includes('Microfone'));
    check('nada entra na lista', md.db.lists.length === 0);
    window.close();
  }

  console.log('== v2.4.6: silêncio, não-entendeu, sem internet, sem reconhecedor ==');
  for (const [code, needle] of [
    ['SPEECH_TIMEOUT', 'Não ouvi nenhuma fala'],
    ['NO_MATCH', 'Não entendi o que foi falado'],
    ['NETWORK', 'precisa de internet'],
    ['SERVER', 'precisa de internet'],
    ['UNAVAILABLE', 'não tem reconhecedor de voz'],
    ['AUDIO', 'Não consegui abrir o microfone'],
    ['LANGUAGE_UNAVAILABLE', 'português (Brasil)'],
  ]) {
    const { window, md } = freshDom();
    openAddForm(md);
    const { plugin } = mockVoice(async () => {
      const e = new Error(code); e.code = code; throw e;
    });
    md.__setVoice(plugin);
    const r = await md.startVoiceAdd();
    check(code + ' tem mensagem própria', r.ok === false && toast(window).includes(needle), toast(window));
    check(code + ' não adiciona item', md.db.lists.length === 0);
    window.close();
  }
  {
    // Texto final vazio também é "não entendi", sem adicionar nada.
    const { window, md } = freshDom();
    openAddForm(md);
    const { plugin } = mockVoice(async () => ({ text: '   ', alternatives: [] }));
    md.__setVoice(plugin);
    const r = await md.startVoiceAdd();
    check('final vazio não adiciona e avisa', r.ok === false && md.db.lists.length === 0 &&
      toast(window).includes('Não entendi'));
    window.close();
  }

  console.log('== v2.4.6: segundo toque cancela ==');
  {
    const { window, md } = freshDom();
    openAddForm(md);
    let rejectStart;
    const { plugin, calls } = mockVoice(({ emit }) => new Promise((resolve, reject) => {
      emit({ state: 'listening' });
      rejectStart = () => { const e = new Error('cancelado'); e.code = 'CANCELED'; reject(e); };
    }));
    const origCancel = plugin.cancel;
    plugin.cancel = async () => { await origCancel(); rejectStart(); };
    md.__setVoice(plugin);
    const pending = md.startVoiceAdd();
    // Espera o listener registrar e o start pendurar.
    await new Promise((res) => setTimeout(res, 20));
    check('ouvindo antes de cancelar', md.voiceListening === true);
    const r2 = md.startVoiceAdd();
    const r = await pending;
    check('segundo toque pede cancelamento ao plugin', r2.canceled === true && calls.cancel === 1);
    check('cancelamento avisa e não adiciona', r.ok === false && r.error === 'canceled' &&
      toast(window).includes('cancelado') && md.db.lists.length === 0);
    check('estado volta ao normal', md.voiceListening === false &&
      window.document.getElementById('voiceAddBtn').textContent.includes('🎤 Falar'));
    window.close();
  }

  console.log('== v2.4.6: sem plugin e sem Web Speech, botão avisa (não finge ouvir) ==');
  {
    const { window, md } = freshDom();
    check('sem nada, voz não é suportada', md.speechSupported() === false);
    const r = md.startVoiceAdd();
    check('avisa em vez de quebrar', r.ok === false && r.supported === false &&
      toast(window).includes('não é suportada'));
    window.close();
  }

  console.log('== v2.4.6: plugin nativo (origem) ==');
  {
    check('plugin registrado no MainActivity', MAIN_JAVA.includes('registerPlugin(VoiceInputPlugin.class)'));
    check('nome do plugin é VoiceInput', VOICE_JAVA.includes('@CapacitorPlugin(') &&
      VOICE_JAVA.includes('name = "VoiceInput"'));
    check('permissão RECORD_AUDIO declarada no plugin e no manifesto',
      VOICE_JAVA.includes('Manifest.permission.RECORD_AUDIO') &&
      MANIFEST.includes('android.permission.RECORD_AUDIO'));
    check('permissão pedida na hora do uso', VOICE_JAVA.includes('requestPermissionForAlias'));
    check('reconhecedor nativo do Android', VOICE_JAVA.includes('SpeechRecognizer.createSpeechRecognizer') &&
      VOICE_JAVA.includes('RecognizerIntent.ACTION_RECOGNIZE_SPEECH'));
    check('pt-BR como padrão e parcial ligado',
      VOICE_JAVA.includes('"pt-BR"') && VOICE_JAVA.includes('EXTRA_PARTIAL_RESULTS, true'));
    check('queries do serviço de voz no manifesto (Android 11+)',
      MANIFEST.includes('android.speech.RecognitionService'));
    for (const code of ['PERMISSION_DENIED', 'UNAVAILABLE', 'NO_MATCH', 'SPEECH_TIMEOUT',
      'NETWORK', 'SERVER', 'AUDIO', 'BUSY', 'CANCELED']) {
      check('código de erro próprio: ' + code, VOICE_JAVA.includes('"' + code + '"'));
    }
    check('JS chama o plugin nativo antes da Web Speech',
      HTML.includes('window.Capacitor.Plugins.VoiceInput') &&
      HTML.indexOf('startVoiceNative(P)') < HTML.indexOf('return startVoiceWeb()'));
    check('workflow confere VoiceInput e RECORD_AUDIO dentro do APK',
      WORKFLOW.includes('VoiceInputPlugin;') && WORKFLOW.includes('RECORD_AUDIO'));
  }

  console.log('== Versão 2.4.6 / v48 consistente ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    check('package.json 2.4.6 e npm test inclui esta suíte',
      pkg.version === '2.4.6' && pkg.scripts.test.includes('test-v246.js'));
    check('build.gradle versionCode 48 / versionName 2.4.6',
      /versionCode 48\b/.test(gradle) && /versionName "2\.4\.6"/.test(gradle));
    check('rodapé, APP_VERSION e NFCE_UA 2.4.6 (v48)',
      HTML.includes('Versão 2.4.6 (v48)') && HTML.includes("APP_VERSION='2.4.6'") &&
      HTML.includes('MinhaDespensa/2.4.6'));
    check('artefato do workflow minha-despensa-nova-v2.4.6',
      WORKFLOW.includes('name: minha-despensa-nova-v2.4.6'));
  }

  console.log('\nVoz v2.4.6: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
