import type { CellComparison, GuessEntry } from '../types/pokemon';
import {
  formatPokedexId,
  getPokemonBst,
  getPokemonCategories,
  getPokemonEvolutionMethod,
} from '../utils/pokedleLogic';

interface GuessRowProps {
  entry: GuessEntry;
}

function getStatusClass(cell: CellComparison): string {
  if (cell.status === 'exact') return 'cell-exact';
  if (cell.status === 'partial') return 'cell-partial';
  return 'cell-miss';
}

function ArrowWatermark({ direction }: { direction: CellComparison['direction'] }) {
  if (direction === 'none') return null;
  return (
    <span className="cell-arrow-bg" aria-hidden="true">
      {direction === 'up' ? '↑' : '↓'}
    </span>
  );
}

function ArrowInline({ direction }: { direction: CellComparison['direction'] }) {
  if (direction === 'none') return null;
  return (
    <span className="cell-arrow-inline" aria-label={direction === 'up' ? 'Mayor' : 'Menor'}>
      {direction === 'up' ? '↑' : '↓'}
    </span>
  );
}

export function GuessRow({ entry }: GuessRowProps) {
  const { pokemon, comparison } = entry;

  return (
    <div className="guess-row" role="row">
      {/* Columna 1: Pokémon (sprite sobre fondo blanco) */}
      <div className="guess-cell cell-sprite" role="cell" title={`${pokemon.name} (${formatPokedexId(pokemon.id)})`}>
        {pokemon.sprite ? (
          <img src={pokemon.sprite} alt={pokemon.name} className="guess-sprite-img" />
        ) : (
          <span className="guess-sprite-fallback">?</span>
        )}
        <span className="guess-sprite-name">{pokemon.name}</span>
      </div>

      {/* Columna 2: Tipo 1 */}
      <div className={`guess-cell ${getStatusClass(comparison.type1)}`} role="cell">
        <span className="cell-value">{pokemon.type1}</span>
      </div>

      {/* Columna 3: Tipo 2 */}
      <div className={`guess-cell ${getStatusClass(comparison.type2)}`} role="cell">
        <span className="cell-value">{pokemon.type2}</span>
      </div>

      {/* Columna 4: Etapa evolutiva */}
      <div className={`guess-cell ${getStatusClass(comparison.evolutionStage)}`} role="cell">
        <ArrowWatermark direction={comparison.evolutionStage.direction} />
        <span className="cell-value">
          {pokemon.evolutionStage}
          <ArrowInline direction={comparison.evolutionStage.direction} />
        </span>
      </div>

      {/* Columna 5: Método evolutivo */}
      <div className={`guess-cell ${getStatusClass(comparison.evolutionMethod)}`} role="cell">
        <span className="cell-value">{getPokemonEvolutionMethod(pokemon)}</span>
      </div>

      {/* Columna 6: Generación */}
      <div className={`guess-cell ${getStatusClass(comparison.generation)}`} role="cell">
        <ArrowWatermark direction={comparison.generation.direction} />
        <span className="cell-value">
          Gen {pokemon.generation}
          <ArrowInline direction={comparison.generation.direction} />
        </span>
      </div>

      {/* Columna 7: Peso */}
      <div className={`guess-cell ${getStatusClass(comparison.weightKg)}`} role="cell">
        <ArrowWatermark direction={comparison.weightKg.direction} />
        <span className="cell-value">{pokemon.weightKg.toFixed(1)} kg</span>
      </div>

      {/* Columna 8: Altura */}
      <div className={`guess-cell ${getStatusClass(comparison.heightM)}`} role="cell">
        <ArrowWatermark direction={comparison.heightM.direction} />
        <span className="cell-value">{pokemon.heightM.toFixed(1)} m</span>
      </div>

      {/* Columna 9: Color */}
      <div className={`guess-cell ${getStatusClass(comparison.color)}`} role="cell">
        <span className="cell-value">{pokemon.color}</span>
      </div>

      {/* Columna 10: BST */}
      <div className={`guess-cell ${getStatusClass(comparison.bst)}`} role="cell">
        <ArrowWatermark direction={comparison.bst.direction} />
        <span className="cell-value">
          {getPokemonBst(pokemon)}
          <ArrowInline direction={comparison.bst.direction} />
        </span>
      </div>

      {/* Columna 11: Categoría */}
      <div className={`guess-cell ${getStatusClass(comparison.category)}`} role="cell">
        <span className="cell-value">{getPokemonCategories(pokemon).join(' / ')}</span>
      </div>
    </div>
  );
}
