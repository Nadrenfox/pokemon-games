import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/pokemon.json');
const CATEGORIES_PATH = path.resolve(__dirname, '../src/data/categories.json');

const BASE_URL = 'https://pokeapi.co/api/v2';
const TOTAL_SPECIES = 1025;
const CONCURRENCY = 18;
const MAX_RETRIES = 4;

// Mapas de traducción de PokéAPI al español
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

const COLOR_MAP = {
  red: 'Rojo',
  blue: 'Azul',
  yellow: 'Amarillo',
  green: 'Verde',
  black: 'Negro',
  white: 'Blanco',
  brown: 'Marrón',
  gray: 'Gris',
  pink: 'Rosa',
  purple: 'Morado',
};

const GENERATION_MAP = {
  'generation-i': 1,
  'generation-ii': 2,
  'generation-iii': 3,
  'generation-iv': 4,
  'generation-v': 5,
  'generation-vi': 6,
  'generation-vii': 7,
  'generation-viii': 8,
  'generation-ix': 9,
};

// Caché de promesas de cadenas evolutivas para evitar descargas repetidas
const evolutionChainCache = new Map();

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

function getEvolutionChain(url) {
  if (!evolutionChainCache.has(url)) {
    evolutionChainCache.set(url, fetchJson(url));
  }
  return evolutionChainCache.get(url);
}

