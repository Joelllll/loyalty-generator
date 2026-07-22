/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FACTIONS,
  EMPIRES,
  LOYALTIES,
  FactionId,
  EmpireId,
  LoyaltyId,
  PlayerAllocation
} from '../types';
import {
  Compass,
  Flame,
  Trees,
  Crown,
  Anchor,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  Undo2
} from 'lucide-react';

interface RevealScreenProps {
  allocations: PlayerAllocation[];
  playerOrder: FactionId[];
  onComplete: () => void;
  onReset: () => void;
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

export const RevealScreen: React.FC<RevealScreenProps> = ({
  allocations,
  playerOrder,
  onComplete,
  onReset,
}) => {
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);

  const activeFactionId = playerOrder[currentPlayerIndex];
  const activeFaction = FACTIONS[activeFactionId];
  const activeAllocation = allocations.find((a) => a.factionId === activeFactionId);

  if (!activeAllocation) {
    return (
      <div className="p-6 text-center text-rose-400">
        <AlertTriangle className="w-12 h-12 mx-auto mb-4" />
        <p>Error: Active player allocation not found.</p>
        <button onClick={onReset} className="mt-4 bg-zinc-800 text-zinc-100 px-4 py-2 rounded-lg">
          Reset Setup
        </button>
      </div>
    );
  }

  // Handle revealing the secret state
  const handleReveal = () => {
    setIsRevealed(true);
  };

  // Handle locking and going to next step
  const handleLockAndNext = () => {
    setIsRevealed(false);
    if (currentPlayerIndex < playerOrder.length - 1) {
      setCurrentPlayerIndex((prev) => prev + 1);
    } else {
      onComplete();
    }
  };

  // Order of loyalties to display: devout, dutiful, affiliated, unallied, opposed
  const loyaltyOrder: LoyaltyId[] = ['devout', 'dutiful', 'affiliated', 'unallied', 'opposed'];

