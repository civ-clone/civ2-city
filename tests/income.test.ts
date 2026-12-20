import Capitalization from '@civ-clone/base-city-improvement-capitalization/Capitalization';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import CityBuildRegistry from '@civ-clone/core-city-build/CityBuildRegistry';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Player from '@civ-clone/core-player/Player';
import PlayerGovernmentRegistry from '@civ-clone/core-government/PlayerGovernmentRegistry';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import { Anarchy, Monarchy } from '../Governments';
import { Production, UnitSupportProduction, Waste } from '../Yields';
import CivilDisorder from '@civ-clone/core-city-happiness/Rules/CivilDisorder';
import Effect from '@civ-clone/core-rule/Effect';
import PlayerGovernment from '@civ-clone/core-government/PlayerGovernment';
import capitalizationGoldOf from '../lib/capitalizationGold';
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

describe('capitalizationGoldOf', (): void => {
  const player = new Player(),
    city = (...yields: Yield[]): City =>
      instanceOf(City, { player: () => player, yields: () => yields }),
    governed = (Government: typeof Anarchy | null) => {
      const registry = new PlayerGovernmentRegistry();

      if (Government !== null) {
        const playerGovernment = new PlayerGovernment(player);

        playerGovernment.set(new Government());
        registry.register(playerGovernment);
      }

      return registry;
    };

  it('is the shields left after units are supported and waste, as they are paid', (): void => {
    expect(
      capitalizationGoldOf(
        city(new Production(6), new UnitSupportProduction(2), new Waste(1)),
        new RuleRegistry(),
        governed(null)
      )
    ).equal(3);
  });

  it('is never less than nothing', (): void => {
    expect(
      capitalizationGoldOf(
        city(new Production(1), new UnitSupportProduction(3)),
        new RuleRegistry(),
        governed(null)
      )
    ).equal(0);
  });

  it('is nothing under Anarchy', (): void => {
    expect(
      capitalizationGoldOf(
        city(new Production(6)),
        new RuleRegistry(),
        governed(Anarchy)
      )
    ).equal(0);
    expect(
      capitalizationGoldOf(
        city(new Production(6)),
        new RuleRegistry(),
        governed(Monarchy)
      )
    ).equal(6);
  });

  it('is nothing in civil disorder', (): void => {
    const ruleRegistry = new RuleRegistry();

    ruleRegistry.register(new CivilDisorder(new Effect(() => true)));

    expect(
      capitalizationGoldOf(
        city(new Production(6)),
        ruleRegistry,
        governed(null)
      )
    ).equal(0);
  });
});
