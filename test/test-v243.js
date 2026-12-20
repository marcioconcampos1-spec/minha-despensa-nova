/* Testes automatizados — Minha Despensa v2.4.3 (nota fiscal PB por
   janelinha de navegador/WebView dentro do app).
   A inspeção em navegador (19/12/2026) mostrou casca ATF com
   iframes: envio postback/AJAX, resultado inicial DANFE como imagem
   e itens só como texto depois do clique JavaScript em "Exibir em
   abas", um painel ativo por vez. O HTTP por fora recebia a casca e
   morria em "Não reconheci os itens". Aqui o plugin nativo é
   simulado: ele devolve o texto visível de cada painel, como a
   WebView extrai no aparelho. Fixtures com chave sintética válida
   e itens/valores reais informados; nenhuma chave real publicada.
   Uso: node test/test-v243.js   (exit 0 = tudo passando) */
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
function dv(key43) {
  let sum = 0, w = 2;
  for (let i = key43.length - 1; i >= 0; i--) { sum += Number(key43[i]) * w; w = w === 9 ? 2 : w + 1; }
  const d = 11 - (sum % 11);
  return d >= 10 ? 0 : d;
}
function makeKey(n) {
  const base = '25' + '2612' + '31027224000110' + '65' + '010' + String(n).padStart(9, '0') + '1' + '12345678';
  return base + dv(base);
}
const KEY1 = makeKey(254694);
const KEY2 = makeKey(254665);
const QR1 = 'http://www.sefaz.pb.gov.br/nfce?p=' + KEY1 + '|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF01';
const QR2 = 'http://www.sefaz.pb.gov.br/nfce?p=' + KEY2 + '|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF01';

/* Texto visível painel a painel, como a WebView extrai depois de
   clicar em cada aba (um painel ativo por vez). */
function panelText(numero, emissao, total, items, payCode, payLabel, payValor) {
  const itemText = items.map((it, i) => [
    'Num.', String(i + 1),
    'Descrição', it[0],
    'Qtd.', it[1],
    'Unidade Tributável', it[2],
    'Valor (R$)', it[3],
  ].join('\n')).join('\n');
  return [
    'Consulta Completa da NFC-e',
    'NFC-e', 'Emitente', 'Destinatário', 'Produtos e Serviços',
    'Totais', 'Transporte', 'Cobrança', 'Informações Adicionais',
    '--- ABA: NFC-e ---',
    'Modelo', '65', 'Série', '010', 'Número', numero,
    'Data de emissão:', emissao,
    'Valor Total:', total,
    'Situação', 'Autorizada',
    'Forma de Pagamento', '-',
    '--- ABA: Emitente ---',
    'Nome', 'EDILICYA FERNANDES DE MELO SANTANA LTDA',
    'CNPJ', '31.027.224/0001-10',
    'Município', 'SANTA RITA', 'UF', 'PB',
    '--- ABA: Produtos e Serviços ---',
    itemText,
    '--- ABA: Totais ---',
    'Valor Total dos Produtos:', total,
    'Valor Total da NFC-e:', total,
    '--- ABA: Cobrança ---',
    'Formas de Pagamento',
    'Forma de Pagamento:', payCode + '-' + payLabel,
    'Valor do Pagamento:', payValor,
  ].join('\n');
}
const NOTA1_TEXTO = panelText('254694', '2026-12-19 17:39:29', '16,42', [
  ['PAO FRANCES KG C/QUEIJO RALADO', '0,346', 'KG', '4,15'],
  ['PAO FRANCES KG C/QUEIJO RALADO', '0,494', 'KG', '5,92'],
  ['REFRI DORE ZERO 2LT COLA', '1,00', 'UN', '6,35'],
], '01', 'Dinheiro', '20,00');
/* Nota 2: linhas reais conhecidas + complemento claramente
   fictício de 4,30 para fechar o total real (foto parcial). */
