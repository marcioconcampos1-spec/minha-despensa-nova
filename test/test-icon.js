/* Testes do icone — Minha Despensa v1.3.1: novo logo aprovado.
   Decisao do Marcio (2026-12-17, "Aprovado, pode aplicar como logo"):
   carrinho vazado azul-claro meio de frente, sacola de papel pardo sem
   alca dentro, cenouras, maca vermelha e pao saindo da sacola. Fundo
   branco da arte REMOVIDO (transparencia; vaos entre os arames tambem
   transparentes) para nao virar quadrado branco no tema escuro; mesma
   arte dentro (cabecalho, www/img/app-icon.png transparente, sem tile
   branco) e fora (launcher). Arte-mestre transparente versionada em
   icon-options/logo-aprovado-transparente.png (1024px). Launcher:
   legacy/round sobre branco (arte 88% da altura, sem corte na mascara
   circular) e adaptativo com fundo branco #FFFFFF + foreground
   transparente com a arte dentro da zona segura de 66dp (raio <=33dp).
   Cores-assinatura da arte: azul-claro do carrinho ~(104,168,198),
   pardo da sacola ~(198,148,88), verde das folhas ~(118,182,52),
   laranja das cenouras ~(244,118,34), vermelho da maca ~(214,52,36).
   Este teste garante que:
   (a) os 15 PNGs existem com as dimensoes certas por densidade;
   (b) o legacy (ic_launcher / round) tem cantos BRANCOS e a arte nova
       na regiao central;
   (c) o foreground adaptativo e RGBA, transparente nos cantos, com a
       arte nova opaca no centro e dentro da zona segura;
   (d) o fundo adaptativo (drawable + values) e #FFFFFF e os XMLs anydpi
       apontam para foreground/background;
   (e) o logo do cabecalho e a MESMA arte do launcher: <img> para
       www/img/app-icon.png (384px RGBA, cantos transparentes, as 5
       cores-assinatura, sem fundo branco), .logo transparente sem tile
       branco, aria-label novo, sem SVG desenhado a mao;
   (f) a arte-mestre transparente existe (1024px, cantos transparentes).
   Decodificador PNG minimo (IHDR + IDAT + unfiltro), so com zlib do Node.
   Uso: node test/test-icon.js   (exit 0 = tudo passando) */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

let pass = 0, fail = 0;
const failures = [];
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; failures.push(name); console.log('  FALHOU  ' + name + (extra ? ' — ' + extra : '')); }
}

/* --- decodificador PNG (8 bits, tipos 2=RGB e 6=RGBA) --- */
function decodePng(file) {
  const buf = fs.readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47 || buf.readUInt32BE(4) !== 0x0d0a1a0a) {
    throw new Error('assinatura PNG invalida: ' + file);
  }
  let off = 8, width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error('PNG fora do esperado (bitDepth ' + bitDepth + ', colorType ' + colorType + '): ' + file);
  }
  const ch = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * ch;
  const px = Buffer.alloc(width * height * ch);
  let p = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[p++];
    const row = raw.subarray(p, p + stride); p += stride;
    const out = px.subarray(y * stride, (y + 1) * stride);
    const prev = y === 0 ? Buffer.alloc(stride) : px.subarray((y - 1) * stride, y * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? out[x - ch] : 0;
      const b = prev[x];
      const c = x >= ch ? prev[x - ch] : 0;
      let v = row[x];
      if (filter === 1) v = (v + a) & 255;
      else if (filter === 2) v = (v + b) & 255;
      else if (filter === 3) v = (v + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
      out[x] = v;
    }
  }
  return {
    width, height, colorType,
    pixel(x, y) {
      const i = (y * width + x) * ch;
      return { r: px[i], g: px[i + 1], b: px[i + 2], a: ch === 4 ? px[i + 3] : 255 };
    }
  };
}

