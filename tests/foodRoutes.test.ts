import City from '@civ-clone/core-city/City';
import { FOOD } from '../lib/cityGoods';
import { Food } from '../Yields';
import FoodExhausted from '@civ-clone/core-city-growth/Rules/FoodExhausted';
import TradeRoute from '@civ-clone/core-city/TradeRoute';
import Yield from '@civ-clone/core-yield/Yield';
import YieldRule from '@civ-clone/core-city/Rules/Yield';
import { expect } from 'chai';
import goodsGame from './lib/goodsGame';

describe('routes that carry food (city.cpp:3626-3655)', (): void => {
  const setUp = async () => {
    const set = await goodsGame(),
      me = set.addPlayer(),
      home = set.addCity(me, 5, 4),
      other = set.addCity(me, 12, 4),
      third = set.addCity(me, 24, 5),
      { game } = set,
      rule = (id: string): YieldRule =>
        game.rules.get(YieldRule).find((rule) => rule.id() === id)!,
      events: unknown[][] = [];

    game.engine.on('city:food-route-ended', (...args: unknown[]) =>
      events.push(['ended', ...args])
    );
    game.engine.on('city:food-storage-exhausted', (...args: unknown[]) =>
      events.push(['famine', ...args])
    );

    return {
      ...set,
      home,
      other,
      third,
      events,
      food: (city: City): number | null => {
        const foodRule = rule('civ2-city:city/yield/food-routes');

        return foodRule.validate(city, [])
          ? (foodRule.process(city, []) as Yield).value()
          : null;
      },
      starve: (city: City): void => {
        const growth = game.cityGrowth.getByCity(city);

        growth.add(new Food(-5));
        game.rules.process(FoodExhausted, growth);
      },
    };
  };

  it('take one food from the city that sends it and give one to its partner', async (): Promise<void> => {
    const { game, home, other, third, food } = await setUp();

    game.tradeRoutes.register(
      new TradeRoute(home, other, FOOD),
      new TradeRoute(home, third, FOOD),
      new TradeRoute(other, third, 'Wool')
    );

    expect(food(home)).equal(-2);
    expect(food(other)).equal(1);
    expect(food(third)).equal(1);

    game.tradeRoutes.register(new TradeRoute(other, home, FOOD));

    expect(food(home)).equal(-1);
    expect(food(other)).null;
  });

  it('end in a famine, in place of losing a citizen (city.cpp:3785-3800)', async (): Promise<void> => {
    const { game, home, other, third, starve, events } = await setUp(),
      growth = game.cityGrowth.getByCity(home),
      kept = new TradeRoute(home, third, FOOD),
      wool = new TradeRoute(home, other, 'Wool');

    game.tradeRoutes.register(kept, wool, new TradeRoute(home, other, FOOD));
    starve(home);

    expect(game.tradeRoutes.entries()).eql([kept, wool]);
    expect(growth.size()).equal(5);
    expect(growth.progress().value()).equal(0);
    expect(events).eql([['ended', home, other]]);
  });

  it('leave a famine as it was in a city that sends none', async (): Promise<void> => {
    const { game, home, other, starve, events } = await setUp();

    home.yields = () => [];
    game.tradeRoutes.register(new TradeRoute(other, home, FOOD));
    game.rules
      .get(FoodExhausted)
      .filter((rule) => rule.id()!.endsWith('/shrink'))
      .forEach(
        (rule) => expect(rule.validate(game.cityGrowth.getByCity(home))).true
      );

    try {
      starve(home);
    } catch (e) {
      // Shrinking wants more of a game than this has: what's said and kept is enough.
    }

    expect(events).eql([['famine', home]]);
    expect(game.tradeRoutes.length).equal(1);
  });
});
