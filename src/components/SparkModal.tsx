import { useEffect, useMemo, useState } from 'react';
import type { SparkRedeemResult } from '../hooks/useAccount';
import type { Pokemon } from '../types/pokemon';
import type { CollectedPokemon } from '../utils/accountStore';
import {
  getPokemonRarity,
  getPokemonSpriteFallbackUrl,
  getPokemonSpriteUrl,
  RARITY_META,
  type GachaRarity,
  type SparkTierCost,
  type SparkTierMeta,
} from '../utils/gachaLogic';
import { formatPokedexId, normalizeText } from '../utils/pokedleLogic';

interface SparkModalProps {
  tier: SparkTierMeta | null;
  sparkPoints: number;
  pokemonList: Pokemon[];
  inventory: CollectedPokemon[];
  onClose: () => void;
  onRedeem: (pokemonId: number, cost: SparkTierCost) => SparkRedeemResult;
}

interface EligiblePokemonItem {
  pokemon: Pokemon;
  rarity: GachaRarity;
}

export function SparkModal({
  tier,
  sparkPoints,
  pokemonList,
  inventory,
  onClose,
  onRedeem,
}: SparkModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setSearchQuery('');
    setConfirmingId(null);
    setErrorMessage(null);
  }, [tier]);

  useEffect(() => {
    if (!tier) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tier, onClose]);

  const ownedNormalIds = useMemo(() => {
    const set = new Set<number>();
    for (const entry of inventory) {
      if (!entry.shiny) {
        set.add(entry.id);
      }
    }
    return set;
  }, [inventory]);

  const eligiblePokemon = useMemo<EligiblePokemonItem[]>(() => {
    if (!tier) return [];
    const allowed = new Set(tier.allowedRarities);
    const items: EligiblePokemonItem[] = [];
    for (const pokemon of pokemonList) {
      const rarity = getPokemonRarity(pokemon);
      if (allowed.has(rarity)) {
        items.push({ pokemon, rarity });
      }
    }
    items.sort((a, b) => a.pokemon.id - b.pokemon.id);
    return items;
  }, [tier, pokemonList]);

  const filteredPokemon = useMemo(() => {
    const cleanQuery = normalizeText(searchQuery).replace(/^#/, '');
    if (!cleanQuery) return eligiblePokemon;
    const isNumericQuery = /^\d+$/.test(cleanQuery);

    return eligiblePokemon.filter(({ pokemon }) => {
      const idStr = String(pokemon.id);
      const paddedId = idStr.padStart(4, '0');
      const nameMatch = normalizeText(pokemon.name).includes(cleanQuery);
      const idMatch = isNumericQuery
        ? idStr.startsWith(cleanQuery) || paddedId.includes(cleanQuery)
        : idStr.includes(cleanQuery);
      return nameMatch || idMatch;
    });
  }, [eligiblePokemon, searchQuery]);

  if (!tier) return null;

  function handleConfirmRedeem(pokemonId: number) {
    if (!tier) return;
    const result = onRedeem(pokemonId, tier.cost);
    if (!result.ok) {
      setErrorMessage(result.error);
      setConfirmingId(null);
    }
  }

  return (
    <div
      className="account-modal-backdrop spark-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Spark — Canje por ${tier.cost} Puntos Gacha`}
      onClick={onClose}
    >
      <div className="spark-modal retro-panel" onClick={(e) => e.stopPropagation()}>
        <div className="spark-modal-header">
          <div>
            <h2>
              Spark · {tier.title} ({tier.cost} pts)
            </h2>
            <p className="spark-modal-sub">{tier.description}</p>
          </div>
          <div className="spark-modal-header-right">
            <span className="spark-pill">
              ✨ <strong>{sparkPoints}</strong> pts
            </span>
            <button
              type="button"
              className="retro-btn btn-secondary account-close-btn"
              onClick={onClose}
              aria-label="Cerrar catálogo de Spark"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="spark-modal-toolbar">
          <input
            type="search"
            className="retro-input spark-modal-search"
            placeholder="Buscar por nombre o #ID..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setConfirmingId(null);
            }}
            aria-label="Buscar Pokémon elegible por nombre o número"
            autoFocus
          />
          <span className="stat-pill">
            <strong>{filteredPokemon.length}</strong> / {eligiblePokemon.length} disponibles
          </span>
        </div>

        {errorMessage && (
          <div className="account-feedback is-error" role="alert">
            {errorMessage}
          </div>
        )}

        {filteredPokemon.length === 0 ? (
          <div className="spark-modal-empty">
            <p>Ningún Pokémon de esta categoría coincide con «{searchQuery.trim()}».</p>
          </div>
        ) : (
          <div className="spark-modal-grid">
            {filteredPokemon.map(({ pokemon, rarity }) => {
              const isOwned = ownedNormalIds.has(pokemon.id);
              const isConfirming = confirmingId === pokemon.id;
              const rarityMeta = RARITY_META[rarity];
              const canAfford = sparkPoints >= tier.cost;

              return (
                <article
                  key={pokemon.id}
                  className={`spark-card ${isOwned ? 'is-owned' : ''}`}
                >
                  <div className="spark-card-head">
                    <span className="gacha-card-id">{formatPokedexId(pokemon.id)}</span>
                    <span className={`rarity-badge rarity-${rarity}`}>{rarityMeta.label}</span>
                  </div>

                  <div className="spark-sprite-box">
                    <img
                      src={getPokemonSpriteUrl(pokemon, false)}
                      alt={pokemon.name}
                      className="spark-card-sprite"
                      loading="lazy"
                      onError={(e) => {
                        const img = e.currentTarget;
                        const fallback = getPokemonSpriteFallbackUrl(
                          pokemon,
                          false,
                          img.currentSrc || img.src
                        );
                        if (fallback) {
                          img.src = fallback;
                        }
                      }}
                    />
                  </div>

                  <h3 className="spark-card-name">{pokemon.name}</h3>

                  {isOwned && <span className="spark-owned-badge">Obtenido</span>}

                  <div className="spark-card-action">
                    {isOwned ? (
                      <button
                        type="button"
                        className="retro-btn btn-secondary spark-redeem-btn"
                        disabled
                      >
                        Ya en tu inventario
                      </button>
                    ) : isConfirming ? (
                      <div className="spark-confirm-row">
                        <button
                          type="button"
                          className="retro-btn btn-primary spark-confirm-btn"
                          disabled={!canAfford}
                          onClick={() => handleConfirmRedeem(pokemon.id)}
                        >
                          Confirmar (-{tier.cost})
                        </button>
                        <button
                          type="button"
                          className="retro-btn btn-secondary spark-cancel-btn"
                          onClick={() => setConfirmingId(null)}
                          aria-label="Cancelar canje"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="retro-btn btn-gacha-six spark-redeem-btn"
                        disabled={!canAfford}
                        onClick={() => {
                          setErrorMessage(null);
                          setConfirmingId(pokemon.id);
                        }}
                      >
                        Canjear
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
