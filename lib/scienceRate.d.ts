import { ScienceRateState } from '@civ-clone/base-strategy-ai/Rules/ScienceRateWanted';
/** The science rate, in tenths, below which a player with no land left to fill takes a step more. */
export declare const SETTLED_BELOW = 7;
/**
 * The science rate, in tenths, Civilization II's computer players set each turn (`civ_turn`, OpenCiv2
 *  `src/auto/civ.cpp` 3290-3315, richardpenman/civ2@49f26ec): half of what the luxuries leave, and the leader's lean
 *  towards science; a step more with over turn + 100 gold, and another with over 2000; all of it with over 8000; and a
 *  step more, up to 7, once the player has no land left to fill or fight for. The government's most is the rate's own.
 */
export declare const scienceRate: (
  { luxuries, gold, scienceBias, turn }: ScienceRateState,
  needsExpansion: boolean
) => number;
export default scienceRate;
