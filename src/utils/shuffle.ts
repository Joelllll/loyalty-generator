/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FactionId, EmpireId, LoyaltyId, PlayerAllocation, ShuffleMethodId } from '../types';

// Helper: Fisher-Yates Shuffle
export function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Helper: Calculate difference count (Hamming distance) between two loyalty mappings
export function getDifferenceCount(
  alloc1: Record<LoyaltyId, EmpireId>,
  alloc2: Record<LoyaltyId, EmpireId>
): number {
  const keys: LoyaltyId[] = ['devout', 'dutiful', 'affiliated', 'unallied', 'opposed'];
  let diff = 0;
  for (const key of keys) {
    if (alloc1[key] !== alloc2[key]) {
      diff++;
    }
  }
  return diff;
}

// Helper: Generate a purely random single allocation
function generateRandomSingleAllocation(): Record<LoyaltyId, EmpireId> {
  const empires: EmpireId[] = ['blue', 'red', 'green', 'yellow', 'brown'];
  const shuffled = shuffleArray(empires);
  return {
    devout: shuffled[0],
    dutiful: shuffled[1],
    affiliated: shuffled[2],
    unallied: shuffled[3],
    opposed: shuffled[4],
  };
}

export function generateGameAllocations(
  factions: FactionId[],
  method: ShuffleMethodId
): PlayerAllocation[] {
  const N = factions.length;
  const empiresList: EmpireId[] = ['blue', 'red', 'green', 'yellow', 'brown'];

  let allocations: PlayerAllocation[] = [];

  switch (method) {
    case 'random': {
      // Completely random independently for each player
      allocations = factions.map((factionId) => ({
        factionId,
        loyalties: generateRandomSingleAllocation(),
      }));
      break;
    }

    case 'devout_unique': {
      // Each player has a unique devout empire
      const shuffledEmpiresForDevout = shuffleArray(empiresList);
      allocations = factions.map((factionId, idx) => {
        const devoutEmpire = shuffledEmpiresForDevout[idx];
        const remainingEmpires = empiresList.filter((e) => e !== devoutEmpire);
        const shuffledRemaining = shuffleArray(remainingEmpires);

        return {
          factionId,
          loyalties: {
            devout: devoutEmpire,
            dutiful: shuffledRemaining[0],
            affiliated: shuffledRemaining[1],
            unallied: shuffledRemaining[2],
            opposed: shuffledRemaining[3],
          },
        };
      });
      break;
    }

    case 'devout_opposed_unique': {
      // Devout and Opposed must be unique for each player
      let success = false;
      let devouts: EmpireId[] = [];
      let opposeds: EmpireId[] = [];

      for (let attempt = 0; attempt < 500; attempt++) {
        devouts = shuffleArray(empiresList).slice(0, N);
        opposeds = shuffleArray(empiresList).slice(0, N);

        // Check that devout !== opposed for each player
        let valid = true;
        for (let i = 0; i < N; i++) {
          if (devouts[i] === opposeds[i]) {
            valid = false;
            break;
          }
        }
        if (valid) {
          success = true;
          break;
        }
      }

      // Fallback if loop didn't find (extremely rare)
      if (!success) {
        devouts = ['blue', 'red', 'green', 'yellow'].slice(0, N) as EmpireId[];
        opposeds = ['red', 'green', 'yellow', 'blue'].slice(0, N) as EmpireId[];
      }

      allocations = factions.map((factionId, idx) => {
        const devout = devouts[idx];
        const opposed = opposeds[idx];
        const remaining = empiresList.filter((e) => e !== devout && e !== opposed);
        const shuffledRemaining = shuffleArray(remaining);

        return {
          factionId,
          loyalties: {
            devout,
            dutiful: shuffledRemaining[0],
            affiliated: shuffledRemaining[1],
            unallied: shuffledRemaining[2],
            opposed,
          },
        };
      });
      break;
    }

    case 'balanced_support': {
      // Find the arrangement that minimizes the variance of empire scoring potential
      // Devout (+4), Dutiful (+3), Affiliated (+2), Unallied (0), Opposed (-1)
      const multiplierMap: Record<LoyaltyId, number> = {
        devout: 4,
        dutiful: 3,
        affiliated: 2,
        unallied: 0,
        opposed: -1,
      };

      let bestAllocations: PlayerAllocation[] = [];
      let bestVariance = Infinity;

      // Search space: generate 2000 random setups, find the one with the smallest support variance
      for (let attempt = 0; attempt < 2000; attempt++) {
        const candidate: PlayerAllocation[] = factions.map((factionId) => ({
          factionId,
          loyalties: generateRandomSingleAllocation(),
        }));

        // Calculate empire support scores
        const supportScores: Record<EmpireId, number> = {
          blue: 0,
          red: 0,
          green: 0,
          yellow: 0,
          brown: 0,
        };

        for (const player of candidate) {
          for (const [loyaltyKey, empireId] of Object.entries(player.loyalties)) {
            supportScores[empireId as EmpireId] += multiplierMap[loyaltyKey as LoyaltyId];
          }
        }

        const scores = Object.values(supportScores);
        const maxScore = Math.max(...scores);
        const minScore = Math.min(...scores);
        const range = maxScore - minScore;

        if (range < bestVariance) {
          bestVariance = range;
          bestAllocations = candidate;
        }
      }

      allocations = bestAllocations;
      break;
    }

    case 'teams': {
      // Only valid for 4 players
      if (N !== 4) {
        // Fallback to random
        return generateGameAllocations(factions, 'random');
      }

      // 1. Pick a random empire to be the identical Affiliated for all
      const shuffledAll = shuffleArray(empiresList);
      const affiliatedEmpire = shuffledAll[0];
      const otherFour = shuffledAll.slice(1);

      // 2. Set X and Set Y are chosen from the other four
      const setX = [otherFour[0], otherFour[1]];
      const setY = [otherFour[2], otherFour[3]];

      // Create raw allocations for the 4 player slots (under team rules)
      const rawAllocations: Record<LoyaltyId, EmpireId>[] = [
        // Team 1 Player A
        {
          devout: setX[0],
          dutiful: setX[1],
          affiliated: affiliatedEmpire,
          unallied: setY[0],
          opposed: setY[1],
        },
        // Team 1 Player B
        {
          devout: setX[1],
          dutiful: setX[0],
          affiliated: affiliatedEmpire,
          unallied: setY[1],
          opposed: setY[0],
        },
        // Team 2 Player A
        {
          devout: setY[0],
          dutiful: setY[1],
          affiliated: affiliatedEmpire,
          unallied: setX[0],
          opposed: setX[1],
        },
        // Team 2 Player B
        {
          devout: setY[1],
          dutiful: setY[0],
          affiliated: affiliatedEmpire,
          unallied: setX[1],
          opposed: setX[0],
        },
      ];

      // Shuffle raw allocations so the physical players (factions) are randomly assigned to these teams
      const shuffledRaw = shuffleArray(rawAllocations);

      allocations = factions.map((factionId, idx) => ({
        factionId,
        loyalties: shuffledRaw[idx],
      }));
      break;
    }

    case 'cyclical': {
      // Valid for 3 or 4 players
      if (N < 3 || N > 4) {
        return generateGameAllocations(factions, 'random');
      }

      const shuffledEmpires = shuffleArray(empiresList);

      if (N === 3) {
        // 3 players
        const [E0, E1, E2, E3, E4] = shuffledEmpires;

        // E3 is identical Affiliated, E4 is identical Unallied
        // E0, E1, E2 form cycles for Devout, Dutiful, and Opposed
        const playerLoyalties: Record<LoyaltyId, EmpireId>[] = [
          {
            devout: E0,
            dutiful: E1,
            affiliated: E3,
            unallied: E4,
            opposed: E2,
          },
          {
            devout: E1,
            dutiful: E2,
            affiliated: E3,
            unallied: E4,
            opposed: E0,
          },
          {
            devout: E2,
            dutiful: E0,
            affiliated: E3,
            unallied: E4,
            opposed: E1,
          },
        ];

        // Shuffle allocations across the factions
        const shuffledPlayers = shuffleArray(playerLoyalties);
        allocations = factions.map((factionId, idx) => ({
          factionId,
          loyalties: shuffledPlayers[idx],
        }));
      } else {
        // 4 players
        const [E0, E1, E2, E3, E4] = shuffledEmpires;

        // E4 is identical Affiliated
        // E0, E1, E2, E3 form cycles for Devout -> Opposed and Dutiful -> Unallied
        const playerLoyalties: Record<LoyaltyId, EmpireId>[] = [
          {
            devout: E0,
            dutiful: E1,
            affiliated: E4,
            unallied: E2,
            opposed: E3,
          },
          {
            devout: E1,
            dutiful: E2,
            affiliated: E4,
            unallied: E3,
            opposed: E0,
          },
          {
            devout: E2,
            dutiful: E3,
            affiliated: E4,
            unallied: E0,
            opposed: E1,
          },
          {
            devout: E3,
            dutiful: E0,
            affiliated: E4,
            unallied: E1,
            opposed: E2,
          },
        ];

        const shuffledPlayers = shuffleArray(playerLoyalties);
        allocations = factions.map((factionId, idx) => ({
          factionId,
          loyalties: shuffledPlayers[idx],
        }));
      }
      break;
    }

    case 'min_2_unique':
    case 'min_3_unique':
    case 'min_4_unique': {
      const minUnique = method === 'min_2_unique' ? 2 : method === 'min_3_unique' ? 3 : 4;
      let bestCandidate: PlayerAllocation[] = [];
      let success = false;

      for (let attempt = 0; attempt < 1000; attempt++) {
        const candidate: PlayerAllocation[] = factions.map((factionId) => ({
          factionId,
          loyalties: generateRandomSingleAllocation(),
        }));

        let valid = true;
        for (let i = 0; i < N; i++) {
          for (let j = i + 1; j < N; j++) {
            const diffs = getDifferenceCount(candidate[i].loyalties, candidate[j].loyalties);
            if (diffs < minUnique) {
              valid = false;
              break;
            }
          }
          if (!valid) break;
        }

        if (valid) {
          bestCandidate = candidate;
          success = true;
          break;
        }
      }

      // Fallback if we couldn't find a configuration matching criteria
      if (!success) {
        // If we can't find it, we return the closest or just random
        bestCandidate = factions.map((factionId) => ({
          factionId,
          loyalties: generateRandomSingleAllocation(),
        }));
      }
      allocations = bestCandidate;
      break;
    }

    case 'no_matching_positions': {
      let bestCandidate: PlayerAllocation[] = [];
      let success = false;

      for (let attempt = 0; attempt < 2000; attempt++) {
        const candidate: PlayerAllocation[] = factions.map((factionId) => ({
          factionId,
          loyalties: generateRandomSingleAllocation(),
        }));

        let valid = true;
        for (let i = 0; i < N; i++) {
          for (let j = i + 1; j < N; j++) {
            const diffs = getDifferenceCount(candidate[i].loyalties, candidate[j].loyalties);
            if (diffs !== 5) {
              valid = false;
              break;
            }
          }
          if (!valid) break;
        }

        if (valid) {
          bestCandidate = candidate;
          success = true;
          break;
        }
      }

      if (!success) {
        // Fallback: search for maximum minimum differences
        let bestMinDiff = 0;
        for (let attempt = 0; attempt < 1000; attempt++) {
          const candidate: PlayerAllocation[] = factions.map((factionId) => ({
            factionId,
            loyalties: generateRandomSingleAllocation(),
          }));
          let minDiff = 5;
          for (let i = 0; i < N; i++) {
            for (let j = i + 1; j < N; j++) {
              const diffs = getDifferenceCount(candidate[i].loyalties, candidate[j].loyalties);
              if (diffs < minDiff) minDiff = diffs;
            }
          }
          if (minDiff > bestMinDiff) {
            bestMinDiff = minDiff;
            bestCandidate = candidate;
          }
        }
      }
      allocations = bestCandidate;
      break;
    }

    case 'someone_hates_what_you_love': {
      let success = false;
      let bestCandidate: PlayerAllocation[] = [];

      for (let attempt = 0; attempt < 2000; attempt++) {
        const candidate: PlayerAllocation[] = factions.map((factionId) => ({
          factionId,
          loyalties: generateRandomSingleAllocation(),
        }));

        let valid = true;
        for (let i = 0; i < N; i++) {
          const devout = candidate[i].loyalties.devout;
          let hasHater = false;
          for (let j = 0; j < N; j++) {
            if (i !== j && candidate[j].loyalties.opposed === devout) {
              hasHater = true;
              break;
            }
          }
          if (!hasHater) {
            valid = false;
            break;
          }
        }

        if (valid) {
          bestCandidate = candidate;
          success = true;
          break;
        }
      }

      if (!success) {
        bestCandidate = generateGameAllocations(factions, 'cyclical');
      }
      allocations = bestCandidate;
      break;
    }

    case 'common_enemy': {
      const commonOpposed = empiresList[Math.floor(Math.random() * empiresList.length)];
      const remainingForDevout = empiresList.filter((e) => e !== commonOpposed);
      const shuffledDevouts = shuffleArray(remainingForDevout);

      allocations = factions.map((factionId, idx) => {
        const devout = shuffledDevouts[idx % shuffledDevouts.length];
        const remainingForOther = remainingForDevout.filter((e) => e !== devout);
        const shuffledRemaining = shuffleArray(remainingForOther);

        return {
          factionId,
          loyalties: {
            devout,
            dutiful: shuffledRemaining[0],
            affiliated: shuffledRemaining[1],
            unallied: shuffledRemaining[2],
            opposed: commonOpposed,
          },
        };
      });
      break;
    }

    case 'polarised_empire': {
      const flashpoint = empiresList[Math.floor(Math.random() * empiresList.length)];
      const otherEmpires = empiresList.filter((e) => e !== flashpoint);

      let roles: ('devout' | 'opposed')[] = [];
      if (N === 2) {
        roles = ['devout', 'opposed'];
      } else if (N === 3) {
        roles = ['devout', 'opposed', Math.random() > 0.5 ? 'devout' : 'opposed'];
      } else {
        roles = ['devout', 'devout', 'opposed', 'opposed'];
      }
      roles = shuffleArray(roles);

      allocations = factions.map((factionId, idx) => {
        const role = roles[idx];
        const shuffledOthers = shuffleArray(otherEmpires);

        if (role === 'devout') {
          return {
            factionId,
            loyalties: {
              devout: flashpoint,
              dutiful: shuffledOthers[0],
              affiliated: shuffledOthers[1],
              unallied: shuffledOthers[2],
              opposed: shuffledOthers[3],
            },
          };
        } else {
          return {
            factionId,
            loyalties: {
              devout: shuffledOthers[0],
              dutiful: shuffledOthers[1],
              affiliated: shuffledOthers[2],
              unallied: shuffledOthers[3],
              opposed: flashpoint,
            },
          };
        }
      });
      break;
    }

    case 'hidden_partners': {
      if (N !== 4) {
        return generateGameAllocations(factions, 'random');
      }

      const shuffledDevouts = shuffleArray(empiresList).slice(0, 2);
      const E1 = shuffledDevouts[0];
      const E2 = shuffledDevouts[1];

      const rawPairs = [
        { devout: E1, others: empiresList.filter(e => e !== E1) },
        { devout: E1, others: empiresList.filter(e => e !== E1) },
        { devout: E2, others: empiresList.filter(e => e !== E2) },
        { devout: E2, others: empiresList.filter(e => e !== E2) },
      ];

      const playerBoards = rawPairs.map((p) => {
        const shuffledOthers = shuffleArray(p.others);
        return {
          devout: p.devout,
          dutiful: shuffledOthers[0],
          affiliated: shuffledOthers[1],
          unallied: shuffledOthers[2],
          opposed: shuffledOthers[3],
        };
      });

      const shuffledBoards = shuffleArray(playerBoards);
      allocations = factions.map((factionId, idx) => ({
        factionId,
        loyalties: shuffledBoards[idx],
      }));
      break;
    }

    case 'false_friends': {
      if (N < 3) {
        return generateGameAllocations(factions, 'random');
      }

      const shuffledEmpires = shuffleArray(empiresList);
      const E1 = shuffledEmpires[0];
      const E2 = shuffledEmpires[1];
      const E3 = shuffledEmpires[2];
      const E4 = shuffledEmpires[3];
      const E5 = shuffledEmpires[4];

      const p0Others = [E4, E5];
      const shuffledP0Others = shuffleArray(p0Others);
      const board0 = {
        devout: E1,
        dutiful: E2,
        affiliated: shuffledP0Others[0],
        unallied: shuffledP0Others[1],
        opposed: E3,
      };

      const p1Others = [E4, E5];
      const shuffledP1Others = shuffleArray(p1Others);
      const board1 = {
        devout: E1,
        dutiful: E3,
        affiliated: shuffledP1Others[0],
        unallied: shuffledP1Others[1],
        opposed: E2,
      };

      const playerBoards = [board0, board1];
      for (let i = 2; i < N; i++) {
        playerBoards.push(generateRandomSingleAllocation());
      }

      const shuffledBoards = shuffleArray(playerBoards);
      allocations = factions.map((factionId, idx) => ({
        factionId,
        loyalties: shuffledBoards[idx],
      }));
      break;
    }

    case 'mirror_rivals': {
      const boards: Record<LoyaltyId, EmpireId>[] = [];

      if (N === 2) {
        const b0 = generateRandomSingleAllocation();
        const b1 = {
          devout: b0.opposed,
          dutiful: b0.unallied,
          affiliated: b0.affiliated,
          unallied: b0.dutiful,
          opposed: b0.devout,
        };
        boards.push(b0, b1);
      } else if (N === 3) {
        const b0 = generateRandomSingleAllocation();
        const b1 = {
          devout: b0.opposed,
          dutiful: b0.unallied,
          affiliated: b0.affiliated,
          unallied: b0.dutiful,
          opposed: b0.devout,
        };
        const b2 = generateRandomSingleAllocation();
        boards.push(b0, b1, b2);
      } else {
        const b0 = generateRandomSingleAllocation();
        const b1 = {
          devout: b0.opposed,
          dutiful: b0.unallied,
          affiliated: b0.affiliated,
          unallied: b0.dutiful,
          opposed: b0.devout,
        };
        const b2 = generateRandomSingleAllocation();
        const b3 = {
          devout: b2.opposed,
          dutiful: b2.unallied,
          affiliated: b2.affiliated,
          unallied: b2.dutiful,
          opposed: b2.devout,
        };
        boards.push(b0, b1, b2, b3);
      }

      const shuffledBoards = shuffleArray(boards);
      allocations = factions.map((factionId, idx) => ({
        factionId,
        loyalties: shuffledBoards[idx],
      }));
      break;
    }

    case 'controlled_similarity': {
      let success = false;
      let bestCandidate: PlayerAllocation[] = [];

      for (let attempt = 0; attempt < 2000; attempt++) {
        const candidate: PlayerAllocation[] = factions.map((factionId) => ({
          factionId,
          loyalties: generateRandomSingleAllocation(),
        }));

        let valid = true;
        for (let i = 0; i < N; i++) {
          for (let j = i + 1; j < N; j++) {
            const diffs = getDifferenceCount(candidate[i].loyalties, candidate[j].loyalties);
            if (diffs !== 4) {
              valid = false;
              break;
            }
          }
          if (!valid) break;
        }

        if (valid) {
          bestCandidate = candidate;
          success = true;
          break;
        }
      }

      if (!success) {
        let bestScore = Infinity;
        for (let attempt = 0; attempt < 1000; attempt++) {
          const candidate: PlayerAllocation[] = factions.map((factionId) => ({
            factionId,
            loyalties: generateRandomSingleAllocation(),
          }));
          let score = 0;
          for (let i = 0; i < N; i++) {
            for (let j = i + 1; j < N; j++) {
              const diffs = getDifferenceCount(candidate[i].loyalties, candidate[j].loyalties);
              score += Math.abs(diffs - 4);
            }
          }
          if (score < bestScore) {
            bestScore = score;
            bestCandidate = candidate;
          }
        }
      }
      allocations = bestCandidate;
      break;
    }

    case 'one_wildcard': {
      const baseAllocations = generateGameAllocations(factions, 'devout_opposed_unique');
      const wildcardIndex = Math.floor(Math.random() * N);
      
      allocations = baseAllocations.map((alloc, idx) => {
        if (idx === wildcardIndex) {
          return {
            factionId: alloc.factionId,
            loyalties: generateRandomSingleAllocation(),
          };
        }
        return alloc;
      });
      break;
    }

    case 'rotation': {
      const baseOrder: EmpireId[] = ['blue', 'red', 'green', 'yellow', 'brown'];
      const startingIndex = Math.floor(Math.random() * baseOrder.length);

      allocations = factions.map((factionId, idx) => {
        const playerShift = (startingIndex + idx) % baseOrder.length;
        const playerOrder: EmpireId[] = [];
        for (let j = 0; j < baseOrder.length; j++) {
          playerOrder.push(baseOrder[(playerShift + j) % baseOrder.length]);
        }

        return {
          factionId,
          loyalties: {
            devout: playerOrder[0],
            dutiful: playerOrder[1],
            affiliated: playerOrder[2],
            unallied: playerOrder[3],
            opposed: playerOrder[4],
          },
        };
      });
      break;
    }
  }

  return allocations;
}
