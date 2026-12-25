import { useMemo, useState } from 'react';
import type { Pokemon } from '../types/pokemon';
import type { CollectedPokemon } from '../utils/accountStore';
import {
  getPokemonRarity,
  getPokemonSpriteFallbackUrl,
  getPokemonSpriteUrl,
  RARITY_META,
  type GachaRarity,
} from '../utils/gachaLogic';
import { formatPokedexId, normalizeText } from '../utils/pokedleLogic';

interface InventoryViewProps {
  inventory: CollectedPokemon[];
  pokemonList: Pokemon[];
  onGoToGacha: () => void;
}

type RarityFilter = 'all' | GachaRarity;

interface EnrichedInventoryItem {
  entry: CollectedPokemon;
  pokemon: Pokemon;
  rarity: GachaRarity;
}

export function InventoryView({ inventory, pokemonList, onGoToGacha }: InventoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [onlyShinies, setOnlyShinies] = useState(false);

  const pokemonById = useMemo(() => {
    const map = new Map<number, Pokemon>();
    for (const pokemon of pokemonList) {
      map.set(pokemon.id, pokemon);
    }
    return map;
  }, [pokemonList]);

  const enrichedItems = useMemo(() => {
    const list: EnrichedInventoryItem[] = [];
    for (const entry of inventory) {
      const pokemon = pokemonById.get(entry.id);
      if (!pokemon) continue;
      list.push({
        entry,
        pokemon,
        rarity: getPokemonRarity(pokemon),
      });
    }
    list.sort((a, b) => {
      if (a.pokemon.id !== b.pokemon.id) return a.pokemon.id - b.pokemon.id;
      return Number(a.entry.shiny) - Number(b.entry.shiny);
    });
    return list;
  }, [inventory, pokemonById]);

  const stats = useMemo(() => {
    const distinctSpecies = new Set<number>();
    let shinyCount = 0;
    for (const item of enrichedItems) {
      distinctSpecies.add(item.pokemon.id);
      if (item.entry.shiny) shinyCount += 1;
    }
    return {
      uniqueEntries: enrichedItems.length,
      distinctSpecies: distinctSpecies.size,
      totalSpecies: pokemonList.length,
      shinyCount,
    };
  }, [enrichedItems, pokemonList.length]);

  const filteredItems = useMemo(() => {
    const cleanQuery = normalizeText(searchQuery).replace(/^#/, '');
    const isNumericQuery = /^\d+$/.test(cleanQuery);

    return enrichedItems.filter((item) => {
      if (onlyShinies && !item.entry.shiny) return false;
      if (rarityFilter !== 'all' && item.rarity !== rarityFilter) return false;

      if (cleanQuery) {
        const idStr = String(item.pokemon.id);
        const paddedId = idStr.padStart(4, '0');
        const nameMatch = normalizeText(item.pokemon.name).includes(cleanQuery);
        const idMatch = isNumericQuery
          ? idStr.startsWith(cleanQuery) || paddedId.includes(cleanQuery)
          : idStr.includes(cleanQuery);
        if (!nameMatch && !idMatch) return false;
      }

      return true;
    });
  }, [enrichedItems, onlyShinies, rarityFilter, searchQuery]);

  function handleResetFilters() {
    setSearchQuery('');
    setRarityFilter('all');
    setOnlyShinies(false);
  }

  return (
    <section className="inventory-shell">
      <div className="inventory-header retro-panel">
        <div className="inventory-title-row">
          <div>
            <h2>Inventario de Pokémon</h2>
            <p className="inventory-subtitle">
              Colección guardada de tu cuenta local. Las versiones normales y Shiny se guardan por
              separado.
            </p>
          </div>

          <div className="inventory-stats">
            <span className="stat-pill">
              Entradas: <strong>{stats.uniqueEntries} únicos</strong>
            </span>
            <span className="stat-pill">
              Especies:{' '}
              <strong>
                {stats.distinctSpecies} / {stats.totalSpecies}
              </strong>
            </span>
            <span className="stat-pill pill-shiny-stat">
              ✨ Shinies: <strong>{stats.shinyCount}</strong>
            </span>
          </div>
        </div>

        {enrichedItems.length > 0 && (
          <div className="inventory-filters">
            <div className="inventory-search">
              <input
                type="search"
                className="retro-input"
                placeholder="Buscar por nombre o #ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Buscar Pokémon en el inventario por nombre o número"
              />
            </div>

            <div className="inventory-rarity-select">
              <select
                className="retro-select"
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as RarityFilter)}
                aria-label="Filtrar por rareza"
              >
                <option value="all">Rareza: Todas</option>
                <option value="comun">Común</option>
                <option value="raro">Raro</option>
                <option value="super-raro">Súper raro</option>
                <option value="legendario">Legendario</option>
                <option value="ultraente">Ultraente</option>
                <option value="mitico">Mítico</option>
              </select>
            </div>

            <button
              type="button"
              className={`retro-btn ${onlyShinies ? 'btn-gacha-six' : 'btn-secondary'}`}
              aria-pressed={onlyShinies}
              onClick={() => setOnlyShinies((prev) => !prev)}
            >
              ✨ Solo Shinies
            </button>
          </div>
        )}
      </div>

      {enrichedItems.length === 0 ? (
        <div className="inventory-empty retro-panel">
          <h3>Tu inventario está vacío</h3>
          <p>
            Aún no has invocado ningún Pokémon en el Gacha. Gana pesos en los minijuegos y haz tu
            primera invocación.
          </p>
          <button type="button" className="retro-btn btn-primary" onClick={onGoToGacha}>
            Ir al Gacha
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="inventory-empty retro-panel">
          <h3>Sin resultados</h3>
          <p>Ningún Pokémon de tu inventario coincide con los filtros actuales.</p>
          <button type="button" className="retro-btn btn-secondary" onClick={handleResetFilters}>
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="inventory-grid">
          {filteredItems.map(({ entry, pokemon, rarity }) => {
            const rarityMeta = RARITY_META[rarity];
            const spriteUrl = getPokemonSpriteUrl(pokemon, entry.shiny);
            return (
              <article
                key={`${entry.id}-${entry.shiny ? 'shiny' : 'normal'}`}
                className={`inventory-card ${entry.shiny ? 'is-shiny' : ''}`}
              >
                <div className="inventory-card-head">
                  <span className="inventory-card-id">{formatPokedexId(pokemon.id)}</span>
                  {entry.shiny && <span className="shiny-badge">✨ SHINY</span>}
                </div>

                <div className="inventory-sprite-box">
                  <img
                    src={spriteUrl}
                    alt={`${pokemon.name}${entry.shiny ? ' Shiny' : ''}`}
                    className="inventory-card-sprite"
                    loading="lazy"
                    onError={(e) => {
                      const img = e.currentTarget;
                      const fallback = getPokemonSpriteFallbackUrl(
                        pokemon,
                        entry.shiny,
                        img.currentSrc || img.src
                      );
                      if (fallback) {
                        img.src = fallback;
                      }
                    }}
                  />
                </div>

                <h3 className="inventory-card-name">{pokemon.name}</h3>

                <div className="inventory-card-footer">
                  <span className={`rarity-badge rarity-${rarity}`}>{rarityMeta.label}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
