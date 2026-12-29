import {
  CITY_GOODS,
  FOOD,
  ListedGoods,
  TradeGoods,
  goodsPosition,
} from '../lib/cityGoods';
import {
  PendingEffect,
  PendingEffectRegistry,
} from '@civ-clone/core-pending-effect';
import {
  setUnitGoods,
  unitGoods,
} from '@civ-clone/base-city-trade-route/lib/unitGoods';
import City from '@civ-clone/core-city/City';
import Created from '@civ-clone/core-city/Rules/Created';
import Destroyed from '@civ-clone/core-city/Rules/Destroyed';
import { Food } from '../Yields';
import French from '@civ-clone/base-civilization-french/French';
import ProcessYield from '@civ-clone/core-city/Rules/ProcessYield';
import TradeRoute from '@civ-clone/core-city/TradeRoute';
import WonderHelped from '@civ-clone/base-unit-action-help-build-wonder/Rules/WonderHelped';
import { expect } from 'chai';
import goodsGame from './lib/goodsGame';

const names = (listed: ListedGoods[]): string[] =>
    listed.map(({ goods }) => goods),
  taken = (listed: ListedGoods[]): string[] =>
    names(listed.filter(({ taken }) => taken));

describe('cityGoods', (): void => {
  const setUp = async (options?: { [key: string]: any }) => {
    const set = await goodsGame(options),
      me = set.addPlayer(),
      them = set.addPlayer(),
      home = set.addCity(me, 5, 4),
      city = set.addCity(them, 24, 5),
      stored = (of: City): PendingEffect | undefined =>
        set.game.pendingEffects
          .getByTarget(of)
          .find((effect: PendingEffect) => effect.handler() === CITY_GOODS);

    return { ...set, me, them, home, city, stored };
  };

  it('lists three goods a city supplies and three it demands, by where it is', async (): Promise<void> => {
    const { tradeGoods, home, city } = await setUp();

    [home, city].forEach((of: City): void => {
      const supplies = tradeGoods.supplies(of),
        demands = tradeGoods.demands(of);

      expect(supplies.length).equal(3);
      expect(demands.length).equal(3);
      expect(taken([...supplies, ...demands])).eql([]);
      expect(tradeGoods.demanded(of, demands[0].goods)).equal(1);
      expect(tradeGoods.demanded(of, supplies[0].goods)).equal(0);
      expect(tradeGoods.demanded(of, FOOD)).equal(0);
    });

    expect(names(tradeGoods.supplies(home))).not.eql(
      names(tradeGoods.supplies(city))
    );
  });

  it('counts two columns to a tile where rows are half a tile over, and one on a square grid', async (): Promise<void> => {
    const at = async (topologyId: string) => {
      const { world } = await setUp({ topologyId });

      return goodsPosition(world.get(5, 3));
    };

    expect(await at('square')).eql({ x: 5, y: 3, width: 40, height: 12 });
    expect(await at('staggered-iso')).eql({
      x: 11,
      y: 3,
      width: 80,
      height: 12,
    });
    expect(await at('hex-odd-r')).eql({ x: 11, y: 3, width: 80, height: 12 });
  });

  it('works on every grid', async (): Promise<void> => {
    for (const topologyId of ['square', 'staggered-iso', 'hex-odd-r']) {
      const { tradeGoods, home } = await setUp({ topologyId });

      expect(names(tradeGoods.supplies(home)).length).equal(3);
      expect(names(tradeGoods.supplies(home)).every(Boolean)).true;
    }
  });

  it('keeps nothing when asked, and gives an old save’s city its goods all the same', async (): Promise<void> => {
    const { tradeGoods, home, stored } = await setUp(),
      supplies = names(tradeGoods.supplies(home));

    expect(stored(home)).undefined;

    tradeGoods.refresh(home);

    expect(names(tradeGoods.supplies(home))).eql(supplies);
    expect(
      Object.values(stored(home)!.data()).every(
        (value: unknown) => typeof value === 'string'
      )
    ).true;
  });

  it('keeps a new city’s goods as it is founded', async (): Promise<void> => {
    const { game, home, stored } = await setUp(),
      rule = game.rules
        .get(Created)
        .find((rule) => rule.id() === 'civ2-city:city/created/trade-goods')!;

    rule.process(home);

    expect(stored(home)).not.undefined;
  });

  it('works them out again at the city’s processing, every 16 turns or once out of date', async (): Promise<void> => {
    const { game, home, city, stored, tradeGoods } = await setUp(),
      process = (of: City): void => {
        game.rules
          .get(ProcessYield)
          .find(
            (rule) => rule.id() === 'civ2-city:city/process-yield/trade-goods'
          )!
          .process(new Food(1), of, []);
      },
      stale = { supplies: '1,2,3', demands: '4,5,6' },
      reset = (): void => stored(home)!.setData(stale);

    process(home);
    reset();

    // `home` is the game's first city: due on every 16th turn.
    (game.turn as any)._value = 17;
    process(home);

    expect(stored(home)!.data()).eql(stale);

    (game.turn as any)._value = 32;
    process(home);

    expect(stored(home)!.data()).not.eql(stale);

    (game.turn as any)._value = 33;
    reset();
    tradeGoods.outdate(home);
    process(home);

    expect(stored(home)!.data()).not.eql(stale);
    expect(stored(home)!.data().stale).undefined;

    // The second city's turn is one before.
    tradeGoods.refresh(city);
    stored(city)!.setData(stale);
    (game.turn as any)._value = 47;
    process(city);

    expect(stored(city)!.data()).not.eql(stale);
  });

  it('marks what is on a route or a unit, and a demand a route back meets', async (): Promise<void> => {
    const { game, tradeGoods, home, city, addFreight } = await setUp(),
      [first, second] = names(tradeGoods.supplies(home)),
      wanted = names(tradeGoods.demands(home)).find(
        // The first of the goods can't be marked, in the original either.
        (name: string): boolean => name !== 'Hides'
      )!,
      freight = addFreight(home);

    setUnitGoods(freight, first, game.pendingEffects);
    game.tradeRoutes.register(
      new TradeRoute(home, city, second),
      new TradeRoute(city, home, wanted)
    );

    expect(taken(tradeGoods.supplies(home))).eql([first, second]);
    expect(taken(tradeGoods.demands(home))).eql([wanted]);
    expect(tradeGoods.demanded(home, wanted)).equal(0);
  });

  it('takes a route of food, or one from an older save, for neither', async (): Promise<void> => {
    const { game, tradeGoods, home, city } = await setUp();

    game.tradeRoutes.register(
      new TradeRoute(home, city, FOOD),
      new TradeRoute(home, city)
    );

    expect(taken(tradeGoods.supplies(home))).eql([]);
    expect(taken(tradeGoods.demands(home))).eql([]);
  });

  it('gives a unit with nothing kept the goods its id picks, as before there was a choice', async (): Promise<void> => {
    const { tradeGoods, home, addFreight } = await setUp(),
      freight = addFreight(home);

    freight.id = () => 'Freight-3';

    expect(tradeGoods.carried(freight)).equal('Cloth');
    expect(tradeGoods.cargo(freight)).equal('Cloth');
  });

  it('is out of date once a unit helps with a Wonder, or a partner is gone', async (): Promise<void> => {
    const { game, tradeGoods, home, city, stored, addFreight, them } =
      await setUp();

    tradeGoods.refresh(home);
    game.rules.process(WonderHelped, addFreight(home), city);

    expect(stored(home)!.data().stale).equal('yes');

    tradeGoods.refresh(home);
    tradeGoods.refresh(city);
    game.tradeRoutes.register(new TradeRoute(home, city, 'Wool'));
    game.rules
      .get(Destroyed)
      .filter((rule) => /trade-(goods|routes)$/.test(rule.id()!))
      .forEach((rule) => rule.process(city, them));

    expect(stored(home)!.data().stale).equal('yes');
    expect(stored(city)).undefined;
    expect(game.tradeRoutes.length).equal(0);
  });

  it('forgets what a unit carried when it is gone', async (): Promise<void> => {
    const { game, home, addFreight } = await setUp(),
      freight = addFreight(home);

    setUnitGoods(freight, 'Wool', game.pendingEffects);
    freight.destroy();

    expect(unitGoods(freight, game.pendingEffects)).null;
  });

  it('favours a nation where the original does', async (): Promise<void> => {
    const { tradeGoods, addPlayer, addCity } = await setUp(),
      french = addCity(addPlayer(French as any), 12, 4),
      others = addCity(addPlayer(), 12, 4);

    expect((tradeGoods as any).input(french).nation).equal('french');
    expect((tradeGoods as any).input(others).nation).null;
  });

  it('gathers what the original scores a city by', async (): Promise<void> => {
    const { tradeGoods, home } = await setUp(),
      input = (tradeGoods as any).input(home);

    expect(input).include({
      x: 5,
      y: 4,
      width: 40,
      height: 12,
      index: 0,
      size: 5,
      landMass: 1,
      landMassTiles: 10 * 28,
      roads: 0,
      rivers: 0,
      advances: 1,
      combustionKnown: false,
      michelangelo: false,
      nation: null,
    });
    // Columns 3 to 7 of five rows: desert 3 times, then hills and mountains.
    expect(input.terrains).eql([15, 0, 0, 0, 5, 5, 0, 0, 0, 0, 0]);
  });

  it('reads back only goods there are', async (): Promise<void> => {
    const { home } = await setUp(),
      pendingEffectRegistry = new PendingEffectRegistry();

    pendingEffectRegistry.register(
      new PendingEffect(CITY_GOODS, home, { supplies: '1,-9,99,x' })
    );

    const tradeGoods = new TradeGoods({ pendingEffectRegistry });

    expect(tradeGoods.supplies(home)).eql([
      { goods: 'Wool', taken: false },
      { goods: 'Silk', taken: true },
    ]);
    expect(tradeGoods.demands(home)).eql([]);
  });
});
