import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  EmpireId,
  LoyaltyId,
  FactionId,
  EMPIRES,
  LOYALTIES,
  FACTIONS,
  GameInstance,
  SHUFFLE_METHODS,
  ShuffleMethodId,
} from '../types';
import {
  calculatePlayerScore,
  calculateFinalRankings,
  getTiebreakMetadata,
  isAllocationChanged,
  InputPlayer,
  RankedPlayerResult,
  ScoreBreakdownItem,
} from '../utils/scoreCalculator';
import {
  AlertTriangle,
  ArrowLeft,
  RotateCcw,
  Plus,
  Compass,
  Flame,
  Trees,
  Crown,
  Anchor,
  Undo2,
  Trash2,
  Lock,
  ChevronDown,
  ChevronUp,
  Award,
  ScrollText,
  TrendingUp,
  Check,
  RefreshCw,
  Gamepad2,
} from 'lucide-react';

interface ScoreCalculatorProps {
  gameInstance: GameInstance;
  selectedFactions: FactionId[];
  selectedMethods: ShuffleMethodId[];
  onBackToGame: () => void;
  onStartNewGame: () => void;

  // Persistent Calculator state passed down from App
  empireScoresRaw: Record<EmpireId, string>;
  setEmpireScoresRaw: React.Dispatch<React.SetStateAction<Record<EmpireId, string>>>;
  playerLoyalties: Record<FactionId, Record<LoyaltyId, EmpireId>> | null;
  setPlayerLoyalties: React.Dispatch<React.SetStateAction<Record<FactionId, Record<LoyaltyId, EmpireId>> | null>>;
  playerLoyaltyHistories: Record<FactionId, Array<Record<LoyaltyId, EmpireId>>>;
  setPlayerLoyaltyHistories: React.Dispatch<React.SetStateAction<Record<FactionId, Array<Record<LoyaltyId, EmpireId>>>>>;
  playerTokensEnabled: boolean;
  setPlayerTokensEnabled: (val: boolean) => void;
  playerTokens: Record<FactionId, Record<EmpireId, string>>;
  setPlayerTokens: React.Dispatch<React.SetStateAction<Record<FactionId, Record<EmpireId, string>>>>;
  playerBonusPoints: Record<FactionId, string>;
  setPlayerBonusPoints: React.Dispatch<React.SetStateAction<Record<FactionId, string>>>;
  playerPenaltyPoints: Record<FactionId, string>;
  setPlayerPenaltyPoints: React.Dispatch<React.SetStateAction<Record<FactionId, string>>>;
  playerLoyaltySwaps: Record<FactionId, string>;
  setPlayerLoyaltySwaps: React.Dispatch<React.SetStateAction<Record<FactionId, string>>>;
  isConfirmed: boolean;
  setIsConfirmed: (val: boolean) => void;
}

const EmpireIcon = ({ id, className }: { id: EmpireId; className: string }) => {
  switch (id) {
    case 'blue':
      return <Compass className={className} />;
    case 'red':
      return <Flame className={className} />;
    case 'green':
      return <Trees className={className} />;
    case 'yellow':
      return <Crown className={className} />;
    case 'brown':
      return <Anchor className={className} />;
  }
};

