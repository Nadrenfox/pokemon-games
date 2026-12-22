export interface Pokemon {
  id: number;
  name: string;
  type1: string;
  type2: string;
  evolutionStage: number;
  generation: number;
  weightKg: number;
  heightM: number;
  color: string;
  sprite: string;
  isLegendary: boolean;
  isMythical: boolean;
}

export type MatchStatus = 'exact' | 'partial' | 'miss';
export type DirectionHint = 'up' | 'down' | 'none';

export interface CellComparison {
  status: MatchStatus;
  direction: DirectionHint;
}

export interface GuessEntry {
  pokemon: Pokemon;
  comparison: {
    type1: CellComparison;
    type2: CellComparison;
    evolutionStage: CellComparison;
    generation: CellComparison;
    weightKg: CellComparison;
    heightM: CellComparison;
    color: CellComparison;
  };
  isWin: boolean;
}
