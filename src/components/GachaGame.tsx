import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { GachaPullOutcome, SparkRedeemResult } from '../hooks/useAccount';
import type { Pokemon } from '../types/pokemon';
import type { CollectedPokemon } from '../utils/accountStore';
import {
  GACHA_PULL_COST,
  getPokeballForRarity,
  getPokemonSpriteFallbackUrl,
  getPokemonSpriteUrl,
  RARITY_META,
  SPARK_MAX_TIER_COST,
  SPARK_TIERS,
  type GachaRarity,
  type SparkTierCost,
  type SparkTierMeta,
} from '../utils/gachaLogic';
import {
  playPokeballOpen,
  playPokeballThrow,
  playPokeballWobble,
} from '../utils/gachaSounds';
import { formatPokedexId } from '../utils/pokedleLogic';
import { PokeCoinIcon } from './PokeCoinIcon';
import { PokeballIcon } from './PokeballIcon';
import { LoopMusicControl } from './ForestMusicControl';
import { SparkModal } from './SparkModal';

interface GachaGameProps {
  pokemonList: Pokemon[];
  pesos: number;
  sparkPoints: number;
  inventory: CollectedPokemon[];
  onPull: (count: 1 | 6 | 10) => GachaPullOutcome | null;
  onRedeemSpark: (pokemonId: number, cost: SparkTierCost) => SparkRedeemResult;
  onGoToInventory: () => void;
}

type RevealStage = 'sealed' | 'opening' | 'revealed';

const RARITY_ORDER: GachaRarity[] = [
  'comun',
  'raro',
  'super-raro',
  'legendario',
  'ultraente',
  'mitico',
];

const RARITY_PRIORITY: Record<GachaRarity, number> = {
  comun: 0,
  raro: 1,
  'super-raro': 2,
  legendario: 3,
  ultraente: 3,
  mitico: 4,
};

const SLOW_ANIM_KEY = 'pokemon-games-gacha-slow-anim';

