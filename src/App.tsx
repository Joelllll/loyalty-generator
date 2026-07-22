/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FACTIONS,
  EMPIRES,
  LOYALTIES,
  SHUFFLE_METHODS,
  FactionId,
  ShuffleMethodId,
  GameInstance,
  EmpireId,
  LoyaltyId
} from './types';
import { FactionSelect } from './components/FactionSelect';
import { ShuffleMethodsSelect } from './components/ShuffleMethodsSelect';
import { RevealScreen } from './components/RevealScreen';
import { AdminPanel } from './components/AdminPanel';
import { ScoreCalculator } from './components/ScoreCalculator';
import { generateGameAllocations, shuffleArray } from './utils/shuffle';
import {
  ShieldAlert,
  Swords,
  Users,
  Compass,
  Flame,
  Trees,
  Crown,
  Anchor,
  RotateCcw,
  Sparkles,
  Award,
  ScrollText,
  Gamepad2,
  CheckCircle2,
  HelpCircle,
  TrendingUp,
  Bird,
  Skull
} from 'lucide-react';

const EmpireSmallRow = ({ id, name, animal, multiplier, desc }: { id: EmpireId; name: string; animal: string; multiplier: number; desc: string }) => {
  let colorStyle = 'bg-zinc-800/80 border-zinc-700/50 text-zinc-300';
  let badgeStyle = 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
  let iconColor = 'text-white';

  if (id === 'blue') {
    colorStyle = 'bg-blue-950/20 border-blue-900/30 text-blue-100';
    badgeStyle = 'bg-blue-500/10 text-blue-300 border-blue-500/20';
    iconColor = 'text-blue-400';
  } else if (id === 'red') {
    colorStyle = 'bg-rose-950/20 border-rose-900/30 text-rose-100';
    badgeStyle = 'bg-rose-500/10 text-rose-300 border-rose-500/20';
    iconColor = 'text-rose-400';
  } else if (id === 'green') {
    colorStyle = 'bg-emerald-950/20 border-emerald-900/30 text-emerald-100';
    badgeStyle = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
    iconColor = 'text-emerald-400';
  } else if (id === 'yellow') {
    colorStyle = 'bg-amber-950/15 border-amber-900/20 text-amber-100';
    badgeStyle = 'bg-amber-500/10 text-amber-300 border-amber-500/20';
    iconColor = 'text-amber-400';
  } else if (id === 'brown') {
    colorStyle = 'bg-amber-950/10 border-amber-950/20 text-amber-200';
    badgeStyle = 'bg-amber-900/10 text-amber-500 border-amber-900/20';
    iconColor = 'text-amber-600';
  }

  return (
    <div className={`flex items-center justify-between p-3 rounded-lg border ${colorStyle}`}>
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="min-w-0">
          <p className="text-xs font-bold truncate">{name}</p>
          <p className="text-[10px] text-zinc-400 font-mono">Sigil: {animal}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-zinc-400 font-mono hidden sm:inline-block">
          {desc}
        </span>
        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${badgeStyle}`}>
          {multiplier}
        </span>
      </div>
    </div>
  );
};

export default function App() {
  // Select all factions by default for an optimal out-of-the-box 4-player experience
  const [selectedFactions, setSelectedFactions] = useState<FactionId[]>([
    'raven',
    'rat',
    'spider',
    'serpent'
  ]);

  // Select all compatible shuffle methods by default
  const [selectedMethods, setSelectedMethods] = useState<ShuffleMethodId[]>([
    'devout_unique',
    'devout_opposed_unique',
    'balanced_support',
    'teams',
    'cyclical',
    'random',
    'min_2_unique',
    'min_3_unique',
    'min_4_unique'
  ]);

  const [gameState, setGameState] = useState<'setup' | 'reveal' | 'ready' | 'scoring'>('setup');
  const [gameInstance, setGameInstance] = useState<GameInstance | null>(null);
  const [determineStartingPlayer, setDetermineStartingPlayer] = useState<boolean>(true);

  // End Game Scoring Calculator persistent state
  const [calculatorEmpireScores, setCalculatorEmpireScores] = useState<Record<EmpireId, string>>({
    blue: '',
    red: '',
    green: '',
    yellow: '',
    brown: '',
  });
  const [playerLoyalties, setPlayerLoyalties] = useState<Record<FactionId, Record<LoyaltyId, EmpireId>> | null>(null);
  const [playerLoyaltyHistories, setPlayerLoyaltyHistories] = useState<Record<FactionId, Array<Record<LoyaltyId, EmpireId>>>>({
    raven: [],
    rat: [],
    spider: [],
    serpent: [],
  });
  const [playerTokensEnabled, setPlayerTokensEnabled] = useState<boolean>(false);
  const [playerTokens, setPlayerTokens] = useState<Record<FactionId, Record<EmpireId, string>>>({
    raven: { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' },
    rat: { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' },
    spider: { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' },
    serpent: { blue: '0', red: '0', green: '0', yellow: '0', brown: '0' },
  });
  const [playerBonusPoints, setPlayerBonusPoints] = useState<Record<FactionId, string>>({
    raven: '0',
    rat: '0',
    spider: '0',
    serpent: '0',
  });
  const [playerPenaltyPoints, setPlayerPenaltyPoints] = useState<Record<FactionId, string>>({
    raven: '0',
    rat: '0',
    spider: '0',
    serpent: '0',
  });
  const [playerLoyaltySwaps, setPlayerLoyaltySwaps] = useState<Record<FactionId, string>>({
    raven: '0',
    rat: '0',
    spider: '0',
    serpent: '0',
  });
  const [calculatorConfirmed, setCalculatorConfirmed] = useState<boolean>(false);

  // Helper: toggle selected faction
  const handleToggleFaction = (id: FactionId) => {
    setSelectedFactions((prev) => {
      if (prev.includes(id)) {
        return prev.filter((fid) => fid !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  // Helper: toggle selected shuffle method
  const handleToggleMethod = (id: ShuffleMethodId) => {
    setSelectedMethods((prev) => {
      if (prev.includes(id)) {
        return prev.filter((mid) => mid !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  // Get methods that support the currently selected player count
  const compatibleMethods = useMemo(() => {
    const count = selectedFactions.length;
    return SHUFFLE_METHODS.filter((m) => m.supportedPlayerCounts.includes(count));
  }, [selectedFactions.length]);

  // Set all compatible methods
  const handleSelectAllCompatible = () => {
    const activeIds = compatibleMethods.map((m) => m.id);
    setSelectedMethods(activeIds);
  };

  // Select three compatible methods randomly
  const handleSelectThreeRandom = () => {
    const activeIds = compatibleMethods.map((m) => m.id);
    if (activeIds.length <= 3) {
      setSelectedMethods(activeIds);
      return;
    }
    // Randomly pick 3 distinct IDs
    const shuffled = [...activeIds].sort(() => Math.random() - 0.5);
    setSelectedMethods(shuffled.slice(0, 3));
  };

  // Clear all methods
  const handleClearAll = () => {
    setSelectedMethods([]);
  };

  // Generate the game configuration
  const handleGenerateGame = () => {
    const playerCount = selectedFactions.length;
    if (playerCount < 2 || playerCount > 4) return;

    // Filter checked methods to only those compatible with the current player count
    const activeCompatibleChecked = selectedMethods.filter((id) =>
      compatibleMethods.some((cm) => cm.id === id)
    );

    if (activeCompatibleChecked.length === 0) return;

    // 1. Choose a method uniformly at random
    const chosenMethod = activeCompatibleChecked[Math.floor(Math.random() * activeCompatibleChecked.length)];

    // 2. Generate allocations for each player
    const allocations = generateGameAllocations(selectedFactions, chosenMethod);

    // 3. Generate a random player reveal sequence
    const playerOrder = shuffleArray(selectedFactions);

    // 4. Optionally choose starting player
    const startingPlayer = determineStartingPlayer
      ? selectedFactions[Math.floor(Math.random() * selectedFactions.length)]
      : undefined;

    setGameInstance({
      chosenMethod,
      allocations,
      playerOrder,
      startingPlayer
    });

    setCalculatorEmpireScores({
      blue: '',
      red: '',
      green: '',
      yellow: '',
      brown: '',
    });
    setPlayerLoyalties(null);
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
    setPlayerLoyaltySwaps({
      raven: '0',
      rat: '0',
      spider: '0',
      serpent: '0',
    });
    setCalculatorConfirmed(false);

    setGameState('reveal');
  };

  // Reset setup back to start
  const handleReset = () => {
    setGameState('setup');
    setGameInstance(null);
    setCalculatorEmpireScores({
      blue: '',
      red: '',
      green: '',
      yellow: '',
      brown: '',
    });
    setPlayerLoyalties(null);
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
    setPlayerLoyaltySwaps({
      raven: '0',
      rat: '0',
      spider: '0',
      serpent: '0',
    });
    setCalculatorConfirmed(false);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-black">
      
      {/* HEADER BANNER */}
      <header className="border-b border-zinc-900 bg-zinc-950/85 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-tr from-amber-500/20 to-rose-500/20 border border-amber-500/20 shadow-md">
              <Swords className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-zinc-100 font-sans flex items-center gap-1.5">
                <span>Loyalty Generator</span>
                <span className="text-[10px] font-mono bg-zinc-900 border border-zinc-800 text-amber-500 px-1.5 py-0.5 rounded uppercase tracking-wider">Companion</span>
              </h1>
              <p className="text-[10px] text-zinc-500">Secret Loyalty Allocations for A War of Whispers</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="https://war-of-whispers.uc.r.appspot.com/"
              target="_blank"
              referrerPolicy="no-referrer"
              className="text-[11px] font-mono text-zinc-400 hover:text-zinc-200 bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800/80 px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer"
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Original Loyaty Generator</span>
            </a>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 flex flex-col justify-start">
        <AnimatePresence mode="wait">
          
          {/* SETUP SCREEN */}
          {gameState === 'setup' && (
            <motion.div
              key="setup-screen"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-8"
              id="setup-screen-container"
            >
              {/* Introduction Banner */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 border border-zinc-800/80 shadow-xl space-y-2.5 text-center sm:text-left relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <Gamepad2 className="w-40 h-40" />
                </div>
                <div className="space-y-1 relative z-10">
                  <h2 className="text-lg font-bold tracking-tight text-zinc-100 flex items-center justify-center sm:justify-start gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Generate Confidentially &amp; Instantly</span>
                  </h2>
                  <p className="text-xs text-zinc-400 max-w-xl leading-relaxed">
                    Avoid tedious card sorting and manual shuffling. Choose your playing factions, select multiple secret loyalty algorithms, and hand the device around for a confidential, zero-peek player reveal flow.
                  </p>
                </div>
              </div>

              {/* Step 1: Factions Selection */}
              <FactionSelect
                selectedFactions={selectedFactions}
                onToggleFaction={handleToggleFaction}
              />

              {/* Step 2: Shuffle Methods Selection */}
              <ShuffleMethodsSelect
                selectedMethods={selectedMethods}
                onToggleMethod={handleToggleMethod}
                playerCount={selectedFactions.length}
                onSelectAllCompatible={handleSelectAllCompatible}
                onClearAll={handleClearAll}
                onSelectThreeRandom={handleSelectThreeRandom}
              />

              {/* Step 3: Extra Match Options */}
              <div className="space-y-4" id="extra-options-section">
                <div className="text-center md:text-left space-y-1">
                  <h2 className="text-xl font-semibold tracking-tight text-zinc-100 flex items-center justify-center md:justify-start gap-2">
                    <span>3. Additional Options</span>
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Customize details for the generated game.
                  </p>
                </div>

                <div className="bg-zinc-900/40 border border-zinc-800/80 p-4 rounded-xl flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-medium text-sm text-zinc-200">
                      Randomly Select Starting Player
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Determine a starting faction at random from those participating.
                    </p>
                  </div>
                  <button
                    type="button"
                    id="toggle-starting-player"
                    onClick={() => setDetermineStartingPlayer(!determineStartingPlayer)}
                    className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                      determineStartingPlayer ? 'bg-emerald-500' : 'bg-zinc-800'
                    }`}
                  >
                    <motion.div
                      layout
                      className="bg-white w-4 h-4 rounded-full shadow-md"
                      animate={{ x: determineStartingPlayer ? 24 : 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>
              </div>

              {/* GENERATE ACTION BUTTON */}
              <div className="pt-4 border-t border-zinc-900 flex justify-center">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={
                    selectedFactions.length < 2 ||
                    selectedMethods.filter((id) =>
                      compatibleMethods.some((cm) => cm.id === id)
                    ).length === 0
                  }
                  id="btn-generate-game"
                  onClick={handleGenerateGame}
                  className="w-full sm:w-80 flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-zinc-950 disabled:from-zinc-800 disabled:to-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed font-extrabold text-sm uppercase tracking-wider py-4 px-8 rounded-xl shadow-xl shadow-rose-950/20 border border-white/10 transition-all cursor-pointer"
                >
                  <Gamepad2 className="w-5 h-5 text-zinc-950" />
                  <span>Generate Secret Game</span>
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* REVEAL SCREEN */}
          {gameState === 'reveal' && gameInstance && (
            <motion.div
              key="reveal-screen"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              id="reveal-screen-wrapper"
            >
              <RevealScreen
                allocations={gameInstance.allocations}
                playerOrder={gameInstance.playerOrder}
                onComplete={() => setGameState('ready')}
                onReset={handleReset}
              />
            </motion.div>
          )}

          {/* GAME READY / FINAL SUMMARY SCREEN */}
          {gameState === 'ready' && gameInstance && (
            <motion.div
              key="ready-screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6 max-w-md mx-auto py-4"
              id="ready-screen-container"
            >
              <div className="text-center space-y-3">
                <div className="inline-flex p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full shadow-lg shadow-emerald-950/15">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-2xl font-bold tracking-tight text-zinc-100">
                    The Board is Set!
                  </h2>
                  <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-normal">
                    All players have memorized their secret loyalties. The War of Whispers begins now!
                  </p>
                </div>
              </div>

              {/* Active Playing Factions summary */}
              <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-2xl space-y-3" id="active-factions-summary">
                <h3 className="text-xs font-mono font-bold tracking-wider text-zinc-500 uppercase flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Active Factions Playing</span>
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {selectedFactions.map((fid) => {
                    const f = FACTIONS[fid];
                    return (
                      <div
                        key={fid}
                        className={`flex items-center gap-2 p-2 bg-gradient-to-br ${f.themeColor} border border-white/5 rounded-lg text-xs font-semibold text-white shadow`}
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        <span className="truncate">{f.name.replace('The ', '')}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Determined Starting Player */}
              {gameInstance.startingPlayer && (
                <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-2xl space-y-3" id="starting-player-card">
                  <h3 className="text-xs font-mono font-bold tracking-wider text-zinc-500 uppercase flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    <span>Determined Starting Player</span>
                  </h3>
                  {(() => {
                    const f = FACTIONS[gameInstance.startingPlayer];
                    return (
                      <div className={`p-4 rounded-xl bg-gradient-to-br ${f.themeColor} border border-white/10 shadow-lg flex items-center justify-between`}>
                        <div className="flex items-center gap-3">
                          <div>
                            <p className={`text-sm font-bold ${gameInstance.startingPlayer === 'raven' ? 'text-zinc-950 font-extrabold' : 'text-white'}`}>{f.name}</p>
                            <p className={`text-[11px] ${gameInstance.startingPlayer === 'raven' ? 'text-zinc-800' : 'text-zinc-200'}`}>Goes first in the game</p>
                          </div>
                        </div>
                        <span className={`text-xs bg-black/30 font-mono font-bold uppercase px-2 py-1 rounded border ${gameInstance.startingPlayer === 'raven' ? 'text-zinc-950 border-zinc-950/30' : 'text-amber-300 border-amber-500/30'}`}>
                          STARTING
                        </span>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Reference & Scoring Cheat Sheet */}
              <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-2xl space-y-3" id="empire-cheat-sheet">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono font-bold tracking-wider text-zinc-500 uppercase flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Loyalty &amp; Scoring Guide</span>
                  </h3>
                  <span className="text-[10px] font-mono text-zinc-500">Ref Card</span>
                </div>

                <div className="space-y-2">
                  <EmpireSmallRow id="blue" name="Blue Empire" animal="Bear" multiplier={4} desc="Devout primary allegiance" />
                  <EmpireSmallRow id="red" name="Red Empire" animal="Eagle" multiplier={3} desc="Dutiful secondary allegiance" />
                  <EmpireSmallRow id="green" name="Green Empire" animal="Elephant" multiplier={2} desc="Affiliated tertiary support" />
                  <EmpireSmallRow id="yellow" name="Yellow Empire" animal="Lion" multiplier={0} desc="Unallied neutral status" />
                  <EmpireSmallRow id="brown" name="Horse Empire" animal="Horse" multiplier={-1} desc="Opposed negative faction" />
                </div>
              </div>

              {/* Secret Admin Panel (Game Master view) */}
              <AdminPanel
                chosenMethod={gameInstance.chosenMethod}
                allocations={gameInstance.allocations}
              />

              {/* End Game Scoring Button */}
              <div className="pt-4 border-t border-zinc-900/60">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  id="btn-open-scoring"
                  onClick={() => setGameState('scoring')}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-zinc-950 font-extrabold text-sm uppercase tracking-wider py-4 px-6 rounded-xl shadow-xl shadow-rose-950/25 border border-white/10 transition-all cursor-pointer"
                >
                  <TrendingUp className="w-5 h-5 text-zinc-950" />
                  <span>End Game Scoring</span>
                </motion.button>
              </div>

              {/* Reset Game Setup */}
              <div className="pt-2 text-center">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  id="btn-restart-setup"
                  onClick={handleReset}
                  className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-3 px-4 rounded-xl border border-zinc-700/50 transition-all cursor-pointer text-sm"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Start New Game Setup</span>
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* SCORING CALCULATOR SCREEN */}
          {gameState === 'scoring' && gameInstance && (
            <motion.div
              key="scoring-screen"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              id="scoring-screen-wrapper"
              className="w-full"
            >
              <ScoreCalculator
                gameInstance={gameInstance}
                selectedFactions={selectedFactions}
                selectedMethods={selectedMethods}
                onBackToGame={() => setGameState('ready')}
                onStartNewGame={handleReset}
                empireScoresRaw={calculatorEmpireScores}
                setEmpireScoresRaw={setCalculatorEmpireScores}
                playerLoyalties={playerLoyalties}
                setPlayerLoyalties={setPlayerLoyalties}
                playerLoyaltyHistories={playerLoyaltyHistories}
                setPlayerLoyaltyHistories={setPlayerLoyaltyHistories}
                playerTokensEnabled={playerTokensEnabled}
                setPlayerTokensEnabled={setPlayerTokensEnabled}
                playerTokens={playerTokens}
                setPlayerTokens={setPlayerTokens}
                playerBonusPoints={playerBonusPoints}
                setPlayerBonusPoints={setPlayerBonusPoints}
                playerPenaltyPoints={playerPenaltyPoints}
                setPlayerPenaltyPoints={setPlayerPenaltyPoints}
                playerLoyaltySwaps={playerLoyaltySwaps}
                setPlayerLoyaltySwaps={setPlayerLoyaltySwaps}
                isConfirmed={calculatorConfirmed}
                setIsConfirmed={setCalculatorConfirmed}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-zinc-900/80 py-4 mt-auto text-center text-[11px] text-zinc-600 bg-zinc-950/40 space-y-1">
        <p>© 2026 Companion App • Designed with meticulous care for A War of Whispers tabletop players.</p>
        <p>This site uses <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline hover:text-zinc-400 transition-colors">Google Analytics</a> to measure basic site usage.</p>
      </footer>
    </div>
  );
}
