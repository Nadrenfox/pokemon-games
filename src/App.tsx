import { useState } from 'react';
import pokemonData from './data/pokemon.json';
import type { Pokemon } from './types/pokemon';
import { PokedleGame } from './components/PokedleGame';
import { EeveeForestGame } from './components/EeveeForestGame';
import { MemeButton } from './components/MemeButton';

type GameId = 'pokedle' | 'eevee-forest';

interface GameDefinition {
  id: GameId;
  title: string;
  subtitle: string;
  available: boolean;
}

const GAMES: GameDefinition[] = [
  {
    id: 'pokedle',
    title: 'Adivina el Pokémon',
    subtitle: 'Pokédle clásico 1v1 (Gen 1-9)',
    available: true,
  },
];

const POKEMON_LIST = pokemonData as Pokemon[];

export function App() {
  const [activeGame, setActiveGame] = useState<GameId>('pokedle');

  return (
    <div className={`app-shell ${activeGame === 'eevee-forest' ? 'app-shell--forest' : ''}`}>
      <header className="hub-header">
        <div className="hub-brand">
          <span className="pokeball-dot" aria-hidden="true" />
          <div>
            <h1>Pokémon Games</h1>
            <p className="hub-subtitle">Minijuegos en español · {POKEMON_LIST.length} especies</p>
          </div>
        </div>

        <nav className="hub-nav" aria-label="Selector de juegos">
          {GAMES.map((game) => (
            <button
              key={game.id}
              type="button"
              className={`hub-tab ${activeGame === game.id ? 'is-active' : ''}`}
              onClick={() => setActiveGame(game.id)}
            >
              <span className="hub-tab-title">{game.title}</span>
              <span className="hub-tab-sub">{game.subtitle}</span>
            </button>
          ))}
          <div className="hub-tab is-upcoming" aria-disabled="true">
            <span className="hub-tab-title">Próximos modos</span>
            <span className="hub-tab-sub">Categorías y más retos</span>
          </div>
        </nav>
      </header>

      <main className="main-content">
        <div hidden={activeGame !== 'pokedle'}>
          <PokedleGame pokemonList={POKEMON_LIST} isActive={activeGame === 'pokedle'} />
        </div>
        {activeGame === 'eevee-forest' && (
          <EeveeForestGame onBack={() => setActiveGame('pokedle')} />
        )}
      </main>

      {activeGame === 'pokedle' && (
        <button
          type="button"
          className="eevee-float-btn"
          onClick={() => setActiveGame('eevee-forest')}
          aria-label="Abrir minijuego de Eevee en el bosque"
          title="Ir al claro de Eevee"
        >
          <img src="/eevee-icon.png" alt="Eevee" className="eevee-float-sprite" />
          <span className="eevee-float-label">Bosque</span>
        </button>
      )}

      {activeGame === 'pokedle' && <MemeButton />}
    </div>
  );
}

export default App;
