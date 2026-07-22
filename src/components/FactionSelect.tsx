/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { FACTIONS, FactionId } from '../types';
import { ToggleLeft, ToggleRight, Check } from 'lucide-react';

interface FactionSelectProps {
  selectedFactions: FactionId[];
  onToggleFaction: (id: FactionId) => void;
}

export const FactionSelect: React.FC<FactionSelectProps> = ({
  selectedFactions,
  onToggleFaction,
}) => {
  const factionList = Object.values(FACTIONS);

  return (
    <div className="space-y-4" id="faction-selection-section">
      <div className="text-center md:text-left space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-100 flex items-center justify-center md:justify-start gap-2">
          <span>1. Select Playing Factions</span>
          <span className="text-xs font-normal text-zinc-400 font-mono">({selectedFactions.length}/4)</span>
        </h2>
        <p className="text-xs text-zinc-400">
          Choose 2 to 4 factions. Each selected faction represents a secret player.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" id="faction-grid">
        {factionList.map((faction) => {
          const isSelected = selectedFactions.includes(faction.id);
          const isRaven = faction.id === 'raven';

          return (
            <motion.button
              key={faction.id}
              id={`faction-card-${faction.id}`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onToggleFaction(faction.id)}
              className={`relative flex items-center gap-4 p-5 rounded-xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? `bg-gradient-to-br ${faction.themeColor} border-transparent shadow-lg shadow-zinc-950/40 ${isRaven ? 'text-zinc-950 font-semibold' : 'text-white'}`
                  : 'bg-zinc-900/60 hover:bg-zinc-900 border-zinc-800 text-zinc-300'
              }`}
            >
              <div className="flex-1 min-w-0 pr-12">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold tracking-tight truncate text-sm md:text-base">
                    {faction.name}
                  </h3>
                  {isSelected && (
                    <span className={`${isRaven ? 'bg-black/10 text-zinc-900' : 'bg-white/20 text-white'} text-[10px] font-mono px-1.5 py-0.5 rounded-md flex items-center gap-0.5`}>
                      <Check className="w-2.5 h-2.5" /> Active
                    </span>
                  )}
                </div>
              </div>

              <div className="absolute top-1/2 -translate-y-1/2 right-4">
                {isSelected ? (
                  <ToggleRight className={`w-6 h-6 ${isRaven ? 'text-zinc-900' : 'text-white'}`} />
                ) : (
                  <ToggleLeft className="w-6 h-6 text-zinc-600" />
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {selectedFactions.length < 2 && (
        <p className="text-xs text-rose-400 text-center md:text-left animate-pulse">
          ⚠️ Please select at least 2 factions to play.
        </p>
      )}
    </div>
  );
};