  return (
    <div className="max-w-md mx-auto" id="reveal-screen-container">
      <AnimatePresence mode="wait">
        {!isRevealed ? (
          /* PASS PHONE STATE */
          <motion.div
            key={`pass-${activeFactionId}`}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 text-center py-6"
            id="pass-phase-card"
          >
            <div className="space-y-2">
              <span className="text-xs font-mono tracking-widest text-zinc-500 uppercase">
                Reveal Sequence ({currentPlayerIndex + 1} of {playerOrder.length})
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-100">
                Pass the Device
              </h2>
            </div>

            {/* Faction Thematic Card */}
            <div
              className={`p-8 rounded-2xl bg-gradient-to-br ${activeFaction.themeColor} border border-white/10 shadow-2xl shadow-black/80 space-y-6 relative overflow-hidden`}
              id={`faction-pass-card-${activeFactionId}`}
            >
              {/* Abstract decorative graphic */}
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/5 rounded-full blur-2xl pointer-events-none" />

              <div className="space-y-2 relative z-10">
                <p className={`text-xs font-mono tracking-widest uppercase ${activeFactionId === 'raven' ? 'text-zinc-800/80' : 'text-white/60'}`}>
                  CONFIDENTIAL FOR
                </p>
                <h3 className={`text-3xl font-extrabold tracking-tight drop-shadow-md ${activeFactionId === 'raven' ? 'text-zinc-950 font-black' : 'text-white'}`}>
                  {activeFaction.name}
                </h3>
              </div>

              {/* Secrecy Guard Badge */}
              <div className={`backdrop-blur-md rounded-xl p-4 space-y-1 max-w-xs mx-auto border ${activeFactionId === 'raven' ? 'bg-black/10 border-black/10' : 'bg-black/30 border-white/5'}`}>
                <div className={`flex items-center justify-center gap-2 ${activeFactionId === 'raven' ? 'text-amber-800' : 'text-amber-400'}`}>
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span className="text-xs font-semibold uppercase tracking-wider font-mono">
                    Keep Secret
                  </span>
                </div>
                <p className={`text-[11px] ${activeFactionId === 'raven' ? 'text-zinc-900' : 'text-zinc-300'}`}>
                  Ensure all other players look away before revealing your loyalties!
                </p>
              </div>
            </div>

            {/* Reveal Action Button */}
            <div className="space-y-3 pt-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleReveal}
                id="btn-reveal-my-loyalties"
                className={`w-full flex items-center justify-center gap-2 bg-gradient-to-r ${activeFaction.themeColor} hover:brightness-110 py-4 px-6 rounded-xl shadow-xl shadow-zinc-950/50 border border-white/10 cursor-pointer transition-all ${activeFactionId === 'raven' ? 'text-zinc-950 font-bold' : 'text-white font-semibold'}`}
              >
                <Unlock className="w-5 h-5" />
                <span>Reveal Secret Loyalties</span>
              </motion.button>

              <button
                type="button"
                id="btn-reveal-abort"
                onClick={onReset}
                className="text-xs text-zinc-500 hover:text-zinc-300 flex items-center justify-center gap-1 mx-auto py-1 transition-colors cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Abort and Restart Setup</span>
              </button>
            </div>
          </motion.div>
        ) : (
          /* ACTIVE REVEAL STATE */
          <motion.div
            key={`reveal-${activeFactionId}`}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.3 }}
            className="space-y-5 py-4"
            id="reveal-phase-card"
          >
            {/* Minimalist Top Bar */}
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full bg-gradient-to-br ${activeFaction.themeColor}`} />
                <span className="font-bold text-zinc-100 text-sm tracking-tight">{activeFaction.name}</span>
              </div>
              <span className="text-xs font-mono text-zinc-500 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-md">
                REVEAL STAGE
              </span>
            </div>

            <div className="text-center space-y-1">
              <p className="text-xs text-zinc-400 font-medium">
                Your Secret Loyalty Setup
              </p>
              <p className="text-[11px] text-zinc-500 leading-normal max-w-xs mx-auto">
                Place your loyalty tokens then press done
              </p>
            </div>

            {/* List of 5 loyalties */}
            <div className="space-y-2.5" id="loyalties-list">
              {loyaltyOrder.map((loyaltyId, index) => {
                const loyalty = LOYALTIES[loyaltyId];
                const empireId = activeAllocation.loyalties[loyaltyId];
                const empire = EMPIRES[empireId];

                // Dynamic background styling for the empire cards to look professional and premium
                let empireBg = 'bg-zinc-950 border-zinc-800';
                let iconColor = 'text-white';
                let textPrimary = 'text-zinc-100';
                let textSecondary = 'text-zinc-400';
                let textTertiary = 'text-zinc-500';
                let textLabel = 'text-zinc-400';
                let labelBg = 'bg-black/40';
                let dividerColor = 'border-zinc-800/40';
                
                if (empireId === 'blue') {
                  empireBg = 'bg-gradient-to-r from-blue-600 to-indigo-800 border-blue-400/30 shadow-blue-900/20';
                  iconColor = 'text-white';
                  textPrimary = 'text-white';
                  textSecondary = 'text-blue-200';
                  textTertiary = 'text-blue-300/80';
                  textLabel = 'text-blue-200';
                  labelBg = 'bg-black/25';
                  dividerColor = 'border-white/10';
                } else if (empireId === 'red') {
                  empireBg = 'bg-gradient-to-r from-rose-600 to-red-800 border-rose-400/30 shadow-rose-900/20';
                  iconColor = 'text-white';
                  textPrimary = 'text-white';
                  textSecondary = 'text-rose-200';
                  textTertiary = 'text-rose-300/80';
                  textLabel = 'text-rose-200';
                  labelBg = 'bg-black/25';
                  dividerColor = 'border-white/10';
                } else if (empireId === 'green') {
                  empireBg = 'bg-gradient-to-r from-emerald-600 to-teal-800 border-emerald-400/30 shadow-emerald-900/20';
                  iconColor = 'text-white';
                  textPrimary = 'text-white';
                  textSecondary = 'text-emerald-200';
                  textTertiary = 'text-emerald-300/80';
                  textLabel = 'text-emerald-200';
                  labelBg = 'bg-black/25';
                  dividerColor = 'border-white/10';
                } else if (empireId === 'yellow') {
                  empireBg = 'bg-gradient-to-r from-amber-500 to-yellow-500 border-amber-300/40 shadow-amber-900/20';
                  iconColor = 'text-zinc-950';
                  textPrimary = 'text-zinc-950';
                  textSecondary = 'text-zinc-800';
                  textTertiary = 'text-zinc-700/80';
                  textLabel = 'text-zinc-800';
                  labelBg = 'bg-black/10';
                  dividerColor = 'border-black/10';
                } else if (empireId === 'brown') {
                  empireBg = 'bg-gradient-to-r from-amber-800 to-amber-950 border-amber-600/30 shadow-amber-950/20';
                  iconColor = 'text-white';
                  textPrimary = 'text-white';
                  textSecondary = 'text-amber-200';
                  textTertiary = 'text-amber-300/80';
                  textLabel = 'text-amber-200';
                  labelBg = 'bg-black/25';
                  dividerColor = 'border-white/10';
                }

                return (
                  <motion.div
                    key={loyaltyId}
                    id={`revealed-row-${loyaltyId}`}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.08 }}
                    className={`flex items-stretch border rounded-xl overflow-hidden ${empireBg} transition-all shadow-md`}
                  >
                    {/* Multiplier / Rank Badge Column */}
                    <div className={`w-24 flex-shrink-0 ${labelBg} flex flex-col justify-center items-center text-center p-2 border-r ${dividerColor}`}>
                      <span className={`text-[10px] uppercase font-mono tracking-wider ${textLabel}`}>
                        {loyalty.name}
                      </span>
                      <span className={`text-lg font-extrabold ${textPrimary} mt-0.5`}>
                        {loyalty.multiplier}
                      </span>
                      <span className={`text-[9px] ${textTertiary} font-mono`}>City Multiplier</span>
                    </div>

                    {/* Empire Column */}
                    <div className="flex-1 p-3.5 flex items-center justify-between gap-3 min-w-0">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`font-bold text-sm tracking-tight ${textPrimary} truncate`}>
                              {empire.name}
                            </span>
                          </div>
                          <span className={`text-xs ${textSecondary} font-mono flex items-center gap-1 mt-0.5`}>
                            Sigil: <span className={`${textPrimary} font-semibold`}>{empire.animal}</span>
                          </span>
                        </div>
                      </div>

                      {/* Small multiplier badge */}
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                        empireId === 'yellow' ? (
                          loyaltyId === 'devout' ? 'bg-black/15 text-zinc-900 border-black/25' :
                          loyaltyId === 'dutiful' ? 'bg-black/15 text-zinc-900 border-black/25' :
                          loyaltyId === 'affiliated' ? 'bg-black/15 text-zinc-900 border-black/25' :
                          loyaltyId === 'unallied' ? 'bg-black/10 text-zinc-800 border-black/20' :
                          'bg-black/20 text-rose-950 border-black/30'
                        ) : (
                          loyaltyId === 'devout' ? 'bg-white/20 text-white border-white/35' :
                          loyaltyId === 'dutiful' ? 'bg-white/20 text-white border-white/35' :
                          loyaltyId === 'affiliated' ? 'bg-white/20 text-white border-white/35' :
                          loyaltyId === 'unallied' ? 'bg-white/15 text-zinc-200 border-white/25' :
                          'bg-red-500/30 text-rose-100 border-red-500/40'
                        )
                      }`}>
                        Tier {5 - index}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Lock and Hide Actions */}
            <div className="space-y-2 pt-3">
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={handleLockAndNext}
                id="btn-lock-loyalties"
                className="w-full flex items-center justify-center gap-2 bg-zinc-100 hover:bg-white text-zinc-950 font-bold py-3.5 px-6 rounded-xl shadow-lg transition-all cursor-pointer"
              >
                <Lock className="w-4.5 h-4.5" />
                <span>Done</span>
              </motion.button>

              <div className="text-center">
                <span className="text-[10px] text-zinc-500 font-mono">
                  Clicking done will completely clear the screen and load the next player's reveal prompt.
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