export function GachaGame({
  pokemonList,
  pesos,
  sparkPoints,
  inventory,
  onPull,
  onRedeemSpark,
  onGoToInventory,
}: GachaGameProps) {
  const [lastOutcome, setLastOutcome] = useState<GachaPullOutcome | null>(null);
  const [pullSeq, setPullSeq] = useState(0);
  const [cardStages, setCardStages] = useState<RevealStage[]>([]);
  const [activeSparkTier, setActiveSparkTier] = useState<SparkTierMeta | null>(null);
  const [sparkNotice, setSparkNotice] = useState<string | null>(null);
  const [slowAnim, setSlowAnim] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(SLOW_ANIM_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const timersRef = useRef<number[]>([]);

  function toggleSlowAnim() {
    setSlowAnim((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SLOW_ANIM_KEY, String(next));
      } catch {
        // Ignorar errores de almacenamiento
      }
      return next;
    });
  }

  function clearRevealTimers() {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }

  useEffect(() => {
    return () => clearRevealTimers();
  }, []);

  const isAnimating =
    lastOutcome !== null &&
    (cardStages.length !== lastOutcome.pulls.length ||
      cardStages.some((stage) => stage !== 'revealed'));

  const canPullOne = !isAnimating && pesos >= GACHA_PULL_COST && pokemonList.length > 0;
  const canPullSix = !isAnimating && pesos >= GACHA_PULL_COST * 6 && pokemonList.length > 0;
  const canPullTen = !isAnimating && pesos >= GACHA_PULL_COST * 10 && pokemonList.length > 0;

  function handlePull(count: 1 | 6 | 10) {
    if (isAnimating) return;
    const outcome = onPull(count);
    if (!outcome) return;

    clearRevealTimers();
    setLastOutcome(outcome);
    setPullSeq((prev) => prev + 1);
    setCardStages(outcome.pulls.map(() => 'sealed'));
    setSparkNotice(null);

    playPokeballThrow();

    const baseOpenMs = slowAnim ? 3000 : 850;
    const stepMs = slowAnim ? 140 : 95;

    // Sonidos sutiles de tambaleo mientras las balls esperan abrirse
    if (slowAnim) {
      timersRef.current.push(
        window.setTimeout(() => playPokeballWobble(), 650),
        window.setTimeout(() => playPokeballWobble(), 1350),
        window.setTimeout(() => playPokeballWobble(), 2050),
        window.setTimeout(() => playPokeballWobble(), 2650)
      );
    } else {
      timersRef.current.push(
        window.setTimeout(() => playPokeballWobble(), 330),
        window.setTimeout(() => playPokeballWobble(), 580)
      );
    }

    outcome.pulls.forEach((item, idx) => {
      const openAt = count === 1 ? baseOpenMs : baseOpenMs + idx * stepMs;
      const revealAt = openAt + 340;

      const openTimer = window.setTimeout(() => {
        setCardStages((prev) =>
          prev.map((stage, i) => (i === idx && stage === 'sealed' ? 'opening' : stage))
        );
        playPokeballOpen(item.rarity, item.shiny);
      }, openAt);

      const revealTimer = window.setTimeout(() => {
        setCardStages((prev) => prev.map((stage, i) => (i === idx ? 'revealed' : stage)));
      }, revealAt);

      timersRef.current.push(openTimer, revealTimer);
    });
  }

  function handleOpenAllNow() {
    if (!lastOutcome || !isAnimating) return;
    clearRevealTimers();

    const hasSealed = cardStages.some((stage) => stage === 'sealed');
    if (!hasSealed) {
      setCardStages(lastOutcome.pulls.map(() => 'revealed'));
      return;
    }

    // Reproduce el sonido de apertura de la pieza más rara aún sin revelar
    let bestPull = lastOutcome.pulls[0];
    let bestScore = -1;
    lastOutcome.pulls.forEach((item, idx) => {
      if (cardStages[idx] === 'revealed') return;
      const score = RARITY_PRIORITY[item.rarity] * 2 + (item.shiny ? 10 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestPull = item;
      }
    });
    if (bestPull) {
      playPokeballOpen(bestPull.rarity, bestPull.shiny);
    }

    setCardStages((prev) => prev.map((stage) => (stage === 'revealed' ? 'revealed' : 'opening')));

    const finishTimer = window.setTimeout(() => {
      setCardStages(lastOutcome.pulls.map(() => 'revealed'));
    }, 240);
    timersRef.current.push(finishTimer);
  }

  function handleRedeemSpark(pokemonId: number, cost: SparkTierCost): SparkRedeemResult {
    const result = onRedeemSpark(pokemonId, cost);
    if (result.ok) {
      setActiveSparkTier(null);
      setSparkNotice(
        `¡Canjeaste a ${result.pokemon.name} por ${result.cost} Puntos Gacha!`
      );
    }
    return result;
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
              <strong>5 pesos</strong> y los repetidos devuelven de <strong>+1 a +300 pesos</strong>{' '}
              según su rareza.
            </p>
          </div>

          <div className="gacha-balance-box">
            <div className="gacha-balance-pills" style={{ alignItems: 'center' }}>
              <span className="coin-pill coin-pill--lg">
                <PokeCoinIcon size={22} />
                <span>
                  <strong>{pesos}</strong> pesos
                </span>
              </span>
              <span className="spark-pill spark-pill--lg" title="Puntos Gacha para canjear en Spark">
                <span aria-hidden="true">✨</span>
                <span>
                  <strong>{sparkPoints}</strong> Puntos Gacha
                </span>
              </span>
              <LoopMusicControl
                src="/gacha-music.mp3"
                playing
                ariaLabel="Control de música del Gacha"
              />
            </div>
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
            className="retro-btn btn-gacha-ten gacha-pull-btn"
            disabled={!canPullTen}
            onClick={() => handlePull(10)}
          >
            <span>Invocar x10</span>
            <span className="gacha-cost-tag">
              <PokeCoinIcon size={16} />
              50 pesos
            </span>
          </button>

          <button
            type="button"
            className="retro-btn btn-secondary"
            onClick={onGoToInventory}
          >
            Ver inventario
          </button>

          <button
            type="button"
            className="retro-btn btn-secondary"
            onClick={toggleSlowAnim}
            aria-pressed={slowAnim}
            title="Alternar velocidad de apertura de las Poké Balls"
          >
            {slowAnim ? '🐢 Apertura: 3s' : '⚡ Apertura: 1s'}
          </button>
        </div>

        {pesos < GACHA_PULL_COST && (
          <p className="gacha-empty-pesos">
            No tienes pesos suficientes para invocar. Gana pesos en <strong>Adivina el Pokémon</strong>{' '}
            (modo aleatorio), el <strong>Escondite con Zorua</strong> o la{' '}
            <strong>Carrera de saltos</strong>.
          </p>
        )}

        <div className="spark-section">
          <div className="spark-section-head">
            <div>
              <h3>Spark — Canje de Puntos Gacha</h3>
              <p className="spark-section-sub">
                Cada invocación suma <strong>+1 Punto Gacha</strong> (+6 en x6). Alcanza un nivel
                para elegir directamente el Pokémon que quieras.
              </p>
            </div>
            <span className="spark-pill">
              <span aria-hidden="true">✨</span>
              <strong>{sparkPoints}</strong> / {SPARK_MAX_TIER_COST} pts
            </span>
          </div>

          <div
            className="spark-progress-track"
            role="progressbar"
            aria-valuenow={Math.min(sparkPoints, SPARK_MAX_TIER_COST)}
            aria-valuemin={0}
            aria-valuemax={SPARK_MAX_TIER_COST}
            aria-label="Progreso de Puntos Gacha"
          >
            <div
              className="spark-progress-fill"
              style={{ width: `${Math.min(100, (sparkPoints / SPARK_MAX_TIER_COST) * 100)}%` }}
            />
          </div>

          <div className="spark-tiers-grid">
            {SPARK_TIERS.map((tier) => {
              const unlocked = sparkPoints >= tier.cost && pokemonList.length > 0;
              return (
                <button
                  key={tier.cost}
                  type="button"
                  className={`retro-btn spark-tier-btn ${unlocked ? 'is-unlocked' : ''}`}
                  disabled={!unlocked}
                  onClick={() => {
                    setSparkNotice(null);
                    setActiveSparkTier(tier);
                  }}
                >
                  <span className="spark-tier-cost">{tier.cost} pts</span>
                  <span className="spark-tier-title">{tier.title}</span>
                </button>
              );
            })}
          </div>

          {sparkNotice && (
            <div className="spark-success-banner" role="status">
              {sparkNotice}
            </div>
          )}
        </div>
      </div>

      {lastOutcome && (
        <div key={pullSeq} className="gacha-results-panel retro-panel">
          <div className="gacha-results-header">
            <h3>
              {lastOutcome.pulls.length === 1
                ? 'Resultado de la invocación'
                : `Resultados de la invocación x${lastOutcome.pulls.length}`}
            </h3>

            {isAnimating ? (
              <div className="gacha-results-summary">
                <span className="stat-pill">Abriendo Poké Balls...</span>
                <button
                  type="button"
                  className="retro-btn btn-gacha-six gacha-skip-btn"
                  onClick={handleOpenAllNow}
                >
                  Abrir ahora
                </button>
              </div>
            ) : (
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
                <span className="spark-pill">
                  <span aria-hidden="true">✨</span>
                  <strong>+{lastOutcome.earnedSparkPoints} Puntos Gacha</strong>
                </span>
              </div>
            )}
          </div>

          <div
            className={`gacha-cards-grid ${
              lastOutcome.pulls.length === 1
                ? 'is-single'
                : lastOutcome.pulls.length === 10
                  ? 'is-ten'
                  : 'is-six'
            } ${isAnimating ? 'is-animating-open' : ''}`}
            onClick={isAnimating ? handleOpenAllNow : undefined}
            title={isAnimating ? 'Haz clic para abrir todas las Poké Balls ahora' : undefined}
          >
            {lastOutcome.pulls.map((item, idx) => {
              const stage = cardStages[idx] ?? 'revealed';
              const rarityMeta = RARITY_META[item.rarity];

              if (stage !== 'revealed') {
                const ballKind = getPokeballForRarity(item.rarity);
                return (
                  <div
                    key={`${pullSeq}-ball-${idx}`}
                    className={`gacha-ball-slot is-${stage} rarity-ball-${item.rarity} ${
                      item.shiny ? 'is-shiny-aura' : ''
                    }`}
                    style={{ '--enter-delay': `${idx * 45}ms` } as CSSProperties}
                  >
                    <div className="gacha-ball-burst" aria-hidden="true" />
                    <div className="gacha-ball-flash" aria-hidden="true" />
                    <div className="gacha-ball-stage">
                      <div className="gacha-ball-wrap">
                        <PokeballIcon kind={ballKind} size={82} />
                      </div>
                      <div className="gacha-ball-shadow" aria-hidden="true" />
                    </div>
                  </div>
                );
              }

              const spriteUrl = getPokemonSpriteUrl(item.pokemon, item.shiny);
              return (
                <article
                  key={`${pullSeq}-${idx}-${item.pokemon.id}-${item.shiny ? 's' : 'n'}`}
                  className={`gacha-card is-revealed-pop rarity-border-${item.rarity} ${
                    item.shiny ? 'is-shiny' : ''
                  }`}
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
                      onError={(e) => {
                        const img = e.currentTarget;
                        const fallback = getPokemonSpriteFallbackUrl(
                          item.pokemon,
                          item.shiny,
                          img.currentSrc || img.src
                        );
                        if (fallback) {
                          img.src = fallback;
                        }
                      }}
                    />
                  </div>

                  <h4 className="gacha-card-name">{item.pokemon.name}</h4>

                  <div className="gacha-card-badges">
                    {item.shiny && <span className="shiny-badge">✨ SHINY</span>}
                    {item.isDuplicate ? (
                      <span className="dup-badge">
                        REPETIDO · +{item.refundPesos} {item.refundPesos === 1 ? 'peso' : 'pesos'}
                      </span>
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

      <SparkModal
        tier={activeSparkTier}
        sparkPoints={sparkPoints}
        pokemonList={pokemonList}
        inventory={inventory}
        onClose={() => setActiveSparkTier(null)}
        onRedeem={handleRedeemSpark}
      />
    </section>
  );
}
