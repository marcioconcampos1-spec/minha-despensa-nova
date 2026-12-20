/* Testes automatizados — Minha Despensa v2.4.4 (extração da nota
   na janelinha WebView).
   O Marcio retestou a v2.4.3: a janela abriu, a nota até apareceu,
   mas nenhum item chegou ao aplicativo. Diagnóstico no código: a
   casca ATF embute o conteúdo num iframe e o script injetado no
   quadro principal descartava em silêncio qualquer iframe de outra
   origem — sem campo, sem Consultar, sem abas para a automação,
   até o limite fechar tudo com erro genérico (e o JS ainda
   descartava a mensagem do plugin). Aqui o script de automação
   REAL é extraído do NfceWebViewPlugin.java e executado sobre
   páginas ATF simuladas: casca com iframe de outra origem (a
   sondagem relata o iframe e o conteúdo direto resolve), fluxo
   formulário -> resultado -> "Exibir em abas" -> abas -> itens,
   rótulos tolerantes, falha com mensagem por etapa e botão manual
   de leitura. Fixtures com chave sintética válida; nenhuma chave
   real publicada. NÃO é teste no aparelho real.
   Uso: node test/test-v244.js   (exit 0 = tudo passando) */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');
const JAVA = fs.readFileSync(path.join(ROOT, 'android', 'app', 'src', 'main',
  'java', 'com', 'marcioconcampos', 'minhadespensa2',
  'NfceWebViewPlugin.java'), 'utf8');

let pass = 0, fail = 0;
const failures = [];
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; failures.push(name); console.log('  FALHOU  ' + name + (extra ? ' — ' + extra : '')); }
}

/* Extrai o AUTOMATION_SCRIPT do Java (text block) e desfaz o
   escape do Java (\\ -> \), como a JVM entrega a string. */
function automationScript() {
  const start = JAVA.indexOf('AUTOMATION_SCRIPT = """');
  const bodyStart = JAVA.indexOf('\n', start) + 1;
  const end = JAVA.indexOf('""";', bodyStart);
  const raw = JAVA.slice(bodyStart, end);
  const lines = raw.split('\n');
  const indents = lines.filter((l) => l.trim())
    .map((l) => l.match(/^ */)[0].length);
  const cut = Math.min(...indents);
  return lines.map((l) => l.slice(cut)).join('\n').replace(/\\\\/g, '\\');
}
const SCRIPT = automationScript();

