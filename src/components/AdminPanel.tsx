/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FACTIONS,
  EMPIRES,
  SHUFFLE_METHODS,
  FactionId,
  EmpireId,
  PlayerAllocation,
  ShuffleMethodId,
  LoyaltyId
} from '../types';
import {
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Compass,
  Flame,
  Trees,
  Crown,
  Anchor,
  Sparkles,
  Info
} from 'lucide-react';

interface AdminPanelProps {
  chosenMethod: ShuffleMethodId;
  allocations: PlayerAllocation[];
}

const EmpireTinyBadge = ({ id }: { id: EmpireId }) => {
  const empire = EMPIRES[id];
  let colorStyle = 'bg-zinc-800 text-zinc-300 border-zinc-700/50';

  if (id === 'blue') colorStyle = 'bg-blue-900/40 text-blue-300 border-blue-800/40';
  if (id === 'red') colorStyle = 'bg-rose-900/40 text-rose-300 border-rose-800/40';
  if (id === 'green') colorStyle = 'bg-emerald-900/40 text-emerald-300 border-emerald-800/40';
  if (id === 'yellow') colorStyle = 'bg-amber-900/30 text-amber-300 border-amber-800/30';
  if (id === 'brown') colorStyle = 'bg-amber-950/40 text-amber-600 border-amber-900/40';

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium border ${colorStyle}`}>
      <span>{empire.name.replace(' Empire', '')}</span>
    </span>
  );
};

export const AdminPanel: React.FC<AdminPanelProps> = ({ chosenMethod, allocations }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hasUnlocked, setHasUnlocked] = useState(false);

  const methodDetails = SHUFFLE_METHODS.find((m) => m.id === chosenMethod);

  const handleToggle = () => {
    if (!isOpen) {
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const handleUnlock = () => {
    setHasUnlocked(true);
  };

  const handleLock = () => {
    setHasUnlocked(false);
    setIsOpen(false);
  };

  return (
    <div
      className="border border-zinc-800/60 bg-zinc-900/35 rounded-xl overflow-hidden shadow-lg transition-all"
      id="secret-admin-panel"
    >
      {/* Header Button */}
      <button
        type="button"
        id="btn-admin-panel-toggle"
        onClick={handleToggle}
        className="w-full px-4 py-3 flex items-center justify-between text-left text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-500" />
          <span className="text-xs font-mono font-semibold tracking-wider uppercase">
            Secret Admin Panel (Game Master View)
          </span>
        </div>
        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {/* Expandable Content */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="border-t border-zinc-800/60"
          >
            {!hasUnlocked ? (
              /* UNLOCK CONFIRMATION SHIELD */
              <div className="p-6 text-center space-y-4" id="admin-lockout-gate">
                <div className="space-y-1.5 max-w-sm mx-auto">
                  <h4 className="font-bold text-sm text-zinc-200">
                    ⚠️ Reveal Secret Game Setup?
                  </h4>
                  <p className="text-xs text-zinc-400 leading-normal">
                    This will expose all secret loyalty cards and reveal exactly which shuffle algorithm was chosen for this match. Do this only if the game has ended or you are the Game Master!
                  </p>
                </div>

                <button
                  type="button"
                  id="btn-admin-unlock-reveal"
                  onClick={handleUnlock}
                  className="inline-flex items-center gap-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 hover:text-amber-300 border border-amber-500/20 px-4 py-2 rounded-lg text-xs font-bold tracking-wide uppercase transition-all cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>Reveal State &amp; Chosen Method</span>
                </button>
              </div>
            ) : (
              /* REVEALED SECRETS PANEL */
              <div className="p-4 space-y-4" id="admin-revealed-state">
                {/* Chosen Method Info */}
                <div className="bg-zinc-900/90 border border-zinc-800/80 p-3.5 rounded-lg space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                      Selected Shuffle Algorithm:
                    </span>
                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-mono">
                      ACTIVE RULE
                    </span>
                  </div>
                  <h4 className="font-bold text-zinc-100 text-sm">
                    {methodDetails?.name || chosenMethod}
                  </h4>
                  <p className="text-xs text-zinc-400">
                    {methodDetails?.description}
                  </p>
                </div>

                {/* Loyalty Table */}
                <div className="overflow-x-auto" id="admin-loyalty-table-container">
                  <table className="w-full text-left text-xs min-w-[320px]">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-500 font-mono text-[10px] uppercase">
                        <th className="py-2 px-1">Faction</th>
                        <th className="py-2 px-1 text-indigo-400">Devout (4)</th>
                        <th className="py-2 px-1 text-sky-400">Dutiful (3)</th>
                        <th className="py-2 px-1 text-emerald-400">Affil. (2)</th>
                        <th className="py-2 px-1 text-zinc-400">Unall. (0)</th>
                        <th className="py-2 px-1 text-rose-400">Opposed (-1)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/50">
                      {allocations.map((alloc) => {
                        const faction = FACTIONS[alloc.factionId];
                        return (
                          <tr key={alloc.factionId} className="hover:bg-zinc-800/10 transition-colors">
                            <td className="py-2.5 px-1 font-semibold text-zinc-200">
                              {faction.name.replace('The ', '')}
                            </td>
                            <td className="py-2.5 px-1">
                              <EmpireTinyBadge id={alloc.loyalties.devout} />
                            </td>
                            <td className="py-2.5 px-1">
                              <EmpireTinyBadge id={alloc.loyalties.dutiful} />
                            </td>
                            <td className="py-2.5 px-1">
                              <EmpireTinyBadge id={alloc.loyalties.affiliated} />
                            </td>
                            <td className="py-2.5 px-1">
                              <EmpireTinyBadge id={alloc.loyalties.unallied} />
                            </td>
                            <td className="py-2.5 px-1">
                              <EmpireTinyBadge id={alloc.loyalties.opposed} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Relock Button */}
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    id="btn-admin-relock"
                    onClick={handleLock}
                    className="text-xs text-zinc-400 hover:text-zinc-200 border border-zinc-700/50 hover:bg-zinc-800 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide &amp; Relock</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
