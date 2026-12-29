import {
  CityBuildRegistry,
  instance as cityBuildRegistryInstance,
} from '@civ-clone/core-city-build/CityBuildRegistry';
import {
  CityRegistry,
  instance as cityRegistryInstance,
} from '@civ-clone/core-city/CityRegistry';
import {
  LandMassRegistry,
  instance as landMassRegistryInstance,
} from '@civ-clone/core-world/LandMassRegistry';
import {
  PlayerGovernmentRegistry,
  instance as playerGovernmentRegistryInstance,
} from '@civ-clone/core-government/PlayerGovernmentRegistry';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import {
  TraitRegistry,
  instance as traitRegistryInstance,
} from '@civ-clone/core-civilization/TraitRegistry';
import {
  Turn,
  instance as turnInstance,
} from '@civ-clone/core-turn-based-game/Turn';
import {
  UnitRegistry,
  instance as unitRegistryInstance,
} from '@civ-clone/core-unit/UnitRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import { MONARCHY, REPUBLIC } from '@civ-clone/civ2-rules/data/governments';
import City from '@civ-clone/core-city/City';
import { CitySiteWorth } from '@civ-clone/base-strategy-ai/Rules/CitySite';
import { DevelopmentScale } from '@civ-clone/core-civilization/LeaderScale';
import FoundsCities from '@civ-clone/base-unit-trait-founds-cities/FoundsCities';
import LandMass from '@civ-clone/core-world/LandMass';
import FusionPower from '@civ-clone/base-science-advance-fusionpower/FusionPower';
import Laser from '@civ-clone/base-science-advance-laser/Laser';
import Plastics from '@civ-clone/base-science-advance-plastics/Plastics';
import SpaceFlight from '@civ-clone/base-science-advance-spaceflight/SpaceFlight';
import Superconductor from '@civ-clone/base-science-advance-superconductor/Superconductor';
import Advance from '@civ-clone/core-science/Advance';
import MapMaking from '@civ-clone/base-science-advance-mapmaking/MapMaking';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { diagonalDistance } from './capitalLink';
import fatCross from '@civ-clone/base-city-tiles-fat-cross/lib/fatCross';
import { fertility } from '@civ-clone/civ2-world/lib/fertility';
import governmentOf from './government';
import { hasTrait } from '@civ-clone/core-unit/traits';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import {
  playerPlace,
  roundedPlayerPlace,
} from '@civ-clone/base-leader-personality/lib/playerPlace';

// Where Civilization II's computer players found their cities, how many of their Settlers work the land instead, and
//  when a city builds Settlers before anything else: `ai_orders_city_site`, `ai_civ_turn_assess` (OpenCiv2
//  `src/auto/ai.cpp`) and `city_choose_production_settler_score` (`src/auto/city_production.cpp`),
//  richardpenman/civ2@49f26ec.

/** The least fertility a city is founded on (`7 < best_score`). Every Grassland and Plains tile has it to start with. */
export const SITE_FERTILITY = 8;

/** A site has to be this far from the nearest city, less its fertility (`0xf - near_dist <= best_score`). */
export const SITE_DISTANCE = 15;

/** A site nearer the nearest city than this is worth `SITE_FERTILITY` at most (`near_dist < 4`). */
export const NEAR_CITY = 4;

/** Fertile tiles for each city before a land mass is crowded (`base_density`), one more on a large map. */
export const CITY_DENSITY = 6;

/** `GAME_LARGE_MAP`: 6000 or more in the game's own measure, `map.width` counting half tiles. */
export const LARGE_MAP = 6000;

// How far from its city a tile's fertility is lowered (`city_refresh_area_tiles`, 45 tiles): all of the 7 × 7 round it but
//  the corners, by the world's own distance, as `fatCross` leaves the corners off the 5 × 5.
const CITY_AREA = 4;

