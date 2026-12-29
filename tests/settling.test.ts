import { Despotism, Monarchy, Republic } from '../Governments';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import City from '@civ-clone/core-city/City';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Expansionist from '@civ-clone/base-leader-trait-development/Development/Expansionist';
import FoundsCities from '@civ-clone/base-unit-trait-founds-cities/FoundsCities';
import LandMassRegistry from '@civ-clone/core-world/LandMassRegistry';
import Leader from '@civ-clone/core-civilization/Leader';
import Perfectionist from '@civ-clone/base-leader-trait-development/Development/Perfectionist';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { Settling } from '../lib/settling';
import { DevelopmentScale } from '@civ-clone/core-civilization/LeaderScale';
import { personalities } from '@civ-clone/base-leader-personality/Personality';
import defaultGame from '@civ-clone/core-game/defaultGame';
import TerrainChanged from '@civ-clone/core-world/Rules/TerrainChanged';
import Tile from '@civ-clone/core-world/Tile';
import Trait from '@civ-clone/core-civilization/Trait';
import TraitRegistry from '@civ-clone/core-civilization/TraitRegistry';
import Unit from '@civ-clone/core-unit/Unit';
import { citySiteWorth } from '@civ-clone/base-strategy-ai/Rules/CitySite';
import { diagonalDistance } from '../lib/capitalLink';
import { expect } from 'chai';
import getRules from '../Rules/Player/settling';
import { governedBy, instanceOf } from './lib/stubs';
import mapWorld from './lib/mapWorld';
import { scienceRateWanted } from '@civ-clone/base-strategy-ai/Rules/ScienceRateWanted';
import { settlersFirst } from '@civ-clone/base-strategy-ai/Rules/SettlersFirst';
import { unitTraits } from '@civ-clone/core-unit/Rules/UnitTraits';
import { terrainWorkersWanted } from '@civ-clone/base-strategy-ai/Rules/TerrainWorkersWanted';

// OpenCiv2 `ai_orders_city_site` and `ai_civ_turn_assess` (`src/auto/ai.cpp`), `tile_owner_or_fertility`
//  (`src/auto/map.cpp`) and `city_choose_production_settler_score` (`src/auto/city_production.cpp`),
//  richardpenman/civ2@49f26ec.

class SomeLeader extends Leader {}

class SomeSettlers extends Unit {}

class BuiltSettlers extends SomeSettlers {}

// One long island, and another away from it: far more fertile land than a few cities need.
const WIDTH = 60,
  HEIGHT = 20,
  rows = new Array(HEIGHT)
    .fill(0)
    .map((_, y) =>
      y > 0 && y < 13
        ? '~' + '.'.repeat(40) + '~'.repeat(WIDTH - 41)
        : y > 14 && y < 18
        ? '~' + '.'.repeat(10) + '~'.repeat(WIDTH - 11)
        : '~'.repeat(WIDTH)
    );

