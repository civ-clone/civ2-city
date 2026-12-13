import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import {
  GameDifficultyRegistry,
  instance as gameDifficultyRegistryInstance,
} from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import { IBuildable as Buildable } from '@civ-clone/core-city-build/Buildable';
import BuildCategory from '@civ-clone/core-city-build/Rules/BuildCategory';
import BuildOnce from '@civ-clone/core-city-build/Rules/BuildOnce';
import BuildOverflow from '@civ-clone/core-city-build/Rules/BuildOverflow';
import Capitalization from '@civ-clone/base-city-improvement-capitalization/Capitalization';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import ProductionChanged from '@civ-clone/core-city-build/Rules/ProductionChanged';
import Unit from '@civ-clone/core-unit/Unit';
import Wonder from '@civ-clone/core-wonder/Wonder';
import buildCategory from '@civ-clone/core-city-build/lib/buildCategory';
import cosmic from '@civ-clone/civ2-rules/data/cosmic';
import isHuman from '@civ-clone/civ2-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ2-difficulty/level';

/** `city_production_category`'s three categories. */
export const UNIT = 'unit';
export const IMPROVEMENT = 'improvement';
export const WONDER = 'wonder';

const isA = (item: Buildable, Type: abstract new (...args: any[]) => any) =>
  (item as unknown) === Type || (item as any).prototype instanceof Type;

/**
 * Which of Civ2's three categories an item is in (OpenCiv2 `src/auto/city.cpp` `city_production_category` ~2335,
 *  richardpenman/civ2@49f26ec): a unit; an improvement numbered up to 34 (Solar Plant); or anything numbered above it,
 *  which is the spaceship parts (35–37), Capitalization (38) and the Wonders (39 on). So Capitalization is in the
 *  Wonders' category, not the improvements'.
 */
export const categoryOf = (item: Buildable): string | null => {
  if (isA(item, Unit)) {
    return UNIT;
  }

  if (isA(item, Wonder) || isA(item, Capitalization)) {
    return WONDER;
  }

  if (isA(item, CityImprovement)) {
    return IMPROVEMENT;
  }

  return null;
};

/**
 * Whether `item` goes in a city's build line once (civ-clone/web-renderer#949): an improvement or a Wonder, which a city
 *  has one of. Capitalization repeats, as Civ2 builds it on and on; so do units and spaceship parts.
 */
export const goesInOnce = (item: Buildable): boolean =>
  isA(item, CityImprovement) && !isA(item, Capitalization);

/**
 * What a change of production keeps (`city_shields_after_change` ~2364): on a change to another category, the box
 *  loses @COSMIC's change penalty per cent, rounded down (`box - penalty × box / 100`), except on Chieftain. Asked from
 *  the box and the item the turn started with (`city_save_build_state`), so changing back restores it.
 */
export const shieldsAfterChange = (
  progress: number,
  penalty: number = cosmic.changePenalty
): number => progress - Math.trunc((penalty * (progress & 0xffff)) / 100);

export const getRules: (
  clientRegistry?: ClientRegistry,
  gameDifficultyRegistry?: GameDifficultyRegistry,
  ruleRegistry?: RuleRegistry
) => (BuildCategory | BuildOnce | BuildOverflow | ProductionChanged)[] = (
  clientRegistry: ClientRegistry = clientRegistryInstance,
  gameDifficultyRegistry: GameDifficultyRegistry = gameDifficultyRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance
): (BuildCategory | BuildOnce | BuildOverflow | ProductionChanged)[] => [
  new BuildCategory(
    'civ2-city:city/build-category',
    new Criterion((item: Buildable): boolean => categoryOf(item) !== null),
    new Effect((item: Buildable): string => categoryOf(item)!)
  ),

  // Civ2 has no queue; this follows its rule that a city has one of each improvement and Wonder.
  new BuildOnce(
    'civ2-city:city/build-once/improvements',
    new Criterion(goesInOnce),
    new Effect((): boolean => true)
  ),

  // `city_process_production` (city_production.cpp ~3003): a computer player's completed unit or improvement takes its
  //  cost from the box, keeping what's over (~2460, ~2730); a person's box is emptied after the announcement (~2410,
  //  ~2838), and so is anyone's after a Wonder or a spaceship part, which are announced to all.
  new BuildOverflow(
    'civ2-city:city/build-overflow/computer-players',
    new Criterion(
      (cityBuild: CityBuild): boolean =>
        !isHuman(cityBuild.city().player(), clientRegistry)
    ),
    new Criterion(
      (cityBuild: CityBuild, item: Buildable): boolean =>
        categoryOf(item) !== WONDER
    ),
    new Effect(
      (
        cityBuild: CityBuild,
        item: Buildable,
        progress: number,
        cost: number
      ): number => Math.max(progress - cost, 0)
    )
  ),

  // `city_set_production` (city.cpp ~1488) only asks `city_shields_after_change` for a person's change outside the turn's
  //  processing.
  new ProductionChanged(
    'civ2-city:city/production-changed/change-penalty',
    new Criterion((cityBuild: CityBuild): boolean =>
      isHuman(cityBuild.city().player(), clientRegistry)
    ),
    new Criterion((): boolean => levelOf(gameDifficultyRegistry) !== 0),
    new Criterion(
      (cityBuild: CityBuild, from: Buildable | null, to: Buildable): boolean =>
        from !== null &&
        buildCategory(from, ruleRegistry) !== buildCategory(to, ruleRegistry)
    ),
    new Effect(
      (
        cityBuild: CityBuild,
        from: Buildable | null,
        to: Buildable,
        progress: number
      ): number => shieldsAfterChange(progress)
    )
  ),

  // A computer player's change from anything but a Wonder to a Wonder halves the box, rounded down, on every level
  //  (`city_set_production`, city.cpp ~1512-1514: `building < -0x26` and `-IMP_FIRST_WONDER < old_building`; Capitalization
  //  and the spaceship parts count as "anything but a Wonder" here). It includes the shields a finished unit or
  //  improvement carried over, as the computer player chooses its next build after the completion. Asked, as every
  //  change is, from where the turn started, so unlike the original, changing back the same turn restores the box.
  new ProductionChanged(
    'civ2-city:city/production-changed/computer-player-wonder',
    new Criterion(
      (cityBuild: CityBuild): boolean =>
        !isHuman(cityBuild.city().player(), clientRegistry)
    ),
    new Criterion(
      (cityBuild: CityBuild, from: Buildable | null, to: Buildable): boolean =>
        from !== null && !isA(from, Wonder) && isA(to, Wonder)
    ),
    new Effect(
      (
        cityBuild: CityBuild,
        from: Buildable | null,
        to: Buildable,
        progress: number
      ): number => Math.trunc(progress / 2)
    )
  ),
];

export default getRules;
