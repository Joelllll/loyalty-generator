import { EmpireId, LoyaltyId, FactionId, EMPIRES, LOYALTIES } from '../types';

export interface ScoreBreakdownItem {
  loyaltyId: LoyaltyId;
  loyaltyName: string;
  empireId: EmpireId;
  empireName: string;
  scoreValue: number; // cities on the board
  tokensValue: number; // tokens placed on the empire by the player
  multiplier: number;
  calculated: number; // (cities + tokens) * multiplier
  baseCalculated: number; // cities * multiplier
  tokenCalculated: number; // tokens * multiplier
}

export interface PlayerScoreResult {
  baseLoyaltyScore: number;
  tokenLoyaltyScore: number;
  score: number; // calculatedLoyaltyScore (base + token)
  breakdown: ScoreBreakdownItem[];
}

export interface InputPlayer {
  factionId: FactionId;
  startingAllocation: Record<LoyaltyId, EmpireId>;
  finalAllocation: Record<LoyaltyId, EmpireId>;
  tokensByEmpire: Record<EmpireId, number>;
  bonusPoints: number;
  penaltyPoints: number;
  loyaltySwapsMade: number;
}

export interface RankedPlayerResult {
  factionId: FactionId;
  startingAllocation: Record<LoyaltyId, EmpireId>;
  finalAllocation: Record<LoyaltyId, EmpireId>;
  allocationChanged: boolean;
  tokensByEmpire: Record<EmpireId, number>;
  baseLoyaltyScore: number;
  tokenLoyaltyScore: number;
  calculatedLoyaltyScore: number;
  bonusPoints: number;
  penaltyPoints: number;
  finalScore: number;
  rank: number;
  tied: boolean;
  breakdown: ScoreBreakdownItem[];
  loyaltySwapsMade: number;
  winnerStatus: string;
}

/**
 * Calculates a player's score based on their final allocation, empire scores, and player tokens if enabled.
 */
export function calculatePlayerScore(
  allocation: Record<LoyaltyId, EmpireId>,
  empireScores: Record<EmpireId, number>,
  tokensByEmpire?: Record<EmpireId, number>,
  playerTokensEnabled: boolean = false
): PlayerScoreResult {
  let baseLoyaltyScore = 0;
  let tokenLoyaltyScore = 0;
  const breakdown: ScoreBreakdownItem[] = [];
  const loyaltyOrder: LoyaltyId[] = ['devout', 'dutiful', 'affiliated', 'unallied', 'opposed'];

  for (const lid of loyaltyOrder) {
    const empireId = allocation[lid];
    const empire = EMPIRES[empireId];
    const loyalty = LOYALTIES[lid];
    const scoreValue = empireScores[empireId] ?? 0;
    const tokensValue = playerTokensEnabled && tokensByEmpire ? (tokensByEmpire[empireId] ?? 0) : 0;
    const multiplier = loyalty.multiplier;
    const baseCalculated = scoreValue * multiplier;
    const tokenCalculated = tokensValue * multiplier;
    const calculated = (scoreValue + tokensValue) * multiplier;

    baseLoyaltyScore += baseCalculated;
    tokenLoyaltyScore += tokenCalculated;

    breakdown.push({
      loyaltyId: lid,
      loyaltyName: loyalty.name,
      empireId,
      empireName: empire?.name ?? `${empireId.charAt(0).toUpperCase() + empireId.slice(1)} Empire`,
      scoreValue,
      tokensValue,
      multiplier,
      calculated,
      baseCalculated,
      tokenCalculated,
    });
  }

  const score = baseLoyaltyScore + tokenLoyaltyScore;
  return { baseLoyaltyScore, tokenLoyaltyScore, score, breakdown };
}

/**
 * Checks if two loyalty allocations are different.
 */
export function isAllocationChanged(
  start: Record<LoyaltyId, EmpireId>,
  final: Record<LoyaltyId, EmpireId>
): boolean {
  const loyaltyOrder: LoyaltyId[] = ['devout', 'dutiful', 'affiliated', 'unallied', 'opposed'];
  return loyaltyOrder.some((lid) => start[lid] !== final[lid]);
}

/**
 * Computes the final rankings for all players in a game.
 */
