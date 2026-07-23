/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SHUFFLE_METHODS, ShuffleMethodId, ShuffleMethod } from '../types';
import { Info, CheckSquare, Square } from 'lucide-react';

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
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const activeCount = selectedMethods.filter((m) =>
    SHUFFLE_METHODS.find((sm) => sm.id === m)?.supportedPlayerCounts.includes(playerCount)
  ).length;

  // Calculate top 4 eligible scenarios and hidden scenarios for mobile view
  const eligibleMethods = SHUFFLE_METHODS.filter((m) =>
    m.supportedPlayerCounts.includes(playerCount)
  );
  const top4Eligible = eligibleMethods.slice(0, 4);
  const top4EligibleIds = new Set(top4Eligible.map((m) => m.id));
  const hiddenMethods = SHUFFLE_METHODS.filter((m) => !top4EligibleIds.has(m.id));

  // Count hidden selected scenarios that are ALSO eligible for current player count
  const hiddenSelectedCount = hiddenMethods.filter(
    (m) => m.supportedPlayerCounts.includes(playerCount) && selectedMethods.includes(m.id)
  ).length;

  const renderMethodCard = (method: ShuffleMethod) => {
    const isCompatible = method.supportedPlayerCounts.includes(playerCount);
    const isChecked = selectedMethods.includes(method.id);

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
            <h3
              className={`font-medium text-sm tracking-tight ${
                !isCompatible ? 'text-zinc-600' : isChecked ? 'text-emerald-300' : 'text-zinc-200'
              }`}
            >
              {method.name}
            </h3>

            <span
              className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border ${
                isCompatible
                  ? isChecked
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700/50'
                  : 'bg-zinc-950 text-zinc-600 border-zinc-900'
              }`}
            >
              {compatibilityLabel}
            </span>
          </div>

          <p
            className={`text-xs leading-normal ${
              !isCompatible ? 'text-zinc-700' : isChecked ? 'text-zinc-300' : 'text-zinc-400'
            }`}
          >
            {method.description}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4" id="shuffle-methods-section">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="text-center md:text-left space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-zinc-100 flex items-center justify-center md:justify-start gap-2">
            <span>2. Choose Game Scenarios</span>
            <span className="text-xs font-normal text-zinc-400 font-mono">
              ({activeCount} active)
            </span>
          </h2>
          <p className="text-xs text-zinc-400">
            Choose one or more. The generator will secretly select one.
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
            title="Randomly select exactly three compatible game scenarios"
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

      {/* Desktop Grid Layout (>= md) */}
      <div className="hidden md:grid md:grid-cols-2 gap-3" id="methods-grid-desktop">
        {SHUFFLE_METHODS.map((method) => renderMethodCard(method))}
      </div>

      {/* Mobile Collapsible Layout (< md) */}
      <div className="block md:hidden space-y-3" id="methods-grid-mobile">
        {/* Top 4 Eligible Scenarios */}
        <div className="space-y-3" id="methods-top4-mobile">
          {top4Eligible.map((method) => renderMethodCard(method))}
        </div>

        {/* Expand/Collapse Control for Hidden Scenarios */}
        {hiddenMethods.length > 0 && (
          <div className="pt-1">
            <button
              type="button"
              id="btn-toggle-more-scenarios"
              aria-expanded={isExpanded}
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full py-2.5 px-4 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900/90 hover:bg-zinc-800/90 border border-zinc-800 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <span>
                {isExpanded
                  ? 'Hide additional scenarios ‹'
                  : hiddenSelectedCount > 0
                  ? `More scenarios · ${hiddenSelectedCount} selected ›`
                  : 'More scenarios ›'}
              </span>
            </button>
          </div>
        )}

        {/* Collapsed Hidden Scenarios Container */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              id="methods-hidden-mobile"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden space-y-3"
            >
              {hiddenMethods.map((method) => renderMethodCard(method))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Warning if no compatible active game scenario is checked */}
      {activeCount === 0 && (
        <div
          className="flex items-center gap-2 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs"
          id="no-methods-warning"
        >
          <Info className="w-4 h-4 flex-shrink-0" />
          <span>Please select at least one game scenario that supports {playerCount} players.</span>
        </div>
      )}
    </div>
  );
};

