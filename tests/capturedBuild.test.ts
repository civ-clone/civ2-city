import { AttackRole, DefendRole } from '@civ-clone/base-unit-role/Roles';
import { Build, IBuildCriterion } from '@civ-clone/core-city-build/Rules/Build';
import AvailableCityBuildItemsRegistry from '@civ-clone/core-city-build/AvailableCityBuildItemsRegistry';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import Captured from '@civ-clone/core-city/Rules/Captured';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { KEEP_CAPTURED_BUILD_RULE } from '../RuleIds';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Priority from '@civ-clone/core-rule/Priority';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Unit from '@civ-clone/core-unit/Unit';
import captured from '../Rules/City/captured';
import { expect } from 'chai';
import goodsGame from './lib/goodsGame';
import { playedBy } from './lib/stubs';
import settleCapturedBuild from '../lib/capturedBuild';
import { unitRole } from '@civ-clone/base-unit-role/Rules/UnitRoles';

class Phalanx extends Unit {}
class Pikemen extends Unit {}
class Legion extends Unit {}
class Temple extends CityImprovement {}

// OpenCiv2 `city_capture_aftermath_rehome_units` (`src/auto/city.cpp` :4892), richardpenman/civ2@49f26ec.
describe('what a captured city builds', (): void => {
  const setUp = async ({ human = true } = {}) => {
    const { addCity, addPlayer, game } = await goodsGame(),
      ruleRegistry = new RuleRegistry(),
      items = new AvailableCityBuildItemsRegistry(),
      loser = addPlayer(),
      captor = addPlayer(),
      city = addCity(loser, 5, 5, 4),
      allowed = new Set<unknown>([Phalanx, Pikemen, Legion, Temple]);

    items.register(...([Phalanx, Pikemen, Legion, Temple] as any[]));
    ruleRegistry.register(
      unitRole('test:role/phalanx', Phalanx, DefendRole),
      unitRole('test:role/pikemen', Pikemen, DefendRole),
      unitRole('test:role/legion', Legion, AttackRole),
      ...([Phalanx, Pikemen, Legion, Temple] as any[]).map(
        (Item) =>
          new Build(
            Item,
            new Criterion((aCity: City, Built: unknown) => Built === Item),
            new Effect(
              (): IBuildCriterion => new Criterion(() => allowed.has(Item))
            )
          )
      )
    );

    const cityBuild = new CityBuild(city, items, ruleRegistry);

    return {
      allowed,
      captor,
      city,
      cityBuild,
      game,
      items,
      loser,
      building: () => (cityBuild.building()?.item() ?? null) as unknown,
      settle: () => {
        (city as any)._player = captor;
        settleCapturedBuild(city, cityBuild, game.units, {
          clientRegistry: human ? playedBy(captor) : playedBy(),
          ruleRegistry,
        });
      },
    };
  };

  it('keeps a person’s item if they can build it, without the queue', async (): Promise<void> => {
    const { building, cityBuild, settle } = await setUp();

    cityBuild.build(Temple as any);
    cityBuild.enqueue(Legion as any);
    settle();

    expect(building()).equal(Temple);
    expect(cityBuild.queued()).eql([]);
  });

  it('goes on to the last defensive unit a person can build when they can’t build the item', async (): Promise<void> => {
    const { allowed, building, cityBuild, settle } = await setUp();

    cityBuild.build(Temple as any);
    cityBuild.enqueue(Legion as any);
    allowed.delete(Temple);
    settle();

    expect(building()).equal(Pikemen);
    expect(cityBuild.queued()).eql([]);
  });

  it('takes an earlier defensive unit when the last can’t be built', async (): Promise<void> => {
    const { allowed, building, cityBuild, settle } = await setUp();

    cityBuild.build(Temple as any);
    allowed.delete(Temple);
    allowed.delete(Pikemen);
    settle();

    expect(building()).equal(Phalanx);
  });

  it('asks a person when no defensive unit can be built, or nothing was being built', async (): Promise<void> => {
    const one = await setUp(),
      two = await setUp();

    one.cityBuild.build(Temple as any);
    [Temple, Phalanx, Pikemen].forEach((Item) => one.allowed.delete(Item));
    one.settle();

    expect(one.building()).equal(null);
    expect(one.cityBuild.cleared()!.reason).equal('captured');

    two.settle();

    expect(two.building()).equal(null);
    expect(two.cityBuild.cleared()!.reason).equal('captured');
  });

  it('is cleared for a computer player to choose, even if it could go on with the item', async (): Promise<void> => {
    const { building, cityBuild, settle } = await setUp({ human: false });

    cityBuild.build(Temple as any);
    settle();

    expect(building()).equal(null);
    expect(cityBuild.cleared()!.reason).equal('captured');
  });

  it('starts the barbarians from the unit in the city', async (): Promise<void> => {
    const { building, captor, city, cityBuild, game, settle } = await setUp({
      human: false,
    });

    captor.setCivilization(new Barbarian());
    cityBuild.build(Temple as any);
    game.units.register(new Legion(null, captor, city.tile(), game.rules));
    settle();

    expect(building()).equal(null);
    expect(cityBuild.cleared()!.item).equal(Legion);
  });

  it('leaves a city the capture destroyed as it was', async (): Promise<void> => {
    const { building, city, cityBuild, settle } = await setUp({ human: false });

    cityBuild.build(Temple as any);
    city.destroyed = () => true;
    settle();

    expect(building()).equal(Temple);
  });

  it('is settled once the captor has what it steals and the city has lost what it loses', async (): Promise<void> => {
    const { captor, city, cityBuild, game } = await setUp(),
      order: string[] = [],
      ruleRegistry = new RuleRegistry(),
      keep = captured(
        game.units,
        game.cityGrowth,
        { getByCity: () => (order.push('build'), cityBuild) } as any,
        game.engine,
        undefined,
        undefined,
        undefined,
        undefined,
        { clientRegistry: playedBy(captor), ruleRegistry }
      ).filter((rule) => rule.id() === KEEP_CAPTURED_BUILD_RULE);

    expect(keep.length).equal(1);
    ruleRegistry.register(
      ...keep,
      new Captured(new Effect(() => order.push('normal'))),
      // Where civ2-science's stolen advance and civ2-city-improvement's lost improvements run at the latest.
      new Captured(new Priority(2500), new Effect(() => order.push('stolen'))),
      new Captured(new Low(), new Effect(() => order.push('low')))
    );
    ruleRegistry.process(Captured, city, captor, city.player(), null);

    expect(order).eql(['normal', 'stolen', 'build', 'low']);
  });
});
