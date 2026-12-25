export interface Pokemon {
  id: number;
  name: string;
  type1: string;
  type2: string;
  evolutionStage: number;
  evolutionMethod?: string;
  generation: number;
  weightKg: number;
  heightM: number;
  color: string;
  bst?: number;
  sprite: string;
  isLegendary: boolean;
  isMythical: boolean;
  isBaby?: boolean;
  categories?: string[];
  gachaOnly?: boolean;
  isForm?: boolean;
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
    evolutionMethod: CellComparison;
    generation: CellComparison;
    weightKg: CellComparison;
    heightM: CellComparison;
    color: CellComparison;
    bst: CellComparison;
    category: CellComparison;
  };
  isWin: boolean;
}
