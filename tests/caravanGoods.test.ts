import {
  CaravanGoodsDependencies,
  giveCaravanGoods,
} from '../lib/caravanGoods';
import { FOOD, ListedGoods } from '../lib/cityGoods';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import BuildingComplete from '@civ-clone/core-city-build/Rules/BulidingComplete';
import Client from '@civ-clone/core-client/Client';
import { expect } from 'chai';
import goodsGame from './lib/goodsGame';
import {
  setUnitGoods,
  unitGoods,
} from '@civ-clone/base-city-trade-route/lib/unitGoods';

const names = (listed: ListedGoods[]): string[] =>
    listed.map(({ goods }) => goods),
  settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

describe('caravanGoods', (): void => {
  const setUp = async ({
    computer = false,
    answer = undefined as undefined | ((choices: string[]) => unknown),
    rolls = [0],
  } = {}) => {
    const set = await goodsGame(),
      player = set.addPlayer(),
      city = set.addCity(player, 5, 4),
      asked: any[] = [],
      client: any = Object.create((computer ? AIClient : Client).prototype);

    client.player = () => player;
    client.chooseFromList = async (meta: any) => {
      asked.push(meta);

      return answer!(meta.choices().map((choice: any) => choice.value()));
    };
    set.game.clients.register(client);
    set.tradeGoods.refresh(city);

    const dependencies: CaravanGoodsDependencies = {
        tradeGoods: set.tradeGoods,
        clientRegistry: set.game.clients,
        engine: set.game.engine,
        pendingEffectRegistry: set.game.pendingEffects,
        randomNumberGenerator: () => rolls.shift()!,
      },
      freight = set.addFreight(city);

    return {
      ...set,
      asked,
      city,
      freight,
      give: () => giveCaravanGoods(city, freight, dependencies),
      carried: () => unitGoods(freight, set.game.pendingEffects),
      taken: () =>
        names(set.tradeGoods.supplies(city).filter(({ taken }) => taken)),
      supplies: names(set.tradeGoods.supplies(city)),
    };
  };

  it('asks a person which of the city’s supplies, or food', async (): Promise<void> => {
    const { asked, give, carried, game, taken, supplies, city, freight } =
        await setUp({ answer: ([, second]) => second }),
      chosen: unknown[][] = [];

    game.engine.on('unit:trade-goods-chosen', (...args: unknown[]) =>
      chosen.push(args)
    );

    await give();

    expect(asked.length).equal(1);
    expect(asked[0].key()).equal('city.trade-goods');
    expect(asked[0].data()).eql({ city, unit: freight });
    expect(asked[0].choices().map((choice: any) => choice.value())).eql([
      ...supplies,
      FOOD,
    ]);
    expect(carried()).equal(supplies[1]);
    expect(taken()).eql([supplies[1]]);
    expect(chosen).eql([[freight, city, supplies[1]]]);
  });

  it('carries the first until it’s answered, so nothing waits', async (): Promise<void> => {
    let reply: (value: string) => void = () => {};
    const { give, carried, taken, supplies } = await setUp({
        answer: () => new Promise((resolve) => (reply = resolve)),
      }),
      given = give();

    expect(carried()).equal(supplies[0]);
    expect(taken()).eql([supplies[0]]);

    reply(FOOD);
    await given;

    expect(carried()).equal(FOOD);
    expect(taken()).eql([]);
  });

  it('never gives two what one city supplies once, whichever question is answered first', async (): Promise<void> => {
    const replies: ((value: string) => void)[] = [],
      { game, tradeGoods, city, freight, addFreight, give, supplies, taken } =
        await setUp({
          answer: () => new Promise((resolve) => replies.push(resolve)),
        }),
      second = addFreight(city),
      carries = () =>
        [freight, second].map((unit) => unitGoods(unit, game.pendingEffects)),
      asked = [
        give(),
        giveCaravanGoods(city, second, {
          tradeGoods,
          clientRegistry: game.clients,
          engine: game.engine,
          pendingEffectRegistry: game.pendingEffects,
        }),
      ];

    expect(carries()).eql(supplies.slice(0, 2));

    // Offered to the first before the second was given it.
    replies[0](supplies[1]);
    await asked[0];

    expect(carries()).eql(supplies.slice(0, 2));
    expect(taken()).eql(supplies.slice(0, 2));

    replies[1](supplies[2]);
    await asked[1];

    expect(carries()).eql([supplies[0], supplies[2]]);
    expect(taken()).eql([supplies[0], supplies[2]]);
  });

  it('gives back only what nothing else carries', async (): Promise<void> => {
    const {
        game,
        tradeGoods,
        city,
        addFreight,
        give,
        carried,
        supplies,
        taken,
      } = await setUp({ answer: () => FOOD }),
      other = addFreight(city),
      given = give();

    setUnitGoods(other, supplies[0], game.pendingEffects);
    await given;

    expect(carried()).equal(FOOD);
    expect(tradeGoods.inUse(city, supplies[0], other)).equal(false);
    expect(taken()).eql([supplies[0]]);
  });

  it('offers nothing that’s taken, and asks nothing when only food is left', async (): Promise<void> => {
    const { asked, give, carried, supplies, city, tradeGoods } = await setUp({
      answer: ([first]) => first,
    });

    tradeGoods.take(city, supplies[0]);
    await give();

    expect(asked[0].choices()[0].value()).equal(supplies[1]);

    supplies.forEach((goods: string) => tradeGoods.take(city, goods));
    await give();

    expect(asked.length).equal(1);
    expect(carried()).equal(FOOD);
  });

  it('keeps what it has for an answer that isn’t one, or too late', async (): Promise<void> => {
    const wrong = await setUp({ answer: () => 'Nonsense' }),
      late = await setUp({ answer: ([, second]) => second });

    await wrong.give();

    expect(wrong.carried()).equal(wrong.supplies[0]);

    const given = late.give();

    // The rules of the unit package say so in a game.
    late.freight.setDestroyed();
    late.freight.destroy();
    await given;

    expect(late.carried()).null;
    expect(late.taken()).eql([late.supplies[0]]);
  });

  it('picks a computer player’s from its supplies at random, and never asks (unit.cpp:2209)', async (): Promise<void> => {
    const free = await setUp({ computer: true, rolls: [0.5] }),
      one = await setUp({ computer: true, rolls: [0.5] }),
      none = await setUp({ computer: true, rolls: [0, 0.99] });

    await free.give();

    expect(free.carried()).equal(free.supplies[1]);
    expect(free.asked).eql([]);

    one.tradeGoods.take(one.city, one.supplies[1]);
    one.tradeGoods.take(one.city, one.supplies[2]);
    await one.give();

    expect(one.carried()).equal(one.supplies[0]);

    none.supplies.forEach((goods) => none.tradeGoods.take(none.city, goods));
    await none.give();

    expect(none.carried()).equal(none.supplies[2]);
  });

  it('is what the city does as it completes a unit that trades, and nothing else', async (): Promise<void> => {
    const { game, city, freight, carried, supplies } = await setUp({
        answer: () => Promise.reject(new Error('gone')),
      }),
      rule = game.rules
        .get(BuildingComplete)
        .find(
          (rule) => rule.id() === 'civ2-city:city/building-complete/trade-goods'
        )!,
      cityBuild: any = { city: () => city };

    expect(rule.validate(cityBuild, {} as any)).false;
    expect(rule.validate(cityBuild, freight as any)).true;

    rule.process(cityBuild, freight as any);
    await settled();

    expect(carried()).equal(supplies[0]);
  });
});
