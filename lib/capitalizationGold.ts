import {
  PlayerGovernmentRegistry,
  instance as playerGovernmentRegistryInstance,
} from '@civ-clone/core-government/PlayerGovernmentRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import { ANARCHY } from '@civ-clone/civ2-rules/data/governments';
import City from '@civ-clone/core-city/City';
import CivilDisorder from '@civ-clone/core-city-happiness/Rules/CivilDisorder';
import { Production } from '../Yields';
import governmentOf from './government';

/**
 * The gold `city` makes each turn building Capitalization: its shields after its units' support and waste, one for one,
 *  as `city/process-yield` pays them; none under Anarchy or in civil disorder.
 */
export const capitalizationGoldOf = (
  city: City,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  playerGovernmentRegistry: PlayerGovernmentRegistry = playerGovernmentRegistryInstance
): number => {
  const yields = city.yields();

  if (
    governmentOf(city.player(), playerGovernmentRegistry) === ANARCHY ||
    ruleRegistry
      .process(CivilDisorder, city, yields)
      .some((result: boolean) => result)
  ) {
    return 0;
  }

  return Math.max(
    0,
    yields
      .filter((cityYield) => cityYield instanceof Production)
      .reduce((total, cityYield) => total + cityYield.value(), 0)
  );
};

export default capitalizationGoldOf;