export function calculateFinalRankings(
  players: InputPlayer[],
  empireScores: Record<EmpireId, number>,
  playerTokensEnabled: boolean
): RankedPlayerResult[] {
  // First calculate base and final scores for all players
  const processedPlayers = players.map((p) => {
    const {
      baseLoyaltyScore,
      tokenLoyaltyScore,
      score: calculatedLoyaltyScore,
      breakdown
    } = calculatePlayerScore(p.finalAllocation, empireScores, p.tokensByEmpire, playerTokensEnabled);

    const finalScore = calculatedLoyaltyScore + p.bonusPoints - p.penaltyPoints;
    const changed = isAllocationChanged(p.startingAllocation, p.finalAllocation);

    return {
      factionId: p.factionId,
      startingAllocation: p.startingAllocation,
      finalAllocation: p.finalAllocation,
      allocationChanged: changed,
      tokensByEmpire: p.tokensByEmpire,
      baseLoyaltyScore,
      tokenLoyaltyScore,
      calculatedLoyaltyScore,
      bonusPoints: p.bonusPoints,
      penaltyPoints: p.penaltyPoints,
      finalScore,
      breakdown,
      loyaltySwapsMade: p.loyaltySwapsMade,
    };
  });

  if (processedPlayers.length === 0) {
    return [];
  }

  // Find the highest score
  const highestScore = Math.max(...processedPlayers.map(p => p.finalScore));
  const topPlayers = processedPlayers.filter(p => p.finalScore === highestScore);

  let winningFactionIds = new Set<FactionId>();
  let isTiebreakFewerSwaps = false;
  let isTiebreakCardsRequired = false;

  if (topPlayers.length === 1) {
    winningFactionIds.add(topPlayers[0].factionId);
  } else {
    // We have a tie for the highest score!
    const minSwaps = Math.min(...topPlayers.map(p => p.loyaltySwapsMade));
    const playersWithMinSwaps = topPlayers.filter(p => p.loyaltySwapsMade === minSwaps);

    if (playersWithMinSwaps.length === 1) {
      winningFactionIds.add(playersWithMinSwaps[0].factionId);
      isTiebreakFewerSwaps = true;
    } else {
      playersWithMinSwaps.forEach(p => winningFactionIds.add(p.factionId));
      isTiebreakCardsRequired = true;
    }
  }

  // Map to final ranked results
  const mappedRanked = processedPlayers.map((p) => {
    const isTopScorer = p.finalScore === highestScore;
    let rank = 1;
    let tied = false;
    let winnerStatus = "";

    if (isTopScorer) {
      if (winningFactionIds.has(p.factionId)) {
        if (isTiebreakCardsRequired) {
          rank = 1;
          tied = true;
          winnerStatus = "Winner unresolved — compare empire cards";
        } else if (isTiebreakFewerSwaps) {
          rank = 1;
          tied = false;
          winnerStatus = "Winner — fewer loyalty swaps";
        } else {
          // unique highest score
          rank = 1;
          tied = false;
          winnerStatus = "Winner";
        }
      } else {
        // Shared highest score but lost on swaps
        rank = 1 + winningFactionIds.size;
        tied = (topPlayers.length - winningFactionIds.size) > 1;
        winnerStatus = "Tied on score";
      }
    } else {
      // Lower scoring players
      rank = 1 + processedPlayers.filter(other => other.finalScore > p.finalScore).length;
      tied = processedPlayers.some(other => other.factionId !== p.factionId && other.finalScore === p.finalScore);
      if (tied) {
        winnerStatus = "Tied on score";
      }
    }

    return {
      ...p,
      rank,
      tied,
      winnerStatus,
    };
  });

  // Sort ranked results so Rank 1 is at the top of the leaderboard
  return mappedRanked.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.finalScore !== b.finalScore) return b.finalScore - a.finalScore;
    if (a.loyaltySwapsMade !== b.loyaltySwapsMade) return a.loyaltySwapsMade - b.loyaltySwapsMade;
    return a.factionId.localeCompare(b.factionId);
  });
}

export interface TiebreakMetadata {
  highestScoreTied: boolean;
  winnerPlayerId: FactionId | null;
  winnerResolution: 'highest_score' | 'fewer_loyalty_swaps' | 'empire_cards_required';
  unresolvedWinnerPlayerIds: FactionId[];
}

export function getTiebreakMetadata(rankings: RankedPlayerResult[]): TiebreakMetadata {
  if (rankings.length === 0) {
    return {
      highestScoreTied: false,
      winnerPlayerId: null,
      winnerResolution: 'highest_score',
      unresolvedWinnerPlayerIds: [],
    };
  }

  const highestScore = Math.max(...rankings.map(r => r.finalScore));
  const topPlayers = rankings.filter(r => r.finalScore === highestScore);
  const highestScoreTied = topPlayers.length > 1;

  let winnerPlayerId: FactionId | null = null;
  let winnerResolution: 'highest_score' | 'fewer_loyalty_swaps' | 'empire_cards_required' = 'highest_score';
  let unresolvedWinnerPlayerIds: FactionId[] = [];

  if (!highestScoreTied) {
    winnerPlayerId = topPlayers[0].factionId;
    winnerResolution = 'highest_score';
    unresolvedWinnerPlayerIds = [];
  } else {
    const rank1Players = rankings.filter(r => r.rank === 1);
    if (rank1Players.length === 1) {
      winnerPlayerId = rank1Players[0].factionId;
      winnerResolution = 'fewer_loyalty_swaps';
      unresolvedWinnerPlayerIds = [];
    } else {
      winnerPlayerId = null;
      winnerResolution = 'empire_cards_required';
      unresolvedWinnerPlayerIds = rank1Players.map(r => r.factionId);
    }
  }

  return {
    highestScoreTied,
    winnerPlayerId,
    winnerResolution,
    unresolvedWinnerPlayerIds,
  };
}

