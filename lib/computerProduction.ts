// What Civilization II's computer players pay into each city's build every turn (OpenCiv2
//  `src/auto/city_production.cpp` `city_process_production_ai_buy`, richardpenman/civ2@49f26ec). Plain numbers in.
import { div } from './chooseProduction';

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
  /** Shields in the box, and still to go: less than 0 for more than it needs. */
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
 *  a share of what it holds, by what the city builds, and a 512th more once it holds over 2,000. Never more than the
 *  build still needs, so where it has more already, as after a change to something cheaper, those shields come out and are
 *  paid for (`int_clamp(0, gold_spent, cost - shield_box)`, which answers the last of the three when it's below 0).
 *
 * The original reads the best and worst of the people from `best_human_rank` and `worst_human_rank`, which are power ranks,
 *  as if they were civilizations' numbers (`power_rank[best_human_rank]`, `civs[worst_human_rank].gold`). There are no such
 *  numbers here, so both are what they're named for: the rank of the best-ranked person, and the gold of the lowest-ranked.
 *
 * Not here:
 *
 * - the 64th for a unit whose role is the player's policy on the land mass (`continent_policy`), which only the original's
 *   assessment gives: the shared AI buys the defenders its cities are short of itself;
 * - a city that lost a defender since its last turn (`CITYF_DEFENDER_LOST`) counting as one with no unit in it;
 * - either of those choosing its production again first (`city_set_production(city, 99)`): the shared AI has already put a
 *   city short of defenders on one.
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

  spent = Math.min(Math.max(0, spent), Math.ceil(s.remaining));

  let refund = div(
    div(s.difficulty * spent, 10),
    Math.max(1, 8 - s.bestHumanRank)
  );

  if (s.worstHumanGold < s.gold) {
    refund = s.gold > 1999 ? 0 : s.gold > 999 ? div(refund, 2) : refund;
  }

  return { shields: spent, cost: spent - refund };
};
