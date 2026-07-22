/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type FactionId = 'raven' | 'rat' | 'spider' | 'serpent';

export interface Faction {
  id: FactionId;
  name: string;
  themeColor: string; // Tailwind class
  accentColor: string; // Hex or solid Tailwind color
  iconName: string;
  description: string;
}

export type EmpireId = 'blue' | 'red' | 'green' | 'yellow' | 'brown';

export interface Empire {
  id: EmpireId;
  name: string;
  color: string; // Tailwind bg class
  textColor: string; // Tailwind text class
  borderColor: string; // Tailwind border class
  iconName: string;
  animal: string;
}

export type LoyaltyId = 'devout' | 'dutiful' | 'affiliated' | 'unallied' | 'opposed';

export interface Loyalty {
  id: LoyaltyId;
  name: string;
  multiplier: number;
  description: string;
  badgeColor: string;
}

export type ShuffleMethodId =
  | 'devout_unique'
  | 'devout_opposed_unique'
  | 'balanced_support'
  | 'teams'
  | 'cyclical'
  | 'random'
  | 'min_2_unique'
  | 'min_3_unique'
  | 'min_4_unique'
  | 'no_matching_positions'
  | 'someone_hates_what_you_love'
  | 'common_enemy'
  | 'polarised_empire'
  | 'hidden_partners'
  | 'false_friends'
  | 'mirror_rivals'
  | 'controlled_similarity'
  | 'one_wildcard'
  | 'rotation';

export interface ShuffleMethod {
  id: ShuffleMethodId;
  name: string;
  description: string;
  supportedPlayerCounts: number[]; // e.g. [2, 3, 4]
}

export interface PlayerAllocation {
  factionId: FactionId;
  // Ordered list of empires assigned to each loyalty tier:
  // devout, dutiful, affiliated, unallied, opposed
  loyalties: Record<LoyaltyId, EmpireId>;
}

export interface GameSetup {
  selectedFactions: FactionId[];
  selectedMethods: ShuffleMethodId[];
}

export interface GameInstance {
  chosenMethod: ShuffleMethodId;
  allocations: PlayerAllocation[];
  playerOrder: FactionId[]; // Order in which they reveal their loyalties
  startingPlayer?: FactionId; // The selected starting player, if requested
}

export const FACTIONS: Record<FactionId, Faction> = {
  raven: {
    id: 'raven',
    name: 'The Pale Raven',
    themeColor: 'from-zinc-300 via-zinc-400 to-slate-500 text-zinc-950',
    accentColor: 'text-zinc-300',
    iconName: 'Bird',
    description: 'Masters of gathering information and spreading rumors.'
  },
  rat: {
    id: 'rat',
    name: 'Cult of the Rat',
    themeColor: 'from-amber-600 via-amber-700 to-yellow-700',
    accentColor: 'text-amber-400',
    iconName: 'Skull',
    description: 'Slinking through sewers and striking from the shadows.'
  },
  spider: {
    id: 'spider',
    name: 'The Supplicant Spider',
    themeColor: 'from-neutral-700 via-zinc-800 to-zinc-950',
    accentColor: 'text-zinc-400',
    iconName: 'Spider',
    description: 'Weaving complex webs of blackmail and control.'
  },
  serpent: {
    id: 'serpent',
    name: 'The Endless Serpent',
    themeColor: 'from-purple-950 via-violet-900 to-indigo-950',
    accentColor: 'text-purple-400',
    iconName: 'Shuffle', // Will use a custom snake rendering/icon
    description: 'A slow-coiling force waiting for the perfect moment.'
  }
};

export const EMPIRES: Record<EmpireId, Empire> = {
  blue: {
    id: 'blue',
    name: 'Blue Empire',
    color: 'bg-blue-600',
    textColor: 'text-blue-100',
    borderColor: 'border-blue-400',
    iconName: 'Compass',
    animal: 'Bear'
  },
  red: {
    id: 'red',
    name: 'Red Empire',
    color: 'bg-rose-600',
    textColor: 'text-rose-100',
    borderColor: 'border-rose-400',
    iconName: 'Flame',
    animal: 'Eagle'
  },
  green: {
    id: 'green',
    name: 'Green Empire',
    color: 'bg-emerald-600',
    textColor: 'text-emerald-100',
    borderColor: 'border-emerald-400',
    iconName: 'Trees',
    animal: 'Elephant'
  },
  yellow: {
    id: 'yellow',
    name: 'Yellow Empire',
    color: 'bg-amber-500',
    textColor: 'text-amber-950',
    borderColor: 'border-amber-300',
    iconName: 'Crown',
    animal: 'Lion'
  },
  brown: {
    id: 'brown',
    name: 'Horse Empire',
    color: 'bg-amber-900',
    textColor: 'text-amber-100',
    borderColor: 'border-amber-700',
    iconName: 'Anchor',
    animal: 'Horse'
  }
};

