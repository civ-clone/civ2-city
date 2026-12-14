import City from '@civ-clone/core-city/City';
import Engine from '@civ-clone/core-engine/Engine';
import InciteRevolt from '@civ-clone/base-unit-action-incite-revolt/InciteRevolt';
import Player from '@civ-clone/core-player/Player';
import captured from '../Rules/City/captured';
import { expect } from 'chai';

// `city:captured` carries the cause, so a listener can tell a conquest from a city incited to revolt
//  (civ-clone/web-renderer#1080).
describe('city:captured emit', (): void => {
  it('emits the city, the captor, the player it was taken from and the cause', (): void => {
    const emitted: unknown[][] = [],
      engine = {
        emit: (...args: unknown[]) => emitted.push(args),
      } as unknown as Engine,
      rule = captured(undefined, undefined, undefined, engine).find(
        (rule) => rule.id() === 'civ2-city:city/captured/emit'
      )!,
      city = Object.create(City.prototype) as City,
      captor = Object.create(Player.prototype) as Player,
      player = Object.create(Player.prototype) as Player,
      cause = Object.create(InciteRevolt.prototype);

    rule.process(city, captor, player, cause);

    expect(emitted).to.deep.equal([
      ['city:captured', city, captor, player, cause],
    ]);
  });
});