describe('how computer players settle', (): void => {
  const setUp = async ({
    Government = Despotism as any,
    trait = null as null | (new (LeaderType: typeof Leader) => Trait),
    map = rows,
    mapMaking = false,
    topologyId = 'square',
    allied = false,
  } = {}) => {
    const ruleRegistry = new RuleRegistry(),
      landMassRegistry = new LandMassRegistry(),
      cityRegistry = new CityRegistry(),
      traitRegistry = new TraitRegistry(),
      units: Unit[] = [],
      builds = new Map<City, unknown>(),
      turn = { now: 1 },
      war = { now: false },
      // What a tile's fertility is taken for: 10, unless it's said here.
      fertilities = new Map<Tile, number>(),
      world = await mapWorld(map, ruleRegistry, landMassRegistry, {
        topologyId,
      }),
      player = new Player(ruleRegistry),
      rival = new Player(ruleRegistry),
      civilization = new Civilization();

    if (trait !== null) {
      traitRegistry.register(new trait(SomeLeader));
    }

    player.setCivilization(civilization);
    civilization.setLeader(new SomeLeader(traitRegistry));

    const dependencies = {
        allied: (): boolean => allied,
        cityBuildRegistry: {
          getByCity: (city: City) => ({
            building: () =>
              builds.has(city) ? { item: () => builds.get(city) } : null,
          }),
        } as any,
        atWar: () => war.now,
        cityRegistry,
        landMassRegistry,
        playerGovernmentRegistry: governedBy(Government),
        playerResearchRegistry: {
          getByPlayer: () => ({ completed: () => mapMaking }),
        } as any,
        ruleRegistry,
        traitRegistry,
        turn: { value: () => turn.now } as any,
        unitRegistry: {
          entries: () => units,
          getByPlayer: (owner: Player) =>
            units.filter((unit) => unit.player() === owner),
        } as any,
      },
      settling = new (class extends Settling {
        fertility(tile: Tile): number {
          return tile.isLand() ? fertilities.get(tile) ?? 10 : 0;
        }
      })(dependencies);

    return {
      builds,
      fertile: (x: number, y: number, value: number): void => {
        fertilities.set(world.get(x, y), value);
      },
      city: (x: number, y: number, owner: Player = player): City => {
        const city = new City(owner, world.get(x, y), 'city', ruleRegistry);

        cityRegistry.register(city);

        return city;
      },
      dependencies,
      landMassOf: (x: number, y: number) =>
        landMassRegistry.getByTile(world.get(x, y))!,
      nextTurn: (): void => {
        turn.now++;
      },
      player,
      rival,
      ruleRegistry,
      settling,
      site: (x: number, y: number) => settling.site(player, world.get(x, y)),
      war,
      unit: (
        x: number,
        y: number,
        {
          attack = 0,
          city = null,
          owner = player,
        }: { attack?: number; city?: City | null; owner?: Player } = {}
      ): void => {
        units.push(
          instanceOf(SomeSettlers, {
            attack: () => ({ value: () => attack }),
            city: () => city,
            destroyed: () => false,
            hasTrait: (Type: unknown) => Type === FoundsCities && attack === 0,
            player: () => owner,
            tile: () => world.get(x, y),
          })
        );
      },
      world,
    };
  };

  describe('where', (): void => {
    it('should take any fertile tile on land with none of its cities, and no other', async (): Promise<void> => {
      const { fertile, site } = await setUp();

      fertile(6, 6, 0);

      expect(site(5, 6)).deep.equal({ worth: 10, crowded: false });
      expect(site(6, 6)).equal(null);
      expect(site(50, 6)).equal(null);
    });

    it('should never take a tile a city works, whoever owns it', async (): Promise<void> => {
      const { city, rival, site } = await setUp();

      city(10, 6);
      city(30, 6, rival);

      expect(site(12, 7)).equal(null);
      expect(site(28, 5)).equal(null);
      expect(site(12, 8)).not.equal(null);
    });

    it('should count a tile within 3 of a city as 8, or as nothing if it was only 8', async (): Promise<void> => {
      const { city, fertile, site } = await setUp();

      city(10, 6);
      fertile(13, 6, 15);
      fertile(13, 7, 8);
      fertile(14, 6, 15);

      expect(site(13, 6)).deep.equal({ worth: 8, crowded: true });
      expect(site(13, 7)).equal(null);
      expect(site(14, 6)).deep.equal({ worth: 15, crowded: false });
    });

    it('should want a site 15 less its fertility from the nearest city, counting others’', async (): Promise<void> => {
      const { city, fertile, rival, site } = await setUp();

      city(2, 6);
      city(20, 6, rival);
      fertile(27, 6, 8);
      fertile(26, 6, 8);
      fertile(26, 7, 9);
      fertile(25, 6, 9);

      expect(site(27, 6)!.crowded).equal(false);
      expect(site(26, 6)!.crowded).equal(true);
      expect(site(26, 7)!.crowded).equal(false);
      expect(site(25, 6)!.crowded).equal(true);
    });

    it('should not mind how near another player’s city is on land with none of its own', async (): Promise<void> => {
      const { city, rival, site } = await setUp();

      city(2, 16);
      city(20, 6, rival);

      expect(site(24, 6)!.crowded).equal(false);
    });

    it('should need tiles for each city by where the player stands between two attitudes (civ-clone/web-renderer#2454)', async (): Promise<void> => {
      const { city, fertile, landMassOf, player, settling } = await setUp({
          mapMaking: true,
        }),
        registry = defaultGame.extension(personalities),
        personality = registry.forPlayer(player);

      city(1, 15);
      city(10, 17);
      fertile(3, 17, 0);

      try {
        // 29 fertile tiles, and its two cities counted twice: full at 7 each, 4 × 7 + 2.
        expect(settling.isCrowded(player, landMassOf(1, 15))).equal(true);

        // Two fifths of the way to Perfectionist: 6.6 each, 4 × 6.6 + 2, which 29 is enough for.
        personality.setPlace(DevelopmentScale, -0.4);
        settling.invalidate();
        expect(settling.isCrowded(player, landMassOf(1, 15))).equal(false);
      } finally {
        registry.unregister(personality);
      }
    });

    it('should offer no crowded site on a land mass that’s full, but still any with room', async (): Promise<void> => {
      const { city, fertile, landMassOf, player, settling, site } = await setUp(
        { mapMaking: true }
      );

      city(1, 15);
      fertile(3, 17, 0);

      // 29 fertile tiles: too many for its one city, counted twice, to be full at 6 + 1 each (it's alone there), but
      //  not for two: 4 × 7 + 2.
      expect(settling.isCrowded(player, landMassOf(1, 15))).equal(false);

      fertile(5, 15, 8);
      expect(site(5, 15)!.crowded).equal(true);

      city(10, 17);
      settling.invalidate();

      expect(settling.isCrowded(player, landMassOf(1, 15))).equal(true);
      expect(site(5, 15)).equal(null);
    });

    it('should not find land full before Map Making, and find it so with a unit for every two tiles', async (): Promise<void> => {
      const early = await setUp(),
        later = await setUp({ mapMaking: true });

      [early, later].forEach(({ city, rival, unit }) => {
        city(1, 15);

        for (let i = 0; i < 14; i++) {
          unit(2, 16, { attack: 1, owner: rival });
        }

        unit(3, 16, { attack: 1 });
      });

      expect(
        early.settling.isCrowded(early.player, early.landMassOf(1, 15))
      ).equal(false);
      expect(
        later.settling.isCrowded(later.player, later.landMassOf(1, 15))
      ).equal(true);
    });

    it('should want a tile more for each city on a large map', async (): Promise<void> => {
      // The same island, of 30 tiles, on maps of 60 x 20 and 100 x 30: 2 cities of its own, counted twice, need 4 x 7 + 2
      //  on one and 4 x 8 + 2 on the other.
      const wide = new Array(30)
          .fill(0)
          .map((_, y) =>
            y > 14 && y < 18
              ? '~' + '.'.repeat(10) + '~'.repeat(89)
              : '~'.repeat(100)
          ),
        full = async (map: string[]): Promise<boolean> => {
          const { city, landMassOf, player, settling } = await setUp({
            map,
            mapMaking: true,
          });

          city(1, 15);
          city(10, 17);

          return settling.isCrowded(player, landMassOf(1, 15));
        };

      expect(await full(rows)).equal(false);
      expect(await full(wide)).equal(true);
    });

    it('should count its own cities and units twice, an ally’s too, anyone else’s once, and none that can’t attack', async (): Promise<void> => {
      const full = async (
        what: 'city' | 'unit',
        whose: 'own' | 'ally' | 'other',
        count: number,
        attack = 1
      ): Promise<boolean> => {
        const setup = await setUp({
            allied: whose === 'ally',
            mapMaking: true,
          }),
          owner = whose === 'own' ? setup.player : setup.rival;

        for (let i = 0; i < count; i++) {
          if (what === 'city') {
            setup.city(1 + i, 15, owner);
          } else {
            setup.unit(2, 16, { attack, owner });
          }
        }

        return setup.settling.isCrowded(setup.player, setup.landMassOf(1, 15));
      };

      // 30 tiles: fewer than twice 16 units, counted.
      expect(await full('unit', 'own', 7)).equal(false);
      expect(await full('unit', 'own', 8)).equal(true);
      expect(await full('unit', 'ally', 8)).equal(true);
      expect(await full('unit', 'other', 15)).equal(false);
      expect(await full('unit', 'other', 16)).equal(true);
      expect(await full('unit', 'own', 30, 0)).equal(false);
      // 7 for each city while it's alone there, an ally beside it or not; 6 with another's.
      expect(await full('city', 'own', 2)).equal(false);
      expect(await full('city', 'own', 3)).equal(true);
      expect(await full('city', 'ally', 2)).equal(false);
      expect(await full('city', 'ally', 3)).equal(true);
      expect(await full('city', 'other', 4)).equal(false);
      expect(await full('city', 'other', 5)).equal(true);
    });

    it('should count no barbarians', async (): Promise<void> => {
      const { city, landMassOf, player, rival, settling, unit } = await setUp({
        mapMaking: true,
      });

      rival.setCivilization(new Barbarian());
      city(1, 15);

      for (let i = 0; i < 20; i++) {
        unit(2, 16, { attack: 1, owner: rival });
      }

      for (let i = 2; i < 10; i++) {
        city(i, 15, rival);
      }

      expect(settling.isCrowded(player, landMassOf(1, 15))).equal(false);
    });

    it('should judge land once a turn', async (): Promise<void> => {
      const { city, fertile, landMassOf, nextTurn, player, settling } =
          await setUp({
            mapMaking: true,
          }),
        full = () => settling.isCrowded(player, landMassOf(1, 15));

      fertile(3, 17, 0);
      city(1, 15);
      expect(full()).equal(false);
      city(10, 17);
      expect(full()).equal(false);
      nextTurn();
      expect(full()).equal(true);
    });

    ['staggered-iso', 'hex-odd-r'].forEach((topologyId) =>
      it(`should keep cities apart on a ${topologyId} grid`, async function (): Promise<void> {
        // It asks about every tile of the land, which takes longer than Mocha's 2 seconds on a busy machine.
        this.timeout(20000);

        const { city, player, settling, world } = await setUp({ topologyId }),
          from = city(20, 6).tile();

        world
          .entries()
          .filter((tile) => tile.isLand())
          .forEach((tile) => {
            const site = settling.site(player, tile);

            // Each is worth 10 at most, so an uncrowded one is 5 or more away.
            if (site !== null && !site.crowded) {
              expect(diagonalDistance(tile, from)).at.least(5);
            }

            if (tile.distanceFrom(from) < 2.5) {
              expect(site).equal(null);
            } else if (tile.distanceFrom(from) > 9) {
              expect(site).deep.equal(
                { worth: 10, crowded: false },
                `${tile.x()},${tile.y()}`
              );
            }
          });
      })
    );
  });

  describe('how many work the land', (): void => {
    const wanted = async (
      Government: unknown,
      cities: number,
      trait: any = null
    ): Promise<number> => {
      const { city, player, settling } = await setUp({ Government, trait });

      for (let i = 0; i < cities; i++) {
        city(1 + i * 4, 6);
      }

      return settling.workersWanted(player);
    };

    it('should be one for every 4, 3 or 2 cities, by the government', async (): Promise<void> => {
      expect(await wanted(Despotism, 2)).equal(0);
      expect(await wanted(Despotism, 3)).equal(1);
      expect(await wanted(Despotism, 7)).equal(2);
      expect(await wanted(Monarchy, 3)).equal(1);
      expect(await wanted(Monarchy, 6)).equal(2);
      expect(await wanted(Republic, 6)).equal(3);
    });

    it('should be fewer for a leader who expands', async (): Promise<void> => {
      expect(await wanted(Despotism, 3, Expansionist)).equal(0);
      expect(await wanted(Despotism, 2, Perfectionist)).equal(1);
    });

    it('should be worked out for each land mass apart', async (): Promise<void> => {
      const { city, player, settling } = await setUp();

      city(1, 6);
      city(5, 6);
      city(1, 16);
      city(5, 16);

      expect(settling.workersWanted(player)).equal(0);
    });
  });

  describe('when a city builds Settlers first', (): void => {
    it('should be with fewer than 4 cities on the land, 5 or 3 by the leader', async (): Promise<void> => {
      const most = async (trait: any): Promise<number> => {
        const { city, settling } = await setUp({ trait }),
          first = city(1, 6);
        let cities = 1;

        while (settling.settlersFirst(first)) {
          city(1 + cities++ * 4, 6);
        }

        return cities;
      };

      expect(await most(null)).equal(4);
      expect(await most(Expansionist)).equal(5);
      expect(await most(Perfectionist)).equal(3);
    });

    it('should not be with Settlers of a city’s on the land already, though the game’s first don’t count', async (): Promise<void> => {
      const { city, settling, unit } = await setUp(),
        first = city(1, 6),
        other = await setUp(),
        otherFirst = other.city(1, 6);

      unit(3, 16, { city: first });
      expect(settling.settlersFirst(first)).equal(true);

      unit(3, 7, { city: first });
      expect(settling.settlersFirst(first)).equal(false);

      // The game's first belong to no city.
      other.unit(3, 6);
      expect(other.settling.settlersFirst(otherFirst)).equal(true);
    });

    it('should not be with Settlers being built in another city on the land, but whatever it builds itself', async (): Promise<void> => {
      const { builds, city, ruleRegistry, settling } = await setUp(),
        first = city(1, 6),
        near = city(20, 6),
        away = city(1, 16);

      ruleRegistry.register(...unitTraits('test', BuiltSettlers, FoundsCities));
      builds.set(first, BuiltSettlers);
      builds.set(away, BuiltSettlers);
      expect(settling.settlersFirst(first)).equal(true);

      builds.set(near, BuiltSettlers);
      expect(settling.settlersFirst(first)).equal(false);
    });

    it('should not be with land that’s full', async (): Promise<void> => {
      const { city, fertile, settling } = await setUp({ mapMaking: true });

      fertile(3, 17, 0);
      city(1, 15);
      expect(settling.settlersFirst(city(10, 17))).equal(false);
    });
  });

  describe('whether there’s land left to fill or fight for', (): void => {
    it('should be with others on land that isn’t full, and not alone or on land that is', async (): Promise<void> => {
      const { city, nextTurn, player, rival, settling, unit } = await setUp({
        mapMaking: true,
      });

      expect(settling.needsExpansion(player)).equal(false);
      city(1, 15);
      expect(settling.needsExpansion(player)).equal(false);

      nextTurn();
      unit(2, 16, { attack: 1, owner: rival });
      expect(settling.needsExpansion(player)).equal(true);

      nextTurn();
      city(10, 17, rival);
      city(5, 17, rival);
      city(5, 15, rival);
      expect(settling.needsExpansion(player)).equal(false);
    });

    it('should be with an enemy’s units on it, or a barbarian city, full or not', async (): Promise<void> => {
      const { city, nextTurn, player, rival, settling, unit, war } =
        await setUp({ mapMaking: true });

      city(1, 15);
      city(5, 15);
      city(10, 17);
      unit(2, 16, { attack: 1, owner: rival });
      expect(settling.needsExpansion(player)).equal(false);

      nextTurn();
      war.now = true;
      expect(settling.needsExpansion(player)).equal(true);

      nextTurn();
      war.now = false;
      rival.setCivilization(new Barbarian());
      city(8, 15, rival);
      expect(settling.needsExpansion(player)).equal(true);
    });
  });

  it('should put nothing into science once there’s nothing left to learn for a ship', async (): Promise<void> => {
    // One that knows everything.
    const { dependencies, player, ruleRegistry } = await setUp({
        mapMaking: true,
      }),
      state = { luxuries: 0, gold: 9000, scienceBias: 1, turn: 1 };

    ruleRegistry.register(...getRules(dependencies));
    expect(scienceRateWanted(ruleRegistry, player, state)).equal(0);
  });

  it('should leave the science rate of anyone the original wouldn’t set it for alone', async (): Promise<void> => {
    // One that knows everything, whose science would be stopped.
    const { dependencies, player, ruleRegistry } = await setUp({
        mapMaking: true,
      }),
      state = { luxuries: 0, gold: 9000, scienceBias: 1, turn: 1 };

    ruleRegistry.register(
      ...getRules({ ...dependencies, setsScience: () => false })
    );
    expect(scienceRateWanted(ruleRegistry, player, state)).equal(null);
  });

  it('should answer the shared AI’s rules, and forget the terrain when it changes', async (): Promise<void> => {
    const { city, dependencies, player, ruleRegistry, settling, world } =
        await setUp(),
      tile = world.get(20, 6);
    let forgot = 0;

    settling.invalidate = () => {
      forgot++;
    };
    ruleRegistry.register(...getRules(dependencies, settling));

    expect(citySiteWorth(ruleRegistry, player, tile)).deep.equal({
      worth: 10,
      crowded: false,
    });
    expect(citySiteWorth(ruleRegistry, player, world.get(50, 6))).equal(null);
    expect(settlersFirst(ruleRegistry, city(1, 6))).equal(true);
    city(5, 6);
    city(9, 6);
    expect(terrainWorkersWanted(ruleRegistry, player)).equal(1);
    // Alone on its land, so a step more than half.
    expect(
      scienceRateWanted(ruleRegistry, player, {
        luxuries: 0,
        gold: 0,
        scienceBias: 0,
        turn: 1,
      })
    ).equal(6);

    ruleRegistry.process(TerrainChanged, tile, tile.terrain());
    expect(forgot).equal(1);
  });
});
