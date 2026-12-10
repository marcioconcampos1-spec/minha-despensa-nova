/* Testes do icone — Minha Despensa v1.0.8: carrinho com sacolas de papel.
   Decisao do Marcio (2026-12-10): icone = opcao 9 — carrinho de mercado
   azul-marinho com duas sacolas pardas de papel dentro, sobre fundo
   BRANCO (nada de verde: nem o fundo #013F1F da v1.0.4 nem o verde-claro
   do carrinho antigo). Cores da arte: azul-marinho ~(32,63,95) e papel
   pardo ~(201,155,102). O centro exato do icone cai no vão entre as
   grades da cesta ou numa sacola, então os checks de centro verificam
   a vizinhança 25x25 do centro, não o pixel exato. Este teste garante que:
   (a) os 15 PNGs existem com as dimensões certas por densidade;
   (b) o legacy (ic_launcher / round) tem cantos BRANCOS (#FFFFFF) e a
       arte (marinho ou pardo) na região central;
   (c) o foreground adaptativo é RGBA, transparente nos cantos e com a
       arte opaca na região central, dentro da zona segura (sem corte
       da máscara);
   (d) o fundo adaptativo (drawable + values) é #FFFFFF e os XMLs anydpi
       apontam para foreground/background;
   (e) o logo do cabeçalho (www/index.html) é a MESMA arte da opção 9
       do launcher: um <img> para www/img/app-icon.png (cópia byte a
       byte do ic_launcher xxxhdpi), sem SVG desenhado à mão e sem o
       fundo verde em gradiente no .logo.
   Decodificador PNG mínimo (IHDR + IDAT + unfiltro), só com zlib do Node.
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
// Arte da opção 9: azul-marinho do carrinho ~(32,63,95) e pardo das
// sacolas de papel ~(201,155,102). O detector aceita os dois.
function isArtwork(p) {
  const navy = p.b > 70 && (p.b - p.r) > 35 && p.r < 110;
  const paper = p.r > 165 && p.g > 115 && p.g < 195 && p.b > 65 && p.b < 155 && (p.r - p.g) > 15;
  return navy || paper;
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

console.log('== icone v1.0.8: carrinho com sacolas de papel, fundo branco ==');
for (const [dens, size] of Object.entries(DENS)) {
  const dir = path.join(RES, 'mipmap-' + dens);
  for (const name of ['ic_launcher.png', 'ic_launcher_round.png']) {
    const f = path.join(dir, name);
    check(dens + ' ' + name + ' existe', fs.existsSync(f));
    if (!fs.existsSync(f)) continue;
    const img = decodePng(f);
    check(dens + ' ' + name + ' ' + size + 'x' + size, img.width === size && img.height === size, img.width + 'x' + img.height);
    check(dens + ' ' + name + ' canto branco (fundo #FFFFFF)', isBg(img.pixel(0, 0)) && isBg(img.pixel(size - 1, size - 1)) && isBg(img.pixel(0, size - 1)) && isBg(img.pixel(size - 1, 0)));
    check(dens + ' ' + name + ' centro e o carrinho com sacolas', centerHasArt(img, size));
  }
  const fgFile = path.join(dir, 'ic_launcher_foreground.png');
  check(dens + ' ic_launcher_foreground.png existe', fs.existsSync(fgFile));
  if (fs.existsSync(fgFile)) {
    const fg = decodePng(fgFile);
    check(dens + ' foreground ' + FG[dens] + 'x' + FG[dens], fg.width === FG[dens] && fg.height === FG[dens], fg.width + 'x' + fg.height);
    check(dens + ' foreground e RGBA', fg.colorType === 6);
    check(dens + ' foreground canto transparente', fg.pixel(0, 0).a === 0 && fg.pixel(FG[dens] - 1, 0).a === 0);
    check(dens + ' foreground centro opaco e carrinho com sacolas', centerHasArt(fg, FG[dens]));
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

console.log('== logo do cabecalho: mesma arte da opcao 9 do launcher ==');
const html = fs.readFileSync(path.join(ROOT, 'www', 'index.html'), 'utf8');
const headerImg = path.join(ROOT, 'www', 'img', 'app-icon.png');
const launcherXxx = path.join(RES, 'mipmap-xxxhdpi', 'ic_launcher.png');
check('www/img/app-icon.png existe', fs.existsSync(headerImg));
check('cabecalho usa <img> para a arte da opcao 9', html.includes('<img src="img/app-icon.png"'));
check('cabecalho: <img> dentro do .logo, aria-label mantido', /<div class="logo" role="img" aria-label="Minha Despensa — carrinho de compras com sacolas de papel"><img src="img\/app-icon\.png"/.test(html));
check('cabecalho sem SVG desenhado a mao', !html.includes('<div class="logo"') || !/<div class="logo"[^>]*><svg/.test(html));
check('cabecalho sem o gradiente verde do .logo', !html.includes('linear-gradient(145deg,#1d7a3d,#14532d)') && !html.includes('#14532d') && !html.includes('#1d7a3d'));
check('cabecalho sem os caminhos do SVG antigo', !html.includes('M5 9h5l4 8h26') && !html.includes('cx="19" cy="38.5"') && !html.includes('fill="#d9a86c"'));
check('.logo com tile branco e cantos arredondados (48px)', html.includes('.logo{width:48px;height:48px;border-radius:16px;background:#ffffff') && html.includes('.logo img{width:48px;height:48px;display:block;border-radius:16px}'));
check('cabecalho sem as folhas (#86efac/#4ade80)', !html.includes('#86efac') && !html.includes('#4ade80'));
if (fs.existsSync(headerImg) && fs.existsSync(launcherXxx)) {
  const a = decodePng(headerImg), b = decodePng(launcherXxx);
  let same = a.width === b.width && a.height === b.height && a.width === 192;
  if (same) {
    outer: for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
      const pa = a.pixel(x, y), pb = b.pixel(x, y);
      if (pa.r !== pb.r || pa.g !== pb.g || pa.b !== pb.b || pa.a !== pb.a) { same = false; break outer; }
    }
  }
  check('app-icon.png pixel-identico ao ic_launcher xxxhdpi (192px)', same);
  check('app-icon.png canto branco e centro com a arte', isBg(a.pixel(0, 0)) && centerHasArt(a, 192));
} else {
  check('app-icon.png pixel-identico ao ic_launcher xxxhdpi (192px)', false, 'arquivo ausente');
  check('app-icon.png canto branco e centro com a arte', false, 'arquivo ausente');
}

console.log('\n' + pass + ' checks passaram, ' + fail + ' falharam.');
if (fail > 0) { console.log('Falhas: ' + failures.join(' | ')); process.exit(1); }
