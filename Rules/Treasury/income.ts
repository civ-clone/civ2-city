import {
  CityBuildRegistry,
  instance as cityBuildRegistryInstance,
} from '@civ-clone/core-city-build/CityBuildRegistry';
import {
  CityRegistry,
  instance as cityRegistryInstance,
} from '@civ-clone/core-city/CityRegistry';
import {
  PlayerGovernmentRegistry,
  instance as playerGovernmentRegistryInstance,
} from '@civ-clone/core-government/PlayerGovernmentRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import Effect from '@civ-clone/core-rule/Effect';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Income, { IncomePart } from '@civ-clone/core-treasury/Rules/Income';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import capitalizationGoldOf from '../../lib/capitalizationGold';
import { isBuildingCapitalization } from '@civ-clone/base-city-improvement-capitalization/lib/capitalizationRules';

// What cities building Capitalization pay into the Gold treasury each turn, as `city/process-yield` pays it.
export const getRules = (
  cityRegistry: CityRegistry = cityRegistryInstance,
  cityBuildRegistry: CityBuildRegistry = cityBuildRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  playerGovernmentRegistry: PlayerGovernmentRegistry = playerGovernmentRegistryInstance
): Income[] => [
  new Income(
    'civ2-city:treasury/income/capitalization',
    new Effect((treasury: PlayerTreasury): IncomePart[] => {
      if (treasury.yield() !== Gold) {
        return [];
      }

      const value = cityRegistry
        .getByPlayer(treasury.player())
        .filter((city) =>
          isBuildingCapitalization(cityBuildRegistry.getByCity(city))
        )
        .reduce(
          (total, city) =>
            total +
            capitalizationGoldOf(city, ruleRegistry, playerGovernmentRegistry),
          0
        );

      return value === 0 ? [] : [{ source: 'capitalization', value }];
    })
  ),
];

export default getRules;