export const ScoreCalculator: React.FC<ScoreCalculatorProps> = ({
  gameInstance,
  selectedFactions,
  selectedMethods,
  onBackToGame,
  onStartNewGame,
  empireScoresRaw,
  setEmpireScoresRaw,
  playerLoyalties,
  setPlayerLoyalties,
  playerLoyaltyHistories,
  setPlayerLoyaltyHistories,
  playerTokensEnabled,
  setPlayerTokensEnabled,
  playerTokens,
  setPlayerTokens,
  playerBonusPoints,
  setPlayerBonusPoints,
  playerPenaltyPoints,
  setPlayerPenaltyPoints,
  playerLoyaltySwaps,
  setPlayerLoyaltySwaps,
  isConfirmed,
  setIsConfirmed,
}) => {
  // Local state for editing players
  const [editingFactionId, setEditingFactionId] = useState<FactionId | null>(null);
  const [selectedSwapSlot, setSelectedSwapSlot] = useState<LoyaltyId | null>(null);
  const [openMobilePlayer, setOpenMobilePlayer] = useState<FactionId | null>(
    gameInstance.allocations[0]?.factionId || null
  );
  const [expandedBreakdown, setExpandedBreakdown] = useState<Record<FactionId, boolean>>({
    raven: false,
    rat: false,
    spider: false,
    serpent: false,
  });

  // Ensure playerLoyalties are initialized
  useEffect(() => {
    if (!playerLoyalties) {
      const initial: Record<FactionId, Record<LoyaltyId, EmpireId>> = {} as any;
      gameInstance.allocations.forEach((alloc) => {
        initial[alloc.factionId] = { ...alloc.loyalties };
      });
      setPlayerLoyalties(initial);
    }
  }, [gameInstance.allocations, playerLoyalties, setPlayerLoyalties]);

  const loyaltiesMap = playerLoyalties || (() => {
    const initial: Record<FactionId, Record<LoyaltyId, EmpireId>> = {} as any;
    gameInstance.allocations.forEach((alloc) => {
      initial[alloc.factionId] = { ...alloc.loyalties };
    });
    return initial;
  })();

  // Validation functions
  const validateEmpireScore = (val: string): { valid: boolean; msg?: string } => {
    if (val.trim() === '') {
      return { valid: false, msg: 'Required' };
    }
    const num = Number(val);
    if (isNaN(num) || !Number.isInteger(num)) {
      return { valid: false, msg: 'Must be a whole number' };
    }
    if (num < 0) {
      return { valid: false, msg: 'Cannot be negative' };
    }
    return { valid: true };
  };

  const validateNonNegativeInteger = (val: string): { valid: boolean; msg?: string } => {
    if (val.trim() === '') {
      return { valid: true }; // Allowed during typing or empty defaults to 0
    }
    const num = Number(val);
    if (isNaN(num) || !Number.isInteger(num)) {
      return { valid: false, msg: 'Must be a whole number' };
    }
    if (num < 0) {
      return { valid: false, msg: 'Cannot be negative' };
    }
    return { valid: true };
  };

  const allEmpireScoresValid = Object.keys(empireScoresRaw).every((key) => {
    return validateEmpireScore(empireScoresRaw[key as EmpireId]).valid;
  });

  // Parse scores to integers safely
  const parsedEmpireScores = {
    blue: parseInt(empireScoresRaw.blue) || 0,
    red: parseInt(empireScoresRaw.red) || 0,
    green: parseInt(empireScoresRaw.green) || 0,
    yellow: parseInt(empireScoresRaw.yellow) || 0,
    brown: parseInt(empireScoresRaw.brown) || 0,
  };

  // Convert inputs to InputPlayer objects
  const inputPlayers: InputPlayer[] = gameInstance.allocations.map((alloc) => {
    const fid = alloc.factionId;
    const finalAlloc = loyaltiesMap[fid] || alloc.loyalties;
    const bonusStr = playerBonusPoints[fid] || '0';
    const penaltyStr = playerPenaltyPoints[fid] || '0';
    const swapsStr = playerLoyaltySwaps[fid] || '0';
    const parsedBonus = parseInt(bonusStr) || 0;
    const parsedPenalty = parseInt(penaltyStr) || 0;
    const parsedSwaps = parseInt(swapsStr) || 0;

    const tokensRaw = playerTokens[fid] || { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' };
    const tokensByEmpire = {
      blue: parseInt(tokensRaw.blue) || 0,
      red: parseInt(tokensRaw.red) || 0,
      green: parseInt(tokensRaw.green) || 0,
      yellow: parseInt(tokensRaw.yellow) || 0,
      brown: parseInt(tokensRaw.brown) || 0,
    };

    return {
      factionId: fid,
      startingAllocation: alloc.loyalties,
      finalAllocation: finalAlloc,
      tokensByEmpire,
      bonusPoints: parsedBonus,
      penaltyPoints: parsedPenalty,
      loyaltySwapsMade: parsedSwaps,
    };
  });

  // Calculate final rankings if valid
  const rankingsResult = allEmpireScoresValid
    ? calculateFinalRankings(inputPlayers, parsedEmpireScores, playerTokensEnabled)
    : [];

  // Log completed game results for statistics inspection whenever rankings update
  useEffect(() => {
    if (allEmpireScoresValid && rankingsResult.length > 0) {
      const selectedShuffleNames = selectedMethods.map(
        (id) => SHUFFLE_METHODS.find((m) => m.id === id)?.name ?? id
      );
      const chosenShuffleName =
        SHUFFLE_METHODS.find((m) => m.id === gameInstance.chosenMethod)?.name ??
        gameInstance.chosenMethod;

      const tiebreakMeta = getTiebreakMetadata(rankingsResult);

      const completedGameResult = {
        gameId: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `game-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        playerCount: selectedFactions.length,
        selectedShuffleMethods: selectedShuffleNames,
        chosenShuffleMethod: chosenShuffleName,
        startingPlayer: gameInstance.startingPlayer,
        empireScores: parsedEmpireScores,
        playerTokensEnabled,
        highestScoreTied: tiebreakMeta.highestScoreTied,
        winnerPlayerId: tiebreakMeta.winnerPlayerId,
        winnerResolution: tiebreakMeta.winnerResolution,
        unresolvedWinnerPlayerIds: tiebreakMeta.unresolvedWinnerPlayerIds,
        players: rankingsResult.map((pr) => ({
          faction: pr.factionId,
          startingAllocation: pr.startingAllocation,
          finalAllocation: pr.finalAllocation,
          allocationChanged: pr.allocationChanged,
          tokensByEmpire: pr.tokensByEmpire,
          baseLoyaltyScore: pr.baseLoyaltyScore,
          tokenLoyaltyScore: pr.tokenLoyaltyScore,
          calculatedLoyaltyScore: pr.calculatedLoyaltyScore,
          bonusPoints: pr.bonusPoints,
          penaltyPoints: pr.penaltyPoints,
          loyaltySwapsMade: pr.loyaltySwapsMade,
          finalScore: pr.finalScore,
          rank: pr.rank,
          tied: pr.tied,
        })),
        appVersion: '1.4.0',
        completedAt: new Date().toISOString(),
      };

      console.log('--- COMPLETED GAME RESULT OBJECT ---');
      console.log(JSON.stringify(completedGameResult, null, 2));
      console.log('------------------------------------');
    }
  }, [allEmpireScoresValid, empireScoresRaw, playerLoyalties, playerTokensEnabled, playerTokens, playerBonusPoints, playerPenaltyPoints, playerLoyaltySwaps, rankingsResult]);

  // Swapping loyalties action handlers
  const handleStartEditLoyalties = (fid: FactionId) => {
    setEditingFactionId(fid);
    setSelectedSwapSlot(null);
  };

  const handleSelectSwapSlot = (fid: FactionId, lid: LoyaltyId) => {
    if (selectedSwapSlot === null) {
      setSelectedSwapSlot(lid);
    } else if (selectedSwapSlot === lid) {
      setSelectedSwapSlot(null);
    } else {
      // Swap elements!
      const current = { ...(loyaltiesMap[fid] || gameInstance.allocations.find((a) => a.factionId === fid)!.loyalties) };
      const previousAlloc = { ...current };

      // Empire in slot A and B
      const empireA = current[selectedSwapSlot];
      const empireB = current[lid];

      current[selectedSwapSlot] = empireB;
      current[lid] = empireA;

      // Update states
      setPlayerLoyalties((prev) => ({
        ...(prev || {}),
        [fid]: current,
      } as any));

      setPlayerLoyaltyHistories((prev) => {
        const historyList = prev[fid] ? [...prev[fid]] : [];
        return {
          ...prev,
          [fid]: [...historyList, previousAlloc],
        };
      });

      // Automatically increment loyalty swaps made
      setPlayerLoyaltySwaps((prev) => {
        const currentCount = parseInt(prev[fid] || '0') || 0;
        return {
          ...prev,
          [fid]: String(currentCount + 1),
        };
      });

      setSelectedSwapSlot(null);
    }
  };

  const handleUndoSwap = (fid: FactionId) => {
    const historyList = playerLoyaltyHistories[fid] ? [...playerLoyaltyHistories[fid]] : [];
    if (historyList.length === 0) return;

    const previousAlloc = historyList[historyList.length - 1];
    const newHistory = historyList.slice(0, -1);

    setPlayerLoyalties((prev) => ({
      ...(prev || {}),
      [fid]: previousAlloc,
    } as any));

    setPlayerLoyaltyHistories((prev) => ({
      ...prev,
      [fid]: newHistory,
    }));

    // Automatically decrement loyalty swaps made
    setPlayerLoyaltySwaps((prev) => {
      const currentCount = parseInt(prev[fid] || '0') || 0;
      return {
        ...prev,
        [fid]: String(Math.max(0, currentCount - 1)),
      };
    });

    setSelectedSwapSlot(null);
  };

  const handleResetToStarting = (fid: FactionId) => {
    const startingAlloc = gameInstance.allocations.find((a) => a.factionId === fid)!.loyalties;

    setPlayerLoyalties((prev) => ({
      ...(prev || {}),
      [fid]: { ...startingAlloc },
    } as any));

    setPlayerLoyaltyHistories((prev) => ({
      ...prev,
      [fid]: [],
    }));

    setPlayerLoyaltySwaps((prev) => ({
      ...prev,
      [fid]: '0',
    }));

    setSelectedSwapSlot(null);
  };

  const handleDoneEditing = () => {
    setEditingFactionId(null);
    setSelectedSwapSlot(null);
  };

  const handleSetLoyaltyUnchanged = (fid: FactionId) => {
    const startingAlloc = gameInstance.allocations.find((a) => a.factionId === fid)!.loyalties;
    setPlayerLoyalties((prev) => ({
      ...(prev || {}),
      [fid]: { ...startingAlloc },
    } as any));

    setPlayerLoyaltyHistories((prev) => ({
      ...prev,
      [fid]: [],
    }));

    setEditingFactionId(null);
    setSelectedSwapSlot(null);
  };

  // Reset Calculator Action
  const handleResetCalculator = () => {
    const confirmReset = window.confirm(
      'Are you sure you want to reset the calculator? Your entered scores, tokens, swaps, and bonus/penalty adjustments will be cleared. The generated game itself will not be changed.'
    );
    if (!confirmReset) return;

    setEmpireScoresRaw({
      blue: '',
      red: '',
      green: '',
      yellow: '',
      brown: '',
    });

    const resetLoyalties: Record<FactionId, Record<LoyaltyId, EmpireId>> = {} as any;
    gameInstance.allocations.forEach((alloc) => {
      resetLoyalties[alloc.factionId] = { ...alloc.loyalties };
    });
    setPlayerLoyalties(resetLoyalties);

    setPlayerLoyaltyHistories({
      raven: [],
      rat: [],
      spider: [],
      serpent: [],
    });

    setPlayerTokensEnabled(false);
    setPlayerTokens({
      raven: { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' },
      rat: { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' },
      spider: { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' },
      serpent: { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' },
    });

    setPlayerBonusPoints({
      raven: '0',
      rat: '0',
      spider: '0',
      serpent: '0',
    });

    setPlayerPenaltyPoints({
      raven: '0',
      rat: '0',
      spider: '0',
      serpent: '0',
    });

    setEditingFactionId(null);
    setSelectedSwapSlot(null);
  };

  // Styles for empire cards inside the calculator
  const getEmpireColorStyle = (id: EmpireId) => {
    switch (id) {
      case 'blue':
        return {
          bg: 'bg-gradient-to-r from-blue-600 to-indigo-800 border-blue-400/30 text-white',
          badge: 'bg-blue-500/10 text-blue-300 border-blue-500/20',
          inputBg: 'bg-blue-950/40 focus-within:border-blue-400 border-blue-900/40',
          text: 'text-blue-100',
        };
      case 'red':
        return {
          bg: 'bg-gradient-to-r from-rose-600 to-red-800 border-rose-400/30 text-white',
          badge: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
          inputBg: 'bg-rose-950/40 focus-within:border-rose-400 border-rose-900/40',
          text: 'text-rose-100',
        };
      case 'green':
        return {
          bg: 'bg-gradient-to-r from-emerald-600 to-teal-800 border-emerald-400/30 text-white',
          badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
          inputBg: 'bg-emerald-950/40 focus-within:border-emerald-400 border-emerald-900/40',
          text: 'text-emerald-100',
        };
      case 'yellow':
        return {
          bg: 'bg-gradient-to-r from-amber-500 to-yellow-500 border-amber-300/40 text-zinc-950',
          badge: 'bg-black/10 text-amber-950 border-amber-950/20',
          inputBg: 'bg-amber-950/15 focus-within:border-amber-500 border-amber-900/20',
          text: 'text-amber-950 font-bold',
        };
      case 'brown':
        return {
          bg: 'bg-gradient-to-r from-amber-800 to-amber-950 border-amber-600/30 text-white',
          badge: 'bg-amber-900/10 text-amber-500 border-amber-900/20',
          inputBg: 'bg-amber-950/30 focus-within:border-amber-600 border-amber-900/20',
          text: 'text-amber-200',
        };
    }
  };

  // Warning screen if not confirmed
  if (!isConfirmed) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        className="max-w-md mx-auto py-8 px-4"
        id="scoring-warning-container"
      >
        <div className="bg-zinc-900/90 border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-6 text-center">
          <div className="inline-flex p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-full shadow-lg shadow-rose-950/15">
            <AlertTriangle className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-extrabold tracking-tight text-zinc-100">
              End Game Scoring Warning
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Only continue when the game has ended. This screen reveals all players’ loyalties.
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsConfirmed(true)}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-zinc-950 font-extrabold uppercase py-3.5 px-6 rounded-xl shadow-lg transition-all cursor-pointer text-xs tracking-wider"
              id="confirm-scoring-btn"
            >
              <Lock className="w-4 h-4" />
              <span>Confirm &amp; Reveal All</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={onBackToGame}
              className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold py-3 px-6 rounded-xl border border-zinc-700/50 transition-all cursor-pointer text-xs"
              id="back-to-game-warning-btn"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Game</span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.25 }}
      className="space-y-8 pb-12"
      id="scoring-calculator-main"
    >
      {/* HEADER CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-black tracking-tight text-zinc-100">
            End Game Scoring
          </h2>
          <p className="text-xs text-zinc-500">
            Enter city counts and verify player loyalties to tabulate final ranks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onBackToGame}
            className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-semibold py-2 px-3.5 rounded-lg border border-zinc-800/80 text-xs transition-all cursor-pointer"
            id="btn-back-to-game"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Game</span>
          </button>
          <button
            onClick={handleResetCalculator}
            className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-rose-400 font-semibold py-2 px-3.5 rounded-lg border border-zinc-800/80 text-xs transition-all cursor-pointer"
            id="btn-reset-calculator"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Calculator</span>
          </button>
        </div>
      </div>

      {/* STEP 1: EMPIRE SCORE INPUTS */}
      <div className="space-y-4" id="section-empire-scores">
        <div className="space-y-1">
          <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-zinc-900 text-amber-400 border border-zinc-800 flex items-center justify-center text-[10px] font-sans font-black">1</span>
            <span>Empire Board Scores (City Counts)</span>
          </h3>
          <p className="text-xs text-zinc-400 pl-7">
            Enter the final count of controlled cities for each empire on the board.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pl-0 md:pl-7">
          {(['blue', 'red', 'green', 'yellow', 'brown'] as EmpireId[]).map((eid) => {
            const val = empireScoresRaw[eid];
            const validation = validateEmpireScore(val);
            const style = getEmpireColorStyle(eid);
            const isYellow = eid === 'yellow';

            return (
              <div
                key={eid}
                className={`p-3.5 rounded-xl border ${style.bg} flex flex-col justify-between gap-3 shadow-md`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-tight truncate">
                    {EMPIRES[eid].name.replace(' Empire', '')}
                  </span>
                  <EmpireIcon id={eid} className={`w-4 h-4 ${isYellow ? 'text-zinc-950' : 'text-zinc-200'}`} />
                </div>

                <div className="space-y-1">
                  <div className={`flex items-center rounded-lg border p-1 ${style.inputBg} transition-colors`}>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={val}
                      id={`input-score-${eid}`}
                      onChange={(e) => {
                        // Accept only numeric characters or empty
                        const cleaned = e.target.value.replace(/[^0-9]/g, '');
                        setEmpireScoresRaw((prev) => ({
                          ...prev,
                          [eid]: cleaned,
                        }));
                      }}
                      placeholder="0"
                      className={`w-full bg-transparent text-center font-extrabold text-xl focus:outline-none ${isYellow ? 'text-zinc-950 placeholder-zinc-700/60' : 'text-white placeholder-white/30'}`}
                    />
                  </div>
                  {!validation.valid && (
                    <span className={`text-[10px] font-medium block text-center ${isYellow ? 'text-zinc-900' : 'text-rose-300'}`}>
                      {validation.msg}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Game-level Option */}
        <div className="flex items-center gap-3 pl-0 md:pl-7 pt-2">
          <label className="flex items-center gap-2.5 cursor-pointer select-none bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800/80 px-4 py-2.5 rounded-xl transition-all shadow-md">
            <input
              type="checkbox"
              id="checkbox-player-tokens"
              checked={playerTokensEnabled}
              onChange={(e) => setPlayerTokensEnabled(e.target.checked)}
              className="w-4 h-4 rounded border-zinc-800 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-950 bg-zinc-950"
            />
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-zinc-200 block">Include player tokens on empires</span>
              <span className="text-[10px] text-zinc-500 block leading-tight">Enables inputting individual players' tokens to increase empire value.</span>
            </div>
          </label>
        </div>
      </div>

      {/* STEP 2: PLAYER FINAL LOYALTIES & ADJUSTMENTS */}
      <div className="space-y-4" id="section-players-loyalties">
        <div className="space-y-1">
          <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-zinc-900 text-amber-400 border border-zinc-800 flex items-center justify-center text-[10px] font-sans font-black">2</span>
            <span>Player Final Loyalties &amp; Score Modifiers</span>
          </h3>
          <p className="text-xs text-zinc-400 pl-7">
            Verify if each faction swapped any loyalty positions during end-game scoring, and add adjustments.
          </p>
        </div>

        <div className="space-y-4 pl-0 md:pl-7">
          {gameInstance.allocations.map((alloc) => {
            const fid = alloc.factionId;
            const faction = FACTIONS[fid];
            const finalAlloc = loyaltiesMap[fid] || alloc.loyalties;
            const hasChanged = isAllocationChanged(alloc.loyalties, finalAlloc);
            const isEditing = editingFactionId === fid;
            
            const bonusPointsStr = playerBonusPoints[fid] || '0';
            const penaltyPointsStr = playerPenaltyPoints[fid] || '0';
            const parsedBonus = parseInt(bonusPointsStr) || 0;
            const parsedPenalty = parseInt(penaltyPointsStr) || 0;

            const tokensRaw = playerTokens[fid] || { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' };
            const parsedTokens = {
              blue: parseInt(tokensRaw.blue) || 0,
              red: parseInt(tokensRaw.red) || 0,
              green: parseInt(tokensRaw.green) || 0,
              yellow: parseInt(tokensRaw.yellow) || 0,
              brown: parseInt(tokensRaw.brown) || 0,
            };

            // Calculate live score for this player if empire scores are validated
            const playerScoreResult = calculatePlayerScore(finalAlloc, parsedEmpireScores, parsedTokens, playerTokensEnabled);

            return (
              <div
                key={fid}
                className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-lg"
                id={`player-scoring-card-${fid}`}
              >
                {/* Player header */}
                <div className={`p-4 bg-gradient-to-br ${faction.themeColor} flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5`}>
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-black/20 ${fid === 'raven' ? 'text-zinc-900' : 'text-white'}`}>
                      {faction.iconName === 'Bird' ? <Compass className="w-5 h-5" /> : <Flame className="w-5 h-5" />}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm tracking-tight">
                        {faction.name}
                      </h4>
                      <p className={`text-[10px] ${fid === 'raven' ? 'text-zinc-800' : 'text-zinc-300'}`}>
                        Starting player sequence alignment Companion
                      </p>
                    </div>
                  </div>

                  {/* Loyalty Status and Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {hasChanged ? (
                      <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${fid === 'raven' ? 'bg-zinc-900/10 border-zinc-900/20 text-zinc-900' : 'bg-amber-500/10 border-amber-500/20 text-amber-400'}`}>
                        Loyalty Swapped
                      </span>
                    ) : (
                      <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${fid === 'raven' ? 'bg-zinc-900/10 border-zinc-900/20 text-zinc-800' : 'bg-zinc-800/80 border-zinc-700/50 text-zinc-400'}`}>
                        Unchanged Loyalties
                      </span>
                    )}

                    {!isEditing ? (
                      <button
                        onClick={() => handleStartEditLoyalties(fid)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-lg border shadow-sm transition-all cursor-pointer ${fid === 'raven' ? 'bg-zinc-950 text-white border-zinc-800 hover:bg-zinc-900' : 'bg-white text-zinc-950 border-white/10 hover:bg-zinc-100'}`}
                      >
                        Change Loyalties
                      </button>
                    ) : (
                      <button
                        onClick={() => handleSetLoyaltyUnchanged(fid)}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${fid === 'raven' ? 'bg-zinc-900/10 text-zinc-900 border-zinc-900/20 hover:bg-zinc-900/20' : 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700'}`}
                      >
                        Reset to Unchanged
                      </button>
                    )}
                  </div>
                </div>

                {/* Player Card Content */}
                <div className="p-4 sm:p-5 space-y-6">
                  {/* EDIT MODE vs VIEW MODE */}
                  {isEditing ? (
                    <div className="space-y-4 bg-zinc-950/40 p-4 rounded-xl border border-zinc-800/40" id={`edit-loyalties-${fid}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-amber-400 flex items-center gap-1">
                            <span>Interactive Loyalty Re-alignment Mode</span>
                          </p>
                          <p className="text-[10px] text-zinc-500 leading-normal">
                            Tap any two loyalty cards to swap their assignments. You can undo swaps or reset back to starting at any time.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            disabled={(playerLoyaltyHistories[fid]?.length ?? 0) === 0}
                            onClick={() => handleUndoSwap(fid)}
                            className="flex items-center gap-1 text-[11px] font-bold bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:hover:bg-zinc-900 text-zinc-300 px-2.5 py-1.5 rounded border border-zinc-800 cursor-pointer"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            <span>Undo Swap</span>
                          </button>
                          <button
                            onClick={() => handleResetToStarting(fid)}
                            className="flex items-center gap-1 text-[11px] font-bold bg-zinc-900 hover:bg-zinc-800 text-rose-400 px-2.5 py-1.5 rounded border border-zinc-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Reset</span>
                          </button>
                          <button
                            onClick={handleDoneEditing}
                            className="flex items-center gap-1 text-[11px] font-extrabold bg-emerald-500 text-zinc-950 px-3 py-1.5 rounded hover:bg-emerald-400 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Done</span>
                          </button>
                        </div>
                      </div>

                      {/* Swap Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                        {['devout', 'dutiful', 'affiliated', 'unallied', 'opposed'].map((lid) => {
                          const loyaltyId = lid as LoyaltyId;
                          const l = LOYALTIES[loyaltyId];
                          const eid = finalAlloc[loyaltyId];
                          const empire = EMPIRES[eid];
                          const isSelected = selectedSwapSlot === loyaltyId;
                          const style = getEmpireColorStyle(eid);
                          const isYellow = eid === 'yellow';

                          return (
                            <button
                              key={loyaltyId}
                              type="button"
                              onClick={() => handleSelectSwapSlot(fid, loyaltyId)}
                              className={`flex flex-col justify-between text-left p-3 rounded-xl border transition-all cursor-pointer select-none relative h-28 ${style.bg} ${isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-zinc-950 scale-[1.02] shadow-xl' : 'shadow-md opacity-90 hover:opacity-100 hover:scale-[1.01]'}`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className={`text-[9px] uppercase font-mono tracking-wider px-1.5 py-0.5 rounded ${style.badge}`}>
                                  {l.name}
                                </span>
                                <span className={`text-[10px] font-mono font-bold ${isYellow ? 'text-zinc-900' : 'text-zinc-300'}`}>
                                  {l.multiplier > 0 ? `+${l.multiplier}` : l.multiplier}
                                </span>
                              </div>

                              <div className="mt-auto space-y-0.5">
                                <p className={`font-bold text-xs tracking-tight ${isYellow ? 'text-zinc-950' : 'text-white'} truncate`}>
                                  {empire.name.replace(' Empire', '')}
                                </p>
                                <p className={`text-[9px] ${isYellow ? 'text-zinc-800/80' : 'text-zinc-300/80'} truncate flex items-center gap-1`}>
                                  <EmpireIcon id={eid} className="w-3 h-3" />
                                  <span>{empire.animal}</span>
                                </p>
                              </div>

                              {isSelected && (
                                <div className="absolute inset-0 bg-white/10 rounded-xl animate-pulse border border-white" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Display loyalties (View mode) */
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                          Current Loyalties
                        </span>
                        {hasChanged && (
                          <span className="text-[9px] font-mono text-zinc-500 italic">
                            (Modified from starting)
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-5 gap-2">
                        {['devout', 'dutiful', 'affiliated', 'unallied', 'opposed'].map((lid) => {
                          const loyaltyId = lid as LoyaltyId;
                          const l = LOYALTIES[loyaltyId];
                          const eid = finalAlloc[loyaltyId];
                          const empire = EMPIRES[eid];
                          const style = getEmpireColorStyle(eid);
                          const isYellow = eid === 'yellow';

                          return (
                            <div
                              key={loyaltyId}
                              className={`p-2.5 rounded-lg border shadow-sm flex flex-col justify-between h-20 ${style.bg}`}
                            >
                              <div className="flex items-center justify-between">
                                <span className={`text-[8px] uppercase font-mono tracking-wider px-1 py-0.2 rounded ${style.badge}`}>
                                  {l.name}
                                </span>
                                <span className={`text-[9px] font-mono ${isYellow ? 'text-zinc-950' : 'text-zinc-300'}`}>
                                  {l.multiplier > 0 ? `+${l.multiplier}` : l.multiplier}
                                </span>
                              </div>
                              <div className="mt-auto">
                                <p className={`font-bold text-[10px] tracking-tight ${isYellow ? 'text-zinc-950' : 'text-white'} truncate`}>
                                  {empire.name.replace(' Empire', '')}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Player Tokens on board section (Only shown if playerTokensEnabled is true) */}
                  {playerTokensEnabled && (
                    <div className="space-y-3 bg-zinc-950/20 p-4 rounded-xl border border-zinc-800/40">
                      <p className="text-xs font-bold text-zinc-400">
                        Player Tokens on Empires
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {(['blue', 'red', 'green', 'yellow', 'brown'] as EmpireId[]).map((eid) => {
                          const val = playerTokens[fid]?.[eid] || '0';
                          const validation = validateNonNegativeInteger(val);
                          const style = getEmpireColorStyle(eid);
                          const isYellow = eid === 'yellow';

                          return (
                            <div
                              key={eid}
                              className={`p-2.5 rounded-xl border ${style.bg} flex flex-col justify-between gap-2 shadow-sm`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold tracking-tight truncate">
                                  {EMPIRES[eid].name.replace(' Empire', '')}
                                </span>
                                <EmpireIcon id={eid} className={`w-3.5 h-3.5 ${isYellow ? 'text-zinc-950' : 'text-zinc-200'}`} />
                              </div>

                              <div className="space-y-1">
                                <div className={`flex items-center rounded-lg border p-0.5 ${style.inputBg} transition-colors`}>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    value={val}
                                    id={`input-token-${fid}-${eid}`}
                                    onChange={(e) => {
                                      const cleaned = e.target.value.replace(/[^0-9]/g, '');
                                      setPlayerTokens((prev) => ({
                                        ...prev,
                                        [fid]: {
                                          ...(prev[fid] || {}),
                                          [eid]: cleaned,
                                        }
                                      }));
                                    }}
                                    placeholder="0"
                                    className={`w-full bg-transparent text-center font-extrabold text-xs focus:outline-none ${isYellow ? 'text-zinc-950 placeholder-zinc-700/60' : 'text-white placeholder-white/30'}`}
                                  />
                                </div>
                                {!validation.valid && (
                                  <span className={`text-[9px] font-medium block text-center ${isYellow ? 'text-zinc-900' : 'text-rose-300'}`}>
                                    {validation.msg}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Live Breakdown Section */}
                  <div className="bg-zinc-950/20 rounded-xl border border-zinc-800/50 overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedBreakdown((prev) => ({
                          ...prev,
                          [fid]: !prev[fid],
                        }))
                      }
                      className="w-full flex items-center justify-between p-3 bg-zinc-900/25 hover:bg-zinc-900/40 text-xs font-semibold text-zinc-300 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Score Calculation Breakdown</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono">
                        <span className="text-zinc-400">Subtotal:</span>
                        <span className="text-sm font-bold text-white">{playerScoreResult.score}</span>
                        {expandedBreakdown[fid] ? (
                          <ChevronUp className="w-4 h-4 text-zinc-500" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-zinc-500" />
                        )}
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {expandedBreakdown[fid] && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: 'auto' }}
                          exit={{ height: 0 }}
                          className="overflow-hidden bg-zinc-950/40 border-t border-zinc-800/40 text-[11px]"
                        >
                          <div className="p-3.5 space-y-2 font-mono">
                            {playerScoreResult.breakdown.map((item) => {
                              return (
                                <div
                                  key={item.loyaltyId}
                                  className="flex items-center justify-between text-zinc-400"
                                >
                                  <span>
                                    {playerTokensEnabled ? (
                                      <span>
                                        {item.empireName}: (<span className="text-zinc-300">{item.scoreValue}</span> cities + <span className="text-amber-400 font-bold">{item.tokensValue}</span> tokens) × {item.loyaltyName} {item.multiplier}
                                      </span>
                                    ) : (
                                      <span>
                                        {item.empireName}: <span className="text-zinc-300">{item.scoreValue}</span> cities × {item.loyaltyName} {item.multiplier}
                                      </span>
                                    )}
                                  </span>
                                  <span className="text-zinc-200">
                                    <span className={item.calculated < 0 ? 'text-rose-400' : item.calculated > 0 ? 'text-emerald-400 font-bold' : 'text-zinc-500'}>
                                      {item.calculated}
                                    </span>
                                  </span>
                                </div>
                              );
                            })}
                            <div className="border-t border-zinc-800/60 pt-2 flex items-center justify-between text-xs font-bold text-white">
                              <span>Calculated Score Subtotal</span>
                              <span>{playerScoreResult.score}</span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Manual Score Adjustment & Final Row */}
                  <div className="flex flex-col md:flex-row items-stretch md:items-start justify-between gap-6 pt-2">
                    {/* Bonus, Penalty & Loyalty Swaps Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 max-w-2xl">
                      {/* Bonus Points */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-emerald-400">
                          Bonus Points (+)
                        </label>
                        <div className="flex items-center gap-2">
                          <div className="bg-zinc-950/40 border border-zinc-800 focus-within:border-emerald-500/50 rounded-lg p-1 w-28 flex items-center justify-between">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              value={bonusPointsStr}
                              id={`input-bonus-${fid}`}
                              onChange={(e) => {
                                const cleaned = e.target.value.replace(/[^0-9]/g, '');
                                setPlayerBonusPoints((prev) => ({
                                  ...prev,
                                  [fid]: cleaned,
                                }));
                              }}
                              placeholder="0"
                              className="w-full bg-transparent text-center font-extrabold text-sm focus:outline-none text-emerald-400 placeholder-zinc-700"
                            />
                          </div>
                          {!validateNonNegativeInteger(bonusPointsStr).valid && (
                            <span className="text-[10px] text-rose-400 font-medium leading-none">
                              {validateNonNegativeInteger(bonusPointsStr).msg}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Penalty Points */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-rose-400">
                          Penalty Points (-)
                        </label>
                        <div className="flex items-center gap-2">
                          <div className="bg-zinc-950/40 border border-zinc-800 focus-within:border-rose-500/50 rounded-lg p-1 w-28 flex items-center justify-between">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              value={penaltyPointsStr}
                              id={`input-penalty-${fid}`}
                              onChange={(e) => {
                                const cleaned = e.target.value.replace(/[^0-9]/g, '');
                                setPlayerPenaltyPoints((prev) => ({
                                  ...prev,
                                  [fid]: cleaned,
                                }));
                              }}
                              placeholder="0"
                              className="w-full bg-transparent text-center font-extrabold text-sm focus:outline-none text-rose-400 placeholder-zinc-700"
                            />
                          </div>
                          {!validateNonNegativeInteger(penaltyPointsStr).valid && (
                            <span className="text-[10px] text-rose-400 font-medium leading-none">
                              {validateNonNegativeInteger(penaltyPointsStr).msg}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Loyalty Swaps Made */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-amber-400" id={`label-swaps-${fid}`}>
                          Loyalty Swaps Made
                        </label>
                        <div className="flex items-center gap-2">
                          <div className="bg-zinc-950/40 border border-zinc-800 focus-within:border-amber-500/50 rounded-lg p-1 w-32 flex items-center justify-between gap-1.5">
                            <button
                              type="button"
                              id={`btn-swaps-minus-${fid}`}
                              onClick={() => {
                                const current = parseInt(playerLoyaltySwaps[fid] || '0') || 0;
                                const next = Math.max(0, current - 1);
                                setPlayerLoyaltySwaps((prev) => ({
                                  ...prev,
                                  [fid]: String(next),
                                }));
                              }}
                              className="w-7 h-7 flex items-center justify-center rounded-md bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer text-sm font-bold select-none"
                            >
                              -
                            </button>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              value={playerLoyaltySwaps[fid] || '0'}
                              id={`input-swaps-${fid}`}
                              onChange={(e) => {
                                const cleaned = e.target.value.replace(/[^0-9]/g, '');
                                setPlayerLoyaltySwaps((prev) => ({
                                  ...prev,
                                  [fid]: cleaned,
                                }));
                              }}
                              placeholder="0"
                              className="w-full bg-transparent text-center font-extrabold text-sm focus:outline-none text-amber-400 placeholder-zinc-700"
                            />
                            <button
                              type="button"
                              id={`btn-swaps-plus-${fid}`}
                              onClick={() => {
                                const current = parseInt(playerLoyaltySwaps[fid] || '0') || 0;
                                const next = current + 1;
                                setPlayerLoyaltySwaps((prev) => ({
                                  ...prev,
                                  [fid]: String(next),
                                }));
                              }}
                              className="w-7 h-7 flex items-center justify-center rounded-md bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer text-sm font-bold select-none"
                            >
                              +
                            </button>
                          </div>
                          {!validateNonNegativeInteger(playerLoyaltySwaps[fid] || '0').valid && (
                            <span className="text-[10px] text-rose-400 font-medium leading-none">
                              {validateNonNegativeInteger(playerLoyaltySwaps[fid] || '0').msg}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Grand Total */}
                    <div className="bg-zinc-950/60 border border-zinc-800 px-5 py-4 rounded-xl flex items-center gap-4 text-right justify-between sm:justify-end min-w-[200px] self-stretch md:self-auto">
                      <div className="space-y-0.5 text-left md:text-right">
                        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider leading-none">
                          Final Score
                        </p>
                        <div className="flex items-center gap-1 text-xs text-zinc-400 font-mono">
                          <span>{playerScoreResult.score}</span>
                          <span className="text-emerald-400">+{parsedBonus}</span>
                          <span className="text-rose-400">-{parsedPenalty}</span>
                        </div>
                      </div>
                      <span className="text-3xl font-black text-amber-400 font-sans">
                        {playerScoreResult.score + parsedBonus - parsedPenalty}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* STEP 3: RESULTS TABLE (Only shows if valid) */}
      <div className="space-y-4" id="section-scoring-results">
        <div className="space-y-1">
          <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-zinc-900 text-amber-400 border border-zinc-800 flex items-center justify-center text-[10px] font-sans font-black">3</span>
            <span>Final Match Rankings &amp; Summary</span>
          </h3>
          <p className="text-xs text-zinc-400 pl-7">
            Tabulations are calculated automatically based on empire scores and validated parameters.
          </p>
        </div>

        <div className="pl-0 md:pl-7">
          {allEmpireScoresValid ? (
            <div className="space-y-5" id="rankings-table-container">
              {/* Leaderboard Cards */}
              <div className="space-y-3">
                {(() => {
                  const tiebreakMeta = getTiebreakMetadata(rankingsResult);
                  if (tiebreakMeta.winnerResolution === 'empire_cards_required') {
                    return (
                      <div className="bg-rose-950/20 border border-rose-800/40 p-4 rounded-xl flex items-start gap-3 text-rose-300" id="tiebreak-unresolved-alert">
                        <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="text-xs font-bold uppercase tracking-wider text-rose-200">
                            Tiebreak Unresolved
                          </p>
                          <p className="text-xs text-rose-300/90 leading-relaxed">
                            Still tied: the tied player with the most empire cards in hand is the winner.
                          </p>
                        </div>
                      </div>
                    );
                  }
                  return null;
                })()}

                {rankingsResult.map((p, idx) => {
                  const faction = FACTIONS[p.factionId];
                  let rankPrefix = 'th';
                  if (p.rank === 1) rankPrefix = 'st';
                  else if (p.rank === 2) rankPrefix = 'nd';
                  else if (p.rank === 3) rankPrefix = 'rd';

                  return (
                    <motion.div
                      key={p.factionId}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className={`relative overflow-hidden p-4 rounded-2xl border ${p.rank === 1 && p.winnerStatus.includes('Winner') && !p.winnerStatus.includes('unresolved') ? 'bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-zinc-900 border-amber-500/30 shadow-lg shadow-amber-950/5' : 'bg-zinc-900/50 border-zinc-800'} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
                      id={`rank-card-${p.factionId}`}
                    >
                      {/* Left: Rank Badge and Faction Name */}
                      <div className="flex items-center gap-4">
                        {/* Rank Badge */}
                        <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center font-bold ${p.rank === 1 && p.winnerStatus.includes('Winner') && !p.winnerStatus.includes('unresolved') ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/15' : 'bg-zinc-800 text-zinc-300'} flex-shrink-0`}>
                          <span className="text-lg leading-none font-black">{p.rank}</span>
                          <span className="text-[8px] uppercase tracking-wider font-mono -mt-0.5">{rankPrefix}</span>
                        </div>
 
                        {/* Faction Title */}
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-zinc-100">
                              {faction.name}
                            </h4>
                            {p.tied && (
                              <span className="text-[9px] bg-zinc-800 border border-zinc-700 text-zinc-400 px-1.5 py-0.2 rounded font-mono">
                                TIED
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-zinc-500">
                            <span className="font-mono">Starting: {Object.values(p.startingAllocation).map(e => e.toUpperCase()).join('→')}</span>
                            <span>•</span>
                            <span className="font-mono">Final: {Object.values(p.finalAllocation).map(e => e.toUpperCase()).join('→')}</span>
                          </div>
                          {p.winnerStatus && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              <span className={`text-[9px] font-extrabold font-mono px-2 py-0.5 rounded flex items-center gap-1 border uppercase tracking-wider ${
                                p.winnerStatus.includes('Winner unresolved')
                                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                                  : p.winnerStatus.includes('Winner')
                                  ? 'bg-amber-500 text-zinc-950 border-amber-500/20 shadow-md shadow-amber-500/10'
                                  : 'bg-zinc-850 border-zinc-700/50 text-zinc-400'
                              }`}>
                                {p.winnerStatus.includes('Winner unresolved') && <AlertTriangle className="w-3 h-3 text-rose-400" />}
                                <span>{p.winnerStatus}</span>
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
 
                      {/* Right: Scores Tabulation */}
                      <div className="flex items-center gap-5 justify-between sm:justify-end">
                        <div className="text-left sm:text-right font-mono text-[11px] text-zinc-400 space-y-0.5">
                          <div>Base Loyalty: {p.baseLoyaltyScore}</div>
                          {playerTokensEnabled && (
                            <div>Token Loyalty: {p.tokenLoyaltyScore > 0 ? `+${p.tokenLoyaltyScore}` : p.tokenLoyaltyScore}</div>
                          )}
                          <div>Loyalty Swaps: {p.loyaltySwapsMade}</div>
                          {(p.bonusPoints > 0 || p.penaltyPoints > 0) && (
                            <div className="flex flex-wrap gap-x-1 justify-start sm:justify-end">
                              {p.bonusPoints > 0 && <span className="text-emerald-400">Bonus: +{p.bonusPoints}</span>}
                              {p.penaltyPoints > 0 && <span className="text-rose-400">Penalty: -{p.penaltyPoints}</span>}
                            </div>
                          )}
                          <div className="text-[10px] text-zinc-500">
                            {p.allocationChanged ? 'Changed Allocation' : 'Unchanged Allocation'}
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <span className={`text-2xl font-black ${p.rank === 1 ? 'text-amber-400' : 'text-zinc-100'}`}>
                            {p.finalScore} pts
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Game Metadata and Stats */}
              <div className="bg-zinc-900/30 border border-zinc-800/60 p-4 rounded-xl space-y-3" id="rankings-meta">
                <div className="flex items-center gap-2 text-xs text-zinc-400 font-bold">
                  <Gamepad2 className="w-4 h-4 text-amber-500" />
                  <span>Shuffle Strategy Reference Context</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1 bg-zinc-950/20 p-2.5 rounded-lg border border-zinc-900">
                    <span className="text-zinc-500 block font-semibold uppercase text-[9px] font-mono tracking-wider">
                      Selected Shuffle Algorithms pool
                    </span>
                    <span className="text-zinc-300 font-medium">
                      {selectedMethods.map((id) => SHUFFLE_METHODS.find((m) => m.id === id)?.name ?? id).join(', ')}
                    </span>
                  </div>
                  <div className="space-y-1 bg-zinc-950/20 p-2.5 rounded-lg border border-zinc-900">
                    <span className="text-zinc-500 block font-semibold uppercase text-[9px] font-mono tracking-wider">
                      Chosen Seed Shuffle Method
                    </span>
                    <span className="text-amber-400 font-extrabold">
                      {SHUFFLE_METHODS.find((m) => m.id === gameInstance.chosenMethod)?.name ?? gameInstance.chosenMethod}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-zinc-900/25 border border-zinc-800 border-dashed p-8 rounded-xl text-center space-y-2" id="rankings-table-placeholder">
              <ScrollText className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-sm font-semibold text-zinc-400">Rankings Pending</p>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                Please fix or fill out all five empire scores at the top of the screen to unlock the leaderboard summary.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* FOOTER ACTIONS */}
      <div className="pt-6 border-t border-zinc-900 flex flex-col sm:flex-row justify-center items-center gap-4">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onBackToGame}
          className="w-full sm:w-60 flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold py-3.5 px-6 rounded-xl shadow-lg border border-zinc-700/50 transition-all cursor-pointer text-xs uppercase tracking-wider"
          id="calculator-back-to-game-bottom"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Keep Progress &amp; Back to Game</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onStartNewGame}
          className="w-full sm:w-60 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-zinc-950 font-extrabold py-3.5 px-6 rounded-xl shadow-lg transition-all cursor-pointer text-xs uppercase tracking-wider"
          id="calculator-new-game-bottom"
        >
          <RefreshCw className="w-4 h-4 text-zinc-950" />
          <span>Start a New Game</span>
        </motion.button>
      </div>
    </motion.div>
  );
};
