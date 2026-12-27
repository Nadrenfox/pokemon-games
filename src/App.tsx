import { useEffect, useState } from 'react';
import gachaFormsData from './data/gachaForms.json';
import pokemonData from './data/pokemon.json';
import type { Pokemon } from './types/pokemon';
import { useAccount } from './hooks/useAccount';
import { AccountModal } from './components/AccountModal';
import { EeveeForestGame } from './components/EeveeForestGame';
import { GachaGame } from './components/GachaGame';
import { InventoryView } from './components/InventoryView';
import { MemeButton } from './components/MemeButton';
import { PokeCoinIcon } from './components/PokeCoinIcon';
import { PokedleGame } from './components/PokedleGame';
import { SnowOverlay } from './components/SnowOverlay';

const SNOW_STORAGE_KEY = 'pokemon-games-snow-enabled';
const THEME_STORAGE_KEY = 'pokemon-games-theme';

type ThemeMode = 'dark' | 'light';
type GameId = 'pokedle' | 'gacha' | 'inventory' | 'eevee-forest';

interface NavTab {
  id: Exclude<GameId, 'eevee-forest'>;
  title: string;
  subtitle: string;
}

const NAV_TABS: NavTab[] = [
  {
    id: 'pokedle',
    title: 'Adivina el Pokémon',
    subtitle: 'Pokédle clásico 1v1',
  },
  {
    id: 'gacha',
    title: 'Gacha',
    subtitle: 'Invoca con pesos',
  },
  {
    id: 'inventory',
    title: 'Inventario',
    subtitle: 'Tu colección',
  },
];

const POKEMON_LIST = pokemonData as Pokemon[];

// Lista exclusiva para Gacha, Spark e Inventario (incluye Megas, regionales y Gigamax heredando rareza especial del Pokémon base)
const GACHA_POKEMON_LIST: Pokemon[] = (() => {
  const baseByName = new Map<string, Pokemon>();
  for (const pokemon of POKEMON_LIST) {
    baseByName.set(pokemon.name, pokemon);
  }

  const seenIds = new Set<number>();
  const combined: Pokemon[] = [];
  for (const pokemon of POKEMON_LIST) {
    if (!seenIds.has(pokemon.id)) {
      seenIds.add(pokemon.id);
      combined.push(pokemon);
    }
  }

  for (const form of gachaFormsData as unknown as Pokemon[]) {
    if (seenIds.has(form.id)) continue;
    seenIds.add(form.id);

    const match = form.name.match(/^(.+?)\s+(?:Mega|Gigamax|de (?:Alola|Galar|Hisui|Paldea))\b/);
    const base = match ? baseByName.get(match[1]) : undefined;
    if (base) {
      const mergedCategories = new Set<string>(form.categories ?? []);
      const baseCategories = base.categories ?? [];
      if (base.isMythical || baseCategories.includes('Mítico')) {
        mergedCategories.add('Mítico');
      }
      if (baseCategories.includes('Ultraente')) {
        mergedCategories.add('Ultraente');
      }
      if (base.isLegendary || baseCategories.includes('Legendario')) {
        mergedCategories.add('Legendario');
      }
      combined.push({
        ...form,
        isLegendary: form.isLegendary || base.isLegendary,
        isMythical: form.isMythical || base.isMythical,
        categories: [...mergedCategories],
      });
    } else {
      combined.push(form);
    }
  }

  return combined;
})();

