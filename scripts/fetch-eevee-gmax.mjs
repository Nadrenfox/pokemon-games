import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/eevee-gmax');
const META_PATH = path.resolve(__dirname, '../src/components/eevee/eeveeGmaxMeta.json');

const RAW_BASE = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master';
const POKEAPI_GMAX_ID = 10205; // eevee-gmax en PokéAPI

async function downloadBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  return res.json();
}

function findGmaxSubgroups(node, prefix = '', results = []) {
  if (!node || typeof node !== 'object') return results;
  if (typeof node.name === 'string' && /giga|gmax|g-max/i.test(node.name)) {
    results.push({ path: prefix, name: node.name, spriteComplete: node.sprite_complete ?? 0 });
  }
  if (node.subgroups && typeof node.subgroups === 'object') {
    for (const [key, child] of Object.entries(node.subgroups)) {
      findGmaxSubgroups(child, prefix ? `${prefix}/${key}` : key, results);
    }
  }
  return results;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const meta = {
    dexId: 133,
    gmaxPokeApiId: POKEAPI_GMAX_ID,
    pmdSubfolder: null,
    portraits: [],
    sprites: [],
    fallbackAssets: [],
  };

  console.log('Consultando tracker.json de PMDCollab para #0133 Eevee...');
  const tracker = await fetchJson(`${RAW_BASE}/tracker.json`);
  const eeveeNode = tracker?.['0133'];

  if (eeveeNode) {
    const matches = findGmaxSubgroups(eeveeNode);
    console.log('Subgrupos Gigantamax encontrados en #0133:', matches);

    if (matches.length > 0) {
      const target = matches[0];
      meta.pmdSubfolder = `0133/${target.path}`;

      // Descargar retratos disponibles (útiles para diálogo/ataque)
      const portraitNames = ['Normal', 'Angry', 'Shout', 'Happy', 'Determined', 'Pain'];
      const portraitDir = path.join(OUT_DIR, 'portrait');
      await mkdir(portraitDir, { recursive: true });

      for (const pName of portraitNames) {
        const url = `${RAW_BASE}/portrait/${meta.pmdSubfolder}/${pName}.png`;
        const buf = await downloadBuffer(url);
        if (buf) {
          await writeFile(path.join(portraitDir, `${pName}.png`), buf);
          meta.portraits.push(`/eevee-gmax/portrait/${pName}.png`);
          console.log(`  Retrato guardado: ${pName}.png`);
        }
      }

      // Intentar descargar hojas animadas si existen en PMDCollab
      const spriteFiles = ['AnimData.xml', 'Idle-Anim.png', 'Walk-Anim.png', 'Attack-Anim.png', 'Special-Anim.png'];
      const spriteDir = path.join(OUT_DIR, 'sprite');
      await mkdir(spriteDir, { recursive: true });

      for (const sFile of spriteFiles) {
        const url = `${RAW_BASE}/sprite/${meta.pmdSubfolder}/${sFile}`;
        const buf = await downloadBuffer(url);
        if (buf) {
          await writeFile(path.join(spriteDir, sFile), buf);
          meta.sprites.push(`/eevee-gmax/sprite/${sFile}`);
          console.log(`  Sprite guardado: ${sFile}`);
        }
      }
    }
  } else {
    console.warn('No se pudo leer #0133 en tracker.json.');
  }

  // Descargar siempre sprites/artworks de PokéAPI para eevee-gmax como respaldo listo
  const fallbacks = [
    {
      file: 'eevee-gmax-sprite.png',
      url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${POKEAPI_GMAX_ID}.png`,
    },
    {
      file: 'eevee-gmax-sprite-shiny.png',
      url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${POKEAPI_GMAX_ID}.png`,
    },
    {
      file: 'eevee-gmax-artwork.png',
      url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${POKEAPI_GMAX_ID}.png`,
    },
  ];

  for (const fb of fallbacks) {
    const buf = await downloadBuffer(fb.url);
    if (buf) {
      await writeFile(path.join(OUT_DIR, fb.file), buf);
      meta.fallbackAssets.push(`/eevee-gmax/${fb.file}`);
      console.log(`  Respaldo guardado: ${fb.file}`);
    }
  }

  await mkdir(path.dirname(META_PATH), { recursive: true });
  await writeFile(META_PATH, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');
  console.log('Listo: metadatos guardados en src/components/eevee/eeveeGmaxMeta.json');
}

main().catch((err) => {
  console.error('Error al preparar sprites de Eevee Gigamax:', err);
  process.exit(1);
});
