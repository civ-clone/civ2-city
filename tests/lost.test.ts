import {
  generateGenerator,
  generateWorld,
} from '@civ-clone/core-world/tests/lib/buildWorld';
import Captured from '@civ-clone/core-city/Rules/Captured';
import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Engine from '@civ-clone/core-engine/Engine';
import { Land } from '@civ-clone/core-terrain/Types';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { expect } from 'chai';
import lost from '../Rules/City/lost';

describe('city:lost', (): void => {
  it('is raised once for each city lost, as the player who held it', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      engine = new Engine(),
      world = await generateWorld(generateGenerator(9, 9, Land), ruleRegistry),
      told: [City, Player, Player | null, boolean][] = [],
      owner = new Player(ruleRegistry),
      enemy = new Player(ruleRegistry),
      cityAt = (x: number, y: number): City =>
        new City(owner, world.get(x, y), 'city', ruleRegistry);

    engine.on(
      'city:lost',
      (city: City, player: Player, by: Player | null, destroyed: boolean) =>
        told.push([city, player, by, destroyed])
    );
    ruleRegistry.register(...lost(engine));

    // Taken.
    const taken = cityAt(1, 1);

    taken.capture(enemy);

    expect(told).to.deep.equal([[taken, owner, enemy, false]]);

    // Taken and razed in the capture, as a size 1 city is: the old owner's loss alone, once.
    const razed = cityAt(4, 4);

    ruleRegistry.register(
      new Captured(
        new Effect((city: City): void => {
          if (city === razed) {
            city.destroy();
          }
        })
      )
    );
    told.length = 0;
    razed.capture(enemy);

    expect(told).to.deep.equal([[razed, owner, enemy, true]]);

    // Destroyed by nobody, as a starved city is.
    const starved = cityAt(7, 7);

    told.length = 0;
    starved.destroy();

    expect(told).to.deep.equal([[starved, owner, null, true]]);
  });
});
