import { FundingState, fundingOf } from '../lib/computerProduction';
import { atLevel, instanceOf, playedBy } from './lib/stubs';
import ApolloProgram from '@civ-clone/base-wonder-apolloprogram/ApolloProgram';
import { CIVIL_DISORDER } from '../lib/chooseProductionState';
import Capitalization from '@civ-clone/base-city-improvement-capitalization/Capitalization';
import City from '@civ-clone/core-city/City';
import Colossus from '@civ-clone/base-wonder-colossus/Colossus';
import CureForCancer from '@civ-clone/base-wonder-cureforcancer/CureForCancer';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import {
  PendingEffect,
  PendingEffectRegistry,
} from '@civ-clone/core-pending-effect';
import Destroyer from '@civ-clone/base-unit-destroyer/Destroyer';
import Palace from '@civ-clone/base-city-improvement-palace/Palace';
import Player from '@civ-clone/core-player/Player';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Pyramids from '@civ-clone/base-wonder-pyramids/Pyramids';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { Structural } from '../lib/spaceshipParts';
import SunTzusWarAcademy from '@civ-clone/base-wonder-suntzuswaracademy/SunTzusWarAcademy';
import Temple from '@civ-clone/base-city-improvement-temple/Temple';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { expect } from 'chai';
import getRules from '../Rules/Player/production';
import { productionFunding } from '@civ-clone/base-strategy-ai/Rules/ProductionFunding';
import { wonderGroupOf } from '../lib/wonderGroups';

// OpenCiv2 `src/auto/city_production.cpp` `city_process_production_ai_buy`, richardpenman/civ2@49f26ec. The expected
//  numbers are worked from the C by hand.
describe('what a computer player pays into a build', (): void => {
  const funding = (overrides: Partial<FundingState> = {}) =>
      fundingOf({
        build: 'improvement',
        gold: 1920,
        progress: 10,
        remaining: 1000,
        disorder: false,
        undefended: false,
        wonders: 0,
        fewestOfPeople: 99,
        mostOfPeople: 0,
        humanShipExists: false,
        behind: false,
        difficulty: 0,
        bestHumanRank: 0,
        worstHumanGold: 0,
        ...overrides,
      }),
    shields = (overrides: Partial<FundingState> = {}): number =>
      funding(overrides).shields;

  it('is nothing for most builds up to 2,000 gold, and a 512th of it over that', (): void => {
    expect(shields()).equal(0);
    expect(shields({ gold: 2000 })).equal(0);
    expect(shields({ gold: 2048 })).equal(4);
    expect(shields({ gold: 5120 })).equal(10);
    expect(shields({ gold: 5120, build: 'unit' })).equal(10);
    expect(shields({ gold: 5120, build: 'part' })).equal(10);
  });

  it('is a 64th to a 256th for a Wonder, by how many of its age others have, and twice that from 2,500', (): void => {
    const wonder = (overrides: Partial<FundingState>): number =>
      shields({ build: 'wonder', ...overrides });

    expect(wonder({})).equal(30);
    expect(wonder({ wonders: 3 })).equal(30);
    expect(wonder({ wonders: 2, fewestOfPeople: 2, mostOfPeople: 2 })).equal(
      15
    );
    expect(wonder({ wonders: 4, fewestOfPeople: 2, mostOfPeople: 2 })).equal(7);
    // 5,120 / 64 twice, and 5,120 / 512.
    expect(wonder({ gold: 5120 })).equal(170);
    expect(wonder({ gold: 2499 })).equal(39 + 4);
    expect(wonder({ gold: 2500 })).equal(39 * 2 + 4);
  });

  it('is a 128th for a part once a person has a ship, twice that when behind', (): void => {
    expect(shields({ build: 'part', humanShipExists: true })).equal(15);
    expect(
      shields({ build: 'part', humanShipExists: true, behind: true })
    ).equal(30);
    expect(shields({ build: 'part', behind: true })).equal(0);
  });

  it('is an 8th for a Palace, a city in disorder and an undefended one, once begun', (): void => {
    expect(shields({ build: 'palace' })).equal(240);
    expect(shields({ build: 'palace', progress: 0 })).equal(0);
    expect(shields({ disorder: true })).equal(240);
    expect(shields({ disorder: true, build: 'unit' })).equal(0);
    expect(shields({ undefended: true, build: 'unit' })).equal(240);
    expect(shields({ undefended: true })).equal(0);
    expect(shields({ build: 'first-nuclear' })).equal(120);
  });

  it('is never more than the build still needs', (): void => {
    expect(shields({ build: 'palace', remaining: 12 })).equal(12);
    expect(shields({ build: 'palace', remaining: 0 })).equal(0);
  });

  it('sells what the build has too many of, as after a change to something cheaper', (): void => {
    // `int_clamp(0, 0, 50 - 392)` is -342, and its refund -102 / 8: 500 gold becomes 830.
    expect(
      funding({ gold: 500, progress: 392, remaining: -342, difficulty: 3 })
    ).eql({ shields: -342, cost: -330 });
    // Whatever share it would have paid in.
    expect(
      funding({ build: 'palace', gold: 0, progress: 60, remaining: -10 })
    ).eql({ shields: -10, cost: -10 });
  });

  it('costs a little less the higher the level and the better the best person is doing', (): void => {
    const cost = (overrides: Partial<FundingState>): number =>
      funding({
        build: 'palace',
        gold: 800,
        difficulty: 3,
        worstHumanGold: 5000,
        ...overrides,
      }).cost;

    // 100 shields: 30 off over 8 - the rank.
    expect(cost({})).equal(100 - 3);
    expect(cost({ bestHumanRank: 7 })).equal(100 - 30);
    expect(cost({ bestHumanRank: 7, worstHumanGold: 100 })).equal(100 - 30);
    // Half of that from 1,000 gold, and none from 2,000, for a player richer than the last of the people.
    expect(cost({ bestHumanRank: 7, gold: 1600 })).equal(200 - 60);
    expect(cost({ bestHumanRank: 7, gold: 1600, worstHumanGold: 100 })).equal(
      200 - 30
    );
    expect(cost({ bestHumanRank: 7, gold: 2000, worstHumanGold: 100 })).equal(
      250
    );
  });
});

