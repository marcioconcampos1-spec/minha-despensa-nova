/* Testes automatizados — Minha Despensa, Evolução Etapa 4:
   relatórios em PDF e interface (entrega final 2.0.0).
   Cobre: os 6 relatórios (mensal, estoque/vencimentos, preços por
   produto/mercado/todos, consumo e desperdício, comparação de
   mercados com cobertura e economia estimada, anual por período)
   com dados de referência e totais conferíveis; período vazio
   honesto; cobertura/base sinalizadas; PDF válido gerado no código
   (cabeçalho, xref, texto presente e selecionável, várias páginas
   com cabeçalho de tabela repetido); seleção de período; salvar em
   Documentos e compartilhar mockados (sucesso, falha e cancelamento
   sem sucesso falso); painel em Preços também no estado vazio, sem
   mudar a ordem aprovada; acessibilidade (rótulos, foco, toque 44px,
   só variáveis dos 4 temas); migração de dados antigos e backup
   round-trip; versão consistente 2.3.4/v34.
   Nenhum teste aqui é no aparelho real.
   Uso: node test/test-evolucao-etapa4.js   (exit 0 = tudo passando) */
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
function freshDom(seed) {
  const dom = new JSDOM(HTML, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  const { window } = dom;
  if (seed) {
    for (const [k, v] of Object.entries(seed)) window.localStorage.setItem(k, v);
    window.__md.db = window.__md.loadData();
  }
  return { dom, window, md: window.__md };
}
function pdfText(bytes) {
  return Buffer.from(bytes).toString('latin1');
}
function pdfIsValid(bytes) {
  const buf = Buffer.from(bytes);
  const txt = buf.toString('latin1');
  if (!txt.startsWith('%PDF-1.4')) return false;
  if (!txt.trimEnd().endsWith('%%EOF')) return false;
  const m = txt.match(/startxref\s*(\d+)/);
  if (!m || !txt.startsWith('xref', Number(m[1]))) return false;
  const offsets = [...txt.matchAll(/(\d{10}) 00000 n/g)].map((x) => Number(x[1]));
  if (!offsets.length) return false;
  return offsets.every((off, i) => txt.startsWith((i + 1) + ' 0 obj', off));
}
let seq = 0;
function seedPurchase(md, date, listType, market, items, totalPaid, discount, method) {
  seq++;
  md.db.purchases.push({
    id: 'pu-e4-' + seq, date, month: date.slice(0, 7), listType, market,
    items: items.map((it) => ({ name: it[0], qty: it[1], unit: it[2], price: it[3], category: it[4] || '' })),
    expected: totalPaid, receiptTotal: totalPaid + (discount || 0),
    discount: discount || 0, difference: 0, totalPaid,
    payments: [{ method: method || 'pix', amount: totalPaid }],
    paymentMethod: method || 'pix', updatedAt: date,
  });
}
function seedPrice(md, name, market, refPrice, refUnit, date, extra) {
  seq++;
  md.db.priceHistory.push(Object.assign({
    id: 'ph-e4-' + seq, productName: name, date, month: date.slice(0, 7),
    price: refPrice, qty: 1, unit: refUnit, packQty: 1, packUnit: refUnit,
    refPrice, refUnit, market: market || '', listType: 'mercado',
    purchaseId: null, extra: false, updatedAt: date,
  }, extra || {}));
}
function seedReference(md) {
  // Novembro: Atacadão R$ 25. Dezembro: Mercado Bom R$ 14 + feira
  // R$ 10 de itens com R$ 4 de desconto = R$ 6 pagos. Total dez: R$ 20.
  seedPurchase(md, '2026-11-05', 'mercado', 'Atacadão',
    [['Arroz', 2, 'kg', 5, 'Grãos'], ['Café', 1, 'pacote', 15, '']], 25, 0, 'pix');
  seedPurchase(md, '2026-12-03', 'mercado', 'Mercado Bom',
    [['Arroz', 1, 'kg', 6, 'Grãos'], ['Feijão', 2, 'kg', 4, 'Grãos']], 14, 0, 'cartao');
  seedPurchase(md, '2026-12-10', 'feira', 'Feira Livre',
    [['Banana', 2, 'kg', 5, 'Frutas']], 6, 4, 'dinheiro');
  seedPrice(md, 'Arroz', 'Atacadão', 5, 'kg', '2026-11-05');
  seedPrice(md, 'Arroz', 'Mercado Bom', 6, 'kg', '2026-12-03');
  seedPrice(md, 'Café', 'Atacadão', 30, 'kg', '2026-11-05', { price: 15, unit: 'pacote', packQty: 500, packUnit: 'g' });
  seedPrice(md, 'Café', 'Mercado Bom', 27, 'kg', '2026-12-03', { price: 13.5, unit: 'pacote', packQty: 500, packUnit: 'g' });
  seedPrice(md, 'Feijão', 'Atacadão', 8, 'kg', '2026-09-01'); // antigo em 17/12
  seedPrice(md, 'Queijo', 'Mercado Bom', 40, 'kg', '2026-12-03');
  md.db.stockLots.push(
    { id: 'lot-1', productName: 'Leite', qty: 2, unit: 'L', place: 'geladeira', date: '2026-12-15', expires: '2026-12-18' },
    { id: 'lot-2', productName: 'Queijo', qty: 0.5, unit: 'kg', place: 'geladeira', date: '2026-12-01', expires: '2026-12-10' },
    { id: 'lot-3', productName: 'Arroz', qty: 3, unit: 'kg', place: 'despensa', date: '2026-12-03', expires: '' },
    { id: 'lot-4', productName: 'Banana', qty: 1, unit: 'kg', place: 'despensa', date: '2026-12-10', expires: '2026-12-25' },
  );
  md.db.movements.push(
    { id: 'mov-1', productName: 'Arroz', qty: 1, unit: 'kg', reason: 'uso', date: '2026-12-05' },
    { id: 'mov-2', productName: 'Café', qty: 0.2, unit: 'kg', reason: 'receita', date: '2026-12-06' },
    { id: 'mov-3', productName: 'Queijo', qty: 0.5, unit: 'kg', reason: 'descartado', wasteReason: 'venceu', date: '2026-12-11' },
    { id: 'mov-4', productName: 'Banana', qty: 2, unit: 'un', reason: 'descartado', wasteReason: 'estragou', date: '2026-12-12' },
  );
}

async function main() {
  console.log('== Relatório mensal: totais conferíveis ==');
  {
    const { md } = freshDom();
    seedReference(md);
    const r = md.buildReport('mensal', { month: '2026-12' });
    check('gasto efetivo de dezembro = R$ 20 (14 + 6)', r.summary.spent === 20, JSON.stringify(r.summary));
    check('2 compras no mês', r.summary.trips === 2 && r.summary.purchases === 2);
    check('soma dos itens = R$ 24, desconto = R$ 4', r.summary.itemsTotal === 24 && r.summary.discountTotal === 4);
    check('por tipo: mercado 14, feira 6', r.summary.byType.mercado === 14 && r.summary.byType.feira === 6);
    const cats = Object.fromEntries(r.summary.categories.map((c) => [c.category, c.total]));
    check('por categoria: Grãos 14, Frutas 10', cats['Grãos'] === 14 && cats['Frutas'] === 10, JSON.stringify(cats));
    const txt = pdfText(md.buildPdfBytes(r.doc));
    check('PDF mensal válido (xref confere)', pdfIsValid(md.buildPdfBytes(r.doc)));
    check('PDF tem título, período e data de geração',
      txt.includes('Relatório mensal de compras e gastos') && txt.includes('dezembro/2026') && txt.includes('Gerado em'));
    check('PDF nomeia gasto efetivo e fecha a conferência',
      txt.includes('Gasto efetivo do mês') && txt.includes('R$ 20,00') && txt.includes('fecha com o gasto efetivo'));
    check('PDF lista as compras e como foi pago',
      txt.includes('Mercado Bom') && txt.includes('Feira Livre') && txt.includes('Cartão') && txt.includes('Dinheiro'));
    check('nome do arquivo com mês', /^minha-despensa-relatorio-mensal-2026-12-.*\.pdf$/.test(r.fileName), r.fileName);
    const empty = md.buildReport('mensal', { month: '2026-09' });
    const etxt = pdfText(md.buildPdfBytes(empty.doc));
    check('mês vazio: relatório honesto, sem número inventado',
      empty.summary.spent === 0 && etxt.includes('Sem compras neste mês') && etxt.includes('não inventa valores'));
  }

  console.log('== Relatório de estoque e vencimentos ==');
  {
    const { md } = freshDom();
    seedReference(md);
    const r = md.buildReport('estoque', { refISO: '2026-12-17' });
    check('4 produtos, 4 lotes', r.summary.products === 4 && r.summary.lots === 4);
    check('1 vencido (Queijo), 2 vencendo em 30 dias (Leite, Banana), 1 sem validade (Arroz)',
      r.summary.expired === 1 && r.summary.expiringSoon === 2 && r.summary.noExpiry === 1,
      JSON.stringify(r.summary));
    const txt = pdfText(md.buildPdfBytes(r.doc));
    check('PDF válido e com situações nomeadas',
      pdfIsValid(md.buildPdfBytes(r.doc)) && txt.includes('Vencido há 7 dias')
      && txt.includes('Vence em 1 dia') && txt.includes('Sem validade registrada'));
    check('PDF explica alertas configuráveis existentes',
      txt.includes('Ajustes > Validade e alertas'));
    const { md: md2 } = freshDom();
    const empty = md2.buildReport('estoque', { refISO: '2026-12-17' });
    check('estoque vazio honesto', pdfText(md2.buildPdfBytes(empty.doc)).includes('Estoque vazio'));
  }

  console.log('== Relatório de preços: produto, mercado e todos ==');
  {
    const { md } = freshDom();
    seedReference(md);
    const byProduct = md.buildReport('precos', { product: 'Arroz', refISO: '2026-12-17' });
    const ptxt = pdfText(md.buildPdfBytes(byProduct.doc));
    check('produto: 2 registros, média R$ 5,50/kg',
      byProduct.summary.records === 2 && byProduct.summary.avg === 5.5);
    check('produto: evolução de R$ 5 para R$ 6 = subiu 20%',
      ptxt.includes('subiu 20%') && ptxt.includes('Atacadão') && ptxt.includes('Mercado Bom'));
    const byMarket = md.buildReport('precos', { market: 'Atacadão', refISO: '2026-12-17' });
    const mtxt = pdfText(md.buildPdfBytes(byMarket.doc));
    check('mercado: 3 registros, 3 produtos',
      byMarket.summary.records === 3 && byMarket.summary.products === 3, JSON.stringify(byMarket.summary));
    check('mercado: preço antigo do Feijão sinalizado', mtxt.includes('preço antigo'));
    const all = md.buildReport('precos', { refISO: '2026-12-17' });
    const atxt = pdfText(md.buildPdfBytes(all.doc));
    check('todos: 4 produtos com preço', all.summary.products === 4);
    check('todos: PDF válido com resumo por produto',
      pdfIsValid(md.buildPdfBytes(all.doc)) && atxt.includes('Resumo por produto') && atxt.includes('Café'));
    const none = md.buildReport('precos', { product: 'Azeite', refISO: '2026-12-17' });
    check('produto sem histórico: honesto',
      pdfText(md.buildPdfBytes(none.doc)).includes('Sem histórico'));
  }

  console.log('== Consumo e desperdício (reaproveita etapa 3) ==');
  {
    const { md } = freshDom();
    seedReference(md);
    const r = md.buildReport('consumo', { month: '2026-12', refISO: '2026-12-17' });
    check('consumo: 2 baixas; desperdício: 2 perdas',
      r.summary.consumedCount === 2 && r.summary.wasteCount === 2);
    check('valor estimado do desperdício parcial: Queijo 0,5 kg × R$ 40 = R$ 20 (Banana sem preço)',
      r.summary.wasteValue === 20 && r.summary.wastePriced === 1 && r.summary.wasteNoPrice === 1,
      JSON.stringify(r.summary));
    const txt = pdfText(md.buildPdfBytes(r.doc));
    check('PDF separa gasto efetivo, consumo e desperdício',
      txt.includes('Gasto efetivo do mês') && txt.includes('Consumo registrado')
      && txt.includes('Desperdício registrado') && txt.includes('parcial: 1 de 2'));
    check('PDF traz motivos do desperdício', txt.includes('Venceu') && txt.includes('Estragou'));
    const empty = md.buildReport('consumo', { month: '2026-09', refISO: '2026-12-17' });
    check('mês sem baixas: honesto',
      pdfText(md.buildPdfBytes(empty.doc)).includes('Sem registros neste mês'));
  }

  console.log('== Comparação de mercados e economia estimada ==');
  {
    const { md } = freshDom();
    seedReference(md);
    md.db.lists.length = 0;
    md.addListItem({ name: 'Arroz', qty: 2, unit: 'kg', listType: 'mercado' });
    md.addListItem({ name: 'Café', qty: 0.5, unit: 'kg', listType: 'mercado' });
    md.addListItem({ name: 'Azeite', qty: 1, unit: 'un', listType: 'mercado' });
    const r = md.buildReport('mercados', { listType: 'mercado', month: '2026-12', refISO: '2026-12-17' });
    const ranking = Object.fromEntries(r.summary.ranking.map((x) => [x.market, x]));
    check('ranking com cobertura 2 de 3 nos dois mercados',
      ranking['Atacadão'].coverage === '2 de 3' && ranking['Mercado Bom'].coverage === '2 de 3');
    check('totais estimados: Atacadão 25, Mercado Bom 25,50',
      ranking['Atacadão'].total === 25 && ranking['Mercado Bom'].total === 25.5);
    check('item sem preço nomeado e fora da conta',
      ranking['Atacadão'].missing.includes('Azeite'));
    check('economia potencial = R$ 1,75 (referência média × melhor preço)',
      r.summary.saving === 1.75 && r.summary.comparable === 2, JSON.stringify(r.summary.saving));
    // Arroz: pagou R$ 1 a mais que no Atacadão; Café 500 g: economizou
    // R$ 1,50; Queijo não tem preço em outro mercado (fora da conta).
    check('economia acumulada de dezembro = R$ 0,50 em 2 de 3 itens comparáveis',
      r.summary.accumulated.saving === 0.5 && r.summary.accumulated.comparable === 2
      && r.summary.accumulated.totalRecords === 3, JSON.stringify(r.summary.accumulated));
    const txt = pdfText(md.buildPdfBytes(r.doc));
    check('PDF válido, estimativa nomeada com cobertura e base',
      pdfIsValid(md.buildPdfBytes(r.doc)) && txt.includes('estimativa')
      && txt.includes('2 de 3') && txt.includes('sem preço: Azeite')
      && txt.includes('Economia potencial estimada: R$ 1,75'));
    const { md: md2 } = freshDom();
    const empty = md2.buildReport('mercados', { listType: 'mercado', month: '2026-12', refISO: '2026-12-17' });
    const etxt = pdfText(md2.buildPdfBytes(empty.doc));
    check('sem lista/preços: honesto, sem economia inventada',
      empty.summary.saving === null && etxt.includes('lista de Mercado está vazia')
      && etxt.includes('Sem base para estimar'));
  }

  console.log('== Relatório anual por período ==');
  {
    const { md } = freshDom();
    seedReference(md);
    const r = md.buildReport('anual', { from: '2026-11', to: '2026-12' });
    check('total do período = R$ 45 em 3 compras',
      r.summary.totalSpent === 45 && r.summary.totalTrips === 3, JSON.stringify(r.summary));
    check('mês a mês fecha com o total',
      r.summary.months.length === 2
      && r.summary.months.reduce((a, m) => a + m.spent, 0) === r.summary.totalSpent);
    check('por tipo no período: mercado 39, feira 6',
      r.summary.byType.mercado === 39 && r.summary.byType.feira === 6);
    const txt = pdfText(md.buildPdfBytes(r.doc));
    check('PDF válido com período e conferência',
      pdfIsValid(md.buildPdfBytes(r.doc)) && txt.includes('novembro/2026 a dezembro/2026')
      && txt.includes('nenhuma compra entra duas vezes'));
    const swapped = md.buildReport('anual', { from: '2026-12', to: '2026-11' });
    check('período invertido é ordenado, não quebra',
      swapped.summary.from === '2026-11' && swapped.summary.to === '2026-12'
      && swapped.summary.totalSpent === 45);
    const empty = md.buildReport('anual', { from: '2025-01', to: '2025-03' });
    check('período vazio: honesto, meses zerados na tabela',
      empty.summary.totalSpent === 0 && empty.summary.months.length === 3
      && pdfText(md.buildPdfBytes(empty.doc)).includes('Sem compras no período'));
    check('reportMonthsBetween atravessa o ano',
      JSON.stringify(md.reportMonthsBetween('2026-11', '2027-02'))
      === JSON.stringify(['2026-11', '2026-12', '2027-01', '2027-02']));
    check('mês inválido cai no padrão seguro',
      md.validReportMonth('2026-13', '2026-12') === '2026-12'
      && md.validReportMonth('lixo', '2026-12') === '2026-12');
  }

  console.log('== Motor de PDF ==');
  {
    const { md } = freshDom();
    for (let i = 1; i <= 80; i++) {
      md.db.stockLots.push({ id: 'lot-x' + i, productName: 'Produto ' + i, qty: 1, unit: 'un', place: 'despensa', date: '2026-12-01', expires: '2027-01-15' });
    }
    const r = md.buildReport('estoque', { refISO: '2026-12-17' });
    const bytes = md.buildPdfBytes(r.doc);
    const txt = pdfText(bytes);
    const pages = (txt.match(/\/Type \/Page[^s]/g) || []).length;
    check('estoque grande pagina (mais de 1 página)', pages > 1, 'páginas=' + pages);
    check('PDF multipágina válido', pdfIsValid(bytes));
    check('rodapé com Página X de Y', /Página 1 de \d+/.test(txt) && txt.includes('Página ' + pages + ' de ' + pages));
    check('cabeçalho da tabela repete nas páginas seguintes',
      (txt.match(/\(Produto\)/g) || []).length >= 2);
    check('acentos preservados no texto (selecionável)',
      txt.includes('Relatório de estoque atual') && txt.includes('Situação'));
    check('sanitize tira emoji e mantém acento',
      md.pdfSanitize('🛒 Arroz — ação') === 'Arroz - ação');
    const esc = md.buildPdfBytes({ title: 'Teste (parênteses) \\ barra', sections: [{ heading: 'S', paragraphs: ['a (b) c \\ d'] }] });
    check('parênteses e barra escapados, PDF continua válido',
      pdfIsValid(esc) && pdfText(esc).includes('\\(parênteses\\)'));
  }

  console.log('== Salvar/compartilhar (mockados, sem sucesso falso) ==');
  {
    const { window, md } = freshDom();
    seedReference(md);
    window.Capacitor = { isNativePlatform: () => true, Plugins: {} };
    let saved = null;
    window.__capSaveToDocuments = async (o) => { saved = o; return { ok: true, uri: 'file:///docs/' + o.name }; };
    window.__capStatDocuments = async () => ({ ok: true, size: 1234 });
    const okSave = await md.exportReport('mensal', 'save', { month: '2026-12' });
    check('salvar em Documentos confirmado', okSave.ok === true && okSave.mode === 'documents');
    check('arquivo salvo é PDF de verdade (base64 começa com %PDF)',
      !!saved && Buffer.from(saved.base64, 'base64').toString('latin1').startsWith('%PDF-1.4')
      && saved.mimeType === 'application/pdf' && saved.name.endsWith('.pdf'));
    check('modal de resultado mostra o nome do arquivo',
      window.document.getElementById('backupResultBody').innerHTML.includes(saved.name));
    window.__capSaveToDocuments = async () => ({ ok: false, error: 'disco cheio' });
    const failSave = await md.exportReport('mensal', 'save', { month: '2026-12' });
    check('falha ao gravar não vira sucesso', failSave.ok === false && failSave.step === 'gravar');
    check('modal de falha é honesto',
      window.document.getElementById('backupResultTitle').textContent.includes('Não consegui salvar'));
    window.__capSaveToDocuments = async (o) => ({ ok: true, uri: 'file:///docs/' + o.name });
    window.__capStatDocuments = async () => ({ ok: false, error: 'not-found' });
    const unverified = await md.exportReport('estoque', 'save', { refISO: '2026-12-17' });
    check('salvo sem conferir não é declarado pronto',
      unverified.ok === false && unverified.saved === true && unverified.verified === false);
    let sharedWith = null;
    window.__capShareFile = async (o) => { sharedWith = o; return { ok: true, shared: true }; };
    window.__blobToBase64 = async () => 'JVBERi0xLjQ=';
    const okShare = await md.exportReport('anual', 'share', { from: '2026-11', to: '2026-12' });
    check('compartilhar confirmado', okShare.ok === true && okShare.shared === true
      && sharedWith.mimeType === 'application/pdf');
    window.__capShareFile = async () => ({ ok: false, cancelled: true });
    const cancelled = await md.exportReport('anual', 'share', { from: '2026-11', to: '2026-12' });
    check('cancelamento não vira sucesso', cancelled.ok === false && cancelled.cancelled === true);
    const unknown = await md.exportReport('inexistente', 'save', {});
    check('relatório desconhecido recusado', unknown.ok === false);
    delete window.Capacitor;
  }
  {
    // Fora do app (navegador): download do PDF.
    const { window, md } = freshDom();
    seedReference(md);
    let downloaded = null;
    window.URL.createObjectURL = () => 'blob:fake';
    window.URL.revokeObjectURL = () => {};
    const origDispatch = window.HTMLAnchorElement.prototype.dispatchEvent;
    window.HTMLAnchorElement.prototype.dispatchEvent = function () { downloaded = this.download; return true; };
    const r = await md.exportReport('mensal', 'save', { month: '2026-12' });
    check('no navegador, baixa o PDF', r.ok === true && r.mode === 'download'
      && !!downloaded && downloaded.endsWith('.pdf'), String(downloaded));
    window.HTMLAnchorElement.prototype.dispatchEvent = origDispatch;
  }

  console.log('== Tela de Relatórios em Preços e interface ==');
  {
    const { window, md } = freshDom();
    seedReference(md);
    md.goPage('precos');
    const main = window.document.getElementById('main').innerHTML;
    check('painel de relatórios aparece em Preços', main.includes('id="reportsPanel"')
      && main.includes('Relatórios em PDF'));
    for (const kind of ['mensal', 'estoque', 'precos', 'consumo', 'mercados', 'anual']) {
      check('botões gerar/compartilhar: ' + kind,
        main.includes("exportReport('" + kind + "','save')")
        && main.includes("exportReport('" + kind + "','share')"));
    }
    check('ordem Fase 5: conferências em Buscar; orçamento-resumo antes dos PDFs, PDFs no final',
      main.indexOf('Últimas conferências') < main.indexOf('Orçamento do mês')
      && main.indexOf('Orçamento do mês') < main.indexOf('id="reportsPanel"'));
    check('seletores com rótulo ligado (mês, produto, mercado, período)',
      main.includes('for="reportMonthInput"') && main.includes('for="reportProductInput"')
      && main.includes('for="reportMarketInput"') && main.includes('for="reportFromInput"')
      && main.includes('for="reportToInput"'));
    md.reportFieldChanged('month', '2026-11');
    md.reportFieldChanged('from', '2026-10');
    md.reportFieldChanged('to', '2026-12');
    md.reportFieldChanged('product', 'Arroz');
    const opts = md.currentReportOpts();
    check('seleção de período/produto chega aos relatórios',
      opts.month === '2026-11' && opts.from === '2026-10' && opts.to === '2026-12'
      && opts.product === 'Arroz');
    const { window: w2, md: md2 } = freshDom();
    md2.goPage('precos');
    const emptyMain = w2.document.getElementById('main').innerHTML;
    check('Preços vazio continua honesto e já mostra os relatórios',
      emptyMain.includes('Ainda não há preços registrados') && emptyMain.includes('id="reportsPanel"'));
    // Temas: o painel usa só variáveis; trocar de tema não quebra.
    for (const theme of ['padrao', 'horta', 'feira', 'fresco']) {
      md.applyTheme(theme);
      check('tema ' + theme + ': relatórios renderizam',
        md.reportsHtml().includes('Relatórios em PDF'));
    }
    check('CSS dos relatórios só com variáveis dos temas + toque 44px + foco visível',
      HTML.includes('.report-row{') && HTML.includes('background:var(--panel2)')
      && HTML.includes('.textbtn{min-height:44px}')
      && HTML.includes(':focus-visible{outline:3px solid var(--accent)'));
    md.goPage('ajustes');
    const ajustes = window.document.getElementById('main').innerHTML;
    check('Ajustes: rótulos ligados aos campos de alertas/compras',
      ajustes.includes('aria-label="Dias de aviso antes de vencer"') && ajustes.includes('for="budgetInput"'));
  }

  console.log('== Migração de dados antigos e backup round-trip ==');
  {
    // Dados no formato da v1.6.0 (sem nenhum campo da etapa 4).
    const old = {
      schemaVersion: 1,
      settings: { ownerName: 'Márcio Campos', theme: 'padrao', monthlyBudget: 800 },
      categories: [], products: [], lists: [], stockLots: [], movements: [],
      purchases: [{
        id: 'old-1', date: '2026-12-02', month: '2026-12', listType: 'mercado',
        market: 'Atacadão', items: [{ name: 'Arroz', qty: 1, unit: 'kg', price: 5 }],
        receiptTotal: 5, discount: 0, totalPaid: 5,
        payments: [{ method: 'pix', amount: 5 }],
      }],
      priceHistory: [], recipes: [], preList: [],
      preListRepairV111: true, preListExpansionV130: true,
      weeklyMenu: { seg: null, ter: null, qua: null, qui: null, sex: null, sab: null, dom: null },
    };
    const { md } = freshDom({ minhaDespensa_v1: JSON.stringify(old) });
    check('dados antigos carregam sem perda', md.db.purchases.length === 1
      && md.db.settings.monthlyBudget === 800);
    const r = md.buildReport('mensal', { month: '2026-12' });
    check('relatório funciona com dados antigos (R$ 5)', r.summary.spent === 5);
    const backup = md.buildBackupFile();
    const parsed = JSON.parse(backup.json);
    const { md: md2 } = freshDom({ minhaDespensa_v1: JSON.stringify(parsed) });
    check('backup round-trip mantém os totais do relatório',
      md2.buildReport('mensal', { month: '2026-12' }).summary.spent === 5);
    const before = JSON.stringify(md.db);
    md.buildReport('anual', { from: '2026-01', to: '2026-12' });
    md.buildReport('estoque', { refISO: '2026-12-17' });
    check('relatório não grava nada nos dados', JSON.stringify(md.db) === before);
  }

  console.log('== Versão final 2.4.1 / v43 consistente ==');
  {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
    const workflow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    check('package.json 2.4.1 e npm test inclui esta suíte',
      pkg.version === '2.4.1' && pkg.scripts.test.includes('test-evolucao-etapa4.js'));
    check('build.gradle versionCode 43 / versionName 2.4.1',
      /versionCode 43\b/.test(gradle) && /versionName "2\.4\.1"/.test(gradle));
    check('rodapé e APP_VERSION 2.4.1 (v43)',
      HTML.includes('Versão 2.4.1 (v43)') && HTML.includes("APP_VERSION='2.4.1'"));
    check('artefato do workflow minha-despensa-nova-v2.4.1',
      workflow.includes('name: minha-despensa-nova-v2.4.1'));
    check('sem dependência nova para PDF (gerador no próprio código)',
      !Object.keys(pkg.dependencies).some((d) => /pdf/i.test(d))
      && HTML.includes('function buildPdfBytes'));
  }

  console.log('\nEvolução etapa 4: ' + pass + ' passaram, ' + fail + ' falharam.');
  if (fail) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
}

main().catch((e) => { console.error(e); process.exit(1); });
