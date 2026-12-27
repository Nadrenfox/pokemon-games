import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_POKEMON_PATH = path.resolve(__dirname, '../src/data/pokemon.json');
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/gachaForms.json');

const BASE_URL = 'https://pokeapi.co/api/v2';
const CONCURRENCY = 16;
const MAX_RETRIES = 4;

// Mapa de traducción de tipos al español (misma convención que fetch-pokemon.mjs)
const TYPE_MAP = {
  normal: 'Normal',
  fire: 'Fuego',
  water: 'Agua',
  grass: 'Planta',
  electric: 'Eléctrico',
  ice: 'Hielo',
  fighting: 'Lucha',
  poison: 'Veneno',
  ground: 'Tierra',
  flying: 'Volador',
  psychic: 'Psíquico',
  bug: 'Bicho',
  rock: 'Roca',
  ghost: 'Fantasma',
  dragon: 'Dragón',
  dark: 'Siniestro',
  steel: 'Acero',
  fairy: 'Hada',
};

const PALDEA_BREED_LABELS = {
  'combat-breed': 'Combate',
  'blaze-breed': 'Ardiente',
  'aqua-breed': 'Acuática',
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, attempt = 1) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      if ((response.status === 429 || response.status >= 500) && attempt <= MAX_RETRIES) {
        await sleep(300 * attempt * attempt);
        return fetchJson(url, attempt + 1);
      }
      throw new Error(`HTTP ${response.status} al consultar ${url}`);
    }
    return await response.json();
  } catch (error) {
    if (attempt <= MAX_RETRIES) {
      await sleep(300 * attempt * attempt);
      return fetchJson(url, attempt + 1);
    }
    throw error;
  }
}