const NOTA2_TEXTO = panelText('254665', '2026-12-19 15:38:25', '28,72', [
  ['PIPPOS 30G CHURRASCO', '1,00', 'UN', '2,15'],
  ['PIPPOS 30G CHURRASCO', '1,00', 'UN', '2,15'],
  ['BISC TRELOSO 130G CLUBINHO CHO', '1,00', 'UN', '2,35'],
  ['CHOC SONHO DE VALSA 20G NV', '1,00', 'UN', '1,45'],
  ['CHOC SONHO DE VALSA 20G NV', '3,00', 'UN', '4,35'],
  ['TODDYNHO CHOCOLATE 200ML', '1,00', 'UN', '2,39'],
  ['COCA COLA PET 600ML', '1,00', 'UN', '4,79'],
  ['COCA COLA PET 600ML', '1,00', 'UN', '4,79'],
  ['ITEM COMPLEMENTAR FICTICIO (fixture)', '1,00', 'UN', '4,30'],
], '04', 'Cartão de Débito', '28,72');

function mockPlugin(handler) {
  const calls = [];
  let listener = null;
  return {
    calls,
    emit(ev) { if (listener) listener(ev); },
    async addListener(name, cb) {
      calls.push({ addListener: name });
      listener = cb;
      return { remove: async () => { listener = null; calls.push({ removeListener: true }); } };
    },
    async openConsulta(opts) {
      calls.push({ openConsulta: opts });
      return handler(opts, (ev) => { if (listener) listener(ev); });
    },
    async cancelConsulta() { calls.push({ cancelConsulta: true }); return {}; },
  };
}

