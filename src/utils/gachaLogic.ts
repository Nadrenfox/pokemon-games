import type { Pokemon } from '../types/pokemon';
import { getPokemonBst, getPokemonCategories } from './pokedleLogic';

export type GachaRarity =
  | 'comun'
  | 'raro'
  | 'super-raro'
  | 'legendario'
  | 'ultraente'
  | 'mitico';

export type PokeballKind = 'poke' | 'great' | 'ultra' | 'master' | 'beast' | 'luxury';

export interface RarityMeta {
  key: GachaRarity;
  label: string;
  rateLabel: string;
}

export const GACHA_PULL_COST = 5;

/** Pesos devueltos al obtener un Pokémon repetido según su rareza. */
export function getDuplicateRefund(rarity: GachaRarity): number {
  switch (rarity) {
    case 'raro':
      return 4;
    case 'super-raro':
      return 10;
    case 'legendario':
    case 'ultraente':
      return 50;
    case 'mitico':
      return 300;
    case 'comun':
    default:
      return 1;
  }
}
export const SHINY_CHANCE = 1 / 1000;

// IDs de Eevee y sus evoluciones, contados junto a los iniciales en Súper raro
const EEVEE_FAMILY_IDS = new Set([133, 134, 135, 136, 196, 197, 470, 471, 700]);

export const RARITY_META: Record<GachaRarity, RarityMeta> = {
  comun: { key: 'comun', label: 'Común', rateLabel: '72.99%' },
  raro: { key: 'raro', label: 'Raro', rateLabel: '25%' },
  'super-raro': { key: 'super-raro', label: 'Súper raro', rateLabel: '1%' },
  legendario: { key: 'legendario', label: 'Legendario', rateLabel: '0.5%' },
  ultraente: { key: 'ultraente', label: 'Ultraente', rateLabel: '0.5%' },
  mitico: { key: 'mitico', label: 'Mítico', rateLabel: '0.01%' },
};

const POKEBALL_BY_RARITY: Record<GachaRarity, PokeballKind> = {
  comun: 'poke',
  raro: 'great',
  'super-raro': 'ultra',
  legendario: 'master',
  ultraente: 'beast',
  mitico: 'luxury',
};

/** Devuelve la Poké Ball correspondiente a la rareza indicada. */
export function getPokeballForRarity(rarity: GachaRarity): PokeballKind {
  return POKEBALL_BY_RARITY[rarity];
}

export interface GachaPools {
  mitico: Pokemon[];
  ultraente: Pokemon[];
  legendario: Pokemon[];
  'super-raro': Pokemon[];
  raro: Pokemon[];
  comun: Pokemon[];
}

/** Clasifica un Pokémon en un único pool siguiendo la prioridad estricta del Gacha. */
export function getPokemonRarity(pokemon: Pokemon): GachaRarity {
  const categories = getPokemonCategories(pokemon);
  if (categories.includes('Mítico')) return 'mitico';
  // Ultraente va antes que Legendario para que siempre salgan en Beast Ball
  if (categories.includes('Ultraente')) return 'ultraente';
  if (categories.includes('Legendario')) return 'legendario';
  if (
    pokemon.gachaOnly ||
    pokemon.isForm ||
    categories.includes('Mega') ||
    categories.includes('Regional') ||
    categories.includes('Gigantamax') ||
    categories.includes('Paradoja') ||
    categories.includes('Pseudo-legendario') ||
    categories.includes('Inicial') ||
    EEVEE_FAMILY_IDS.has(pokemon.id)
  ) {
    return 'super-raro';
  }
  if (getPokemonBst(pokemon) > 500) return 'raro';
  return 'comun';
}

/** Construye los 6 pools de rareza disjuntos a partir de la Pokédex. */
export function buildGachaPools(pokemonList: Pokemon[]): GachaPools {
  const pools: GachaPools = {
    mitico: [],
    ultraente: [],
    legendario: [],
    'super-raro': [],
    raro: [],
    comun: [],
  };

  for (const pokemon of pokemonList) {
    const rarity = getPokemonRarity(pokemon);
    pools[rarity].push(pokemon);
  }

  return pools;
}

