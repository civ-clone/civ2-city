import { AttackRole, DefendRole } from '@civ-clone/base-unit-role/Roles';
import { Build, IBuildCriterion } from '@civ-clone/core-city-build/Rules/Build';
import Advance from '@civ-clone/core-science/Advance';
import AvailableCityBuildItemsRegistry from '@civ-clone/core-city-build/AvailableCityBuildItemsRegistry';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import Captured from '@civ-clone/core-city/Rules/Captured';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Gunpowder from '@civ-clone/base-science-advance-gunpowder/Gunpowder';
import { KEEP_CAPTURED_BUILD_RULE } from '../RuleIds';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Priority from '@civ-clone/core-rule/Priority';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Unit from '@civ-clone/core-unit/Unit';
import captured from '../Rules/City/captured';
import { expect } from 'chai';
import goodsGame from './lib/goodsGame';
import { playedBy } from './lib/stubs';
import stealAdvance from '@civ-clone/civ2-science/Rules/City/captured';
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
      settle: (pending: Promise<unknown> | null = null) => {
        (city as any)._player = captor;
        settleCapturedBuild(
          city,
          cityBuild,
          game.units,
          {
            clientRegistry: human ? playedBy(captor) : playedBy(),
            ruleRegistry,
          },
          pending
        );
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

  it('waits for civ2-science’s own choice of an advance', async (): Promise<void> => {
    const { building, captor, city, cityBuild, allowed, game } = await setUp(),
      ruleRegistry = new RuleRegistry(),
      loser = city.player(),
      Taken = Gunpowder as unknown as typeof Advance;

    game.playerResearch.getByPlayer(loser).addAdvance(Taken);
    ruleRegistry.register(
      ...stealAdvance(game.playerResearch, () => 0, {
        getByPlayer: () => ({
          chooseFromList: async () => {
            allowed.add(Temple);

            return Taken;
          },
        }),
      } as any),
      ...captured(
        game.units,
        game.cityGrowth,
        { getByCity: () => cityBuild } as any,
        game.engine,
        undefined,
        undefined,
        undefined,
        undefined,
        { clientRegistry: playedBy(captor), ruleRegistry }
      ).filter((rule) => rule.id() === KEEP_CAPTURED_BUILD_RULE)
    );
    cityBuild.build(Temple as any);
    allowed.delete(Temple);
    (city as any)._player = captor;
    ruleRegistry.process(Captured, city, captor, loser, null);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(game.playerResearch.getByPlayer(captor).completed(Taken)).true;
    expect(building()).equal(Temple);
  });

  it('waits for a person to choose the advance they take, which may let them build the item', async (): Promise<void> => {
    const { allowed, building, cityBuild, settle } = await setUp();

    let choose = (): void => {};

    const chosen = new Promise<void>((resolve) => (choose = resolve));

    cityBuild.build(Temple as any);
    cityBuild.enqueue(Legion as any);
    allowed.delete(Temple);
    settle(chosen);
    expect(building()).equal(Temple);
    expect(cityBuild.queued()).eql([]);

    // What they queue meanwhile is theirs.
    cityBuild.enqueue(Phalanx as any);
    allowed.add(Temple);
    choose();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(building()).equal(Temple);
    expect(cityBuild.queued()).eql([Phalanx]);
  });

  it('goes on to a defensive unit once they have chosen one that doesn’t, unless they have chosen a build by then', async (): Promise<void> => {
    const one = await setUp(),
      two = await setUp();

    [one, two].forEach(({ allowed, cityBuild, settle }) => {
      cityBuild.build(Temple as any);
      allowed.delete(Temple);
      settle(Promise.resolve());
    });
    two.cityBuild.build(Legion as any);
    two.cityBuild.enqueue(Phalanx as any);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(one.building()).equal(Pikemen);
    expect(two.building()).equal(Legion);
    expect(two.cityBuild.queued()).eql([Phalanx]);
  });

  it('is settled once the city has lost what it loses', async (): Promise<void> => {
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
      // As late as anything that changes what the city can build runs.
      new Captured(new Priority(2500), new Effect(() => order.push('stolen'))),
      new Captured(new Low(), new Effect(() => order.push('low')))
    );
    ruleRegistry.process(Captured, city, captor, city.player(), null);

    expect(order).eql(['normal', 'stolen', 'build', 'low']);
  });
});
