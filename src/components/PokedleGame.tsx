import { useMemo, useRef, useState } from 'react';
import type { GuessEntry, Pokemon } from '../types/pokemon';
import {
  evaluateGuess,
  formatPokedexId,
  getPokemonBst,
  getPokemonCategories,
  getPokemonEvolutionMethod,
} from '../utils/pokedleLogic';
import { lanzarConfeti, reproducirFanfarria } from '../utils/celebration';
import { GuessRow } from './GuessRow';
import { PokemonAutocomplete } from './PokemonAutocomplete';
import { LoopMusicControl } from './ForestMusicControl';
import { PokeCoinIcon } from './PokeCoinIcon';

interface PokedleGameProps {
  pokemonList: Pokemon[];
  isActive?: boolean;
  onEarnPesos?: (amount: number) => void;
}

type GamePhase = 'setup' | 'playing' | 'won' | 'revealed';

const COLUMNS = [
  'Pokémon',
  'Tipo 1',
  'Tipo 2',
  'Etapa evolutiva',
  'Método evolutivo',
  'Generación',
  'Peso',
  'Altura',
  'Color',
  'BST',
  'Categoría',
];

type GenerationFilter = 'all' | '1-5' | '1-7' | number;

const GENERATION_OPTIONS: { value: string; label: string; shortLabel: string }[] = [
  { value: 'all', label: 'Todas (Gen 1 - 9)', shortLabel: 'Todas las generaciones' },
  { value: '1-5', label: 'Gen 1 - 5', shortLabel: 'Generaciones 1 a 5' },
  { value: '1-7', label: 'Gen 1 - 7', shortLabel: 'Generaciones 1 a 7' },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((gen) => ({
    value: String(gen),
    label: `Generación ${gen}`,
    shortLabel: `Generación ${gen}`,
  })),
];

function matchesGenerationFilter(generation: number, filter: GenerationFilter): boolean {
  if (filter === 'all') return true;
  if (filter === '1-5') return generation >= 1 && generation <= 5;
  if (filter === '1-7') return generation >= 1 && generation <= 7;
  return generation === filter;
}

