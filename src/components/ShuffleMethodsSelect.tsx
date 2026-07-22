/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { SHUFFLE_METHODS, ShuffleMethodId } from '../types';
import { Layers, Info, CheckSquare, Square, Check } from 'lucide-react';

interface ShuffleMethodsSelectProps {
  selectedMethods: ShuffleMethodId[];
  onToggleMethod: (id: ShuffleMethodId) => void;
  playerCount: number;
  onSelectAllCompatible: () => void;
  onClearAll: () => void;
  onSelectThreeRandom: () => void;
}

export const ShuffleMethodsSelect: React.FC<ShuffleMethodsSelectProps> = ({
  selectedMethods,
  onToggleMethod,
  playerCount,
  onSelectAllCompatible,
  onClearAll,
  onSelectThreeRandom,
}) => {
  return (
    <div className="space-y-4" id="shuffle-methods-section">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="text-center md:text-left space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-zinc-100 flex items-center justify-center md:justify-start gap-2">
            <span>2. Choose Shuffle Methods</span>
            <span className="text-xs font-normal text-zinc-400 font-mono">
              ({selectedMethods.filter(m => 
                SHUFFLE_METHODS.find(sm => sm.id === m)?.supportedPlayerCounts.includes(playerCount)
              ).length} active)
            </span>
          </h2>
          <p className="text-xs text-zinc-400">
            Select one or more shuffle rules. If multiple are checked, one will be chosen uniformly at random.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 self-center md:self-end">
          <button
            type="button"
            id="btn-select-all-compatible"
            onClick={onSelectAllCompatible}
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 rounded-lg border border-emerald-500/20 transition-all cursor-pointer"
          >
            All Compatible
          </button>
          <button
            type="button"
            id="btn-select-three-random"
            onClick={onSelectThreeRandom}
            className="text-xs font-medium text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg border border-amber-500/20 transition-all cursor-pointer"
            title="Randomly select exactly three compatible shuffle methods"
          >
            Select Three
          </button>
          <button
            type="button"
            id="btn-clear-all"
            onClick={onClearAll}
            className="text-xs font-medium text-zinc-400 hover:text-zinc-300 bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-lg border border-zinc-700/50 transition-all cursor-pointer"
          >
            Deselect All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3" id="methods-grid">
        {SHUFFLE_METHODS.map((method) => {
          const isCompatible = method.supportedPlayerCounts.includes(playerCount);
          const isChecked = selectedMethods.includes(method.id);

          // Render player count compatibility text
          let compatibilityLabel = '';
          if (method.supportedPlayerCounts.length === 1) {
            compatibilityLabel = `${method.supportedPlayerCounts[0]} Players Only`;
          } else {
            compatibilityLabel = `${Math.min(...method.supportedPlayerCounts)}–${Math.max(...method.supportedPlayerCounts)} Players`;
          }

          return (
            <div
              key={method.id}
              id={`method-card-${method.id}`}
              className={`relative flex items-start gap-3 p-3.5 rounded-xl border transition-all ${
                !isCompatible
                  ? 'bg-zinc-950/40 border-zinc-900/50 opacity-40 select-none'
                  : isChecked
                  ? 'bg-zinc-800/80 border-emerald-500/50 shadow-md shadow-zinc-950/20 text-zinc-100 cursor-pointer'
                  : 'bg-zinc-900/40 hover:bg-zinc-900/80 border-zinc-800/80 text-zinc-300 cursor-pointer'
              }`}
              onClick={() => {
                if (isCompatible) {
                  onToggleMethod(method.id);
                }
              }}
            >
              {/* Checkbox Icon */}
              <div className="mt-0.5 flex-shrink-0">
                {!isCompatible ? (
                  <Square className="w-5 h-5 text-zinc-800" />
                ) : isChecked ? (
                  <CheckSquare className="w-5 h-5 text-emerald-400 fill-emerald-500/10" />
                ) : (
                  <Square className="w-5 h-5 text-zinc-600 hover:text-zinc-400" />
                )}
              </div>

              {/* Main Info */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className={`font-medium text-sm tracking-tight ${!isCompatible ? 'text-zinc-600' : isChecked ? 'text-emerald-300' : 'text-zinc-200'}`}>
                    {method.name}
                  </h3>
                  
                  <span className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border ${
                    isCompatible
                      ? isChecked
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-zinc-800 text-zinc-400 border-zinc-700/50'
                      : 'bg-zinc-950 text-zinc-600 border-zinc-900'
                  }`}>
                    {compatibilityLabel}
                  </span>
                </div>

                <p className={`text-xs leading-normal ${!isCompatible ? 'text-zinc-700' : isChecked ? 'text-zinc-300' : 'text-zinc-400'}`}>
                  {method.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Warning if no compatible active shuffle method is checked */}
      {selectedMethods.filter(m => 
        SHUFFLE_METHODS.find(sm => sm.id === m)?.supportedPlayerCounts.includes(playerCount)
      ).length === 0 && (
        <div className="flex items-center gap-2 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs" id="no-methods-warning">
          <Info className="w-4 h-4 flex-shrink-0" />
          <span>Please select at least one shuffle method that supports {playerCount} players.</span>
        </div>
      )}
    </div>
  );
};
