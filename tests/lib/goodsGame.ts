import {
  Desert,
  Grassland,
  Hills,
  Mountains,
  Ocean,
  Plains,
} from '@civ-clone/civ2-world/Terrains';
import City from '@civ-clone/core-city/City';
import CityGrowth from '@civ-clone/core-city-growth/CityGrowth';
import Civilization from '@civ-clone/core-civilization/Civilization';
import FillGenerator from '@civ-clone/core-world/tests/lib/FillGenerator';
import Freight from '@civ-clone/base-unit-freight/Freight';
import { Game } from '@civ-clone/core-game';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TradeGoods from '../../lib/cityGoods';
import { TradeRole } from '@civ-clone/base-unit-role/Roles';
import Unit from '@civ-clone/core-unit/Unit';
import { unitRole } from '@civ-clone/base-unit-role/Rules/UnitRoles';
import World from '@civ-clone/core-world/World';
import register from '../../registerRules';

const letters: { [letter: string]: typeof Terrain } = {
  '.': Grassland,
  d: Desert,
  h: Hills,
  m: Mountains,
  p: Plains,
  '~': Ocean,
};

class LetterGenerator extends FillGenerator {
  #rows: string[];

  constructor(rows: string[], options: { [key: string]: any } = {}) {
    super(rows.length, rows[0].length, Grassland, options);

    this.#rows = rows;
  }

  async generate(): Promise<Terrain[]> {
    return this.#rows.flatMap((row: string): Terrain[] =>
      row.split('').map((letter: string): Terrain => new letters[letter]())
    );
  }
}

/** The land every test here is on: three stretches of it, unlike each other, in one land mass. */
export const land = [
  '~'.repeat(40),
  ...new Array(10).fill(
    '~~' + 'd'.repeat(4) + 'hm.p'.repeat(4) + 'p'.repeat(8) + '~'.repeat(10)
  ),
  '~'.repeat(40),
];

/** A game with civ2-city's rules, two players and a land to put their cities on. */
export const goodsGame = async (options: { [key: string]: any } = {}) => {
  const game = new Game();

  register(game);
  game.rules.register(
    unitRole('test:role', Freight as unknown as typeof Unit, TradeRole)
  );

  const world = await new World(
      new LetterGenerator(land, options),
      game.rules,
      game.landMasses
    ).build(),
    addPlayer = (CivilizationType = Civilization): Player => {
      const player = new Player(game.rules),
        research = new PlayerResearch(player, game.advances, game.rules);

      player.setCivilization(new CivilizationType());
      game.players.register(player);
      game.playerResearch.register(research);
      game.playerTreasuries.register(
        new PlayerTreasury(player, Gold, game.cityBuilds, game.rules)
      );

      return player;
    },
    addCity = (player: Player, x: number, y: number, size = 5): City => {
      // Made without the game's rules, which want more of a game than this has.
      const city = new City(
          player,
          world.get(x, y),
          `${x}`,
          new RuleRegistry()
        ),
        growth = new CityGrowth(city, game.rules);

      city.tiles = () => city.tile().getSurroundingArea(2);
      (growth as any)._size = size;
      game.cities.register(city);
      game.cityGrowth.register(growth);

      return city;
    },
    addFreight = (city: City): Unit => {
      const freight = new Freight(
        city,
        city.player(),
        city.tile(),
        game.rules
      ) as unknown as Unit;

      game.units.register(freight);

      return freight;
    };

  return {
    game,
    world,
    addPlayer,
    addCity,
    addFreight,
    tradeGoods: TradeGoods.of(game),
  };
};

export default goodsGame;
