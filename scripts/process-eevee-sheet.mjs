import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Script para eliminar el fondo teal del sprite sheet de Eevee,
// guardar un PNG transparente en public/eevee-sheet.png y extraer un icono frontal.

const ROOT = path.resolve(import.meta.dirname, '..');
const INPUT_PATH = process.argv[2] || path.join(ROOT, 'scripts', 'eevee-raw.png');
const OUTPUT_SHEET = path.join(ROOT, 'public', 'eevee-sheet.png');
const OUTPUT_ICON = path.join(ROOT, 'public', 'eevee-icon.png');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(buf) {
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  let palette = null;
  let trns = null;
  const idatChunks = [];

  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + len);
    pos += 12 + len;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'PLTE') {
      palette = data;
    } else if (type === 'tRNS') {
      trns = data;
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  if (bitDepth !== 8) {
    throw new Error(`Bit depth no soportado: ${bitDepth}`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 3 ? 1 : colorType === 4 ? 2 : 1;
  const stride = width * bpp;
  const pixels = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowIn + x];
      const a = x >= bpp ? pixels[rowOut + x - bpp] : 0;
      const b = y > 0 ? pixels[rowOut - stride + x] : 0;
      const c = x >= bpp && y > 0 ? pixels[rowOut - stride + x - bpp] : 0;
      let out = val;
      if (filter === 1) out = (val + a) & 0xff;
      else if (filter === 2) out = (val + b) & 0xff;
      else if (filter === 3) out = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) out = (val + paeth(a, b, c)) & 0xff;
      pixels[rowOut + x] = out;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    if (colorType === 6) {
      rgba[i * 4] = pixels[i * 4];
      rgba[i * 4 + 1] = pixels[i * 4 + 1];
      rgba[i * 4 + 2] = pixels[i * 4 + 2];
      rgba[i * 4 + 3] = pixels[i * 4 + 3];
    } else if (colorType === 2) {
      rgba[i * 4] = pixels[i * 3];
      rgba[i * 4 + 1] = pixels[i * 3 + 1];
      rgba[i * 4 + 2] = pixels[i * 3 + 2];
      rgba[i * 4 + 3] = 255;
    } else if (colorType === 3 && palette) {
      const idx = pixels[i];
      rgba[i * 4] = palette[idx * 3];
      rgba[i * 4 + 1] = palette[idx * 3 + 1];
      rgba[i * 4 + 2] = palette[idx * 3 + 2];
      rgba[i * 4 + 3] = trns && idx < trns.length ? trns[idx] : 255;
    } else if (colorType === 4) {
      rgba[i * 4] = pixels[i * 2];
      rgba[i * 4 + 1] = pixels[i * 2];
      rgba[i * 4 + 2] = pixels[i * 2];
      rgba[i * 4 + 3] = pixels[i * 2 + 1];
    } else {
      rgba[i * 4] = pixels[i];
      rgba[i * 4 + 1] = pixels[i];
      rgba[i * 4 + 2] = pixels[i];
      rgba[i * 4 + 3] = 255;
    }
  }

  return { width, height, colorType, rgba };
}

const inputBuf = fs.readFileSync(INPUT_PATH);
const { width, height, colorType, rgba } = decodePng(inputBuf);
const bg = [rgba[0], rgba[1], rgba[2]];
console.log(`Dimensiones: ${width}x${height}, colorType: ${colorType}, fondo (0,0): rgb(${bg.join(',')})`);

// Hacer transparente el color de fondo (tolerancia baja de 12 en suma Manhattan)
let cleared = 0;
for (let i = 0; i < width * height; i++) {
  const r = rgba[i * 4];
  const g = rgba[i * 4 + 1];
  const b = rgba[i * 4 + 2];
  const dist = Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]);
  if (dist <= 12) {
    rgba[i * 4] = 0;
    rgba[i * 4 + 1] = 0;
    rgba[i * 4 + 2] = 0;
    rgba[i * 4 + 3] = 0;
    cleared++;
  }
}
console.log(`Píxeles transparentados: ${cleared} / ${width * height}`);

fs.mkdirSync(path.dirname(OUTPUT_SHEET), { recursive: true });
fs.writeFileSync(OUTPUT_SHEET, encodePngRgba(width, height, rgba));
console.log(`Guardado: ${OUTPUT_SHEET}`);

// Detectar bounding boxes de sprites (componentes conexos >= 8x8)
const visited = new Uint8Array(width * height);
const boxes = [];
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const start = y * width + x;
    if (visited[start] || rgba[start * 4 + 3] === 0) continue;
    let minX = x, maxX = x, minY = y, maxY = y, count = 0;
    const stack = [start];
    visited[start] = 1;
    while (stack.length > 0) {
      const cur = stack.pop();
      const cx = cur % width;
      const cy = (cur / width) | 0;
      count++;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const ni = ny * width + nx;
            if (!visited[ni] && rgba[ni * 4 + 3] > 0) {
              visited[ni] = 1;
              stack.push(ni);
            }
          }
        }
      }
    }
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    if (w >= 8 && h >= 8) {
      boxes.push({ x: minX, y: minY, w, h, count });
    }
  }
}

boxes.sort((a, b) => a.y - b.y || a.x - b.x);
const rows = [];
for (const b of boxes) {
  const cy = b.y + b.h / 2;
  let row = rows.find((r) => Math.abs(r.cy - cy) < 12);
  if (!row) {
    row = { cy, items: [] };
    rows.push(row);
  }
  row.items.push(b);
}

rows.forEach((r, idx) => {
  r.items.sort((a, b) => a.x - b.x);
  console.log(
    `Fila ${idx} (${r.items.length} frames):`,
    r.items.map((i) => `{x:${i.x},y:${i.y},w:${i.w},h:${i.h}}`).join(' ')
  );
});

// Recortar también el primer frame frontal limpio para el botón flotante (Row 0, item 1 o 0)
if (rows[0]?.items[1]) {
  const f = rows[0].items[1];
  const pad = 2;
  const iw = f.w + pad * 2;
  const ih = f.h + pad * 2;
  const iconBuf = Buffer.alloc(iw * ih * 4);
  for (let sy = 0; sy < f.h; sy++) {
    for (let sx = 0; sx < f.w; sx++) {
      const srcIdx = ((f.y + sy) * width + (f.x + sx)) * 4;
      const dstIdx = ((sy + pad) * iw + (sx + pad)) * 4;
      rgba.copy(iconBuf, dstIdx, srcIdx, srcIdx + 4);
    }
  }
  fs.writeFileSync(OUTPUT_ICON, encodePngRgba(iw, ih, iconBuf));
  console.log(`Guardado icono frontal: ${OUTPUT_ICON} (${iw}x${ih})`);
}