function pageDom(html, url) {
  const dom = new JSDOM(html, {
    url: url || 'https://www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  const { window } = dom;
  /* jsdom não implementa innerText nem medidas: aproxima os dois
     (no aparelho quem mede é o WebView de verdade). */
  Object.defineProperty(window.HTMLElement.prototype, 'innerText', {
    get() { return this.textContent; },
    set(v) { this.textContent = v; },
    configurable: true,
  });
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    return { width: 140, height: 32, top: 0, left: 0, right: 140, bottom: 32 };
  };
  return dom;
}
function runScript(dom, cmd, arg) {
  const code = SCRIPT
    .replace('__CMD__', JSON.stringify(cmd))
    .replace('__ARG__', JSON.stringify(arg || ''));
  return JSON.parse(dom.window.eval(code));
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
const QR1 = 'http://www.sefaz.pb.gov.br/nfce?p=' + KEY1 + '|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF01';

/* Página de conteúdo do ATF (o que fica dentro do iframe da casca):
   formulário -> resultado DANFE imagem + "Exibir em abas" -> abas
   com um painel por vez. Rótulos com enfeite de propósito. */
const ATF_CONTENT = `<!DOCTYPE html><html><body>
<div id="app">
  <h1>Consulta Completa da NFC-e</h1>
  <label>Chave de acesso <input name="chNFe" maxlength="54"></label>
  <button type="button" onclick="consultar()">Consultar »</button>
</div>
<script>
function consultar() {
  document.getElementById('app').innerHTML =
    '<img alt="DANFE">' +
    '<div onclick="exibir()">Exibir em abas (detalhes)</div>' +
    '<button type="button">Nova Consulta</button>';
}
function exibir() {
  document.getElementById('app').innerHTML =
    '<nav>' +
    '<a href="#" onclick="aba(\\'nfce\\');return false">NFC-e</a>' +
    '<a href="#" onclick="aba(\\'emitente\\');return false">Emitente</a>' +
    '<a href="#" onclick="aba(\\'produtos\\');return false">Produtos e <span>Serviços</span></a>' +
    '<a href="#" onclick="aba(\\'totais\\');return false">Totais</a>' +
    '<a href="#" onclick="aba(\\'cobranca\\');return false">Cobrança</a>' +
    '</nav><div id="painel"></div>';
  aba('nfce');
}
function aba(qual) {
  var textos = {
    nfce: 'Modelo 65 Série 010 Número 254694 Data de emissão: 2026-12-19 17:39:29 Valor Total: 16,42 Situação Autorizada',
    emitente: 'Nome EDILICYA FERNANDES DE MELO SANTANA LTDA CNPJ 31.027.224/0001-10 Município SANTA RITA UF PB',
    produtos: 'Num. 1 Descrição PAO FRANCES KG C/QUEIJO RALADO Qtd. 0,346 Unidade Tributável KG Valor (R$) 4,15 ' +
      'Num. 2 Descrição PAO FRANCES KG C/QUEIJO RALADO Qtd. 0,494 Unidade Tributável KG Valor (R$) 5,92 ' +
      'Num. 3 Descrição REFRI DORE ZERO 2LT COLA Qtd. 1,00 Unidade Tributável UN Valor (R$) 6,35',
    totais: 'Valor Total dos Produtos: 16,42 Valor Total da NFC-e: 16,42',
    cobranca: 'Formas de Pagamento Forma de Pagamento: 01-Dinheiro Valor do Pagamento: 20,00'
  };
  document.getElementById('painel').textContent = textos[qual];
}
</script></body></html>`;

function freshDom() {
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  return { dom, window: dom.window, md: dom.window.__md };
}
function mockPlugin(handler) {
  const calls = [];
  let listener = null;
  return {
    calls,
    async addListener(name, cb) {
      calls.push({ addListener: name });
      listener = cb;
      return { remove: async () => { listener = null; } };
    },
    async openConsulta(opts) {
      calls.push({ openConsulta: opts });
      return handler(opts, (ev) => { if (listener) listener(ev); });
    },
    async cancelConsulta() { return {}; },
  };
}

async function main() {
  console.log('== v2.4.4: casca com iframe de outra origem é relatada, não descartada ==');
  {
    const shell = pageDom(`<!DOCTYPE html><html><body>
      <div>SEFAZ-PB — serviços</div>
      <iframe id="conteudo" src="https://www4.sefaz.pb.gov.br/atf/seg/SEGf_AcessarFuncao.jsp?cdFuncao=FIS_1410"></iframe>
      <iframe id="externo" src="https://example.com/widget"></iframe>
      </body></html>`, 'https://www.sefaz.pb.gov.br/nfce/consulta');
    const doc = shell.window.document;
    for (const id of ['conteudo', 'externo']) {
      const el = doc.getElementById(id);
      el.getBoundingClientRect = () => ({ width: 900, height: 700, top: 0, left: 0, right: 900, bottom: 700 });
      Object.defineProperty(el, 'contentWindow', {
        get() { throw new Error('Blocked a frame with origin'); },
        configurable: true,
      });
    }
    const probe = runScript(shell, 'probe', '');
    check('na casca a automação não enxerga formulário nem Consultar (o defeito)',
      probe.hasField === false && probe.hasConsultar === false && probe.tabs.length === 0,
      JSON.stringify(probe).slice(0, 220));
    const main = (probe.frames || []).find((f) => f.host === 'www4.sefaz.pb.gov.br');
    check('sondagem relata o iframe de conteúdo de outra origem, grande e oficial',
      !!main && main.cross === true && main.w >= 200 && main.h >= 200
      && main.src.startsWith('https://www4.sefaz.pb.gov.br/atf/'),
      JSON.stringify(probe.frames));
    const ext = (probe.frames || []).find((f) => f.host === 'example.com');
    check('iframe fora do .gov.br não manda o endereço inteiro (nunca é navegado)',
      !!ext && ext.cross === true && ext.src === '');
    shell.window.close();

    /* A correção: navegar o quadro principal para o conteúdo
       relatado. Simulando essa navegação, a mesma sondagem passa
       a enxergar o formulário. */
    const content = pageDom(ATF_CONTENT, main.src);
    const probe2 = runScript(content, 'probe', '');
    check('carregando o conteúdo direto, formulário e Consultar aparecem',
      probe2.hasField === true && probe2.hasConsultar === true,
      JSON.stringify(probe2).slice(0, 220));
    content.window.close();
  }

  console.log('== v2.4.4: máquina de passos no conteúdo direto (consultar -> abas -> itens) ==');
  {
    const dom = pageDom(ATF_CONTENT);
    const fill = runScript(dom, 'fillConsult', KEY1);
    check('preenche os 44 dígitos e clica em "Consultar »" (rótulo tolerante)',
      fill.filled === true && fill.fieldDigits === 44 && fill.clicked === true,
      JSON.stringify(fill));
    const probe = runScript(dom, 'probe', '');
    check('resultado: "Exibir em abas (detalhes)" achado e "Nova Consulta" não vira Consultar',
      probe.hasExibir === true && probe.hasNovaConsulta === true
      && probe.hasConsultar === false && probe.hasField === false,
      JSON.stringify(probe).slice(0, 220));
    const click = runScript(dom, 'clickText', 'Exibir em abas');
    const afterExibir = runScript(dom, 'probe', '');
    check('clica em Exibir em abas (div com onclick e enfeite no rótulo)',
      click.clicked === true && afterExibir.tabs.length >= 5,
      JSON.stringify(afterExibir.tabs));
    const panels = {};
    for (const tab of ['NFC-e', 'Emitente', 'Produtos e Serviços', 'Totais', 'Cobrança']) {
      const c = runScript(dom, 'clickText', tab);
      const ex = runScript(dom, 'extract', 'alt');
      panels[tab] = ex.text;
      check('aba ' + tab + ' clicada e painel extraído',
        c.clicked === true && ex.text.length > 20);
    }
    check('painel Produtos traz os cartões com Descrição/Qtd./Valor',
      /Descrição PAO FRANCES/.test(panels['Produtos e Serviços'])
      && /Qtd\. 0,346/.test(panels['Produtos e Serviços'])
      && /Valor \(R\$\) 6,35/.test(panels['Produtos e Serviços']));
    check('painel Cobrança traz pagamento por código 01-Dinheiro 20,00',
      /01-Dinheiro/.test(panels['Cobrança']) && /20,00/.test(panels['Cobrança']));
    dom.window.close();
  }

  console.log('== v2.4.4: botão-imagem e campo pré-preenchido ==');
  {
    const dom = pageDom(`<!DOCTYPE html><html><body>
      <label>Chave <input name="chNFe" maxlength="44" value="${KEY1}"></label>
      <input type="image" alt="Consultar" onclick="window.__clicou=true">
      </body></html>`);
    const probe = runScript(dom, 'probe', '');
    check('Consultar como botão-imagem (alt) é reconhecido',
      probe.hasConsultar === true && probe.fieldDigits === 44,
      JSON.stringify(probe).slice(0, 200));
    const fill = runScript(dom, 'fillConsult', KEY1);
    check('clique no botão-imagem funciona', fill.clicked === true
      && dom.window.__clicou === true);
    dom.window.close();
  }

  console.log('== v2.4.4: falha diz a etapa (plugin -> app, sem descartar) ==');
  {
    const { window, md } = freshDom();
    md.__setNfceWebView(mockPlugin(async () => {
      throw Object.assign(
        new Error('Etapa: ler os itens — percorri as abas, mas não encontrei os itens da nota.'),
        { code: 'WEBVIEW_ERROR' });
    }));
    md.__setNfceFetch(async () => { throw new Error('failed to fetch'); });
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('mensagem final preserva a etapa e diz que nada foi salvo',
      !r.ok && r.message.startsWith('Etapa: ler os itens')
      && /Nada foi salvo/.test(r.message), JSON.stringify(r).slice(0, 240));
    window.close();
  }
  {
    const { window, md } = freshDom();
    md.__setNfceWebView(mockPlugin(async () => ({
      html: '<pre>página da nota sem itens reconhecíveis</pre>',
      text: 'página da nota sem itens reconhecíveis', url: '', source: 'webview',
    })));
    md.__setNfceFetch(async () => { throw new Error('failed to fetch'); });
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    check('texto sem itens também falha dizendo a etapa (ler os itens)',
      !r.ok && r.message.startsWith('Etapa: ler os itens'),
      JSON.stringify(r).slice(0, 240));
    window.close();
  }
  {
    const { window, md } = freshDom();
    const plugin = mockPlugin(async (opts, emit) => {
      emit({ stage: 'manual', message: 'Etapa: exibir em abas — toque no botão verde.' });
      throw Object.assign(new Error('Etapa: exibir em abas — demorou demais.'),
        { code: 'TIMEOUT' });
    });
    md.__setNfceWebView(plugin);
    md.__setNfceFetch(async () => { throw new Error('failed to fetch'); });
    md.openNfceImport();
    const r = await md.nfceFetchNote(md.nfceExtract(QR1));
    const open = plugin.calls.find((c) => c.openConsulta);
    check('prazo generoso de 180s e etapa manual tem título próprio',
      open.openConsulta.timeoutMs === 180000
      && HTML.includes("manual:'Preciso da sua ajuda na janelinha'"));
    check('timeout preserva a etapa em que parou',
      !r.ok && r.message.startsWith('Etapa: exibir em abas'),
      JSON.stringify(r).slice(0, 200));
    window.close();
  }

  console.log('== v2.4.4: plugin navega ao conteúdo, espera manual e botão verde ==');
  {
    check('botão manual com o texto combinado, sempre visível na janela',
      JAVA.includes('"Já estou vendo os itens — ler agora"')
      && JAVA.includes('manualRead(s)'));
    check('estado de espera manual sem fechar a janela',
      JAVA.includes('MANUAL_WAIT') && JAVA.includes('enterManualWait'));
    check('navegação do quadro principal ao iframe oficial de outra origem',
      JAVA.includes('pickCrossOriginFrameUrl')
      && JAVA.includes('navigateToFrameContent')
      && JAVA.includes('MAX_FRAME_NAVIGATIONS')
      && JAVA.includes('visitedFrameUrls')
      && JAVA.includes('isAllowedInitialUrl(src)'));
    check('navegação automática só antes de consultar (não perde o resultado)',
      /state == State\.OPENING && s\.consultClicks == 0/.test(JAVA));
    check('sondagem sem resposta tem limite próprio (não espera o prazo todo)',
      JAVA.includes('MAX_NULL_PROBES'));
    check('as quatro etapas nomeadas nas mensagens',
      ['abrir a consulta', 'consultar a nota', 'exibir em abas', 'ler os itens']
        .every((stage) => JAVA.includes(stage)));
    check('clique que não pegou é percebido e tentado de novo',
      JAVA.includes('Não achei o botão Consultar ainda')
      && JAVA.includes('Não achei o botão \\"Exibir em abas\\" ainda'));
    check('UA de computador para a casca ATF montar o layout confirmado',
      JAVA.includes('X11; Linux x86_64'));
    check('subrecurso http só do host oficial (JS antigo do ATF não morre)',
      JAVA.includes('MIXED_CONTENT_COMPATIBILITY_MODE')
      && /"http"\.equals\(scheme\) && isGovBrHost/.test(JAVA));
    check('cookies continuam limpos e navegação só .gov.br',
      /removeAllCookies/.test(JAVA) && JAVA.includes('BLOCKED_NAVIGATION'));
  }

  console.log('== Versão 2.4.4 / v46 consistente ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    check('package.json 2.4.4 e npm test inclui esta suíte',
      pkg.version === '2.4.4' && pkg.scripts.test.includes('test-v244.js'));
    check('build.gradle versionCode 46 / versionName 2.4.4',
      /versionCode 46\b/.test(gradle) && /versionName "2\.4\.4"/.test(gradle));
    check('rodapé e APP_VERSION 2.4.4 (v46)',
      HTML.includes('Versão 2.4.4 (v46)') && HTML.includes("APP_VERSION='2.4.4'"));
    check('artefato do workflow minha-despensa-nova-v2.4.4',
      workflow.includes('name: minha-despensa-nova-v2.4.4'));
  }

  console.log('\nV2.4.4: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}

main().catch((e) => { console.error(e); process.exit(1); });