describe("the Wonders' groups", (): void => {
  it('are of seven, in order', (): void => {
    expect(
      [Pyramids, SunTzusWarAcademy, ApolloProgram, CureForCancer].map((Type) =>
        wonderGroupOf(Type as unknown as typeof Wonder)
      )
    ).eql([0, 1, 3, 3]);
    expect(wonderGroupOf(class Another extends Wonder {})).equal(null);
  });
});

describe("a computer player's production, as the shared AI asks", (): void => {
  // A person with a city of `size`, or with nothing left at 0. `parts`, of a ship they're building, and `knows`, whether
  //  they know Space Flight.
  type Person = {
    gold?: number;
    knows?: boolean;
    parts?: boolean;
    size?: number;
    wonders?: (typeof Wonder)[];
  };

  const setUp = (
    item: unknown,
    gold: number,
    {
      automated = false,
      cityState = false,
      disorder = false,
      people = [{ wonders: [Colossus as unknown as typeof Wonder] }],
      progress = 10,
      undefended = false,
    }: {
      automated?: boolean;
      cityState?: boolean;
      disorder?: boolean;
      people?: Person[];
      progress?: number;
      undefended?: boolean;
    } = {}
  ) => {
    const computer = instanceOf(Player),
      persons = new Map<Player, Person>(
        people.map((person) => [instanceOf(Player), person])
      ),
      city = {
        player: () => computer,
        tile: () => ({}),
        yields: () => [],
      } as unknown as City,
      treasuryOf = (player: Player, amount: number) =>
        ({
          player: () => player,
          value: () => amount,
          yield: () => Gold,
        } as unknown as PlayerTreasury),
      treasury = treasuryOf(computer, gold),
      rules = new RuleRegistry(),
      pendingEffectRegistry = new PendingEffectRegistry(),
      wondersOf = (player: Player) =>
        (player === computer
          ? [Pyramids as unknown as typeof Wonder]
          : persons.get(player)!.wonders ?? []
        ).map((Type) => instanceOf(Type));

    if (disorder) {
      pendingEffectRegistry.register(new PendingEffect(CIVIL_DISORDER, city));
    }

    rules.register(
      ...getRules({
        cityBuildRegistry: {
          getByCity: () => ({
            building: () => (item === null ? null : { item: () => item }),
            progress: () => ({ value: () => progress }),
            remaining: () => 1000,
          }),
        } as any,
        cityGrowthRegistry: {
          getByCity: ({ size }: { size: number }) => ({ size: () => size }),
        } as any,
        cityRegistry: {
          getByPlayer: (player: Player) => {
            const size = persons.get(player)?.size ?? 4;

            return player === computer || size === 0 ? [] : [{ size }];
          },
        } as any,
        clientRegistry: playedBy(
          ...persons.keys(),
          ...(automated ? [computer] : [])
        ),
        gameDifficultyRegistry: atLevel(3),
        isCityState: () => cityState,
        pendingEffectRegistry,
        playerRegistry: { entries: () => [computer, ...persons.keys()] } as any,
        playerResearchRegistry: {
          getByPlayer: (player: Player) => ({
            complete: () => [],
            completed: () => persons.get(player)?.knows ?? false,
          }),
        } as any,
        playerTreasuryRegistry: {
          getByPlayer: (player: Player) => [
            player === computer
              ? treasury
              : treasuryOf(player, persons.get(player)!.gold ?? 0),
          ],
        } as any,
        spaceshipRegistry: {
          getActiveByPlayer: (player: Player) =>
            persons.get(player)?.parts
              ? {
                  activeParts: () => [instanceOf(Structural)],
                  inactiveParts: () => [],
                }
              : null,
          getBy: () => [],
        } as any,
        turn: { value: () => 1 } as any,
        unitRegistry: {
          getByPlayer: () => [],
          getByTile: () => (undefended ? [] : [{}]),
        } as any,
        wonderRegistry: {
          entries: () => [computer, ...persons.keys()].flatMap(wondersOf),
          getByPlayer: wondersOf,
        } as any,
      })
    );

    return productionFunding(rules, city, treasury);
  };

  it('pays into a Wonder by its group, and into the rest from 2,000 gold', (): void => {
    // One of the group each: a 128th, twice, and a 512th.
    expect(setUp(Colossus, 5120)).eql({ shields: 90, cost: 90 });
    // None of the last group.
    expect(setUp(ApolloProgram, 5120)).eql({ shields: 170, cost: 170 });
    expect(setUp(Temple, 5120)).eql({ shields: 10, cost: 10 });
    expect(setUp(Structural, 5120)).eql({ shields: 10, cost: 10 });
    expect(setUp(Temple, 1000)).eql({ shields: 0, cost: 0 });
    expect(setUp(null, 5120)).eql({ shields: 0, cost: 0 });
  });

  it("leaves a person's cities to buy as they do", (): void => {
    expect(setUp(Temple, 5120, { automated: true })).equal(null);
  });

  it("leaves a city state's, which the original has none of, to buy as the shared AI does", (): void => {
    expect(setUp(Temple, 5120, { cityState: true })).equal(null);
  });

  it('pays nothing into Capitalization, whose box becomes gold as it is', (): void => {
    expect(setUp(Capitalization, 5120)).eql({ shields: 0, cost: 0 });
  });

  it('pays an eighth for a Palace once it has shields, not before', (): void => {
    expect(setUp(Palace, 1600, { people: [] })?.shields).equal(200);
    expect(setUp(Palace, 1600, { people: [], progress: 0 })?.shields).equal(0);
  });

  it('pays an eighth in a city in disorder, and for a unit in one with none', (): void => {
    expect(setUp(Temple, 1600, { disorder: true })?.shields).equal(200);
    expect(setUp(Destroyer, 1600)?.shields).equal(0);
    expect(setUp(Destroyer, 1600, { undefended: true })?.shields).equal(200);
  });

  it('pays for a part by whether a person has a ship, and twice that once behind it', (): void => {
    const part = (person: Person) =>
      setUp(Structural, 1600, { people: [person] })?.shields;

    expect(part({})).equal(0);
    expect(part({ parts: true })).equal(12);
    expect(part({ parts: true, knows: true })).equal(24);
  });

  it("goes by the best-ranked person's rank and the lowest-ranked one's gold", (): void => {
    // 100 shields at King: 30 off, over 8 less the best person's rank, and half that if it's richer than the last of them.
    const cost = (gold: number, people: Person[]) =>
      setUp(Palace, gold, { people })?.cost;

    // No one to rank: 0, and 0 gold.
    expect(cost(800, [])).equal(100 - 3);
    // The strongest of all, 7, and below the computer player, 6, by its 25 for its gold.
    expect(cost(800, [{ size: 9 }])).equal(100 - 30);
    expect(cost(800, [{ size: 1 }])).equal(100 - 15);
    // The last of them has more gold than it, or less, whatever the first has.
    expect(cost(1600, [{ size: 90 }, { size: 9, gold: 1700 }])).equal(200 - 60);
    expect(cost(1600, [{ size: 90, gold: 1700 }, { size: 9 }])).equal(200 - 30);
  });

  it('leaves out a person who has lost everything', (): void => {
    const gone: Person = { size: 0, gold: 5000, parts: true },
      colossus = [Colossus as unknown as typeof Wonder];

    // The lowest-ranked person's gold is the living one's, 0, and the fewest Wonders of the group are theirs, 2 to the
    //  player's 1: a 64th, where counting the other's none would make it a 128th.
    expect(setUp(Palace, 1600, { people: [{ size: 90 }, gone] })?.cost).equal(
      200 - 30
    );
    expect(
      setUp(Colossus, 1280, {
        people: [{ wonders: [...colossus, ...colossus] }, gone],
      })?.shields
    ).equal(20);
    expect(setUp(Structural, 1600, { people: [gone] })?.shields).equal(0);
  });
});