async function main() {
  console.log('== v2.4.3: parser sobre texto extraído painel a painel ==');
  {
    const { window, md } = freshDom();
    const r = md.nfceParseHtml(NOTA1_TEXTO, KEY1);
    check('nota 1 (texto das abas) reconhecida', r.ok, JSON.stringify(r).slice(0, 200));
    const n = r.note;
    check('3 itens, pão repetido em kg fracionado', n.items.length === 3
      && n.items[0].qty === 0.346 && n.items[1].qty === 0.494 && n.items[0].unit === 'kg');
    check('preço unitário calculado 11,99/kg', n.items[0].unitPrice === 11.99
      && n.items[0].total === 4.15 && n.items[2].total === 6.35);
    check('total 16,42, data ISO, emitente e CNPJ', n.valueToPay === 16.42
      && n.date === '2026-12-19' && /EDILICYA/.test(n.market)
      && n.cnpj === '31.027.224/0001-10');
    check('Cobrança 01-Dinheiro 20,00 com troco inferido 3,58',
      n.troco === 3.58 && n.payments[0].method === 'dinheiro' && n.payments[0].amount === 16.42);
    const r2 = md.nfceParseHtml(NOTA2_TEXTO, KEY2);
    check('nota 2 (texto das abas) reconhecida, débito 04, total 28,72',
      r2.ok && r2.note.items.length === 9 && r2.note.valueToPay === 28.72
      && r2.note.payments[0].method === 'cartao', JSON.stringify(r2).slice(0, 200));
    window.close();
  }

  console.log('== v2.4.3: WebView é o caminho principal na PB ==');
  {
    const { window, md } = freshDom();
    const plugin = mockPlugin(async (opts, emit) => {
      emit({ stage: 'consulting', message: 'Consultando a nota…' });
      emit({ stage: 'reading', message: 'Lendo os itens…' });
      return { html: NOTA1_TEXTO, text: NOTA1_TEXTO, url: 'https://www4.sefaz.pb.gov.br/atf/', source: 'webview' };
    });
    md.__setNfceWebView(plugin);
    let httpCalls = 0;
    md.__setNfceFetch(async () => { httpCalls++; throw new Error('HTTP não devia ser chamado'); });
    md.openNfceImport();
    const r = await md.nfceProcessText(QR1);
    check('processa pela WebView e abre a conferência', r.ok && !!md.nfceReview,
      JSON.stringify(r).slice(0, 200));
    const open = plugin.calls.find((c) => c.openConsulta);
    check('plugin recebe chave, URL oficial ATF com chNFe e timeout generoso',
      !!open && open.openConsulta.key === KEY1
      && open.openConsulta.url === 'https://www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410&chNFe=' + KEY1
      && open.openConsulta.timeoutMs >= 120000, JSON.stringify(open));
    check('HTTP de reserva não é chamado quando a WebView lê', httpCalls === 0);
    check('listener de progresso registrado e removido',
      plugin.calls.some((c) => c.addListener === 'progress')
      && plugin.calls.some((c) => c.removeListener));
    check('conferência fecha e confirma (estoque + compra)',
      md.nfceReviewTotals(md.nfceReview).payDiff === 0
      && md.confirmNfceImport(md.nfceReview).ok && md.db.stockLots.length === 3);
    check('reler a mesma nota avisa duplicidade sem abrir a WebView de novo',
      (await md.nfceProcessText(QR1)).error === 'duplicate'
      && plugin.calls.filter((c) => c.openConsulta).length === 1);
    window.close();
  }

  console.log('== v2.4.3: progresso, cancelar, timeout e captcha ==');
  {
    const { window, md } = freshDom();
    let release;
    const plugin = mockPlugin((opts, emit) => new Promise((resolve, reject) => {
      emit({ stage: 'consulting', message: 'Consultando a nota…' });
      release = () => reject(Object.assign(new Error('cancelada'), { code: 'CANCELLED' }));
    }));
    const origCancel = plugin.cancelConsulta.bind(plugin);
    plugin.cancelConsulta = async () => { await origCancel(); if (release) release(); return {}; };
    md.__setNfceWebView(plugin);
    let httpCalls = 0;
    md.__setNfceFetch(async () => { httpCalls++; return { status: 200, html: '<html></html>', url: '', headers: {} }; });
    md.openNfceImport();
    const pending = md.nfceProcessText(QR1);
    await new Promise((res) => setTimeout(res, 20));
    check('tela de leitura mostra progresso e botão cancelar',
      window.document.body.textContent.includes('Consultando a nota')
      && window.document.body.textContent.includes('Cancelar leitura'));
    await md.nfceCancelWebViewUi();
    const r = await pending;
    check('cancelar encerra sem salvar e sem cair no HTTP',
      !r.ok && r.error === 'cancelled' && httpCalls === 0 && md.db.purchases.length === 0,
      JSON.stringify(r).slice(0, 160));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.__setNfceWebView(mockPlugin(async () => {
      throw Object.assign(new Error('captcha'), { code: 'CAPTCHA_TIMEOUT' });
    }));
    let httpCalls = 0;
    md.__setNfceFetch(async () => { httpCalls++; return { status: 200, html: '', url: '', headers: {} }; });
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('captcha na janelinha: erro claro, sem reserva HTTP, nada salvo',
      !r.ok && r.error === 'captcha' && /captcha/i.test(r.message)
      && httpCalls === 0 && md.db.purchases.length === 0, JSON.stringify(r).slice(0, 160));
    window.close();
  }

  console.log('== v2.4.3: reserva HTTP quando a WebView falha ==');
  {
    const { window, md } = freshDom();
    md.__setNfceWebView(mockPlugin(async () => {
      throw Object.assign(new Error('timeout'), { code: 'TIMEOUT' });
    }));
    const calls = [];
    md.__setNfceFetch(async (url, opts) => {
      calls.push({ url, opts: opts || {} });
      return { status: 200, html: NOTA2_TEXTO, url, headers: {} };
    });
    const r = await md.nfceFetchNote(md.nfceExtract(QR2));
    check('timeout da WebView cai na reserva HTTP e lê a nota 2',
      r.ok && md.nfceParseHtml(r.html, KEY2).ok && calls.length >= 1,
      JSON.stringify(r).slice(0, 160));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.__setNfceWebView(mockPlugin(async () => ({ html: 'página sem itens', text: 'página sem itens', url: '', source: 'webview' })));
    md.__setNfceFetch(async (url) => ({ status: 200, html: NOTA1_TEXTO, url, headers: {} }));
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('texto da WebView sem itens tenta a reserva antes de desistir',
      r.ok && md.nfceParseHtml(r.html, KEY1).ok, JSON.stringify(r).slice(0, 160));
    window.close();
  }
  {
    const { window, md } = freshDom();
    /* Sem plugin (navegador/aparelho antigo): comportamento anterior. */
    md.__setNfceFetch(async (url) => ({ status: 200, html: NOTA1_TEXTO, url, headers: {} }));
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('sem plugin WebView, HTTP continua funcionando', r.ok
      && md.nfceParseHtml(r.html, KEY1).ok);
    window.close();
  }

  console.log('== v2.4.3: plugin nativo registrado e protegido ==');
  {
    const javaDir = path.join(ROOT, 'android', 'app', 'src', 'main', 'java',
      'com', 'marcioconcampos', 'minhadespensa2');
    const main = fs.readFileSync(path.join(javaDir, 'MainActivity.java'), 'utf8');
    check('MainActivity registra NfceWebViewPlugin antes do super.onCreate',
      main.indexOf('registerPlugin(NfceWebViewPlugin.class)') >= 0
      && main.indexOf('registerPlugin(NfceWebViewPlugin.class)') < main.indexOf('super.onCreate(savedInstanceState);'));
    const pluginPath = path.join(javaDir, 'NfceWebViewPlugin.java');
    check('NfceWebViewPlugin.java existe', fs.existsSync(pluginPath));
    const java = fs.existsSync(pluginPath) ? fs.readFileSync(pluginPath, 'utf8') : '';
    check('plugin Capacitor chamado NfceWebView com openConsulta/cancelConsulta',
      /@CapacitorPlugin\(name\s*=\s*"NfceWebView"\)/.test(java)
      && java.includes('openConsulta') && java.includes('cancelConsulta'));
    check('WebView com JavaScript, progresso e cancelar',
      /setJavaScriptEnabled\(true\)/.test(java)
      && java.includes('progress') && /Cancelar/.test(java));
    check('automação clica Consultar e Exibir em abas e percorre abas',
      java.includes('Consultar') && java.includes('Exibir em abas')
      && java.includes('Produtos e Serviços') && java.includes('Cobrança'));
    check('navegação restrita a .gov.br (bloqueio fora do oficial)',
      java.includes('.gov.br') && /shouldOverrideUrlLoading/.test(java));
    check('cookies da sessão limpos ao fechar',
      /removeAllCookies|removeSessionCookies/.test(java));
    const wf = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    check('workflow verifica o plugin local dentro do APK',
      wf.includes('NfceWebViewPlugin'));
    check('workflow mantém os 6 plugins npm',
      ['@capacitor/filesystem', '@capacitor/local-notifications', '@capacitor/share',
        '@capgo/capacitor-native-biometric', '@capgo/capacitor-social-login',
        '@capacitor-mlkit/barcode-scanning'].every((p) => wf.includes(p)));
  }

  console.log('== Versão 2.4.6 / v48 consistente ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    check('package.json 2.4.6 e npm test inclui esta suíte',
      pkg.version === '2.4.6' && pkg.scripts.test.includes('test-v243.js'));
    check('build.gradle versionCode 48 / versionName 2.4.6',
      /versionCode 48\b/.test(gradle) && /versionName "2\.4\.6"/.test(gradle));
    check('rodapé e APP_VERSION 2.4.6 (v48)',
      HTML.includes('Versão 2.4.6 (v48)') && HTML.includes("APP_VERSION='2.4.6'"));
    check('artefato do workflow minha-despensa-nova-v2.4.6',
      workflow.includes('name: minha-despensa-nova-v2.4.6'));
  }

  console.log('\nV2.4.3: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}

main().catch((e) => { console.error(e); process.exit(1); });