export interface SettlingDependencies {
  cityBuildRegistry?: CityBuildRegistry;
  cityRegistry?: CityRegistry;
  landMassRegistry?: LandMassRegistry;
  playerGovernmentRegistry?: PlayerGovernmentRegistry;
  playerResearchRegistry?: PlayerResearchRegistry;
  ruleRegistry?: RuleRegistry;
  terrainFeatureRegistry?: TerrainFeatureRegistry;
  traitRegistry?: TraitRegistry;
  turn?: Turn;
  unitRegistry?: UnitRegistry;
  /** Whether two players are allied, whose cities and units the original counts twice. No one is unless given. */
  allied?: (player: Player, other: Player) => boolean;
  /** Whether two players are at war. No one is unless given. */
  atWar?: (player: Player, other: Player) => boolean;
  /**
   * Whether the original would set a player's science rate itself, as it does its computer players' and never a person's.
   *  Everyone's unless given.
   */
  setsScience?: (player: Player) => boolean;
}

// How a land mass stands for a player: whether it's crowded, whether nobody else but an ally is there, and whether an
//  enemy is.
interface Standing {
  crowded: boolean;
  alone: boolean;
  enemies: boolean;
}

// A city that would lower `tile`'s fertility, or be near enough to rule it out, could only be on one of these: each with
//  how far it is, and whether `tile` would be one of the 21 tiles it works or of the 45 it lowers.
interface Nearby {
  tile: Tile;
  distance: number;
  worked: boolean;
  lowered: boolean;
}

/**
 * The leader's `expand`: 1 Expansionist, −1 Perfectionist, 0 otherwise. A player who stands between two of them counts
 *  as the nearer: this is for the original's whole numbers (so many cities, so many Settlers), where a place between
 *  would only move the step from half way to the first notch off the middle.
 */
export const expandOf = (
  player: Player,
  traitRegistry: TraitRegistry = traitRegistryInstance
): number => roundedPlayerPlace(traitRegistry, player, DevelopmentScale);

/**
 * The same as the player stands, anywhere from −1 to 1 (civ-clone/web-renderer#2454): for what is only weighed
 *  against something that isn't a whole number of cities, as how many fertile tiles a city needs.
 */
export const exactExpandOf = (
  player: Player,
  traitRegistry: TraitRegistry = traitRegistryInstance
): number => playerPlace(traitRegistry, player, DevelopmentScale);

/**
 * How Civilization II's computer players settle, for one game. A tile's fertility, what's near it and its land mass are
 *  worked out once, until `invalidate()`, which civ2-city's `TerrainChanged` rule calls: nothing of it is saved, so a game
 *  loaded has to come to the same.
 */
export class Settling {
  private _allied: (player: Player, other: Player) => boolean;
  private _atWar: (player: Player, other: Player) => boolean;
  private _cityBuildRegistry: CityBuildRegistry;
  private _cityRegistry: CityRegistry;
  private _fertile: WeakMap<LandMass, number> = new WeakMap();
  private _fertility: WeakMap<Tile, number> = new WeakMap();
  private _landMasses: WeakMap<Tile, LandMass | null> = new WeakMap();
  private _landMassRegistry: LandMassRegistry;
  private _nearby: WeakMap<Tile, Nearby[]> = new WeakMap();
  private _playerGovernmentRegistry: PlayerGovernmentRegistry;
  private _playerResearchRegistry: PlayerResearchRegistry;
  private _ruleRegistry: RuleRegistry;
  private _standings: Map<string, Standing> = new Map();
  private _standingsTurn: number | null = null;
  private _terrainFeatureRegistry: TerrainFeatureRegistry;
  private _traitRegistry: TraitRegistry;
  private _turn: Turn;
  private _unitRegistry: UnitRegistry;