function extractIdFromUrl(url) {
  const match = url.match(/\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
}

function resolveEvolutionMethod(details) {
  if (!details) return 'Especial';

  const triggerName = details.trigger?.name ?? '';
  if (triggerName === 'trade') return 'Intercambio';

  if (triggerName === 'use-item') {
    const itemName = details.item?.name ?? '';
    return itemName.includes('stone') ? 'Piedra' : 'Especial';
  }

  if (details.min_happiness || details.min_affection) {
    return 'Amistad';
  }

  // Verificar si es subida de nivel directa sin condiciones especiales complejas
  const hasSpecialCondition = Boolean(
    details.held_item ||
      details.known_move ||
      details.known_move_type ||
      details.location ||
      details.needs_overworld_rain ||
      details.party_species ||
      details.party_type ||
      details.turn_upside_down ||
      details.min_beauty ||
      (details.relative_physical_stats !== null && details.relative_physical_stats !== undefined)
  );

  if (details.min_level && !hasSpecialCondition) {
    return 'Nivel';
  }

  return 'Especial';
}

function findEvolutionInfo(node, targetSpeciesId, depth = 1) {
  if (!node) return null;
  const currentId = extractIdFromUrl(node.species?.url ?? '');
  if (currentId === targetSpeciesId) {
    return {
      stage: Math.min(depth, 3),
      method: depth === 1 ? 'Base' : resolveEvolutionMethod(node.evolution_details?.[0]),
    };
  }
  for (const child of node.evolves_to ?? []) {
    const found = findEvolutionInfo(child, targetSpeciesId, depth + 1);
    if (found !== null) return found;
  }
  return null;
}

async function loadCategoryMap() {
  const raw = await readFile(CATEGORIES_PATH, 'utf8');
  const parsed = JSON.parse(raw);
  const map = new Map();

  for (const cat of parsed.categories ?? []) {
    for (const pokemonId of cat.pokemonIds ?? []) {
      if (!map.has(pokemonId)) {
        map.set(pokemonId, []);
      }
      map.get(pokemonId).push(cat.name);
    }
  }

  return map;
}

function buildCategories(id, categoryMap, isLegendary, isMythical, isBaby) {
  const result = [...(categoryMap.get(id) ?? [])];
  if (isLegendary) result.push('Legendario');
  if (isMythical) result.push('Mítico');
  if (isBaby) result.push('Bebé');

  const unique = [...new Set(result)];
  return unique.length > 0 ? unique : ['Normal'];
}

function capitalizeFallback(slug) {
  return slug
    .split('-')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

function getSpanishName(speciesData) {
  const esEntry = speciesData.names?.find((entry) => entry.language?.name === 'es');
  if (esEntry?.name) return esEntry.name;
  return capitalizeFallback(speciesData.name ?? '');
}

async function fetchSinglePokemon(id, categoryMap) {
  const speciesData = await fetchJson(`${BASE_URL}/pokemon-species/${id}`);

  // Seleccionar la variedad base (is_default) para evitar formas regionales, megas o Gigamax
  const defaultVariety = speciesData.varieties?.find((v) => v.is_default);
  const pokemonUrl = defaultVariety?.pokemon?.url ?? `${BASE_URL}/pokemon/${id}`;

  const [pokemonData, chainData] = await Promise.all([
    fetchJson(pokemonUrl),
    speciesData.evolution_chain?.url ? getEvolutionChain(speciesData.evolution_chain.url) : Promise.resolve(null),
  ]);

  const sortedTypes = [...(pokemonData.types ?? [])].sort((a, b) => a.slot - b.slot);
  const rawType1 = sortedTypes[0]?.type?.name ?? '';
  const rawType2 = sortedTypes[1]?.type?.name ?? '';

  const type1 = TYPE_MAP[rawType1] ?? capitalizeFallback(rawType1);
  const type2 = rawType2 ? (TYPE_MAP[rawType2] ?? capitalizeFallback(rawType2)) : 'Ninguno';

  const evolutionInfo = chainData?.chain ? findEvolutionInfo(chainData.chain, id) : null;
  const evolutionStage = evolutionInfo?.stage ?? 1;
  const evolutionMethod = evolutionInfo?.method ?? 'Base';

  const bst = (pokemonData.stats ?? []).reduce(
    (sum, stat) => sum + (Number(stat.base_stat) || 0),
    0
  );

  const generation = GENERATION_MAP[speciesData.generation?.name] ?? 1;
  const color = COLOR_MAP[speciesData.color?.name] ?? capitalizeFallback(speciesData.color?.name ?? 'Gris');

  const sprite =
    pokemonData.sprites?.front_default ??
    pokemonData.sprites?.other?.['official-artwork']?.front_default ??
    '';

  const isLegendary = Boolean(speciesData.is_legendary);
  const isMythical = Boolean(speciesData.is_mythical);
  const isBaby = Boolean(speciesData.is_baby);

  return {
    id,
    name: getSpanishName(speciesData),
    type1,
    type2,
    evolutionStage,
    evolutionMethod,
    generation,
    weightKg: Math.round(pokemonData.weight) / 10,
    heightM: Math.round(pokemonData.height) / 10,
    color,
    bst,
    sprite,
    isLegendary,
    isMythical,
    isBaby,
    categories: buildCategories(id, categoryMap, isLegendary, isMythical, isBaby),
  };
}

async function main() {
  console.log(`Descargando ${TOTAL_SPECIES} especies base desde PokéAPI (concurrencia: ${CONCURRENCY})...`);
  const startedAt = Date.now();
  const categoryMap = await loadCategoryMap();
  const results = new Array(TOTAL_SPECIES);
  let nextId = 1;
  let completed = 0;

  async function worker() {
    while (true) {
      const currentId = nextId++;
      if (currentId > TOTAL_SPECIES) return;

      const pokemon = await fetchSinglePokemon(currentId, categoryMap);
      results[currentId - 1] = pokemon;
      completed += 1;

      if (completed % 100 === 0 || completed === TOTAL_SPECIES) {
        console.log(`Progreso: ${completed}/${TOTAL_SPECIES}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(results, null, 2)}\n`, 'utf8');

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(`Listo: ${results.length} Pokémon guardados en ${OUTPUT_PATH} (${elapsedSec}s).`);
}

main().catch((err) => {
  console.error('Error al descargar datos de PokéAPI:', err);
  process.exit(1);
});
