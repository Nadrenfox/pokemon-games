import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public/eeveelutions');
const META_PATH = path.resolve(__dirname, '../src/components/eevee/eeveelutionMeta.json');

const BASE_URL = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite';

const EEVEELUTIONS = [
  { key: 'vaporeon', id4: '0134', dexId: 134, name: 'Vaporeon' },
  { key: 'jolteon', id4: '0135', dexId: 135, name: 'Jolteon' },
  { key: 'flareon', id4: '0136', dexId: 136, name: 'Flareon' },
  { key: 'espeon', id4: '0196', dexId: 196, name: 'Espeon' },
  { key: 'umbreon', id4: '0197', dexId: 197, name: 'Umbreon' },
  { key: 'leafeon', id4: '0470', dexId: 470, name: 'Leafeon' },
  { key: 'glaceon', id4: '0471', dexId: 471, name: 'Glaceon' },
  { key: 'sylveon', id4: '0700', dexId: 700, name: 'Sylveon' },
];

/**
 * Parsea AnimData.xml sin dependencias externas y extrae FrameWidth, FrameHeight
 * y cantidad de frames (<Duration>) para las animaciones pedidas.
 */
function parseAnimDataXml(xml) {
  const animMap = new Map();
  const animBlocks = xml.matchAll(/<Anim>([\s\S]*?)<\/Anim>/g);

  for (const match of animBlocks) {
    const block = match[1];
    const nameMatch = block.match(/<Name>([^<]+)<\/Name>/);
    if (!nameMatch) continue;
    const animName = nameMatch[1].trim();

    const copyOfMatch = block.match(/<CopyOf>([^<]+)<\/CopyOf>/);
    if (copyOfMatch) {
      animMap.set(animName, { copyOf: copyOfMatch[1].trim() });
      continue;
    }

    const fwMatch = block.match(/<FrameWidth>(\d+)<\/FrameWidth>/);
    const fhMatch = block.match(/<FrameHeight>(\d+)<\/FrameHeight>/);
    const durationsBlock = block.match(/<Durations>([\s\S]*?)<\/Durations>/);
    const durations = durationsBlock
      ? [...durationsBlock[1].matchAll(/<Duration>(\d+)<\/Duration>/g)].map((m) =>
          Number.parseInt(m[1], 10)
        )
      : [];

    if (fwMatch && fhMatch) {
      animMap.set(animName, {
        frameW: Number.parseInt(fwMatch[1], 10),
        frameH: Number.parseInt(fhMatch[1], 10),
        frames: Math.max(1, durations.length),
      });
    }
  }

  function resolveAnim(name, fallbackName) {
    let cur = animMap.get(name);
    let guard = 0;
    while (cur && 'copyOf' in cur && guard < 5) {
      cur = animMap.get(cur.copyOf);
      guard += 1;
    }
    if (cur && !('copyOf' in cur)) {
      return cur;
    }
    if (fallbackName) {
      return resolveAnim(fallbackName, null);
    }
    return { frameW: 32, frameH: 32, frames: 2 };
  }

  return {
    idle: resolveAnim('Idle', 'Walk'),
    walk: resolveAnim('Walk', 'Idle'),
  };
}

async function fetchBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al descargar ${url}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al descargar ${url}`);
  }
  return res.text();
}

async function main() {
  await mkdir(PUBLIC_DIR, { recursive: true });
  const meta = {};

  for (const evo of EEVEELUTIONS) {
    const base = `${BASE_URL}/${evo.id4}`;
    console.log(`Descargando ${evo.name} (${evo.id4})...`);

    const [xml, idleBuf, walkBuf] = await Promise.all([
      fetchText(`${base}/AnimData.xml`),
      fetchBuffer(`${base}/Idle-Anim.png`),
      fetchBuffer(`${base}/Walk-Anim.png`),
    ]);

    const parsed = parseAnimDataXml(xml);

    await Promise.all([
      writeFile(path.join(PUBLIC_DIR, `${evo.key}-idle.png`), idleBuf),
      writeFile(path.join(PUBLIC_DIR, `${evo.key}-walk.png`), walkBuf),
    ]);

    meta[evo.key] = {
      dexId: evo.dexId,
      name: evo.name,
      idle: parsed.idle,
      walk: parsed.walk,
    };
  }

  await writeFile(META_PATH, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');
  console.log(`Listo: sprites guardados en public/eeveelutions/ y metadatos en ${META_PATH}`);
}

main().catch((err) => {
  console.error('Error descargando sprites de PMDCollab:', err.message ?? err);
  process.exit(1);
});
