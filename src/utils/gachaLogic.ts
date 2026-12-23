import type { Pokemon } from '../types/pokemon';
import { getPokemonCategories } from './pokedleLogic';

export type GachaRarity = 'comun' | 'inicial' | 'legendario' | 'mitico';

export interface RarityMeta {
  key: GachaRarity;
  label: string;
  rateLabel: string;
}

export const GACHA_PULL_COST = 5;
export const SHINY_CHANCE = 1 / 1000;

export const RARITY_META: Record<GachaRarity, RarityMeta> = {
  comun: { key: 'comun', label: 'Común', rateLabel: '98.49%' },
  inicial: { key: 'inicial', label: 'Inicial', rateLabel: '1%' },
  legendario: { key: 'legendario', label: 'Legendario', rateLabel: '0.5%' },
  mitico: { key: 'mitico', label: 'Mítico', rateLabel: '0.01%' },
};

export interface GachaPools {
  mitico: Pokemon[];
  legendario: Pokemon[];
  inicial: Pokemon[];
  comun: Pokemon[];
}

/** Clasifica un Pokémon en un único pool siguiendo la prioridad estricta del Gacha. */
export function getPokemonRarity(pokemon: Pokemon): GachaRarity {
  const categories = getPokemonCategories(pokemon);
  if (categories.includes('Mítico')) return 'mitico';
  if (categories.includes('Legendario')) return 'legendario';
  if (categories.includes('Inicial')) return 'inicial';
  return 'comun';
}

/** Construye los 4 pools de rareza disjuntos a partir de la Pokédex. */
export function buildGachaPools(pokemonList: Pokemon[]): GachaPools {
  const pools: GachaPools = {
    mitico: [],
    legendario: [],
    inicial: [],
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
  return pokemon.sprite;
}

/** Sortea una rareza según las probabilidades exactas (100% total). */
export function rollRarity(): GachaRarity {
  const roll = Math.random();
  if (roll < 0.0001) return 'mitico';
  if (roll < 0.0051) return 'legendario';
  if (roll < 0.0151) return 'inicial';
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