const DENS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const FG = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };
const BG = { r: 255, g: 255, b: 255 }; // #FFFFFF — fundo branco da opção 9
// Arte aprovada v1.3.1: azul-claro do carrinho ~(104,168,198) e pardo
// da sacola ~(198,148,88) no centro; demais cores-assinatura no scan.
function isArtwork(p) {
  const azul = p.b > 150 && (p.b - p.r) > 50 && p.g > 120;
  const pardo = p.r > 150 && p.g > 100 && p.g < 185 && p.b < 145 && (p.r - p.g) > 25;
  return azul || pardo;
}
function signatureColors(img) {
  const found = { azul: 0, pardo: 0, verde: 0, laranja: 0, vermelho: 0 };
  for (let y = 0; y < img.height; y += 2) for (let x = 0; x < img.width; x += 2) {
    const p = img.pixel(x, y);
    if (p.a < 200) continue;
    if (p.b > 150 && (p.b - p.r) > 50 && p.g > 120) found.azul++;
    else if (p.r > 150 && p.g > 100 && p.g < 185 && p.b < 145 && (p.r - p.g) > 25) found.pardo++;
    else if (p.g > 130 && (p.g - p.r) > 40 && (p.g - p.b) > 60) found.verde++;
    else if (p.r > 210 && p.g > 80 && p.g < 160 && p.b < 80) found.laranja++;
    else if (p.r > 170 && p.g < 90 && p.b < 90) found.vermelho++;
  }
  return found;
}
function hasAllSignature(img) {
  const f = signatureColors(img);
  return f.azul > 20 && f.pardo > 20 && f.verde > 5 && f.laranja > 5 && f.vermelho > 5;
}
function centerHasArt(img, size) {
  // o centro exato pode cair num vão da cesta: varre a vizinhança 25x25
  const c = size >> 1;
  for (let y = c - 12; y <= c + 12; y++)
    for (let x = c - 12; x <= c + 12; x++)
      if (img.pixel(x, y).a > 0 && isArtwork(img.pixel(x, y))) return true;
  return false;
}
function isBg(p) { return Math.abs(p.r - BG.r) < 12 && Math.abs(p.g - BG.g) < 12 && Math.abs(p.b - BG.b) < 12; }

console.log('== icone v1.3.1: carrinho azul-claro, sacola parda, cenouras/maca/pao ==');
for (const [dens, size] of Object.entries(DENS)) {
  const dir = path.join(RES, 'mipmap-' + dens);
  for (const name of ['ic_launcher.png', 'ic_launcher_round.png']) {
    const f = path.join(dir, name);
    check(dens + ' ' + name + ' existe', fs.existsSync(f));
    if (!fs.existsSync(f)) continue;
    const img = decodePng(f);
    check(dens + ' ' + name + ' ' + size + 'x' + size, img.width === size && img.height === size, img.width + 'x' + img.height);
    check(dens + ' ' + name + ' canto branco (fundo #FFFFFF)', isBg(img.pixel(0, 0)) && isBg(img.pixel(size - 1, size - 1)) && isBg(img.pixel(0, size - 1)) && isBg(img.pixel(size - 1, 0)));
    check(dens + ' ' + name + ' centro e a arte nova (azul-claro/pardo)', centerHasArt(img, size));
  }
  const fgFile = path.join(dir, 'ic_launcher_foreground.png');
  check(dens + ' ic_launcher_foreground.png existe', fs.existsSync(fgFile));
  if (fs.existsSync(fgFile)) {
    const fg = decodePng(fgFile);
    check(dens + ' foreground ' + FG[dens] + 'x' + FG[dens], fg.width === FG[dens] && fg.height === FG[dens], fg.width + 'x' + fg.height);
    check(dens + ' foreground e RGBA', fg.colorType === 6);
    check(dens + ' foreground canto transparente', fg.pixel(0, 0).a === 0 && fg.pixel(FG[dens] - 1, 0).a === 0);
    check(dens + ' foreground centro opaco e arte nova (azul-claro/pardo)', centerHasArt(fg, FG[dens]));
    // zona segura: nada opaco fora do circulo central de 66dp/108dp
    let fora = 0;
    const R = FG[dens] * 33 / 108;
    for (let y = 0; y < FG[dens]; y += 2) {
      for (let x = 0; x < FG[dens]; x += 2) {
        if (fg.pixel(x, y).a > 0) {
          const dx = x - FG[dens] / 2, dy = y - FG[dens] / 2;
          if (dx * dx + dy * dy > R * R) fora++;
        }
      }
    }
    check(dens + ' foreground dentro da zona segura (66dp)', fora === 0, fora + ' pixels opacos fora');
  }
}

console.log('== fundo adaptativo ==');
const bgValues = fs.readFileSync(path.join(RES, 'values', 'ic_launcher_background.xml'), 'utf8');
check('values/ic_launcher_background.xml e #FFFFFF', bgValues.includes('#FFFFFF') && !bgValues.includes('#013F1F'));
const bgDrawable = fs.readFileSync(path.join(RES, 'drawable', 'ic_launcher_background.xml'), 'utf8');
check('drawable/ic_launcher_background.xml e #FFFFFF', bgDrawable.includes('#FFFFFF') && !bgDrawable.includes('#013F1F') && !bgDrawable.includes('#26A69A'));
for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
  const xml = fs.readFileSync(path.join(RES, 'mipmap-anydpi-v26', name), 'utf8');
  check('anydpi/' + name + ' aponta foreground/background', xml.includes('@mipmap/ic_launcher_foreground') && xml.includes('@color/ic_launcher_background'));
}

