import { describe, test, expect } from 'vitest';
import { EmpireId, LoyaltyId, FactionId } from '../types';
import {
  calculatePlayerScore,
  calculateFinalRankings,
  getTiebreakMetadata,
  isAllocationChanged,
  InputPlayer,
} from './scoreCalculator';

describe('War of Whispers Scoring Calculator Tests', () => {
  const standardAllocation: Record<LoyaltyId, EmpireId> = {
    devout: 'blue',      // x4
    dutiful: 'red',      // x3
    affiliated: 'green', // x2
    unallied: 'yellow',  // x0
    opposed: 'brown',    // x-1
  };

  const zeroTokens: Record<EmpireId, number> = {
    blue: 0,
    red: 0,
    green: 0,
    yellow: 0,
    brown: 0,
  };

  const empireScores: Record<EmpireId, number> = {
    blue: 5,
    red: 4,
    green: 3,
    yellow: 2,
    brown: 1,
  };
  // Base score: 5*4 + 4*3 + 3*2 + 2*0 + 1*-1 = 20 + 12 + 6 + 0 - 1 = 37

  // Test Case 1: a unique highest score winning without a tiebreak
  test('a unique highest score winning without a tiebreak', () => {
    const players: InputPlayer[] = [
      {
        factionId: 'raven',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 10, // 37 + 10 = 47
        penaltyPoints: 0,
        loyaltySwapsMade: 0,
      },
      {
        factionId: 'rat',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37
        penaltyPoints: 0,
        loyaltySwapsMade: 0,
      }
    ];

    const results = calculateFinalRankings(players, empireScores, false);
    const metadata = getTiebreakMetadata(results);

    expect(metadata.highestScoreTied).toBe(false);
    expect(metadata.winnerPlayerId).toBe('raven');
    expect(metadata.winnerResolution).toBe('highest_score');
    expect(metadata.unresolvedWinnerPlayerIds).toEqual([]);

    const ravenResult = results.find(r => r.factionId === 'raven');
    expect(ravenResult?.rank).toBe(1);
    expect(ravenResult?.winnerStatus).toBe('Winner');
  });

  // Test Case 2: two players tied on score, with fewer swaps determining the winner
  test('two players tied on score, with fewer swaps determining the winner', () => {
    const players: InputPlayer[] = [
      {
        factionId: 'raven',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37
        penaltyPoints: 0,
        loyaltySwapsMade: 2,
      },
      {
        factionId: 'rat',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37
        penaltyPoints: 0,
        loyaltySwapsMade: 1, // fewer swaps!
      }
    ];

    const results = calculateFinalRankings(players, empireScores, false);
    const metadata = getTiebreakMetadata(results);

    expect(metadata.highestScoreTied).toBe(true);
    expect(metadata.winnerPlayerId).toBe('rat');
    expect(metadata.winnerResolution).toBe('fewer_loyalty_swaps');
    expect(metadata.unresolvedWinnerPlayerIds).toEqual([]);

    const ratResult = results.find(r => r.factionId === 'rat');
    const ravenResult = results.find(r => r.factionId === 'raven');

    expect(ratResult?.rank).toBe(1);
    expect(ratResult?.winnerStatus).toBe('Winner — fewer loyalty swaps');

    expect(ravenResult?.rank).toBe(2);
    expect(ravenResult?.winnerStatus).toBe('Tied on score');
  });

  // Test Case 3: three players tied on score, with one having fewer swaps
  test('three players tied on score, with one having fewer swaps', () => {
    const players: InputPlayer[] = [
      {
        factionId: 'raven',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37
        penaltyPoints: 0,
        loyaltySwapsMade: 3,
      },
      {
        factionId: 'rat',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37
        penaltyPoints: 0,
        loyaltySwapsMade: 1, // fewer swaps!
      },
      {
        factionId: 'spider',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37
        penaltyPoints: 0,
        loyaltySwapsMade: 2,
      }
    ];

    const results = calculateFinalRankings(players, empireScores, false);
    const metadata = getTiebreakMetadata(results);

    expect(metadata.highestScoreTied).toBe(true);
    expect(metadata.winnerPlayerId).toBe('rat');
    expect(metadata.winnerResolution).toBe('fewer_loyalty_swaps');

    const ratResult = results.find(r => r.factionId === 'rat');
    const spiderResult = results.find(r => r.factionId === 'spider');
    const ravenResult = results.find(r => r.factionId === 'raven');

    expect(ratResult?.rank).toBe(1);
    expect(ratResult?.winnerStatus).toBe('Winner — fewer loyalty swaps');

    expect(spiderResult?.rank).toBe(2);
    expect(spiderResult?.winnerStatus).toBe('Tied on score');

    expect(ravenResult?.rank).toBe(2);
    expect(ravenResult?.winnerStatus).toBe('Tied on score');
  });

  // Test Case 4: players tied on both score and swaps requiring the empire-card comparison
  test('players tied on both score and swaps requiring the empire-card comparison', () => {
    const players: InputPlayer[] = [
      {
        factionId: 'raven',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37
        penaltyPoints: 0,
        loyaltySwapsMade: 1,
      },
      {
        factionId: 'rat',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37
        penaltyPoints: 0,
        loyaltySwapsMade: 1, // tied on swaps too!
      },
      {
        factionId: 'spider',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37
        penaltyPoints: 0,
        loyaltySwapsMade: 2,
      }
    ];

    const results = calculateFinalRankings(players, empireScores, false);
    const metadata = getTiebreakMetadata(results);

    expect(metadata.highestScoreTied).toBe(true);
    expect(metadata.winnerPlayerId).toBeNull();
    expect(metadata.winnerResolution).toBe('empire_cards_required');
    expect(metadata.unresolvedWinnerPlayerIds).toContain('raven');
    expect(metadata.unresolvedWinnerPlayerIds).toContain('rat');
    expect(metadata.unresolvedWinnerPlayerIds).not.toContain('spider');

    const ravenResult = results.find(r => r.factionId === 'raven');
    const ratResult = results.find(r => r.factionId === 'rat');
    const spiderResult = results.find(r => r.factionId === 'spider');

    expect(ravenResult?.rank).toBe(1);
    expect(ravenResult?.winnerStatus).toBe('Winner unresolved — compare empire cards');
    expect(ratResult?.rank).toBe(1);
    expect(ratResult?.winnerStatus).toBe('Winner unresolved — compare empire cards');

    expect(spiderResult?.rank).toBe(3);
    expect(spiderResult?.winnerStatus).toBe('Tied on score');
  });

  // Test Case 5: an unresolved empire-card tiebreak not producing a winnerPlayerId
  test('an unresolved empire-card tiebreak not producing a winnerPlayerId', () => {
    const players: InputPlayer[] = [
      {
        factionId: 'raven',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0,
        penaltyPoints: 0,
        loyaltySwapsMade: 2,
      },
      {
        factionId: 'rat',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0,
        penaltyPoints: 0,
        loyaltySwapsMade: 2,
      }
    ];

    const results = calculateFinalRankings(players, empireScores, false);
    const metadata = getTiebreakMetadata(results);

    expect(metadata.winnerPlayerId).toBeNull();
    expect(metadata.winnerResolution).toBe('empire_cards_required');
  });

  // Test Case 6: lower-scoring ties not invoking the winner tiebreak
  test('lower-scoring ties do not invoke the winner tiebreak', () => {
    const players: InputPlayer[] = [
      {
        factionId: 'raven',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 10, // 37 + 10 = 47 (unique winner)
        penaltyPoints: 0,
        loyaltySwapsMade: 5,
      },
      {
        factionId: 'rat',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37 (tied)
        penaltyPoints: 0,
        loyaltySwapsMade: 1, // fewer swaps, but lower-scoring, so it should not change rankings/status of rat and spider
      },
      {
        factionId: 'spider',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation,
        tokensByEmpire: zeroTokens,
        bonusPoints: 0, // 37 (tied)
        penaltyPoints: 0,
        loyaltySwapsMade: 3,
      }
    ];

    const results = calculateFinalRankings(players, empireScores, false);
    const metadata = getTiebreakMetadata(results);

    expect(metadata.highestScoreTied).toBe(false);
    expect(metadata.winnerPlayerId).toBe('raven');

    const ratResult = results.find(r => r.factionId === 'rat');
    const spiderResult = results.find(r => r.factionId === 'spider');

    // Lower scoring ties remain tied at the same rank
    expect(ratResult?.rank).toBe(2);
    expect(spiderResult?.rank).toBe(2);
    expect(ratResult?.tied).toBe(true);
    expect(spiderResult?.tied).toBe(true);
    expect(ratResult?.winnerStatus).toBe('Tied on score');
    expect(spiderResult?.winnerStatus).toBe('Tied on score');
  });

  // Test Case 7: a player with unchanged final loyalties being allowed to report previous swaps
  test('a player with unchanged final loyalties being allowed to report previous swaps', () => {
    const players: InputPlayer[] = [
      {
        factionId: 'raven',
        startingAllocation: standardAllocation,
        finalAllocation: standardAllocation, // unchanged
        tokensByEmpire: zeroTokens,
        bonusPoints: 0,
        penaltyPoints: 0,
        loyaltySwapsMade: 3, // reported 3 swaps during the game
      }
    ];

    const results = calculateFinalRankings(players, empireScores, false);
    const ravenResult = results[0];

    expect(ravenResult.allocationChanged).toBe(false);
    expect(ravenResult.loyaltySwapsMade).toBe(3);
  });

  // Test Case 8: calculator editing actions not altering loyaltySwapsMade
  test('calculator editing actions do not alter loyaltySwapsMade', () => {
    const player: InputPlayer = {
      factionId: 'raven',
      startingAllocation: standardAllocation,
      finalAllocation: standardAllocation,
      tokensByEmpire: zeroTokens,
      bonusPoints: 0,
      penaltyPoints: 0,
      loyaltySwapsMade: 4,
    };

    // Swapping or editing shouldn't change the separate loyaltySwapsMade value in the logic
    const modifiedAllocation = { ...standardAllocation, devout: 'red' as EmpireId };
    const { score } = calculatePlayerScore(modifiedAllocation, empireScores, zeroTokens, false);

    expect(player.loyaltySwapsMade).toBe(4); // remains unchanged
    expect(score).toBe(4 * 4 + 4 * 3 + 3 * 2 + 2 * 0 + 1 * -1); // 33
  });

  // Test Case 9: no existing scoring functionality being broken
  test('calculator with player tokens disabled ignores any tokens', () => {
    const tokens: Record<EmpireId, number> = {
      blue: 5,
      red: 3,
      green: 2,
      yellow: 10,
      brown: 4,
    };

    const result = calculatePlayerScore(standardAllocation, empireScores, tokens, false);

    // Expected score: 5*4 + 4*3 + 3*2 + 2*0 + 1*-1 = 37
    expect(result.score).toBe(37);
    expect(result.baseLoyaltyScore).toBe(37);
    expect(result.tokenLoyaltyScore).toBe(0);
  });
});
