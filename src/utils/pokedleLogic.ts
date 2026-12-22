import type { CellComparison, GuessEntry, Pokemon } from '../types/pokemon';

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

/** Compara atributos exactos de texto (como el color). */
export function compareExact(guessValue: string, secretValue: string): CellComparison {
  return {
    status: guessValue === secretValue ? 'exact' : 'miss',
    direction: 'none',
  };
}

/** Evalúa un intento completo contra el Pokémon secreto. */
export function evaluateGuess(guess: Pokemon, secret: Pokemon): GuessEntry {
  return {
    pokemon: guess,
    comparison: {
      type1: compareType(guess.type1, secret.type1, secret.type2),
      type2: compareType(guess.type2, secret.type2, secret.type1),
      evolutionStage: compareNumeric(guess.evolutionStage, secret.evolutionStage),
      generation: compareNumeric(guess.generation, secret.generation),
      weightKg: compareNumeric(guess.weightKg, secret.weightKg),
      heightM: compareNumeric(guess.heightM, secret.heightM),
      color: compareExact(guess.color, secret.color),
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