export const LOYALTIES: Record<LoyaltyId, Loyalty> = {
  devout: {
    id: 'devout',
    name: 'Devout',
    multiplier: 4,
    description: 'Your primary focus. Generates +4 points per city.',
    badgeColor: 'bg-indigo-500/25 text-indigo-400 border-indigo-500/50'
  },
  dutiful: {
    id: 'dutiful',
    name: 'Dutiful',
    multiplier: 3,
    description: 'Strong secondary allegiance. Generates +3 points per city.',
    badgeColor: 'bg-sky-500/25 text-sky-400 border-sky-500/50'
  },
  affiliated: {
    id: 'affiliated',
    name: 'Affiliated',
    multiplier: 2,
    description: 'Mild support. Generates +2 points per city.',
    badgeColor: 'bg-emerald-500/25 text-emerald-400 border-emerald-500/50'
  },
  unallied: {
    id: 'unallied',
    name: 'Unallied',
    multiplier: 0,
    description: 'Neutral. Generates 0 points per city.',
    badgeColor: 'bg-zinc-500/25 text-zinc-400 border-zinc-500/50'
  },
  opposed: {
    id: 'opposed',
    name: 'Opposed',
    multiplier: -1,
    description: 'Active opposition. Costs -1 point per city.',
    badgeColor: 'bg-rose-500/25 text-rose-400 border-rose-500/50'
  }
};

export const SHUFFLE_METHODS: ShuffleMethod[] = [
  {
    id: 'devout_unique',
    name: 'Unique Devout',
    description: 'Each player has a different Devout empire. The other four loyalties are assigned purely at random.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'devout_opposed_unique',
    name: 'Unique Devout & Opposed',
    description: 'Each player has a different Devout empire and a different Opposed empire. No player has the same empire in both positions.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'balanced_support',
    name: 'Balanced Empire Support',
    description: "Loyalties are mathematically optimized so that the total scoring potential for all 5 empires across all players is as close to perfectly equal as possible.",
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'teams',
    name: 'Secret Teams (4 Players)',
    description: 'Players secretly form two teams of two. Team members share the same Devout/Dutiful empires and same Unallied/Opposed empires, but inverted. Their third loyalty (Affiliated) is identical for all players.',
    supportedPlayerCounts: [4]
  },
  {
    id: 'cyclical',
    name: 'Cyclical Loyalties (3-4 Players)',
    description: "Each player's Devout loyalty is the Opposed loyalty of another player, forming a secret circular chain of rivalries. Other positions are linked in cyclical structures.",
    supportedPlayerCounts: [3, 4]
  },
  {
    id: 'random',
    name: 'Completely Random',
    description: 'Pure individual randomization. Each player receives a fully shuffled set of loyalties independently.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'min_2_unique',
    name: 'At Least 2 Unique Loyalties',
    description: 'Ensures that every player has at least 2 loyalties in different positions compared to any other player.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'min_3_unique',
    name: 'At Least 3 Unique Loyalties',
    description: 'Guarantees that every player has at least 3 loyalties in different positions compared to any other player.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'min_4_unique',
    name: 'At Least 4 Unique Loyalties',
    description: 'Guarantees that every player has at least 4 loyalties in different positions compared to any other player (very high variance).',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'no_matching_positions',
    name: 'No Matching Positions',
    description: 'Every pair of players differs in all five loyalty positions. Maximum uncertainty and divergence.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'someone_hates_what_you_love',
    name: 'Someone Hates What You Love',
    description: 'Every player’s Devout empire appears as an Opposed empire for at least one other player. Perfect for natural rivalries.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'common_enemy',
    name: 'Common Enemy',
    description: 'All players share the exact same Opposed empire, with unique Devout empires. A strange match of shared negative focus.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'polarised_empire',
    name: 'Polarised Empire',
    description: 'Choose one random flashpoint empire. Every player has it either as Devout (+4) or Opposed (-1) — never in between.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'hidden_partners',
    name: 'Hidden Partners (4 Players)',
    description: 'Two separate pairs of players share a Devout empire. Other loyalties differ, creating secondary conflicts.',
    supportedPlayerCounts: [4]
  },
  {
    id: 'false_friends',
    name: 'False Friends (3-4 Players)',
    description: 'Two players share a Devout empire but have opposing secondary loyalties; other players have unrelated setups.',
    supportedPlayerCounts: [3, 4]
  },
  {
    id: 'mirror_rivals',
    name: 'Mirror Rivals',
    description: 'Players are paired so that each player’s loyalty board is the exact reverse order of their rival’s board.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'controlled_similarity',
    name: 'Controlled Similarity',
    description: 'Every pair of players shares exactly one loyalty in the same position — no more, no less.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'one_wildcard',
    name: 'One Wildcard',
    description: 'Most players are generated using unique Devout & Opposed rules, but one random player gets a completely random board.',
    supportedPlayerCounts: [2, 3, 4]
  },
  {
    id: 'rotation',
    name: 'Deterministic Color Rotation',
    description: 'Order is Blue → Red → Green → Yellow → Brown. Each player starting from a random index gets a shifted version of this order.',
    supportedPlayerCounts: [2, 3, 4]
  }
];
