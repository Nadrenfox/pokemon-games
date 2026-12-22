import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const INPUT_PATH = process.argv[2] || path.join(ROOT, 'scripts', 'zorua-v2-raw.png');
const OUTPUT_SHEET = path.join(ROOT, 'public', 'zorua-sheet.png');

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
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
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
  let width = 0,
    height = 0,
    colorType = 0;
  let palette = null,
    trns = null;
  const idatChunks = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + len);
    pos += 12 + len;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'PLTE') palette = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idatChunks.push(data);
    else if (type === 'IEND') break;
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
    }
  }
  return { width, height, rgba };
}

const { width, height, rgba } = decodePng(fs.readFileSync(INPUT_PATH));
console.log(`Dimensiones de entrada: ${width}x${height}`);

// Detecta las líneas divisorias roja (izquierda) y verde (derecha) del sheet 320x265
function isDividerPixel(x, y) {
  const i = (y * width + x) * 4;
  const r = rgba[i],
    g = rgba[i + 1],
    b = rgba[i + 2];
  const isRed =
    (y <= 1 || y >= height - 2 || x <= 1 || (x >= 131 && x <= 133)) &&
    r > 150 &&
    g < 110 &&
    b < 110;
  const isGreen =
    (y <= 1 || y >= height - 2 || (x >= 134 && x <= 135) || x >= width - 2) &&
    g > 120 &&
    r < 110 &&
    b < 110;
  return isRed || isGreen;
}

function isNearWhite(r, g, b, tol) {
  const minC = Math.min(r, g, b);
  const maxC = Math.max(r, g, b);
  return 255 - r + (255 - g) + (255 - b) <= tol && minC >= 200 && maxC - minC <= 45;
}

// Flood-fill desde los bordes internos de cada recuadro para limpiar el fondo blanco
// sin tocar los ojos claros ni detalles internos del sprite.
const isBg = new Uint8Array(width * height);
const queue = [];

function trySeed(x, y) {
  if (x < 0 || x >= width || y < 0 || y >= height) return;
  const i = y * width + x;
  if (isBg[i] || isDividerPixel(x, y)) return;
  const r = rgba[i * 4],
    g = rgba[i * 4 + 1],
    b = rgba[i * 4 + 2];
  if (isNearWhite(r, g, b, 90)) {
    isBg[i] = 1;
    queue.push(i);
  }
}

for (let y = 1; y < height - 1; y++) {
  trySeed(1, y);
  trySeed(131, y);
  trySeed(136, y);
  trySeed(width - 2, y);
}
for (let x = 1; x < width - 1; x++) {
  trySeed(x, 1);
  trySeed(x, height - 2);
}

let qHead = 0;
while (qHead < queue.length) {
  const cur = queue[qHead++];
  const cx = cur % width;
  const cy = (cur / width) | 0;
  const neighbors = [
    cx > 0 ? cur - 1 : -1,
    cx + 1 < width ? cur + 1 : -1,
    cy > 0 ? cur - width : -1,
    cy + 1 < height ? cur + width : -1,
  ];
  for (const ni of neighbors) {
    if (ni < 0 || isBg[ni]) continue;
    const nx = ni % width;
    const ny = (ni / width) | 0;
    if (isDividerPixel(nx, ny)) continue;
    const r = rgba[ni * 4],
      g = rgba[ni * 4 + 1],
      b = rgba[ni * 4 + 2];
    if (isNearWhite(r, g, b, 105)) {
      isBg[ni] = 1;
      queue.push(ni);
    }
  }
}

// Limpiar también las líneas divisorias roja/verde en el PNG final
let cleared = 0;
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = y * width + x;
    if (isBg[i] || isDividerPixel(x, y)) {
      rgba[i * 4] = 0;
      rgba[i * 4 + 1] = 0;
      rgba[i * 4 + 2] = 0;
      rgba[i * 4 + 3] = 0;
      cleared++;
    }
  }
}
console.log(`Píxeles transparentados: ${cleared} / ${width * height}`);

fs.mkdirSync(path.dirname(OUTPUT_SHEET), { recursive: true });
fs.writeFileSync(OUTPUT_SHEET, encodePngRgba(width, height, rgba));
console.log(`Guardado: ${OUTPUT_SHEET}`);

// Detectar bounding boxes excluyendo etiquetas de texto, retrato superior izquierdo y líneas divisorias
function detectRows(minXBound, maxXBound, minYBound, maxYBound) {
  const visited = new Uint8Array(width * height);
  const boxes = [];
  for (let y = minYBound; y <= maxYBound; y++) {
    for (let x = minXBound; x <= maxXBound; x++) {
      const start = y * width + x;
      if (visited[start] || rgba[start * 4 + 3] === 0) continue;
      let minX = x,
        maxX = x,
        minY = y,
        maxY = y,
        count = 0;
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
            if (nx >= minXBound && nx <= maxXBound && ny >= minYBound && ny <= maxYBound) {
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
      if (w >= 12 && h >= 15 && count >= 50) {
        boxes.push({ x: minX, y: minY, w, h });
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
  for (const r of rows) {
    r.items.sort((a, b) => a.x - b.x);
  }
  return rows;
}

const DIRECTIONS_ORDER = ['down', 'up', 'left', 'right', 'down-left', 'down-right', 'up-left', 'up-right'];

console.log('--- IDLE (8 direcciones x 2 frames) ---');
const idleRows = detectRows(68, 131, 22, 263);
idleRows.forEach((r, idx) => {
  console.log(
    `${DIRECTIONS_ORDER[idx] ?? `row-${idx}`}:`,
    r.items.map((f) => `{ x: ${f.x}, y: ${f.y}, w: ${f.w}, h: ${f.h} }`).join(', ')
  );
});

console.log('--- MOVEMENT/ATTACK (8 direcciones x 3 frames) ---');
const moveRows = detectRows(136, 232, 36, 263);
moveRows.forEach((r, idx) => {
  console.log(
    `${DIRECTIONS_ORDER[idx] ?? `row-${idx}`}:`,
    r.items.map((f) => `{ x: ${f.x}, y: ${f.y}, w: ${f.w}, h: ${f.h} }`).join(', ')
  );
});