  constructor({
    cityBuildRegistry = cityBuildRegistryInstance,
    cityRegistry = cityRegistryInstance,
    landMassRegistry = landMassRegistryInstance,
    playerGovernmentRegistry = playerGovernmentRegistryInstance,
    playerResearchRegistry = playerResearchRegistryInstance,
    ruleRegistry = ruleRegistryInstance,
    terrainFeatureRegistry = terrainFeatureRegistryInstance,
    traitRegistry = traitRegistryInstance,
    turn = turnInstance,
    unitRegistry = unitRegistryInstance,
    allied = (): boolean => false,
    atWar = (): boolean => false,
  }: SettlingDependencies = {}) {
    this._allied = allied;
    this._atWar = atWar;
    this._cityBuildRegistry = cityBuildRegistry;
    this._cityRegistry = cityRegistry;
    this._landMassRegistry = landMassRegistry;
    this._playerGovernmentRegistry = playerGovernmentRegistry;
    this._playerResearchRegistry = playerResearchRegistry;
    this._ruleRegistry = ruleRegistry;
    this._terrainFeatureRegistry = terrainFeatureRegistry;
    this._traitRegistry = traitRegistry;
    this._turn = turn;
    this._unitRegistry = unitRegistry;
  }

  /** Forget what the terrain decides, after a tile's changes. */
  invalidate(): void {
    this._standingsTurn = null;
    this._fertile = new WeakMap();
    this._fertility = new WeakMap();
    this._landMasses = new WeakMap();
  }

  /**
   * How good a site `tile` is for `player` (`ai_orders_city_site`): its fertility, 8 at the most near a city, where that's
   *  no less than 15 less the distance to the nearest city, or where the player has no city on the land mass. A tile a
   *  city works is never one.
   *
   * The original's Settlers go to the best tile round them, and where it isn't far enough from a city they found one
   *  there all the same once `aux_timer`, which counts the turns they've found nothing better to do, is up to 5. Such a
   *  tile is a `crowded` site here, while its land mass isn't full.
   */
  site(player: Player, tile: Tile): CitySiteWorth | null {
    if (!tile.isLand()) {
      return null;
    }

    const fertile = this.fertility(tile);

    if (fertile === 0) {
      return null;
    }

    let worth = fertile,
      nearest = Infinity;

    for (const near of this.nearby(tile)) {
      if (this._cityRegistry.getByTile(near.tile) === null) {
        continue;
      }

      if (near.worked) {
        return null;
      }

      nearest = Math.min(nearest, near.distance);

      if (near.lowered) {
        // Kept `& 7`, so what was 8 is nothing, and anything else is read as 8 (`tile_owner_or_fertility`).
        if (fertile === SITE_FERTILITY) {
          return null;
        }

        worth = SITE_FERTILITY;
      }

      // The original asks that the city be on the same land mass.
      if (
        near.distance < NEAR_CITY &&
        this.landMass(near.tile) === this.landMass(tile)
      ) {
        worth = SITE_FERTILITY;
      }
    }

    if (SITE_DISTANCE - nearest <= worth) {
      return { worth, crowded: false };
    }

    const landMass = this.landMass(tile);

    if (
      !this._cityRegistry
        .getByPlayer(player)
        .some((city: City): boolean => this.landMass(city.tile()) === landMass)
    ) {
      return { worth, crowded: false };
    }

    return landMass === null || this.isCrowded(player, landMass)
      ? null
      : { worth, crowded: true };
  }

  /**
   * How many of the player's Settlers work the land rather than found cities (`ai_civ_turn_assess`, `settler_quota`):
   *  on each land mass, one for every four of its cities under Anarchy or Despotism, three under Monarchy, Communism or
   *  Fundamentalism, and two under the Republic or Democracy, near enough: a leader who expands keeps fewer.
   */
  workersWanted(player: Player): number {
    const government = governmentOf(player, this._playerGovernmentRegistry),
      divisor = government < MONARCHY ? 4 : government < REPUBLIC ? 3 : 2,
      expand = expandOf(player, this._traitRegistry),
      cities = new Map<LandMass | null, number>();

    this._cityRegistry.getByPlayer(player).forEach((city: City): void => {
      const landMass = this.landMass(city.tile());

      cities.set(landMass, (cities.get(landMass) ?? 0) + 1);
    });

    return [...cities.values()].reduce(
      (total: number, count: number): number =>
        total +
        Math.max(
          0,
          Math.trunc(((divisor >> 1) - expand - 1 + count) / divisor)
        ),
      0
    );
  }