export function App() {
  const [activeGame, setActiveGame] = useState<GameId>('pokedle');
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [snowEnabled, setSnowEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(SNOW_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignorar errores de almacenamiento
      }
      return next;
    });
  }

  function toggleSnow() {
    setSnowEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SNOW_STORAGE_KEY, String(next));
      } catch {
        // Ignorar errores de almacenamiento
      }
      return next;
    });
  }

  const {
    activeAccount,
    accountList,
    loginOrCreateUser,
    switchAccount,
    addPesos,
    spendAndPull,
    redeemSpark,
    exportActiveAccount,
    importAccountFromText,
  } = useAccount();

  const isOnboarding = activeAccount === null;
  const pesos = activeAccount?.pesos ?? 0;
  const sparkPoints = activeAccount?.sparkPoints ?? 0;

  return (
    <div className={`app-shell ${activeGame === 'eevee-forest' ? 'app-shell--forest' : ''}`}>
      <SnowOverlay enabled={snowEnabled} theme={theme} />

      <div className="top-right-toggles">
        <button
          type="button"
          className={`theme-toggle-btn ${theme === 'dark' ? 'is-dark' : 'is-light'}`}
          onClick={toggleTheme}
          aria-pressed={theme === 'dark'}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        >
          <span aria-hidden="true">{theme === 'dark' ? '🌙' : '☀️'}</span>
          <span>{theme === 'dark' ? 'Oscuro' : 'Claro'}</span>
        </button>

        <button
          type="button"
          className={`snow-toggle-btn ${snowEnabled ? 'is-on' : 'is-off'}`}
          onClick={toggleSnow}
          aria-pressed={snowEnabled}
          aria-label={snowEnabled ? 'Desactivar nevada' : 'Activar nevada'}
          title={snowEnabled ? 'Desactivar nevada' : 'Activar nevada'}
        >
          <span aria-hidden="true">❄️</span>
          <span>{snowEnabled ? 'Nieve' : 'Sin nieve'}</span>
        </button>
      </div>

      <header className="hub-header">
        <div className="hub-brand">
          <span className="pokeball-dot" aria-hidden="true" />
          <div>
            <h1>Pokémon Games</h1>
            <p className="hub-subtitle">Minijuegos en español · {POKEMON_LIST.length} especies</p>
          </div>
        </div>

        <nav className="hub-nav" aria-label="Navegación principal">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`hub-tab ${activeGame === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveGame(tab.id)}
            >
              <span className="hub-tab-title">{tab.title}</span>
              <span className="hub-tab-sub">{tab.subtitle}</span>
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="account-header-pill"
          onClick={() => setAccountModalOpen(true)}
          aria-label="Abrir panel de cuenta y pesos"
          title="Cambiar de usuario, exportar o importar cuenta"
        >
          <span className="account-header-user">
            {activeAccount ? activeAccount.username : 'Elegir usuario'}
          </span>
          <span className="account-header-divider" aria-hidden="true" />
          <span className="account-header-coins">
            <PokeCoinIcon size={18} />
            <strong>{pesos}</strong>
          </span>
        </button>
      </header>

      <main className="main-content">
        <div hidden={activeGame !== 'pokedle'}>
          <PokedleGame
            pokemonList={POKEMON_LIST}
            isActive={activeGame === 'pokedle'}
            onEarnPesos={addPesos}
          />
        </div>

        {activeGame === 'gacha' && (
          <GachaGame
            pokemonList={GACHA_POKEMON_LIST}
            pesos={pesos}
            sparkPoints={sparkPoints}
            inventory={activeAccount?.inventory ?? []}
            onPull={(count) => spendAndPull(count, GACHA_POKEMON_LIST)}
            onRedeemSpark={(pokemonId, cost) => redeemSpark(pokemonId, cost, GACHA_POKEMON_LIST)}
            onGoToInventory={() => setActiveGame('inventory')}
          />
        )}

        {activeGame === 'inventory' && (
          <InventoryView
            inventory={activeAccount?.inventory ?? []}
            pokemonList={GACHA_POKEMON_LIST}
            onGoToGacha={() => setActiveGame('gacha')}
          />
        )}

        {activeGame === 'eevee-forest' && (
          <EeveeForestGame
            onBack={() => setActiveGame('pokedle')}
            onEarnPesos={addPesos}
          />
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

      <AccountModal
        isOpen={isOnboarding || accountModalOpen}
        isOnboarding={isOnboarding}
        activeAccount={activeAccount}
        accountList={accountList}
        onClose={() => setAccountModalOpen(false)}
        onCreateOrSwitch={loginOrCreateUser}
        onSwitchExisting={switchAccount}
        onExport={exportActiveAccount}
        onImportJson={importAccountFromText}
      />
    </div>
  );
}

export default App;
