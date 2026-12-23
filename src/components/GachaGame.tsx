import { useState } from 'react';
import type { GachaPullOutcome } from '../hooks/useAccount';
import type { Pokemon } from '../types/pokemon';
import {
  GACHA_PULL_COST,
  getPokemonSpriteUrl,
  RARITY_META,
  type GachaRarity,
} from '../utils/gachaLogic';
import { formatPokedexId } from '../utils/pokedleLogic';
import { PokeCoinIcon } from './PokeCoinIcon';
import { LoopMusicControl } from './ForestMusicControl';

interface GachaGameProps {
  pokemonList: Pokemon[];
  pesos: number;
  onPull: (count: 1 | 6) => GachaPullOutcome | null;
  onGoToInventory: () => void;
}

const RARITY_ORDER: GachaRarity[] = ['comun', 'raro', 'super-raro', 'legendario', 'mitico'];

export function GachaGame({ pokemonList, pesos, onPull, onGoToInventory }: GachaGameProps) {
  const [lastOutcome, setLastOutcome] = useState<GachaPullOutcome | null>(null);
  const [pullSeq, setPullSeq] = useState(0);

  const canPullOne = pesos >= GACHA_PULL_COST && pokemonList.length > 0;
  const canPullSix = pesos >= GACHA_PULL_COST * 6 && pokemonList.length > 0;

  function handlePull(count: 1 | 6) {
    const outcome = onPull(count);
    if (!outcome) return;
    setLastOutcome(outcome);
    setPullSeq((prev) => prev + 1);
  }

  const newCount = lastOutcome ? lastOutcome.pulls.filter((p) => !p.isDuplicate).length : 0;
  const duplicateCount = lastOutcome ? lastOutcome.pulls.filter((p) => p.isDuplicate).length : 0;

  return (
    <section className="gacha-shell">
      <div className="gacha-hero retro-panel">
        <div className="gacha-hero-top">
          <div>
            <h2>Gacha Pokémon</h2>
            <p className="gacha-subtitle">
              Usa tus pesos para invocar Pokémon aleatorios (Gen 1-9). Cada tirada cuesta{' '}
              <strong>5 pesos</strong> y los repetidos devuelven <strong>+1 peso</strong>.
            </p>
          </div>

          <div className="gacha-balance-box" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
            <span className="coin-pill coin-pill--lg">
              <PokeCoinIcon size={22} />
              <span>
                <strong>{pesos}</strong> pesos
              </span>
            </span>
            <LoopMusicControl
              src="/gacha-music.mp3"
              playing
              ariaLabel="Control de música del Gacha"
            />
          </div>
        </div>

        <div className="gacha-rates-bar" aria-label="Tabla de probabilidades del Gacha">
          {RARITY_ORDER.map((rarityKey) => {
            const meta = RARITY_META[rarityKey];
            return (
              <span key={rarityKey} className={`gacha-rate-chip rarity-${rarityKey}`}>
                <strong>{meta.label}</strong> {meta.rateLabel}
              </span>
            );
          })}
          <span className="gacha-rate-chip rarity-shiny">
            <strong>✨ Shiny</strong> 1/1000
          </span>
        </div>

        <div className="gacha-actions">
          <button
            type="button"
            className="retro-btn btn-primary gacha-pull-btn"
            disabled={!canPullOne}
            onClick={() => handlePull(1)}
          >
            <span>Invocar x1</span>
            <span className="gacha-cost-tag">
              <PokeCoinIcon size={16} />5 pesos
            </span>
          </button>

          <button
            type="button"
            className="retro-btn btn-gacha-six gacha-pull-btn"
            disabled={!canPullSix}
            onClick={() => handlePull(6)}
          >
            <span>Invocar x6</span>
            <span className="gacha-cost-tag">
              <PokeCoinIcon size={16} />
              30 pesos
            </span>
          </button>

          <button
            type="button"
            className="retro-btn btn-secondary"
            onClick={onGoToInventory}
          >
            Ver inventario
          </button>
        </div>

        {pesos < GACHA_PULL_COST && (
          <p className="gacha-empty-pesos">
            No tienes pesos suficientes para invocar. Gana pesos en <strong>Adivina el Pokémon</strong>{' '}
            (modo aleatorio), el <strong>Escondite con Zorua</strong> o la{' '}
            <strong>Carrera de saltos</strong>.
          </p>
        )}
      </div>

      {lastOutcome && (
        <div key={pullSeq} className="gacha-results-panel retro-panel">
          <div className="gacha-results-header">
            <h3>
              {lastOutcome.pulls.length === 1
                ? 'Resultado de la invocación'
                : 'Resultados de la invocación x6'}
            </h3>
            <div className="gacha-results-summary">
              <span className="stat-pill">
                Nuevos: <strong>{newCount}</strong>
              </span>
              <span className="stat-pill">
                Repetidos: <strong>{duplicateCount}</strong>
              </span>
              <span className="coin-pill">
                <PokeCoinIcon size={16} />
                Devueltos: <strong>+{lastOutcome.totalRefund} pesos</strong>
              </span>
            </div>
          </div>

          <div
            className={`gacha-cards-grid ${
              lastOutcome.pulls.length === 1 ? 'is-single' : 'is-six'
            }`}
          >
            {lastOutcome.pulls.map((item, idx) => {
              const spriteUrl = getPokemonSpriteUrl(item.pokemon, item.shiny);
              const rarityMeta = RARITY_META[item.rarity];
              return (
                <article
                  key={`${pullSeq}-${idx}-${item.pokemon.id}-${item.shiny ? 's' : 'n'}`}
                  className={`gacha-card rarity-border-${item.rarity} ${
                    item.shiny ? 'is-shiny' : ''
                  }`}
                  style={{ animationDelay: `${idx * 55}ms` }}
                >
                  <div className="gacha-card-top">
                    <span className="gacha-card-id">{formatPokedexId(item.pokemon.id)}</span>
                    <span className={`rarity-badge rarity-${item.rarity}`}>{rarityMeta.label}</span>
                  </div>

                  <div className="gacha-sprite-stage">
                    <img
                      src={spriteUrl}
                      alt={`${item.pokemon.name}${item.shiny ? ' Shiny' : ''}`}
                      className="gacha-card-sprite"
                    />
                  </div>

                  <h4 className="gacha-card-name">{item.pokemon.name}</h4>

                  <div className="gacha-card-badges">
                    {item.shiny && <span className="shiny-badge">✨ SHINY</span>}
                    {item.isDuplicate ? (
                      <span className="dup-badge">REPETIDO · +1 peso</span>
                    ) : (
                      <span className="new-badge">¡NUEVO!</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