  /**
   * Whether `city` builds Settlers before anything else (`city_choose_production_settler_score`, where the score is 0):
   *  its land mass isn't crowded, has none of the player's Settlers on it nor being built there, and has fewer than 4 of
   *  the player's cities, 5 for a leader who expands and 3 for a perfectionist. A `continent_policy` of 1 (it has to
   *  defend itself there), which would make it one or two fewer, isn't worked out: it's always taken for 5.
   *
   * Settlers of no city, as those that begin the game, aren't counted: the original means to leave them out, but asks
   *  whether they're Settlers of a unit type past the last (`unit_types[0x3e]`), so what it does isn't certain.
   */
  settlersFirst(city: City): boolean {
    const player = city.player(),
      landMass = this.landMass(city.tile());

    if (landMass === null) {
      return false;
    }

    const cities = this._cityRegistry
      .getByPlayer(player)
      .filter(
        (other: City): boolean => this.landMass(other.tile()) === landMass
      );

    return (
      cities.length < expandOf(player, this._traitRegistry) + 4 &&
      !cities.some((other: City): boolean => {
        const item = this._cityBuildRegistry
          .getByCity(other)
          .building()
          ?.item() as unknown as typeof Unit | undefined;

        return (
          other !== city &&
          item?.prototype instanceof Unit &&
          hasTrait(item, FoundsCities, this._ruleRegistry)
        );
      }) &&
      !this._unitRegistry
        .getByPlayer(player)
        .some(
          (unit: Unit): boolean =>
            unit.hasTrait(FoundsCities) &&
            Boolean(unit.city()) &&
            this.landMass(unit.tile()) === landMass
        ) &&
      !this.isCrowded(player, landMass)
    );
  }

  /**
   * Whether `landMass` is crowded for `player` (`ai_assess_continent_policy`, policy 4), worked out once a turn: once it
   *  knows Map Making, when there are fewer fertile tiles than 6 (7 on a large map, and as many more as its leader's
   *  `expand` + 1 where it's alone there) for every city, or fewer tiles than twice the units. The original counts the
   *  player's own cities and units twice, once among everyone's, and an ally's too, and no
   *  barbarian's.
   */
  isCrowded(player: Player, landMass: LandMass): boolean {
    return this.standing(player, landMass).crowded;
  }

  /**
   * Whether the player has land left to fill or fight for (`civ_turn`'s `needs_expansion`, `src/auto/civ.cpp`): a land
   *  mass with a city of its own that isn't crowded and has others on it but allies, or that has an enemy's units on it
   *  or a barbarian city.
   *
   * Simpler than the original (`ai_assess_continent_rivals`). It leaves out another there with no units, or with neither a
   *  city nor more than a quarter of the player's attack, where any city or armed unit counts here (`standing`). It also
   *  counts one it means to attack as an enemy, and a person it has a treaty with whose attack there is more than its forces.
   */
  needsExpansion(player: Player): boolean {
    return [
      ...new Set(
        this._cityRegistry
          .getByPlayer(player)
          .map((city: City): LandMass | null => this.landMass(city.tile()))
      ),
    ].some((landMass: LandMass | null): boolean => {
      if (landMass === null) {
        return false;
      }

      const { crowded, alone, enemies } = this.standing(player, landMass);

      return enemies || (!crowded && !alone);
    });
  }

  /**
   * Whether `player` has nothing left to learn for its spaceship, and puts nothing into science from then on
   *  (`civ_turn`, `src/auto/civ.cpp`): each kind of part's advance, and Laser and Fusion Power.
   */
  hasLearntForShip(player: Player): boolean {
    return [FusionPower, Laser, SpaceFlight, Plastics, Superconductor].every(
      (AdvanceType: typeof Advance): boolean => this.knows(player, AdvanceType)
    );
  }

