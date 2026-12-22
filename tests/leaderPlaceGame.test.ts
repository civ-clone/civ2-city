import AvailableCityBuildItemsRegistry from '@civ-clone/core-city-build/AvailableCityBuildItemsRegistry';
import BuildPriority from '@civ-clone/core-city-build/Rules/BuildPriority';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import Civilization from '@civ-clone/core-civilization/Civilization';
import { Game } from '@civ-clone/core-game';
import Leader from '@civ-clone/core-civilization/Leader';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Temple from '@civ-clone/base-city-improvement-temple/Temple';
import { expect } from 'chai';
import mapWorld from './lib/mapWorld';
import register from '../registerRules';

class SomeLeader extends Leader {}

describe('A city on Auto in a game of its own', (): void => {
  it('should read its leader’s traits from that game', async (): Promise<void> => {
    const game = new Game();

    register(game);

    const player = new Player(game.rules),
      civilization = new Civilization(),
      asked: (typeof Leader)[] = [],
      getByLeader = game.traits.getByLeader.bind(game.traits);

    player.setCivilization(civilization);
    civilization.setLeader(new SomeLeader(game.traits));
    game.players.register(player);

    game.traits.getByLeader = (LeaderType: typeof Leader) => {
      asked.push(LeaderType);

      return getByLeader(LeaderType);
    };

    const world = await mapWorld(
        ['...', '...', '...'],
        game.rules,
        game.landMasses
      ),
      // Made without the game's rules, which want more of a game than this has.
      city = new City(player, world.get(1, 1), 'city', new RuleRegistry()),
      cityBuild = new CityBuild(
        city,
        new AvailableCityBuildItemsRegistry(),
        new RuleRegistry()
      );

    city.tiles = () => city.tile().getSurroundingArea(2);
    game.cities.register(city);
    game.cityBuilds.register(cityBuild);
    cityBuild.setAuto(true);
    asked.length = 0;

    try {
      game.rules.process(BuildPriority, cityBuild, Temple, []);
    } catch {
      // The survey may want more of a game than this has: only whose traits it read matters here.
    }

    expect(asked).to.include(SomeLeader);
  });
});
