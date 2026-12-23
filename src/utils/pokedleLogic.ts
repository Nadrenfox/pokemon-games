import categoriesData from '../data/categories.json';
import type { CellComparison, GuessEntry, Pokemon } from '../types/pokemon';

// Mapa de ID de Pokémon a sus categorías especiales definidas en categories.json
const CATEGORY_NAMES_BY_ID = new Map<number, string[]>();
for (const category of categoriesData.categories ?? []) {
  for (const id of category.pokemonIds ?? []) {
    const existing = CATEGORY_NAMES_BY_ID.get(id);
    if (existing) {
      existing.push(category.name);
    } else {
      CATEGORY_NAMES_BY_ID.set(id, [category.name]);
    }
  }
}

/** Obtiene el BST del Pokémon con valor por defecto si aún no se regeneró pokemon.json. */
export function getPokemonBst(pokemon: Pokemon): number {
  return pokemon.bst ?? 0;
}

/** Obtiene el método evolutivo del Pokémon con respaldo si aún no se regeneró pokemon.json. */
export function getPokemonEvolutionMethod(pokemon: Pokemon): string {
  return pokemon.evolutionMethod ?? '—';
}

/**
 * Deriva las categorías del Pokémon usando el arreglo guardado en pokemon.json
 * o calculándolo en tiempo de ejecución desde categories.json y sus banderas.
 */
export function getPokemonCategories(pokemon: Pokemon): string[] {
  if (pokemon.categories && pokemon.categories.length > 0) {
    return pokemon.categories;
  }

  const derived = [...(CATEGORY_NAMES_BY_ID.get(pokemon.id) ?? [])];
  if (pokemon.isLegendary) derived.push('Legendario');
  if (pokemon.isMythical) derived.push('Mítico');
  if (pokemon.isBaby) derived.push('Bebé');

  const unique = [...new Set(derived)];
  return unique.length > 0 ? unique : ['Normal'];
}

/** Normaliza texto eliminando tildes y pasando a minúsculas para búsquedas flexibles. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Compara un tipo del intento frente al tipo correspondiente del secreto y al otro tipo.
 * En monotipos, "Ninguno" coincide en verde con "Ninguno", pero nunca da coincidencia parcial (amarillo).
 */
export function compareType(
  guessType: string,
  secretSameSlot: string,
  secretOtherSlot: string
): CellComparison {
  if (guessType === secretSameSlot) {
    return { status: 'exact', direction: 'none' };
  }

  if (guessType !== 'Ninguno' && guessType === secretOtherSlot) {
    return { status: 'partial', direction: 'none' };
  }

  return { status: 'miss', direction: 'none' };
}

/** Compara valores numéricos e indica si el Pokémon secreto es mayor (up) o menor (down). */
export function compareNumeric(guessValue: number, secretValue: number): CellComparison {
  if (guessValue === secretValue) {
    return { status: 'exact', direction: 'none' };
  }

  return {
    status: 'miss',
    direction: secretValue > guessValue ? 'up' : 'down',
  };
}

/** Compara atributos exactos de texto (como el color o el método evolutivo). */
export function compareExact(guessValue: string, secretValue: string): CellComparison {
  return {
    status: guessValue === secretValue ? 'exact' : 'miss',
    direction: 'none',
  };
}

/** Compara conjuntos de categorías: exacto si coinciden todas, parcial si comparten al menos una especial. */
export function compareCategories(
  guessCategories: string[],
  secretCategories: string[]
): CellComparison {
  const guessSet = new Set(guessCategories);
  const secretSet = new Set(secretCategories);

  if (guessSet.size === secretSet.size && [...guessSet].every((cat) => secretSet.has(cat))) {
    return { status: 'exact', direction: 'none' };
  }

  const hasSharedSpecial = [...guessSet].some(
    (cat) => cat !== 'Normal' && secretSet.has(cat)
  );
  if (hasSharedSpecial) {
    return { status: 'partial', direction: 'none' };
  }

  return { status: 'miss', direction: 'none' };
}

/** Evalúa un intento completo contra el Pokémon secreto. */
export function evaluateGuess(guess: Pokemon, secret: Pokemon): GuessEntry {
  const hasEvolutionMethod = Boolean(guess.evolutionMethod && secret.evolutionMethod);
  const hasBst = guess.bst !== undefined && secret.bst !== undefined;

  return {
    pokemon: guess,
    comparison: {
      type1: compareType(guess.type1, secret.type1, secret.type2),
      type2: compareType(guess.type2, secret.type2, secret.type1),
      evolutionStage: compareNumeric(guess.evolutionStage, secret.evolutionStage),
      evolutionMethod: hasEvolutionMethod
        ? compareExact(getPokemonEvolutionMethod(guess), getPokemonEvolutionMethod(secret))
        : { status: 'miss', direction: 'none' },
      generation: compareNumeric(guess.generation, secret.generation),
      weightKg: compareNumeric(guess.weightKg, secret.weightKg),
      heightM: compareNumeric(guess.heightM, secret.heightM),
      color: compareExact(guess.color, secret.color),
      bst: hasBst
        ? compareNumeric(getPokemonBst(guess), getPokemonBst(secret))
        : { status: 'miss', direction: 'none' },
      category: compareCategories(getPokemonCategories(guess), getPokemonCategories(secret)),
    },
    isWin: guess.id === secret.id,
  };
}

/** Filtra Pokémon por nombre o número de Pokédex Nacional. */
export function filterPokemonList(
  list: Pokemon[],
  query: string,
  excludedIds?: Set<number>
): Pokemon[] {
  const cleanQuery = normalizeText(query).replace(/^#/, '');
  if (!cleanQuery) return [];

  const isNumericQuery = /^\d+$/.test(cleanQuery);
  const matches: Pokemon[] = [];

  for (const pokemon of list) {
    if (excludedIds?.has(pokemon.id)) continue;

    const normalizedName = normalizeText(pokemon.name);
    const idStr = String(pokemon.id);
    const paddedId = idStr.padStart(4, '0');

    if (isNumericQuery) {
      if (idStr.startsWith(cleanQuery) || paddedId.includes(cleanQuery)) {
        matches.push(pokemon);
      }
    } else if (normalizedName.includes(cleanQuery)) {
      matches.push(pokemon);
    }
  }

  // Priorizar coincidencias que empiezan por el término buscado
  matches.sort((a, b) => {
    const aStarts = normalizeText(a.name).startsWith(cleanQuery) || String(a.id) === cleanQuery;
    const bStarts = normalizeText(b.name).startsWith(cleanQuery) || String(b.id) === cleanQuery;
    if (aStarts !== bStarts) return aStarts ? -1 : 1;
    return a.id - b.id;
  });

  return matches.slice(0, 12);
}

/** Formatea el ID de Pokédex con ceros a la izquierda (mínimo 3 dígitos). */
export function formatPokedexId(id: number): string {
  return `#${String(id).padStart(3, '0')}`;
}
