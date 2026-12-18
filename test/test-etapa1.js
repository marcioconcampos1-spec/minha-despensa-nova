/* Testes automatizados — Minha Despensa, Etapa 1.
   Roda o www/index.html real num DOM (jsdom) e exercita navegação, temas,
   fonte, PIN/digital, começo guiado e a camada de dados (Complemento 7).
   Uso: node test/test-etapa1.js   (exit 0 = tudo passando) */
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
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function freshDom(storageSeed) {
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(), // silencia "Not implemented: scrollTo" do jsdom
  });
  const { window } = dom;
  if (storageSeed) {
    for (const [k, v] of Object.entries(storageSeed)) window.localStorage.setItem(k, v);
    // Recarrega os dados semeados (o script já rodou uma vez vazio).
    // NÃO chama initApp aqui: render() limpa loadInfo, e os testes de
    // recuperação precisam lê-lo logo após loadData().
    window.__md.db = window.__md.loadData();
  }
  return { dom, window };
}
function touch(el, type, x, y) {
  const ev = new el.ownerDocument.defaultView.Event(type, { bubbles: true, cancelable: true });
  ev.changedTouches = [{ clientX: x, clientY: y }];
  el.dispatchEvent(ev);
}

(async () => {
  console.log('== Etapa 1 — estrutura e identidade ==');
  {
    const { window } = freshDom();
    const doc = window.document;
    check('título é Minha Despensa', doc.title === 'Minha Despensa');
    check('cabeçalho mostra Márcio Campos', doc.getElementById('ownerName').textContent === 'Márcio Campos');
    check('cabeçalho mostra nome do app', doc.querySelector('header p').textContent === 'Minha Despensa');
    check('controle de mês existe e vem com o mês atual', (() => {
      const m = doc.getElementById('monthFilter');
      const now = new Date();
      const cur = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
      return m && m.type === 'month' && m.value === cur;
    })());
    check('rodapé: dados salvos neste aparelho', doc.body.textContent.includes('Seus dados ficam salvos neste aparelho.'));
    check('rodapé: Criado por Márcio ConCampos • 2026', doc.body.textContent.includes('Criado por Márcio ConCampos • 2026'));
    check('logo do cabeçalho é a arte aprovada (img transparente, mesma do launcher)', doc.querySelector('.logo img') !== null && doc.querySelector('.logo img').getAttribute('src') === 'img/app-icon.png' && HTML.includes('carrinho de compras com sacola de papel, cenouras, maçã e pão'));
    check('marcador de versão 2.3.8', doc.body.textContent.includes('Versão 2.3.8'));
    check('nunca referencia a chave do Minhas Finanças', !HTML.includes('meuFinanceiro_v1'));
    check('nunca referencia o pacote antigo', !HTML.includes('com.marcioconcampos.minhadespensa"') && !HTML.includes('minhadespensa"'));
    window.close();
  }

  console.log('== Abas: 6, ordem certa, navegam ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('PAGES tem 6 abas na ordem', eq(md.PAGES.map((p) => p.id), ['inicio', 'lista', 'estoque', 'receitas', 'precos', 'ajustes']));
    check('rótulos certos', eq(md.PAGES.map((p) => p.label), ['Início', 'Lista', 'Estoque', 'Receitas', 'Preços', 'Ajustes']));
    const navs = window.document.querySelectorAll('#sidebar .nav');
    check('menu renderiza 6 botões', navs.length === 6);
    check('menu na ordem Início…Ajustes', [...navs].map((n) => n.textContent.trim()).join('|').startsWith('🏠 Início'));
    const heads = { inicio: 'Início', lista: 'Lista', estoque: 'Estoque', receitas: 'Receitas', precos: 'Preços', ajustes: 'Ajustes' };
    let allOk = true;
    for (const [id, h] of Object.entries(heads)) {
      md.goPage(id);
      const h2 = window.document.querySelector('#main h2');
      const active = window.document.querySelectorAll('#sidebar .nav.active');
      if (!h2 || h2.textContent !== h || active.length !== 1 || md.page !== id) allOk = false;
    }
    check('cada aba renderiza seu título e fica ativa sozinha', allOk);
    check('aba Início vazia e honesta', (() => { md.goPage('inicio'); return window.document.getElementById('main').textContent.includes('Nada por aqui ainda'); })());
    check('aba Lista vazia e honesta', (() => { md.goPage('lista'); return window.document.getElementById('main').textContent.includes('Nada por aqui ainda — cadastre sua primeira lista'); })());
    check('aba Estoque vazia e honesta', (() => { md.goPage('estoque'); return window.document.getElementById('main').textContent.includes('Seu estoque está vazio'); })());
    check('aba Receitas vazia e honesta', (() => { md.goPage('receitas'); return window.document.getElementById('main').textContent.includes('Nenhuma receita cadastrada'); })());
    check('aba Preços vazia e honesta', (() => { md.goPage('precos'); return window.document.getElementById('main').textContent.includes('Ainda não há preços registrados'); })());
    // v1.6.0: a tela vazia do Início ganhou o botão funcional
    // "Montar minha primeira lista" (reorganização aprovada) — é o
    // único botão, e ele leva para a Lista.
    check('Início vazio: só o botão Montar minha primeira lista, que leva à Lista', (() => {
      md.goPage('inicio');
      const btns = window.document.querySelectorAll('#main button');
      if (btns.length !== 1 || !btns[0].textContent.includes('Montar minha primeira lista')) return false;
      btns[0].click();
      return md.page === 'lista';
    })());
    window.close();
  }

  console.log('== Menu fixo, deslize com trava, sem rolagem lateral ==');
  {
    check('layout desktop: menu lateral 220px', HTML.includes('grid-template-columns:220px 1fr'));
    check('menu desktop sticky top 16px', /\.sidebar\{[^}]*position:sticky;top:16px/.test(HTML));
    check('menu celular sticky top 8px', /@media\(max-width:850px\)[\s\S]*?\.sidebar\{[^}]*position:sticky;top:8px/.test(HTML));
    check('menu celular com deslize horizontal interno', /@media\(max-width:850px\)[\s\S]*?\.sidebar\{[^}]*overflow-x:auto/.test(HTML));
    check('sem barra de navegação inferior (sem .bottom-nav)', !HTML.includes('bottom-nav'));
    const { window } = freshDom();
    const md = window.__md;
    md.goPage('inicio');
    check('deslize trava na primeira aba (não volta)', md.goPageDelta(-1) === false && md.page === 'inicio');
    md.goPage('ajustes');
    check('deslize trava na última aba (não avança)', md.goPageDelta(1) === false && md.page === 'ajustes');
    check('deslize avança uma aba', md.goPage('lista') && md.goPageDelta(1) === true && md.page === 'estoque');
    // Deslize por eventos de toque no #main.
    md.goPage('inicio');
    const main = window.document.getElementById('main');
    touch(main, 'touchstart', 250, 100); touch(main, 'touchend', 100, 100);
    check('toque: deslize para a esquerda vai para Lista', md.page === 'lista');
    touch(main, 'touchstart', 100, 100); touch(main, 'touchend', 250, 100);
    check('toque: deslize para a direita volta para Início', md.page === 'inicio');
    touch(main, 'touchstart', 100, 100); touch(main, 'touchend', 250, 100);
    check('toque: deslize para a direita na 1ª aba não cria página em branco', md.page === 'inicio');
    md.goPage('ajustes');
    touch(main, 'touchstart', 250, 100); touch(main, 'touchend', 100, 100);
    check('toque: deslize para a esquerda na última aba não cria página em branco', md.page === 'ajustes');
    touch(main, 'touchstart', 250, 100); touch(main, 'touchend', 240, 100);
    check('toque: deslize curto (<70px) não troca de aba', md.page === 'ajustes');
    window.close();
  }

  console.log('== Barra de status e viewport ==');
  {
    const vp = HTML.match(/<meta name="viewport" content="([^"]+)"/);
    check('viewport é width=device-width, initial-scale=1.0', vp && vp[1] === 'width=device-width, initial-scale=1.0');
    check('viewport SEM viewport-fit=cover', !HTML.includes('viewport-fit'));
    check('safe-area no body', HTML.includes('padding-top:env(safe-area-inset-top,0px)'));
    check('sem overflow-x na página (html/body clip)', /html\{[^}]*overflow-x:clip/.test(HTML) && /body\{[^}]*overflow-x:clip/.test(HTML));
    check('overscroll-behavior none', HTML.includes('overscroll-behavior:none'));
  }

  console.log('== Temas ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('nomes dos temas: Padrão, Horta, Feira, Fresco', eq(Object.values(md.THEMES).map((t) => t.name), ['Padrão', 'Horta', 'Feira', 'Fresco']));
    check('Padrão: fundo #080808, destaque #FF7A1A', HTML.includes('--bg:#080808') && HTML.includes('--accent:#ff7a1a'));
    check('Horta: fundo #2E2E2E, destaque #FE5B02', HTML.includes('--bg:#2E2E2E') && HTML.includes('--accent:#FE5B02'));
    check('Feira: fundo #E3EFF4, destaque #F7B538', HTML.includes('--bg:#E3EFF4') && HTML.includes('--accent:#F7B538'));
    check('Fresco: fundo #F7F3EA, destaque #FF7058, secundária #3049D8', HTML.includes('--bg:#F7F3EA') && HTML.includes('--accent:#FF7058') && HTML.includes('--secondary:#3049D8'));
    let ok = true;
    for (const id of ['padrao', 'horta', 'feira', 'fresco']) {
      md.setTheme(id);
      const saved = JSON.parse(window.localStorage.getItem('minhaDespensa_v1'));
      if (window.document.documentElement.getAttribute('data-theme') !== id) ok = false;
      if (saved.settings.theme !== id) ok = false;
    }
    check('4 temas aplicam (data-theme) e salvam', ok);
    check('tema inválido cai no Padrão', md.applyTheme('inexistente') === 'padrao');
    md.goPage('ajustes');
    const opts = window.document.querySelectorAll('.theme-opt');
    check('tela de Temas compacta: 4 cartões', opts.length === 4);
    check('cartões mostram só prévia + nome (sem hex)', ![...opts].some((o) => /#[0-9A-Fa-f]{6}/.test(o.textContent)));
    check('cartão do tema ativo marcado', window.document.querySelectorAll('.theme-opt.active').length === 1);
    check('tema aplicado antes da primeira pintura (script no head)', HTML.indexOf("settings.theme") < HTML.indexOf('</head>'));
    window.close();
  }

  console.log('== Fonte Inter embutida ==');
  {
    let ok = true;
    for (const w of ['400', '600', '700', '800']) {
      const f = path.join(ROOT, 'www', 'fonts', `inter-latin-${w}-normal.woff2`);
      if (!fs.existsSync(f)) { ok = false; break; }
      const buf = fs.readFileSync(f);
      if (buf.slice(0, 4).toString('ascii') !== 'wOF2') ok = false;
      if (!HTML.includes(`fonts/inter-latin-${w}-normal.woff2`)) ok = false;
    }
    check('@font-face local (woff2) nos pesos 400/600/700/800', ok);
    check('nenhuma fonte externa no CSS', !/fonts\.googleapis|fonts\.gstatic/.test(HTML));
    check('nenhuma biblioteca externa (sem <script src>)', !/<script[^>]+src=/.test(HTML) && !/<link[^>]+href="http/.test(HTML));
  }

  console.log('== Camada de dados ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const d = md.defaults();
    check('schemaVersion 1', d.schemaVersion === 1);
    check('settings iniciais certos', d.settings.ownerName === 'Márcio Campos' && d.settings.theme === 'padrao' && d.settings.reminderDay === 6 && d.settings.reminderHour === 9 && d.settings.expiryWarningDays === 3 && d.settings.defaultMinStock === 1 && d.settings.lastBackup === null && d.settings.onboardingDone === false);
    check('todas as coleções existem e começam vazias', ['categories', 'products', 'lists', 'stockLots', 'movements', 'purchases', 'priceHistory', 'recipes'].every((c) => Array.isArray(d[c]) && d[c].length === 0));
    check('app começa vazio (sem dados)', !md.hasAnyData());
    // Salvar / carregar.
    md.db.products.push({ id: 'p1', name: 'Arroz', updatedAt: '2026-12-10' });
    check('saveData retorna true', md.saveData() === true);
    const raw = window.localStorage.getItem('minhaDespensa_v1');
    check('gravado contém o produto', raw.includes('"Arroz"'));
    const reloaded = md.loadData();
    check('loadData relê o que foi salvo', reloaded.products.length === 1 && reloaded.products[0].name === 'Arroz');
    // Cópia de segurança: segunda gravação preserva a anterior.
    md.db.products.push({ id: 'p2', name: 'Feijão', updatedAt: '2026-12-10' });
    md.saveData();
    const bak = JSON.parse(window.localStorage.getItem('minhaDespensa_v1_backup'));
    check('cópia de segurança guarda a versão anterior', bak.products.length === 1 && bak.products[0].name === 'Arroz');
    // Verificação pós-gravação: a 1ª leitura (cópia anterior) é real; a 2ª
    // (conferência do que foi gravado) devolve conteúdo adulterado.
    const origGet = md.store.get;
    let getCalls = 0;
    md.store.get = (k) => {
      if (k === 'minhaDespensa_v1') { getCalls++; if (getCalls >= 2) return '{"schemaVersion":1,"tampered":true}'; }
      return origGet(k);
    };
    md.db.products.push({ id: 'p3', name: 'Macarrão', updatedAt: '2026-12-10' });
    const before = md.db.products.length;
    const okSave = md.saveData();
    md.store.get = origGet;
    check('gravação que não confere é rejeitada e restaura a anterior', okSave === false && JSON.parse(window.localStorage.getItem('minhaDespensa_v1')).products.length === 2);
    check('dados em memória não foram descartados na falha', md.db.products.length === before);
    window.close();
  }

  console.log('== Recuperação de dado corrompido ==');
  {
    const good = JSON.stringify({ schemaVersion: 1, settings: { ownerName: 'Márcio Campos', theme: 'feira' }, categories: [], products: [{ id: 'p9', name: 'Café' }], lists: [], stockLots: [], movements: [], purchases: [], priceHistory: [], recipes: [] });
    const { window } = freshDom({
      minhaDespensa_v1: '{json quebrado,,,',
      minhaDespensa_v1_backup: good,
    });
    const md = window.__md;
    check('conteúdo principal corrompido → recupera da cópia', md.loadInfo.fromBackup === true && md.db.products.length === 1 && md.db.products[0].name === 'Café');
    window.close();
    const { window: w2 } = freshDom({
      minhaDespensa_v1: '{json quebrado,,,',
      minhaDespensa_v1_backup: '{também quebrado',
    });
    const md2 = w2.__md;
    check('nada serve → abre vazio e preserva o bruto', md2.loadInfo.corrupt === true && md2.db.products.length === 0);
    check('conteúdo bruto preservado em minhaDespensa_v1_corrupt', w2.localStorage.getItem('minhaDespensa_v1_corrupt') === '{json quebrado,,,');
    check('conteúdo corrompido não foi apagado da chave principal', w2.localStorage.getItem('minhaDespensa_v1') === '{json quebrado,,,');
    w2.close();
  }

  console.log('== Armazenamento cheio (simulado) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    md.db.products.push({ id: 'px', name: 'Açúcar' });
    const origSet = md.store.set;
    md.store.set = () => { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; };
    const okSave = md.saveData();
    md.store.set = origSet;
    check('saveData retorna false com cota estourada', okSave === false);
    check('flag de cota marcada', md.saveQuotaError === true);
    check('alteração continua em memória (não descartada)', md.db.products.some((p) => p.name === 'Açúcar'));
    check('usuário é avisado na hora (toast)', window.document.getElementById('toast').textContent.includes('Armazenamento cheio'));
    window.close();
  }

  console.log('== Volume: centenas de produtos/lotes ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const t0 = Date.now();
    for (let i = 0; i < 300; i++) {
      md.db.products.push({ id: 'prod-' + i, name: 'Produto ' + i, unit: 'un', updatedAt: '2026-12-10' });
      for (let l = 0; l < 5; l++) md.db.stockLots.push({ id: `lot-${i}-${l}`, productId: 'prod-' + i, qty: 2, place: 'despensa', expires: '2027-01-0' + ((l % 9) + 1) });
    }
    for (let m = 0; m < 500; m++) md.db.movements.push({ id: 'mov-' + m, productId: 'prod-' + (m % 300), qty: 1, reason: 'uso', date: '2026-12-10' });
    const saved = md.saveData();
    const tSave = Date.now() - t0;
    const t1 = Date.now();
    const back = md.loadData();
    const tLoad = Date.now() - t1;
    check('300 produtos + 1500 lotes + 500 movimentos salvam sem erro', saved === true);
    check('recarrega tudo (300/1500/500)', back.products.length === 300 && back.stockLots.length === 1500 && back.movements.length === 500);
    check('salvar volume leva < 2s (' + tSave + 'ms)', tSave < 2000);
    check('abrir volume leva < 2s (' + tLoad + 'ms)', tLoad < 2000);
    window.close();
  }

  console.log('== PIN e bloqueio ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const doc = window.document;
    check('hash do PIN não é o PIN em texto', md.hashPin('1234') !== '1234');
    check('hash é determinístico', md.hashPin('1234') === md.hashPin('1234'));
    check('PINs diferentes dão hashes diferentes', md.hashPin('1234') !== md.hashPin('4321'));
    check('bloqueio começa desligado', md.lockIsEnabled() === false);
    md.openPinModal('setup');
    doc.getElementById('pinSetupInput').value = '1234';
    doc.getElementById('pinSetupConfirm').value = '1234';
    md.savePinSetup();
    check('definir PIN liga o bloqueio', md.lockIsEnabled() === true);
    const stored = window.localStorage.getItem('minhaDespensa_v1');
    check('PIN nunca é guardado em texto puro', !stored.includes('"1234"') && JSON.parse(stored).settings.pinHash === md.hashPin('1234'));
    check('PIN errado não desliga o bloqueio', (() => {
      md.openPinModal('disable');
      doc.getElementById('pinSetupInput').value = '0000';
      md.savePinSetup();
      return md.lockIsEnabled() === true;
    })());
    // Tela de bloqueio com o texto certo.
    md.showLockScreen();
    check('tela de bloqueio aparece', doc.getElementById('lockScreen').style.display === 'flex');
    check('texto de recuperação diz "importe seu backup em Ajustes"', doc.getElementById('lockScreen').textContent.includes('importe seu backup em Ajustes'));
    check('texto de recuperação NUNCA diz "Configurações"', !doc.getElementById('lockScreen').textContent.includes('Configurações'));
    doc.getElementById('lockPinInput').value = '0000';
    md.unlockWithPin();
    check('PIN errado não desbloqueia e mostra erro', doc.getElementById('lockError').textContent.includes('PIN errado') && doc.getElementById('lockScreen').style.display === 'flex');
    doc.getElementById('lockPinInput').value = '1234';
    md.unlockWithPin();
    check('PIN certo desbloqueia', doc.getElementById('lockScreen').style.display === 'none');
    // Trocar PIN.
    md.openPinModal('change');
    doc.getElementById('pinSetupInput').value = '5678';
    doc.getElementById('pinSetupConfirm').value = '5678';
    md.savePinSetup();
    check('PIN trocado: o novo vale, o antigo não', JSON.parse(window.localStorage.getItem('minhaDespensa_v1')).settings.pinHash === md.hashPin('5678'));
    // Desligar com o PIN certo.
    md.openPinModal('disable');
    doc.getElementById('pinSetupInput').value = '5678';
    md.savePinSetup();
    check('desligar bloqueio com PIN certo', md.lockIsEnabled() === false);
    window.close();
  }

  console.log('== Digital (biometria) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    const noCap = await md.bioAvailable();
    check('sem Capacitor, digital indisponível (sem quebrar)', noCap.ok === false && noCap.supported === false);
    const noCapVerify = await md.bioVerify();
    check('sem Capacitor, verify retorna não-ok', noCapVerify.ok === false);
    // Aparelho com digital: mock do plugin.
    window.Capacitor = { Plugins: { NativeBiometric: {
      isAvailable: async () => ({ isAvailable: true }),
      verifyIdentity: async () => ({}),
    } } };
    const av = await md.bioAvailable();
    check('com digital cadastrada, isAvailable ok', av.ok === true);
    const vr = await md.bioVerify();
    check('verifyIdentity com useFallback:false desbloqueia', vr.ok === true);
    // Cancelar a digital volta ao PIN (verify rejeita).
    window.Capacitor.Plugins.NativeBiometric.verifyIdentity = async () => { throw new Error('cancelled'); };
    const vr2 = await md.bioVerify();
    check('digital cancelada → verify não-ok (volta ao PIN)', vr2.ok === false);
    // Ligar digital exige bloqueio com PIN primeiro.
    md.db.settings.lockEnabled = false;
    await md.toggleLockBiometric();
    check('sem PIN, ligar digital é recusado', md.db.settings.lockBiometric === false);
    window.close();
  }

  console.log('== Começo guiado ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    check('primeira abertura sem dados mostra o começo guiado', md.shouldShowOnboarding() === true);
    md.showOnboarding();
    check('modal do começo guiado abre', window.document.getElementById('onboardingModal').classList.contains('open'));
    check('tela 1 é boas-vindas', window.document.getElementById('onbBody').textContent.includes('Bem-vindo ao Minha Despensa'));
    md.onboardingNext();
    check('tela 2 é o ciclo lista→compra→estoque', window.document.getElementById('onbBody').textContent.includes('lista') && window.document.getElementById('onbBody').textContent.includes('estoque'));
    md.onboardingNext();
    check('tela 3 convida a montar a primeira lista', window.document.getElementById('onbBody').textContent.includes('primeira lista'));
    check('são 3 telas (dots ● ○ ○ → ○ ○ ●)', window.document.getElementById('onbDots').textContent.trim() === '○ ○ ●');
    md.onboardingNext();
    check('ao terminar, marca feito e vai para Lista', md.db.settings.onboardingDone === true && md.page === 'lista');
    check('depois de feito, não mostra de novo', md.shouldShowOnboarding() === false);
    md.replayOnboarding();
    check('"Ver o começo guiado de novo" reabre', window.document.getElementById('onboardingModal').classList.contains('open') && md.db.settings.onboardingDone === false);
    md.onboardingSkip();
    check('pular marca como feito', md.db.settings.onboardingDone === true);
    window.close();
  }

  console.log('== Ajustes (Etapa 1) ==');
  {
    const { window } = freshDom();
    const md = window.__md;
    md.goPage('ajustes');
    const txt = window.document.getElementById('main').textContent;
    check('Ajustes tem Temas', txt.includes('Tema'));
    check('Ajustes tem nome do proprietário editável', !!window.document.getElementById('ownerNameInput'));
    check('Ajustes tem "Ver o começo guiado de novo"', txt.includes('Ver o começo guiado de novo'));
    check('Ajustes tem bloqueio (PIN/digital)', txt.includes('Bloqueio do aplicativo'));
    check('Ajustes tem zona de perigo', txt.includes('Zona de perigo'));
    check('Ajustes tem backup/Excel (Etapa 6, final)', txt.includes('Backup e sincronização') && txt.includes('Exportar para Excel'));
    // Editar nome do proprietário.
    const inp = window.document.getElementById('ownerNameInput');
    inp.value = 'Márcio';
    window.saveOwnerName();
    check('nome do proprietário salva e aparece no cabeçalho', window.document.getElementById('ownerName').textContent === 'Márcio' && JSON.parse(window.localStorage.getItem('minhaDespensa_v1')).settings.ownerName === 'Márcio');
    // Zona de perigo apaga tudo (com confirmação).
    md.db.products.push({ id: 'pz', name: 'Teste' });
    md.saveData();
    md.askClearAllData();
    check('apagar pede confirmação em modal', window.document.getElementById('confirmModal').classList.contains('open'));
    window.document.getElementById('confirmYesBtn').click();
    check('após confirmar, dados zerados', window.localStorage.getItem('minhaDespensa_v1') === null && md.db.products.length === 0);
    window.close();
  }

  console.log('\nResultado: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas:'); failures.forEach((f) => console.log(' - ' + f)); process.exit(1); }
  console.log('ETAPA 1 — TODOS OS TESTES PASSARAM');
})().catch((e) => { console.error('ERRO NO HARNESS:', e); process.exit(2); });
