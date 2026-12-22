import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/pokemon.json');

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

function findEvolutionStage(node, targetSpeciesId, depth = 1) {
  if (!node) return null;
  const currentId = extractIdFromUrl(node.species?.url ?? '');
  if (currentId === targetSpeciesId) {
    return Math.min(depth, 3);
  }
  for (const child of node.evolves_to ?? []) {
    const found = findEvolutionStage(child, targetSpeciesId, depth + 1);
    if (found !== null) return found;
  }
  return null;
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

async function fetchSinglePokemon(id) {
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

  const evolutionStage = chainData?.chain
    ? (findEvolutionStage(chainData.chain, id) ?? 1)
    : 1;

  const generation = GENERATION_MAP[speciesData.generation?.name] ?? 1;
  const color = COLOR_MAP[speciesData.color?.name] ?? capitalizeFallback(speciesData.color?.name ?? 'Gris');

  const sprite =
    pokemonData.sprites?.front_default ??
    pokemonData.sprites?.other?.['official-artwork']?.front_default ??
    '';

  return {
    id,
    name: getSpanishName(speciesData),
    type1,
    type2,
    evolutionStage,
    generation,
    weightKg: Math.round(pokemonData.weight) / 10,
    heightM: Math.round(pokemonData.height) / 10,
    color,
    sprite,
    isLegendary: Boolean(speciesData.is_legendary),
    isMythical: Boolean(speciesData.is_mythical),
  };
}

async function main() {
  console.log(`Descargando ${TOTAL_SPECIES} especies base desde PokéAPI (concurrencia: ${CONCURRENCY})...`);
  const startedAt = Date.now();
  const results = new Array(TOTAL_SPECIES);
  let nextId = 1;
  let completed = 0;

  async function worker() {
    while (true) {
      const currentId = nextId++;
      if (currentId > TOTAL_SPECIES) return;

      const pokemon = await fetchSinglePokemon(currentId);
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