function extractIdFromUrl(url) {
  const match = url.match(/\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
}

function capitalizeWords(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * Determina si un slug de PokéAPI (id >= 10001) corresponde a una Megaevolución,
 * una Forma Regional o una forma Gigamax válida, excluyendo tótems y gorras.
 */
function classifyFormSlug(name) {
  if (!name) return null;
  if (name.includes('-totem') || name.includes('-cap')) {
    return null;
  }

  // Formas Gigamax (ej. charizard-gmax, gengar-gmax, urshifu-single-strike-gmax)
  if (name.endsWith('-gmax')) {
    return {
      kind: 'Gigantamax',
      variant: name.includes('single-strike')
        ? 'Brusco'
        : name.includes('rapid-strike')
          ? 'Fluido'
          : name.includes('low-key')
            ? 'Grave'
            : name.includes('amped')
              ? 'Agudo'
              : '',
      generation: 8,
    };
  }

  // Megaevoluciones (ej. charizard-mega-x, venusaur-mega)
  const megaMatch = name.match(/-mega(?:-(.+))?$/);
  if (megaMatch) {
    return {
      kind: 'Mega',
      variant: megaMatch[1] ?? '',
      generation: 6,
    };
  }

  // Formas regionales estándar (-alola, -galar, -hisui, -paldea)
  const regionalMatch = name.match(/-(alola|galar|hisui|paldea)$/);
  if (regionalMatch) {
    const region = regionalMatch[1];
    const generationByRegion = { alola: 7, galar: 8, hisui: 8, paldea: 9 };
    return {
      kind: 'Regional',
      region,
      variant: '',
      generation: generationByRegion[region] ?? 9,
    };
  }

  // Subvariantes regionales de Paldea (ej. tauros-paldea-combat-breed)
  const paldeaVariantMatch = name.match(/-paldea-(.+)$/);
  if (paldeaVariantMatch) {
    return {
      kind: 'Regional',
      region: 'paldea',
      variant: paldeaVariantMatch[1],
      generation: 9,
    };
  }

  // Darmanitan de Galar usa el slug darmanitan-galar-standard en PokéAPI
  if (name === 'darmanitan-galar-standard') {
    return {
      kind: 'Regional',
      region: 'galar',
      variant: '',
      generation: 8,
    };
  }

  return null;
}

/** Construye el nombre en español de la forma a partir del nombre base. */
function buildFormSpanishName(baseName, formMeta) {
  if (formMeta.kind === 'Gigantamax') {
    if (!formMeta.variant) return `${baseName} Gigamax`;
    return `${baseName} Gigamax (${formMeta.variant})`;
  }

  if (formMeta.kind === 'Mega') {
    if (!formMeta.variant) return `${baseName} Mega`;
    if (formMeta.variant === 'x' || formMeta.variant === 'y') {
      return `${baseName} Mega ${formMeta.variant.toUpperCase()}`;
    }
    return `${baseName} Mega ${capitalizeWords(formMeta.variant)}`;
  }

  const regionNames = {
    alola: 'Alola',
    galar: 'Galar',
    hisui: 'Hisui',
    paldea: 'Paldea',
  };
  const regionLabel = regionNames[formMeta.region] ?? capitalizeWords(formMeta.region);

  if (!formMeta.variant) {
    return `${baseName} de ${regionLabel}`;
  }

  const variantLabel =
    PALDEA_BREED_LABELS[formMeta.variant] ?? capitalizeWords(formMeta.variant);
  return `${baseName} de ${regionLabel} (${variantLabel})`;
}

async function fetchFormEntry(candidate, baseById) {
  const pokemonData = await fetchJson(candidate.url);
  const speciesId = extractIdFromUrl(pokemonData.species?.url ?? '');
  const basePokemon = speciesId ? baseById.get(speciesId) : undefined;
  const baseName = basePokemon?.name ?? capitalizeWords(pokemonData.species?.name ?? candidate.name);

  const sortedTypes = [...(pokemonData.types ?? [])].sort((a, b) => a.slot - b.slot);
  const rawType1 = sortedTypes[0]?.type?.name ?? '';
  const rawType2 = sortedTypes[1]?.type?.name ?? '';

  const type1 = TYPE_MAP[rawType1] ?? capitalizeWords(rawType1);
  const type2 = rawType2 ? (TYPE_MAP[rawType2] ?? capitalizeWords(rawType2)) : 'Ninguno';

  const bst = (pokemonData.stats ?? []).reduce(
    (sum, stat) => sum + (Number(stat.base_stat) || 0),
    0
  );

  const sprite =
    pokemonData.sprites?.front_default ??
    pokemonData.sprites?.other?.['official-artwork']?.front_default ??
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${candidate.id}.png`;

  const inheritedCategories = new Set([candidate.formMeta.kind]);
  if (basePokemon?.isMythical || basePokemon?.categories?.includes('Mítico')) {
    inheritedCategories.add('Mítico');
  }
  if (basePokemon?.categories?.includes('Ultraente')) {
    inheritedCategories.add('Ultraente');
  }
  if (basePokemon?.isLegendary || basePokemon?.categories?.includes('Legendario')) {
    inheritedCategories.add('Legendario');
  }

  return {
    id: candidate.id,
    name: buildFormSpanishName(baseName, candidate.formMeta),
    type1,
    type2,
    evolutionStage: basePokemon?.evolutionStage ?? 1,
    evolutionMethod: 'Forma especial',
    generation: candidate.formMeta.generation ?? basePokemon?.generation ?? 1,
    weightKg: Math.round(pokemonData.weight) / 10,
    heightM: Math.round(pokemonData.height) / 10,
    color: basePokemon?.color ?? 'Gris',
    bst,
    sprite,
    isLegendary: Boolean(basePokemon?.isLegendary),
    isMythical: Boolean(basePokemon?.isMythical),
    isBaby: false,
    categories: [...inheritedCategories],
    gachaOnly: true,
    isForm: true,
  };
}

async function main() {
  console.log('Cargando especies base desde src/data/pokemon.json...');
  const rawBase = await readFile(BASE_POKEMON_PATH, 'utf8');
  const baseList = JSON.parse(rawBase);
  const baseById = new Map(baseList.map((p) => [p.id, p]));

  console.log('Consultando catálogo de PokéAPI (limit=2000)...');
  const listData = await fetchJson(`${BASE_URL}/pokemon?limit=2000`);

  const candidates = [];
  for (const entry of listData.results ?? []) {
    const id = extractIdFromUrl(entry.url ?? '');
    if (!id || id < 10001) continue;
    const formMeta = classifyFormSlug(entry.name);
    if (!formMeta) continue;
    candidates.push({ id, name: entry.name, url: entry.url, formMeta });
  }

  console.log(
    `Formas detectadas (Megas, Regionales y Gigamax): ${candidates.length}. Descargando detalles...`
  );

  const results = new Array(candidates.length);
  let cursor = 0;

  async function worker() {
    while (cursor < candidates.length) {
      const idx = cursor;
      cursor += 1;
      const candidate = candidates[idx];
      results[idx] = await fetchFormEntry(candidate, baseById);
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, Math.max(1, candidates.length)) }, () =>
    worker()
  );
  await Promise.all(workers);

  results.sort((a, b) => a.id - b.id);

  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(results, null, 2)}\n`, 'utf8');

  console.log(`Listo: ${results.length} formas guardadas en src/data/gachaForms.json.`);
}

main().catch((error) => {
  console.error('Error al descargar formas para el Gacha:', error);
  process.exit(1);
});
