import { ChooseProductionState, ImprovementId } from './chooseProduction';
/** What a city is building, as `city_process_production_ai_buy` tells builds apart. */
export type FundedBuild =
  | 'unit'
  | 'first-nuclear'
  | 'improvement'
  | 'palace'
  | 'part'
  | 'wonder';
export interface FundingState {
  build: FundedBuild;
  /** What the player holds. */
  gold: number;
  /** Shields in the box, and still to go. */
  progress: number;
  remaining: number;
  /** The city is in disorder (`CITYF_DISORDER`), or has no unit in it (`tile_unit_owner`). */
  disorder: boolean;
  undefended: boolean;
  /** For a Wonder: how many the player has of its group, and the fewest and most any person has (99 and 0 with none). */
  wonders: number;
  fewestOfPeople: number;
  mostOfPeople: number;
  /** For a part: a person has a ship (`civ_spaceship_exists`), and the player is behind (`ai_spaceship_race_behind`). */
  humanShipExists: boolean;
  behind: boolean;
  /** The game's level, the best-ranked person's power rank (0 with none), and the lowest-ranked person's gold. */
  difficulty: number;
  bestHumanRank: number;
  worstHumanGold: number;
}
/**
 * The gold a computer player puts into a city's build this turn, each a shield, and how much less it costs (`refund`):
 *  a share of what it holds, by what the city builds, and a 512th more once it holds over 2,000.
 *
 * Not here: the 64th for a unit whose role is the player's policy on the land mass (`continent_policy`), which only the
 *  original's assessment gives: the shared AI buys the defenders its cities are short of itself.
 */
export declare const fundingOf: (s: FundingState) => {
  shields: number;
  cost: number;
};
export interface PartBuilderState {
  /** Other cities of the player's building parts (`space_builders`), and people's (`human_space_builders`). */
  builders: number;
  humanBuilders: number;
  /** What the player's parts cost, and the best-ranked person's. */
  partsCost: number;
  bestHumanPartsCost: number;
  /** The city's shields to spare, and the most any of the player's cities made (`best_shield_surplus`). */
  surplus: number;
  bestSurplus: number;
}
/**
 * Whether a computer player's city builds a part: it must where no other of its cities is building one (or people are
 *  ahead) and it's one of the more productive ones, and otherwise does where a part's score is lower than that of
 *  everything in `others` the city could build. Lower is wanted more; equal scores go to the lower number, never a
 *  part's.
 */
export declare const buildsPart: (
  s: ChooseProductionState,
  race: PartBuilderState,
  others: ImprovementId[]
) => boolean;
