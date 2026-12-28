import { Democracy, Fundamentalism, Monarchy, Republic } from '../Governments';
import { startInDisorder, takeCapturedDisorder } from '../lib/capturedDisorder';
import { CIVIL_DISORDER } from '../lib/chooseProductionState';
import City from '@civ-clone/core-city/City';
import Government from '@civ-clone/core-government/Government';
import PendingEffect from '@civ-clone/core-pending-effect/PendingEffect';
import { PendingEffectRegistry } from '@civ-clone/core-pending-effect';
import Player from '@civ-clone/core-player/Player';
import ProcessYield from '@civ-clone/core-city/Rules/ProcessYield';
import { Production } from '../Yields';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { atLevel, instanceOf, playedBy } from './lib/stubs';
import capturedDisorder from '../Rules/City/captured-disorder';
import { cityStatus } from '@civ-clone/base-city-happiness-status/lib/cityStatus';
import { expect } from 'chai';
import processYield from '../Rules/City/process-yield';

// OpenCiv2 `src/auto/city.cpp:5151` `city_capture_aftermath`, and `city_process_production`'s disordered city.
const cityNamed = (destroyed: boolean = false): City =>
  instanceOf(City, { destroyed: () => destroyed, yields: () => [] });

describe('a captured city', (): void => {
  const captor = instanceOf(Player),
    loser = instanceOf(Player);

  const startsInDisorder = ({
    captors = Monarchy as typeof Government,
    losers = Monarchy as typeof Government,
    level = 1,
    person = true,
    destroyed = false,
  } = {}): boolean => {
    const pendingEffectRegistry = new PendingEffectRegistry(),
      city = cityNamed(destroyed),
      [rule] = capturedDisorder({
        clientRegistry: person ? playedBy(captor) : playedBy(loser),
        gameDifficultyRegistry: atLevel(level),
        pendingEffectRegistry,
        playerGovernmentRegistry: {
          getByPlayer: (player: Player) => ({
            is: (Type: typeof Government) =>
              Type === (player === captor ? captors : losers),
          }),
        } as any,
      });

    if (rule.validate(city, captor, loser, null)) {
      rule.process(city, captor, loser, null);
    }

    return cityStatus(CIVIL_DISORDER, city, pendingEffectRegistry) !== null;
  };

  it('starts in disorder for a person where either side is a Republic or a Democracy', (): void => {
    expect(startsInDisorder({ captors: Republic })).equal(true);
    expect(startsInDisorder({ captors: Democracy })).equal(true);
    expect(startsInDisorder({ losers: Republic })).equal(true);
    expect(startsInDisorder({ losers: Democracy })).equal(true);
  });

  it('starts calm under any other government, on Chieftain, for a computer player, or destroyed', (): void => {
    expect(startsInDisorder()).equal(false);
    expect(startsInDisorder({ losers: Fundamentalism })).equal(false);
    expect(startsInDisorder({ captors: Republic, level: 0 })).equal(false);
    expect(startsInDisorder({ captors: Republic, person: false })).equal(false);
    expect(startsInDisorder({ captors: Republic, destroyed: true })).equal(
      false
    );
  });

  // `turns` productions of 5 in a city whose citizens are content, and what each added.
  const produce = (
    pendingEffectRegistry: PendingEffectRegistry,
    city: City,
    turns: number
  ): { added: number[]; checks: number; gold: number } => {
    const ruleRegistry = new RuleRegistry(),
      added: number[] = [];
    let checks = 0;

    ruleRegistry.register(
      ...processYield(
        {
          getByCity: () => ({
            add: (production: Production) => added.push(production.value()),
            building: () => null,
            check: () => checks++,
          }),
        } as any,
        undefined,
        undefined,
        ruleRegistry,
        undefined,
        undefined,
        pendingEffectRegistry
      )
    );

    for (let turn = 0; turn < turns; turn++) {
      const production = new Production(5);

      ruleRegistry.process(ProcessYield, production, city, [production]);
    }

    return { added, checks };
  };

  it('makes nothing its first turn, and is as it feels after that', (): void => {
    const pendingEffectRegistry = new PendingEffectRegistry(),
      city = cityNamed();

    startInDisorder(city, pendingEffectRegistry);

    expect(produce(pendingEffectRegistry, city, 2)).to.deep.equal({
      added: [5],
      checks: 2,
    });
    // The disorder stands until civ2-city-happiness' check.
    expect(
      cityStatus(CIVIL_DISORDER, city, pendingEffectRegistry)
    ).to.not.equal(null);
  });

  // A save from before this has the disorder with nothing beside it: the city's own feelings decide, as they did.
  it('makes what it makes in a game saved with its disorder recorded before this', (): void => {
    const pendingEffectRegistry = new PendingEffectRegistry(),
      city = cityNamed();

    pendingEffectRegistry.register(new PendingEffect(CIVIL_DISORDER, city));

    expect(produce(pendingEffectRegistry, city, 1).added).to.deep.equal([5]);
    expect(takeCapturedDisorder(city, pendingEffectRegistry)).equal(false);
  });

  it('is recorded once', (): void => {
    const pendingEffectRegistry = new PendingEffectRegistry(),
      city = cityNamed();

    pendingEffectRegistry.register(new PendingEffect(CIVIL_DISORDER, city));
    startInDisorder(city, pendingEffectRegistry);

    expect(pendingEffectRegistry.getByTarget(city)).to.have.length(1);
    expect(takeCapturedDisorder(city, pendingEffectRegistry)).equal(true);
    expect(takeCapturedDisorder(city, pendingEffectRegistry)).equal(false);
  });
});