/** Devuelve la URL del sprite (normal o shiny) de un Pokémon. */
export function getPokemonSpriteUrl(pokemon: Pokemon, shiny: boolean): string {
  if (shiny) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${pokemon.id}.png`;
  }
  return (
    pokemon.sprite ||
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`
  );
}

/** Respaldo si el sprite shiny o de forma especial falla al cargar. */
export function getPokemonSpriteFallbackUrl(pokemon: Pokemon, shiny: boolean, currentSrc: string): string | null {
  const artworkShiny = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${pokemon.id}.png`;
  const artworkNormal = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemon.id}.png`;

  if (shiny) {
    if (currentSrc !== artworkShiny && !currentSrc.includes('official-artwork')) {
      return artworkShiny;
    }
    if (pokemon.sprite && currentSrc !== pokemon.sprite) {
      return pokemon.sprite;
    }
    return null;
  }

  if (currentSrc !== artworkNormal) {
    return artworkNormal;
  }
  return null;
}

/** Sortea una rareza según las probabilidades exactas (100% total). */
export function rollRarity(): GachaRarity {
  const roll = Math.random();
  if (roll < 0.0001) return 'mitico';
  if (roll < 0.0051) return 'legendario';
  if (roll < 0.0101) return 'ultraente';
  if (roll < 0.0201) return 'super-raro';
  if (roll < 0.2701) return 'raro';
  return 'comun';
}

/** Realiza una única tirada sobre los pools ya construidos, con fallback seguro a común. */
export function rollSingleGacha(
  pools: GachaPools,
  fallbackList: Pokemon[]
): { pokemon: Pokemon; rarity: GachaRarity; shiny: boolean } {
  const rolledRarity = rollRarity();
  const candidatePool = pools[rolledRarity];

  let pool: Pokemon[];
  let actualRarity: GachaRarity;

  if (candidatePool.length > 0) {
    pool = candidatePool;
    actualRarity = rolledRarity;
  } else if (pools.comun.length > 0) {
    pool = pools.comun;
    actualRarity = 'comun';
  } else {
    pool = fallbackList;
    actualRarity = 'comun';
  }

  const index = Math.floor(Math.random() * pool.length);
  const pokemon = pool[index];
  const shiny = Math.random() < SHINY_CHANCE;

  return { pokemon, rarity: actualRarity, shiny };
}

export type SparkTierCost = 100 | 300 | 400 | 500;

export interface SparkTierMeta {
  cost: SparkTierCost;
  title: string;
  description: string;
  allowedRarities: GachaRarity[];
}

export const SPARK_MAX_TIER_COST = 500;

export const SPARK_TIERS: SparkTierMeta[] = [
  {
    cost: 100,
    title: 'Común / Raro',
    description: 'Elige cualquier Pokémon Común o Raro.',
    allowedRarities: ['comun', 'raro'],
  },
  {
    cost: 300,
    title: 'Hasta Súper raro',
    description: 'Elige cualquier Pokémon Común, Raro o Súper raro.',
    allowedRarities: ['comun', 'raro', 'super-raro'],
  },
  {
    cost: 400,
    title: 'Legendario / Ultraente',
    description: 'Elige cualquier Pokémon Legendario o Ultraente.',
    allowedRarities: ['legendario', 'ultraente'],
  },
  {
    cost: 500,
    title: 'Mítico',
    description: 'Elige cualquier Pokémon Mítico.',
    allowedRarities: ['mitico'],
  },
];

/** Devuelve la configuración del tier de Spark correspondiente al costo indicado. */
export function getSparkTierMeta(cost: SparkTierCost): SparkTierMeta | undefined {
  return SPARK_TIERS.find((tier) => tier.cost === cost);
}
