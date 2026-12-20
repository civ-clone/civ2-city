import Capitalization from '@civ-clone/base-city-improvement-capitalization/Capitalization';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import CityBuildRegistry from '@civ-clone/core-city-build/CityBuildRegistry';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Player from '@civ-clone/core-player/Player';
import PlayerGovernmentRegistry from '@civ-clone/core-government/PlayerGovernmentRegistry';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import { Production } from '../Yields';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Yield from '@civ-clone/core-yield/Yield';
import { expect } from 'chai';
import treasuryIncome from '../Rules/Treasury/income';

const instanceOf = <T>(
  Type: abstract new (...args: any[]) => T,
  extra: object = {}
): T => Object.assign(Object.create(Type.prototype), extra);

describe('treasury/income/capitalization', (): void => {
  it("counts the shields of a player's cities building Capitalization, as they're paid", (): void => {
    const player = new Player(),
      ruleRegistry = new RuleRegistry(),
      city = (item: unknown, production: number): City =>
        instanceOf(City, {
          player: () => player,
          yields: () => [new Production(production)],
          item,
        }),
      cities = [city(Capitalization, 6), city(class Temple {}, 9)],
      cityRegistry = instanceOf(CityRegistry, { getByPlayer: () => cities }),
      cityBuildRegistry = instanceOf(CityBuildRegistry, {
        getByCity: (one: City & { item: unknown }) =>
          instanceOf(CityBuild, {
            building: () => ({ item: () => one.item }),
          }),
      }),
      ruleRegistryWith = treasuryIncome(
        cityRegistry,
        cityBuildRegistry,
        ruleRegistry,
        new PlayerGovernmentRegistry()
      );

    ruleRegistry.register(...ruleRegistryWith);

    expect(
      new PlayerTreasury(player, Gold, undefined, ruleRegistry).income()
    ).eql([{ source: 'capitalization', value: 6 }]);
    expect(
      new PlayerTreasury(player, Yield, undefined, ruleRegistry).income()
    ).eql([]);
  });
});
