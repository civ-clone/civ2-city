// How Civilization II's computer players get their builds done (OpenCiv2 `src/auto/city_production.cpp`,
//  richardpenman/civ2@49f26ec): what they pay into each city's build every turn (`city_process_production_ai_buy`), and
//  which cities build the ship's parts (`city_choose_production_spaceship_score`). Plain numbers in.
import {
  ChooseProductionState,
  ImprovementId,
  chooseImprovementScore,
  clamp,
  div,
} from './chooseProduction';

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
export const fundingOf = (
  s: FundingState
): { shields: number; cost: number } => {
  let spent = 0;

  if (s.build === 'wonder') {
    spent =
      s.wonders === 0 || s.wonders < s.fewestOfPeople
        ? s.gold >> 6
        : s.mostOfPeople + 1 < s.wonders
        ? s.gold >> 8
        : s.gold >> 7;

    if (s.gold > 2499) {
      spent = spent << 1;
    }
  }

  if (s.build === 'part') {
    if (s.humanShipExists) {
      spent = s.gold >> 7;
    }

    if (s.behind) {
      spent = spent << 1;
    }
  }

  const unit = s.build === 'unit' || s.build === 'first-nuclear';

  if (s.progress > 0) {
    if (
      (s.disorder && !unit) ||
      (s.undefended && unit) ||
      s.build === 'palace'
    ) {
      spent = s.gold >> 3;
    }

    if (s.build === 'first-nuclear') {
      spent = s.gold >> 4;
    }
  }

  if (s.gold > 2000) {
    spent += s.gold >> 9;
  }

  spent = clamp(spent, 0, Math.max(0, Math.ceil(s.remaining)));

  let refund = div(
    div(s.difficulty * spent, 10),
    Math.max(1, 8 - s.bestHumanRank)
  );

  if (s.worstHumanGold < s.gold) {
    refund = s.gold > 1999 ? 0 : s.gold > 999 ? div(refund, 2) : refund;
  }

  return { shields: spent, cost: spent - refund };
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
export const buildsPart = (
  s: ChooseProductionState,
  race: PartBuilderState,
  others: ImprovementId[]
): boolean => {
  if (s.shipLaunched) {
    return false;
  }

  if (
    (race.builders === 0 ||
      (race.builders <= race.humanBuilders &&
        race.partsCost <= race.bestHumanPartsCost) ||
      s.humanLaunched) &&
    !s.disorder &&
    s.difficulty !== 0 &&
    (race.bestSurplus >> 1 <= race.surplus || race.surplus > 19)
  ) {
    return true;
  }

  const score = chooseImprovementScore(ImprovementId.SpaceshipStructural, s);

  return others.every(
    (other: ImprovementId): boolean => score < chooseImprovementScore(other, s)
  );
};