  private knows(player: Player, AdvanceType: typeof Advance): boolean {
    try {
      return this._playerResearchRegistry
        .getByPlayer(player)
        .completed(AdvanceType);
    } catch (e) {
      // A player with no research, as the barbarians.
      return false;
    }
  }

  private standing(player: Player, landMass: LandMass): Standing {
    const turn = this._turn.value(),
      key = `${player.id()}:${landMass.id()}`;

    if (this._standingsTurn !== turn) {
      this._standings.clear();
      this._standingsTurn = turn;
    }

    if (!this._standings.has(key)) {
      this._standings.set(key, this.workOutStanding(player, landMass));
    }

    return this._standings.get(key)!;
  }

  /**
   * The tile's fertility, 0 or 8 to 15 (civ2-world), as its terrain is now. The original works it out once, as the map is
   *  made (`mapgen_calc_fertility`), and keeps it whatever becomes of the terrain.
   */
  fertility(tile: Tile): number {
    if (!this._fertility.has(tile)) {
      this._fertility.set(tile, fertility(tile, this._terrainFeatureRegistry));
    }

    return this._fertility.get(tile)!;
  }

  private landMass(tile: Tile): LandMass | null {
    if (!this._landMasses.has(tile)) {
      this._landMasses.set(tile, this._landMassRegistry.getByTile(tile));
    }

    return this._landMasses.get(tile)!;
  }

  private nearby(tile: Tile): Nearby[] {
    if (!this._nearby.has(tile)) {
      const worked = new Set<Tile>(fatCross(tile).entries()),
        lowered = new Set<Tile>(fatCross(tile, CITY_AREA).entries());

      this._nearby.set(
        tile,
        tile
          .getSurroundingArea(SITE_DISTANCE - SITE_FERTILITY)
          .entries()
          .map(
            (near: Tile): Nearby => ({
              tile: near,
              distance: diagonalDistance(tile, near),
              worked: worked.has(near),
              lowered: lowered.has(near),
            })
          )
          .filter(
            ({ distance, lowered }: Nearby): boolean =>
              lowered || distance < SITE_DISTANCE - SITE_FERTILITY
          )
      );
    }

    return this._nearby.get(tile)!;
  }

  private workOutStanding(player: Player, landMass: LandMass): Standing {
    const knowsMapMaking = this.knows(player, MapMaking);

    let alone = true,
      enemies = false;

    // How many times the original counts something of `other`'s: its own twice, an ally's twice, anyone else's once.
    const share = (other: Player): number => {
        const allied = other !== player && this._allied(player, other);

        if (other !== player && !allied) {
          alone = false;
        }

        return other === player || allied ? 2 : 1;
      },
      cities = this._cityRegistry
        .entries()
        .filter(
          (city: City): boolean => this.landMass(city.tile()) === landMass
        )
        .reduce((total, city) => {
          if (isBarbarian(city.player())) {
            enemies = true;

            return total;
          }

          return total + share(city.player());
        }, 0),
      units = this._unitRegistry
        .entries()
        .filter(
          (unit: Unit): boolean =>
            !unit.destroyed() &&
            !isBarbarian(unit.player()) &&
            unit.attack().value() > 0 &&
            this.landMass(unit.tile()) === landMass
        )
        .reduce((total, unit) => {
          enemies ||=
            unit.player() !== player && this._atWar(player, unit.player());

          return total + share(unit.player());
        }, 0),
      [first] = landMass.tiles(),
      map = first.map(),
      density =
        CITY_DENSITY +
        (map.width() * 2 * map.height() >= LARGE_MAP ? 1 : 0) +
        (alone ? exactExpandOf(player, this._traitRegistry) + 1 : 0);

    if (!this._fertile.has(landMass)) {
      this._fertile.set(
        landMass,
        landMass
          .tiles()
          .filter((tile: Tile): boolean => this.fertility(tile) > 0).length
      );
    }

    return {
      crowded:
        knowsMapMaking &&
        (this._fertile.get(landMass)! < cities * density + 2 ||
          landMass.tiles().length < units * 2),
      alone,
      enemies,
    };
  }
}

export default Settling;
