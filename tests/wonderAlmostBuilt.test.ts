import City from '@civ-clone/core-city/City';
import { Production, UnitSupportProduction } from '../Yields';
import { Game } from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Pyramids from '@civ-clone/base-wonder-pyramids/Pyramids';
import Temple from '@civ-clone/base-city-improvement-temple/Temple';
import TurnEnd from '@civ-clone/core-player/Rules/TurnEnd';
import { expect } from 'chai';
import { instanceOf, playedBy } from './lib/stubs';
import register from '../registerRules';
import turnEnd from '../Rules/Player/turn-end';

// OpenCiv2 `src/auto/city_production.cpp:2852` `city_process_production_almost_wonder`.
describe('a Wonder almost finished', (): void => {
  const computer = instanceOf(Player),
    person = instanceOf(Player);

  // The city makes 10 shields and 2 go on its units.
  const told = ({
    Item = Pyramids as unknown,
    remaining = 8,
    built = false,
    player = computer,
  } = {}): unknown[][] => {
    const events: unknown[][] = [],
      support = instanceOf(UnitSupportProduction, { value: () => -2 }),
      city = instanceOf(City, {
        yields: () => [new Production(10), support],
      }),
      [rule] = turnEnd({
        cityBuildRegistry: {
          getByCity: () => ({
            building: () => (Item === null ? null : { item: () => Item }),
            remaining: () => remaining,
          }),
        } as any,
        cityRegistry: { getByPlayer: () => [city] } as any,
        clientRegistry: playedBy(person),
        engine: {
          emit: (name: string, Wonder: unknown, where: unknown) =>
            events.push([name, Wonder, where === city]),
        } as any,
        wonderRegistry: {
          entries: () => (built ? [instanceOf(Pyramids)] : []),
        } as any,
      });

    if (rule.validate(player)) {
      rule.process(player);
    }

    return events;
  };

  it('is told of when one more turn of shields finishes it', (): void => {
    expect(told()).to.deep.equal([['wonder:almost-built', Pyramids, true]]);
    expect(told({ remaining: 0 })).to.have.length(1);
    expect(told({ remaining: 9 })).to.have.length(0);
  });

  it("is not told of a Wonder already built, anything else, or a person's city", (): void => {
    expect(told({ built: true })).to.have.length(0);
    expect(told({ Item: Temple })).to.have.length(0);
    expect(told({ Item: null })).to.have.length(0);
    expect(told({ player: person })).to.have.length(0);
  });

  it('is asked at the end of a turn once the package is registered', (): void => {
    const game = new Game();

    register(game);

    expect(game.rules.get(TurnEnd).map((rule) => rule.id())).to.include(
      'civ2-city:player/turn-end/wonder-almost-built'
    );
  });
});