console.log('== logo do cabecalho: mesma arte aprovada do launcher, transparente ==');
const html = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');
const headerImg = path.join(ROOT, 'www', 'img', 'app-icon.png');
const launcherXxx = path.join(RES, 'mipmap-xxxhdpi', 'ic_launcher.png');
const fgXxx = path.join(RES, 'mipmap-xxxhdpi', 'ic_launcher_foreground.png');
const master = path.join(ROOT, 'icon-options', 'logo-aprovado-transparente.png');
check('www/img/app-icon.png existe', fs.existsSync(headerImg));
check('cabecalho usa <img> para a arte aprovada', html.includes('<img src="img/app-icon.png"'));
check('cabecalho: <img> dentro do .logo, aria-label novo', /<div class="logo" role="img" aria-label="Minha Despensa — carrinho de compras com sacola de papel, cenouras, maçã e pão"><img src="img\/app-icon\.png"/.test(html));
check('cabecalho sem SVG desenhado a mao', !html.includes('<div class="logo"') || !/<div class="logo"[^>]*><svg/.test(html));
check('.logo transparente, sem tile branco (sem quadrado branco no tema escuro)',
  html.includes('.logo{width:48px;height:48px;background:transparent') &&
  !html.includes('.logo{width:48px;height:48px;border-radius:16px;background:#ffffff'));
check('.logo img 48px sem raio de tile', html.includes('.logo img{width:48px;height:48px;display:block;filter:drop-shadow('));
check('cabecalho sem o gradiente verde antigo', !html.includes('linear-gradient(145deg,#1d7a3d,#14532d)') && !html.includes('#14532d') && !html.includes('#1d7a3d'));
if (fs.existsSync(headerImg)) {
  const a = decodePng(headerImg);
  check('app-icon.png 384x384 RGBA', a.width === 384 && a.height === 384 && a.colorType === 6, a.width + 'x' + a.height + ' tipo ' + a.colorType);
  check('app-icon.png cantos transparentes (fundo branco removido)',
    a.pixel(0, 0).a === 0 && a.pixel(383, 0).a === 0 && a.pixel(0, 383).a === 0 && a.pixel(383, 383).a === 0);
  let brancos = 0, opacos = 0, minX = 999, minY = 999, maxX = -1, maxY = -1;
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
    const p = a.pixel(x, y);
    if (p.a > 200) {
      opacos++;
      if (p.r > 245 && p.g > 245 && p.b > 245) brancos++;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  check('app-icon.png sem fundo branco opaco', brancos === 0, brancos + ' pixels brancos');
  check('app-icon.png centro com a arte nova', centerHasArt(a, 384));
  check('app-icon.png com as 5 cores-assinatura (azul/pardo/verde/laranja/vermelho)', hasAllSignature(a), JSON.stringify(signatureColors(a)));
  const aspect = (maxX - minX + 1) / (maxY - minY + 1);
  check('app-icon.png proporcao da arte aprovada (largura/altura ~0,84)', aspect > 0.78 && aspect < 0.90, aspect.toFixed(3));
  check('app-icon.png arte preenche o tile (altura >= 88%)', (maxY - minY + 1) >= 384 * 0.88, String(maxY - minY + 1));
} else {
  check('app-icon.png 384x384 RGBA', false, 'arquivo ausente');
}
if (fs.existsSync(launcherXxx) && fs.existsSync(fgXxx)) {
  check('launcher xxxhdpi com as 5 cores-assinatura (mesma arte do cabecalho)', hasAllSignature(decodePng(launcherXxx)));
  check('foreground xxxhdpi com as 5 cores-assinatura (mesma arte do cabecalho)', hasAllSignature(decodePng(fgXxx)));
}
check('arte-mestre transparente existe (icon-options/logo-aprovado-transparente.png)', fs.existsSync(master));
if (fs.existsSync(master)) {
  const mst = decodePng(master);
  check('arte-mestre 1024x1024 RGBA, cantos transparentes',
    mst.width === 1024 && mst.height === 1024 && mst.colorType === 6 && mst.pixel(0, 0).a === 0 && mst.pixel(1023, 1023).a === 0);
  check('arte-mestre com as 5 cores-assinatura', hasAllSignature(mst));
}

console.log('\n' + pass + ' checks passaram, ' + fail + ' falharam.');
if (fail > 0) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