export function PokedleGame({ pokemonList, isActive = true, onEarnPesos }: PokedleGameProps) {
  const [phase, setPhase] = useState<GamePhase>('setup');
  const [selectedSecret, setSelectedSecret] = useState<Pokemon | null>(null);
  const [isRandomPick, setIsRandomPick] = useState(false);
  const [generationFilter, setGenerationFilter] = useState<GenerationFilter>('all');
  const [guesses, setGuesses] = useState<GuessEntry[]>([]);
  const rewardGrantedRef = useRef(false);

  const guessedIds = useMemo(
    () => new Set(guesses.map((entry) => entry.pokemon.id)),
    [guesses]
  );

  const filteredPool = useMemo(() => {
    return pokemonList.filter((p) => matchesGenerationFilter(p.generation, generationFilter));
  }, [pokemonList, generationFilter]);

  const generationFilterLabel = useMemo(() => {
    return (
      GENERATION_OPTIONS.find((opt) => opt.value === String(generationFilter))?.shortLabel ??
      'Todas las generaciones'
    );
  }, [generationFilter]);

  function handleSelectSecretManual(pokemon: Pokemon) {
    setSelectedSecret(pokemon);
    setIsRandomPick(false);
  }

  function handlePickRandom() {
    if (filteredPool.length === 0) return;
    const randomIndex = Math.floor(Math.random() * filteredPool.length);
    setSelectedSecret(filteredPool[randomIndex]);
    setIsRandomPick(true);
  }

  function handleStartGame() {
    if (!selectedSecret) return;
    rewardGrantedRef.current = false;
    setGuesses([]);
    setPhase('playing');
  }

  function handleGuess(pokemon: Pokemon) {
    if (phase !== 'playing' || !selectedSecret) return;
    if (guessedIds.has(pokemon.id)) return;

    const entry = evaluateGuess(pokemon, selectedSecret);
    // Insertar el último intento arriba para visibilidad inmediata
    setGuesses((prev) => [entry, ...prev]);

    if (entry.isWin) {
      setPhase('won');
      if (isRandomPick && !rewardGrantedRef.current) {
        rewardGrantedRef.current = true;
        onEarnPesos?.(30);
      }
      // Celebración: confeti + fanfarria
      lanzarConfeti();
      reproducirFanfarria();
    }
  }

  function handleRevealSecret() {
    if (phase !== 'playing') return;
    setPhase('revealed');
  }

  function handleNewGame() {
    rewardGrantedRef.current = false;
    setPhase('setup');
    setSelectedSecret(null);
    setIsRandomPick(false);
    setGuesses([]);
  }

  return (
    <section className="pokedle-container">
      {phase === 'setup' ? (
        <div className="setup-card retro-panel">
          <div className="setup-header">
            <h2>Configurar partida 1v1</h2>
            <p>
              Elige el Pokémon secreto manualmente o genera uno aleatorio. Al pulsar{' '}
              <strong>Iniciar partida</strong>, quedará oculto para poder compartir pantalla en
              Discord.
            </p>
          </div>

          <div className="setup-controls">
            <div className="control-group">
              <label className="control-label">Buscar Pokémon secreto (nombre o #Pokédex)</label>
              <PokemonAutocomplete
                pokemonList={pokemonList}
                placeholder="Ej. Pikachu, Charizard o 25..."
                onSelect={handleSelectSecretManual}
              />
            </div>

            <div className="setup-random-row">
              <div className="control-group gen-select-group">
                <label htmlFor="gen-filter" className="control-label">
                  Generación (para aleatorio)
                </label>
                <select
                  id="gen-filter"
                  className="retro-select"
                  value={generationFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'all' || val === '1-5' || val === '1-7') {
                      setGenerationFilter(val);
                    } else {
                      setGenerationFilter(Number(val));
                    }
                  }}
                >
                  {GENERATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <button type="button" className="retro-btn btn-secondary" onClick={handlePickRandom}>
                Aleatorio
              </button>
            </div>
          </div>

          {selectedSecret && (
            <div className="secret-preview">
              {isRandomPick ? (
                <div className="secret-hidden-badge">
                  <span className="mystery-icon">?</span>
                  <div>
                    <strong>Pokémon aleatorio listo</strong>
                    <span>Selección oculta ({generationFilterLabel})</span>
                  </div>
                </div>
              ) : (
                <div className="secret-manual-badge">
                  <img
                    src={selectedSecret.sprite}
                    alt={selectedSecret.name}
                    className="secret-preview-sprite"
                  />
                  <div>
                    <strong>
                      {selectedSecret.name} ({formatPokedexId(selectedSecret.id)})
                    </strong>
                    <span>
                      {selectedSecret.type2 === 'Ninguno'
                        ? selectedSecret.type1
                        : `${selectedSecret.type1} / ${selectedSecret.type2}`}{' '}
                      · Gen {selectedSecret.generation}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="setup-actions">
            <button
              type="button"
              className="retro-btn btn-primary btn-lg"
              disabled={!selectedSecret}
              onClick={handleStartGame}
            >
              Iniciar partida
            </button>
          </div>
        </div>
      ) : (
        <div className="game-stage">
          <div className="game-toolbar retro-panel">
            <div className="toolbar-top">
              <div className="status-pills">
                <span className="stat-pill">
                  Intentos: <strong>{guesses.length}</strong>
                </span>
                {phase === 'playing' && (
                  <span className="stat-pill pill-secret">Secreto: ??? (Oculto)</span>
                )}
              </div>

              <div className="toolbar-buttons">
                {phase === 'playing' && (
                  <LoopMusicControl
                    src="/forest-music.mp3"
                    playing={phase === 'playing' && isActive}
                    ariaLabel="Control de música del Pokédle"
                  />
                )}
                {phase === 'playing' && (
                  <button
                    type="button"
                    className="retro-btn btn-danger"
                    onClick={handleRevealSecret}
                  >
                    Revelar secreto / Rendirse
                  </button>
                )}
                <button type="button" className="retro-btn btn-secondary" onClick={handleNewGame}>
                  Nueva partida
                </button>
              </div>
            </div>

            {phase === 'playing' && (
              <div className="guess-search-box">
                <PokemonAutocomplete
                  pokemonList={pokemonList}
                  excludedIds={guessedIds}
                  placeholder="Adivina un Pokémon por nombre o número..."
                  onSelect={handleGuess}
                />
              </div>
            )}

            {(phase === 'won' || phase === 'revealed') && selectedSecret && (
              <div className={`result-banner ${phase === 'won' ? 'banner-win' : 'banner-reveal'}`}>
                <img
                  src={selectedSecret.sprite}
                  alt={selectedSecret.name}
                  className="result-sprite"
                />
                <div className="result-info">
                  <h3>
                    {phase === 'won'
                      ? `¡Victoria! Adivinaste a ${selectedSecret.name}`
                      : `Partida terminada — El Pokémon secreto era ${selectedSecret.name}`}
                  </h3>
                  <p>
                    {formatPokedexId(selectedSecret.id)} ·{' '}
                    {selectedSecret.type2 === 'Ninguno'
                      ? selectedSecret.type1
                      : `${selectedSecret.type1} / ${selectedSecret.type2}`}{' '}
                    · Etapa {selectedSecret.evolutionStage} (
                    {getPokemonEvolutionMethod(selectedSecret)}) · Gen {selectedSecret.generation} ·{' '}
                    {selectedSecret.weightKg.toFixed(1)} kg · {selectedSecret.heightM.toFixed(1)} m ·{' '}
                    {selectedSecret.color} · BST {getPokemonBst(selectedSecret)} ·{' '}
                    {getPokemonCategories(selectedSecret).join(' / ')}
                  </p>
                  <p className="result-attempts">
                    {phase === 'won'
                      ? `Resuelto en ${guesses.length} ${guesses.length === 1 ? 'intento' : 'intentos'}.`
                      : `Intentos realizados: ${guesses.length}.`}
                  </p>
                  {phase === 'won' && (
                    <p className="result-reward">
                      {isRandomPick ? (
                        <span className="coin-pill">
                          <PokeCoinIcon size={17} />
                          Recompensa: <strong>+30 pesos</strong>
                        </span>
                      ) : (
                        <span className="result-reward-manual">
                          Modo manual: sin recompensa de pesos
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Leyenda rápida de colores */}
          <div className="legend-bar">
            <span className="legend-item">
              <i className="legend-swatch cell-exact" /> Exacto
            </span>
            <span className="legend-item">
              <i className="legend-swatch cell-partial" /> Parcial (tipo o categoría)
            </span>
            <span className="legend-item">
              <i className="legend-swatch cell-miss" /> No coincide
            </span>
            <span className="legend-item">↑ Secreto mayor · ↓ Secreto menor</span>
          </div>

          {/* Tablero estilo Pokédle */}
          <div className="board-scroll">
            <div className="guess-board" role="table" aria-label="Intentos de Adivina el Pokémon">
              <div className="guess-header-row" role="row">
                {COLUMNS.map((col) => (
                  <div key={col} className="guess-header-cell" role="columnheader">
                    {col}
                  </div>
                ))}
              </div>

              {guesses.length === 0 ? (
                <div className="board-empty-hint">
                  Escribe un Pokémon arriba para hacer el primer intento.
                </div>
              ) : (
                <div className="guess-rows-body">
                  {guesses.map((entry) => (
                    <GuessRow key={entry.pokemon.id} entry={entry} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
