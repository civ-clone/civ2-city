import {
  CityGoods,
  CityGoodsInput,
  GoodsAdvances,
  GoodsImprovements,
  GoodsNation,
  pickGoods,
} from './tradeGoods';
import {
  CityGrowthRegistry,
  instance as cityGrowthRegistryInstance,
} from '@civ-clone/core-city-growth/CityGrowthRegistry';
import {
  CityImprovementRegistry,
  instance as cityImprovementRegistryInstance,
} from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import {
  CityRegistry,
  instance as cityRegistryInstance,
} from '@civ-clone/core-city/CityRegistry';
import {
  LandMassRegistry,
  instance as landMassRegistryInstance,
} from '@civ-clone/core-world/LandMassRegistry';
import {
  PendingEffect,
  PendingEffectRegistry,
  instance as pendingEffectRegistryInstance,
} from '@civ-clone/core-pending-effect';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import { Railroad, Road } from '@civ-clone/civ2-world/TileImprovements';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import {
  TileImprovementRegistry,
  instance as tileImprovementRegistryInstance,
} from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import {
  TradeRouteRegistry,
  instance as tradeRouteRegistryInstance,
} from '@civ-clone/core-city/TradeRouteRegistry';
import {
  Turn,
  instance as turnInstance,
} from '@civ-clone/core-turn-based-game/Turn';
import {
  UnitRegistry,
  instance as unitRegistryInstance,
} from '@civ-clone/core-unit/UnitRegistry';
import {
  WonderRegistry,
  instance as wonderRegistryInstance,
} from '@civ-clone/core-wonder/WonderRegistry';
import {
  specialSlot,
  terrainIndex,
  terrainTypes,
} from '@civ-clone/civ2-world/lib/terrainTable';
import Advance from '@civ-clone/core-science/Advance';
import Aqueduct from '@civ-clone/base-city-improvement-aqueduct/Aqueduct';
import Automobile from '@civ-clone/base-science-advance-automobile/Automobile';
import Aztec from '@civ-clone/base-civilization-aztec/Aztec';
import Bank from '@civ-clone/base-city-improvement-bank/Bank';
import Cathedral from '@civ-clone/base-city-improvement-cathedral/Cathedral';
import Chemistry from '@civ-clone/base-science-advance-chemistry/Chemistry';
import Chinese from '@civ-clone/base-civilization-chinese/Chinese';
import City from '@civ-clone/core-city/City';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Combustion from '@civ-clone/base-science-advance-combustion/Combustion';
import Computers from '@civ-clone/base-science-advance-computers/Computers';
import Economics from '@civ-clone/base-science-advance-economics/Economics';
import Electricity from '@civ-clone/base-science-advance-electricity/Electricity';
import Factory from '@civ-clone/base-city-improvement-factory/Factory';
import French from '@civ-clone/base-civilization-french/French';
import { Game } from '@civ-clone/core-game';
import HydroPlant from '@civ-clone/base-city-improvement-hydroplant/HydroPlant';
import Industrialization from '@civ-clone/base-science-advance-industrialization/Industrialization';
import IronWorking from '@civ-clone/base-science-advance-ironworking/IronWorking';
import LandMass from '@civ-clone/core-world/LandMass';
import Marketplace from '@civ-clone/base-city-improvement-marketplace/Marketplace';
import MassProduction from '@civ-clone/base-science-advance-massproduction/MassProduction';
import MassTransit from '@civ-clone/base-city-improvement-masstransit/MassTransit';
import MichelangelosChapel from '@civ-clone/base-wonder-michelangeloschapel/MichelangelosChapel';
import NuclearFission from '@civ-clone/base-science-advance-nuclearfission/NuclearFission';
import NuclearPlant from '@civ-clone/base-city-improvement-nuclearplant/NuclearPlant';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import Pottery from '@civ-clone/base-science-advance-pottery/Pottery';
import PowerPlant from '@civ-clone/base-city-improvement-powerplant/PowerPlant';
import RecyclingCenter from '@civ-clone/base-city-improvement-recyclingcenter/RecyclingCenter';
import Refrigeration from '@civ-clone/base-science-advance-refrigeration/Refrigeration';
import SDIDefence from '@civ-clone/base-city-improvement-sdidefence/SDIDefence';
import SolarPlant from '@civ-clone/base-city-improvement-solarplant/SolarPlant';
import Spanish from '@civ-clone/base-civilization-spanish/Spanish';
import Superhighways from '@civ-clone/base-city-improvement-superhighways/Superhighways';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import Tile from '@civ-clone/core-world/Tile';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import TradeRoute from '@civ-clone/core-city/TradeRoute';
import { TradeRole } from '@civ-clone/base-unit-role/Roles';
import Unit from '@civ-clone/core-unit/Unit';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { goods } from './tradeRoutes';
import { goodsFor } from '@civ-clone/base-city-trade-route/lib/goods';
import { hasRiver } from '@civ-clone/civ2-world/lib/river';
import { hasRole } from '@civ-clone/base-unit-role/roleOf';
import { unitGoods } from '@civ-clone/base-city-trade-route/lib/unitGoods';

/**
 * What a unit or a route carries when it carries food (a commodity below 0 in the original), beside the names in
 *  `lib/tradeRoutes`'s `goods`.
 */
export const FOOD = 'Food';

/** The pending effect a city's goods are kept as. Written in saves, so never renamed. */
export const CITY_GOODS = 'civ2-city:trade-goods';

/** The original works a city's goods out again every 16 turns (`turn + city & 0xf`, `city.cpp:854`). */
export const goodsPeriod = 16;

/** The original has 63 numbers for land masses; every one after them is in the last (`map_assign_landmass_ids`). */
const lastLandMass = 63;

const advanceTypes: Record<keyof GoodsAdvances, typeof Advance> = {
    automobile: Automobile,
    chemistry: Chemistry,
    computers: Computers,
    economics: Economics,
    electricity: Electricity,
    industrialization: Industrialization,
    ironWorking: IronWorking,
    massProduction: MassProduction,
    nuclearFission: NuclearFission,
    pottery: Pottery,
    refrigeration: Refrigeration,
  },
  improvementTypes: Record<keyof GoodsImprovements, typeof CityImprovement> = {
    aqueduct: Aqueduct,
    bank: Bank,
    cathedral: Cathedral,
    factory: Factory,
    hydroPlant: HydroPlant,
    marketplace: Marketplace,
    massTransit: MassTransit,
    nuclearPlant: NuclearPlant,
    powerPlant: PowerPlant,
    recyclingCenter: RecyclingCenter,
    sdiDefence: SDIDefence,
    solarPlant: SolarPlant,
    superhighways: Superhighways,
  },
  nations: [GoodsNation, typeof Civilization][] = [
    ['aztec', Aztec],
    ['chinese', Chinese],
    ['french', French],
    ['spanish', Spanish],
  ];

const answers = <Key extends string, Type>(
  types: Record<Key, Type>,
  ask: (type: Type) => boolean
): Record<Key, boolean> =>
  Object.fromEntries(
    Object.entries<Type>(types).map(([key, type]): [string, boolean] => [
      key,
      ask(type),
    ])
  ) as Record<Key, boolean>;

/**
 * Where `tile` is, and how big its map is, as the original counts them: rows as they are, and across two to a tile,
 *  odd on odd rows (civ2-earth-generator's `toDoubled`). The staggered isometric grid is the original's own, and a
 *  hexagonal one has its rows half a tile over in the same way; a square grid has neither, so its columns count one.
 */
export const goodsPosition = (
  tile: Tile
): Pick<CityGoodsInput, 'x' | 'y' | 'width' | 'height'> => {
  const world = tile.map(),
    x = tile.x(),
    y = tile.y(),
    height = world.height();

  return world.topologyId() === 'square'
    ? { x, y, width: world.width(), height }
    : { x: x * 2 + (y & 1), y, width: world.width() * 2, height };
};

export interface CityGoodsDependencies {
  cityGrowthRegistry?: CityGrowthRegistry;
  cityImprovementRegistry?: CityImprovementRegistry;
  cityRegistry?: CityRegistry;
  landMassRegistry?: LandMassRegistry;
  pendingEffectRegistry?: PendingEffectRegistry;
  playerResearchRegistry?: PlayerResearchRegistry;
  ruleRegistry?: RuleRegistry;
  terrainFeatureRegistry?: TerrainFeatureRegistry;
  tileImprovementRegistry?: TileImprovementRegistry;
  tradeRouteRegistry?: TradeRouteRegistry;
  turn?: Turn;
  unitRegistry?: UnitRegistry;
  wonderRegistry?: WonderRegistry;
}

/** One of the goods a city supplies or demands. */
export interface ListedGoods {
  /** One of `lib/tradeRoutes`'s `goods`. */
  goods: string;
  /** Whether it's spoken for: a supply already on a route or a unit, or a demand a route already meets. */
  taken: boolean;
}

/**
 * What each city supplies and demands (`cities[].supplies` and `.demands`, `city_calc_commodity_demand`,
 *  `city.cpp:189-910`, richardpenman/civ2@49f26ec): three of each, scored by `lib/tradeGoods`.
 *
 * Kept as a pending effect on the city, so they're saved: they're worked out again only every 16 turns, or once the
 *  city's routes change, and what a person chose for a Caravan stays taken until then. Only `refresh`, `take` and
 *  `giveBack` write it: asking what a city supplies never does, so nothing a client looks at, and no reload, changes
 *  it. A city with none kept, from a save made before there were any, has its goods worked out as they're asked for.
 */
export class TradeGoods {
  private _cityGrowthRegistry: CityGrowthRegistry;
  private _cityImprovementRegistry: CityImprovementRegistry;
  private _cityRegistry: CityRegistry;
  private _landMassRegistry: LandMassRegistry;
  private _pendingEffectRegistry: PendingEffectRegistry;
  private _playerResearchRegistry: PlayerResearchRegistry;
  private _ruleRegistry: RuleRegistry;
  private _terrainFeatureRegistry: TerrainFeatureRegistry;
  private _tileImprovementRegistry: TileImprovementRegistry;
  private _tradeRouteRegistry: TradeRouteRegistry;
  private _turn: Turn;
  private _unitRegistry: UnitRegistry;
  private _wonderRegistry: WonderRegistry;

  constructor({
    cityGrowthRegistry = cityGrowthRegistryInstance,
    cityImprovementRegistry = cityImprovementRegistryInstance,
    cityRegistry = cityRegistryInstance,
    landMassRegistry = landMassRegistryInstance,
    pendingEffectRegistry = pendingEffectRegistryInstance,
    playerResearchRegistry = playerResearchRegistryInstance,
    ruleRegistry = ruleRegistryInstance,
    terrainFeatureRegistry = terrainFeatureRegistryInstance,
    tileImprovementRegistry = tileImprovementRegistryInstance,
    tradeRouteRegistry = tradeRouteRegistryInstance,
    turn = turnInstance,
    unitRegistry = unitRegistryInstance,
    wonderRegistry = wonderRegistryInstance,
  }: CityGoodsDependencies = {}) {
    this._cityGrowthRegistry = cityGrowthRegistry;
    this._cityImprovementRegistry = cityImprovementRegistry;
    this._cityRegistry = cityRegistry;
    this._landMassRegistry = landMassRegistry;
    this._pendingEffectRegistry = pendingEffectRegistry;
    this._playerResearchRegistry = playerResearchRegistry;
    this._ruleRegistry = ruleRegistry;
    this._terrainFeatureRegistry = terrainFeatureRegistry;
    this._tileImprovementRegistry = tileImprovementRegistry;
    this._tradeRouteRegistry = tradeRouteRegistry;
    this._turn = turn;
    this._unitRegistry = unitRegistry;
    this._wonderRegistry = wonderRegistry;
  }

  /** What `game`'s cities supply and demand. */
  static of(game: Game): TradeGoods {
    return new TradeGoods({
      cityGrowthRegistry: game.cityGrowth,
      cityImprovementRegistry: game.cityImprovements,
      cityRegistry: game.cities,
      landMassRegistry: game.landMasses,
      pendingEffectRegistry: game.pendingEffects,
      playerResearchRegistry: game.playerResearch,
      ruleRegistry: game.rules,
      terrainFeatureRegistry: game.terrainFeatures,
      tileImprovementRegistry: game.tileImprovements,
      tradeRouteRegistry: game.tradeRoutes,
      turn: game.turn,
      unitRegistry: game.units,
      wonderRegistry: game.wonders,
    });
  }

  /** What `city` supplies, in the original's order. */
  supplies(city: City): ListedGoods[] {
    return this.listed(this.get(city).supplies);
  }

  /** What `city` demands. */
  demands(city: City): ListedGoods[] {
    return this.listed(this.get(city).demands);
  }

  /** How many of `city`'s demands, not yet met, are for `carried` (0 for food). */
  demanded(city: City, carried: string): number {
    return this.demands(city).filter(
      ({ goods: wanted, taken }: ListedGoods): boolean =>
        !taken && wanted === carried
    ).length;
  }

  /**
   * What `unit` carries: what it was given when it was built, or, for one with nothing kept (built elsewhere, or saved
   *  before there was a choice), one of the goods picked by its id.
   */
  carried(unit: Unit): string {
    return (
      unitGoods(unit, this._pendingEffectRegistry) ?? goodsFor(unit, goods)
    );
  }

  /** What `unit` carries, or `null` for one that doesn't trade. */
  cargo(unit: Unit): string | null {
    return hasRole(unit, TradeRole, this._ruleRegistry)
      ? this.carried(unit)
      : null;
  }

  /** Works out what `city` supplies and demands, and keeps it. */
  refresh(city: City): void {
    this.keep(city, this.live(city), false);
  }

  /** `city_calc_commodity_demand`: works `city`'s goods out again if they're out of date, or it's the city's turn. */
  refreshIfDue(city: City): void {
    const record = this.record(city);

    if (
      record === null ||
      record.data().stale === 'yes' ||
      ((this._turn.value() + this.index(city)) & (goodsPeriod - 1)) === 0
    ) {
      this.refresh(city);
    }
  }

  /** `CITYF_TRADE_DIRTY`: `city`'s goods are worked out again when next looked over. */
  outdate(city: City): void {
    const record = this.record(city);

    if (record !== null) {
      record.setData({ ...record.data(), stale: 'yes' });
    }
  }

  /** Marks `city`'s supply of `supply` as spoken for, as it is when a person's Caravan is given it. */
  take(city: City, supply: string): void {
    this.mark(city, supply, true);
  }

  /** Takes that mark back. */
  giveBack(city: City, supply: string): void {
    this.mark(city, supply, false);
  }

  /**
   * Whether one of `city`'s routes, or a unit of its own other than `except`, carries `supply`. Never for Hides, the
   *  first of the goods, which the original can't mark as taken.
   */
  inUse(city: City, supply: string, except: Unit): boolean {
    return (
      goods.indexOf(supply) > 0 &&
      (this._tradeRouteRegistry
        .getByCity(city)
        .some((route: TradeRoute): boolean => route.goods() === supply) ||
        this._unitRegistry
          .getByCity(city)
          .some(
            (unit: Unit): boolean =>
              unit !== except && this.cargo(unit) === supply
          ))
    );
  }

  /** Forgets `city`'s goods, when the city is gone. */
  forget(city: City): void {
    const record = this.record(city);

    if (record !== null) {
      this._pendingEffectRegistry.unregister(record);
    }
  }

  private mark(city: City, supply: string, taken: boolean): void {
    const { supplies, demands } = this.get(city),
      number = goods.indexOf(supply);

    this.keep(
      city,
      {
        supplies: supplies.map((good: number): number =>
          Math.abs(good) === number ? (taken ? -number : number) : good
        ),
        demands,
      },
      this.record(city)?.data().stale === 'yes'
    );
  }

  private listed(numbers: number[]): ListedGoods[] {
    return numbers.map(
      (good: number): ListedGoods => ({
        goods: goods[Math.abs(good)],
        taken: good < 0,
      })
    );
  }

  private record(city: City): PendingEffect | null {
    return (
      this._pendingEffectRegistry
        .getByTarget(city)
        .find(
          (effect: PendingEffect): boolean => effect.handler() === CITY_GOODS
        ) ?? null
    );
  }

  private get(city: City): CityGoods {
    const data = this.record(city)?.data();

    if (!data) {
      return this.live(city);
    }

    const numbers = (list: string | undefined): number[] =>
      (list ?? '')
        .split(',')
        .filter((number: string): boolean => number !== '')
        .map(Number)
        .filter(
          (number: number): boolean => goods[Math.abs(number)] !== undefined
        );

    return { supplies: numbers(data.supplies), demands: numbers(data.demands) };
  }

  private keep(
    city: City,
    { supplies, demands }: CityGoods,
    stale: boolean
  ): void {
    const data = {
        supplies: supplies.join(','),
        demands: demands.join(','),
        ...(stale ? { stale: 'yes' } : {}),
      },
      record = this.record(city);

    if (record === null) {
      this._pendingEffectRegistry.register(
        new PendingEffect(CITY_GOODS, city, data)
      );

      return;
    }

    record.setData(data);
  }

  /** What `city` supplies and demands now, with what its routes and units have taken marked (`:810-842`). */
  private live(city: City): CityGoods {
    const { supplies, demands } = pickGoods(this.input(city)),
      take = (list: number[], carried: string | null): void => {
        const good = carried === null ? -1 : goods.indexOf(carried);

        // The first of the goods is number 0, which has no negative: the original can never mark Hides either.
        list.forEach((number: number, index: number): void => {
          if (number === good && good > 0) {
            list[index] = -good;
          }
        });
      };

    this._tradeRouteRegistry
      .getByCity(city)
      .filter((route: TradeRoute): boolean => route.goods() !== FOOD)
      .forEach((route: TradeRoute): void => {
        const back = this._tradeRouteRegistry
          .getByCity(route.to())
          .filter((other: TradeRoute): boolean => other.to() === city)
          .pop();

        take(supplies, route.goods());

        if (back) {
          take(demands, back.goods());
        }
      });

    this._unitRegistry
      .getByCity(city)
      .filter((unit: Unit): boolean =>
        hasRole(unit, TradeRole, this._ruleRegistry)
      )
      .forEach((unit: Unit): void => take(supplies, this.carried(unit)));

    return { supplies, demands };
  }

  // The original's city number: the city's place in the registry stands in for its slot.
  private index(city: City): number {
    return Math.max(this._cityRegistry.entries().indexOf(city), 0);
  }

  private input(city: City): CityGoodsInput {
    const player = city.player(),
      tile = city.tile(),
      research = this.research(city),
      improvements = this._cityImprovementRegistry.getByCity(city),
      landMass = this._landMassRegistry.getByTile(tile),
      civilization = player.civilization(),
      terrains: number[] = terrainTypes.map((): number => 0);

    let rivers = 0,
      roads = 0;

    // `city_commodity_count_terrain` (`:193-238`): the city's tiles, worked or not.
    city
      .tiles()
      .entries()
      .forEach((cityTile: Tile): void => {
        const index = terrainIndex(cityTile.terrain());

        if (index >= 0) {
          terrains[index] += this._terrainFeatureRegistry
            .getByTerrain(cityTile.terrain())
            .some(
              (feature: TerrainFeature): boolean =>
                specialSlot(index, feature) !== 0
            )
            ? 4
            : 1;
        }

        if (hasRiver(cityTile, this._terrainFeatureRegistry)) {
          rivers++;
        }

        if (
          this._tileImprovementRegistry
            .getByTile(cityTile)
            .some(
              (improvement: TileImprovement): boolean =>
                improvement instanceof Road || improvement instanceof Railroad
            )
        ) {
          roads++;
        }
      });

    return {
      ...goodsPosition(tile),
      index: this.index(city),
      size: this.size(city),
      landMass:
        landMass === null
          ? 0
          : Math.min(
              this._landMassRegistry.entries().indexOf(landMass) + 1,
              lastLandMass
            ),
      landMassTiles: this.landMassTiles(landMass),
      terrains,
      rivers,
      roads,
      // `num_advances` is 1 before a civilization learns anything (civ2-science's `numberOfAdvances`).
      advances: (research?.complete().length ?? 0) + 1,
      knows: answers(
        advanceTypes,
        (AdvanceType: typeof Advance): boolean =>
          research?.completed(AdvanceType) ?? false
      ),
      combustionKnown: this._playerResearchRegistry
        .entries()
        .some((playerResearch: PlayerResearch): boolean =>
          playerResearch.completed(Combustion)
        ),
      has: answers(
        improvementTypes,
        (ImprovementType: typeof CityImprovement): boolean =>
          improvements.some(
            (improvement: CityImprovement): boolean =>
              improvement instanceof ImprovementType
          )
      ),
      michelangelo: this._wonderRegistry
        .getByPlayer(player)
        .some(
          (wonder: Wonder): boolean => wonder instanceof MichelangelosChapel
        ),
      nation:
        nations.find(
          ([, NationType]): boolean => civilization instanceof NationType
        )?.[0] ?? null,
    };
  }

  /** How many tiles have the number of `landMass`: its own, or, for the last number, all those that share it. */
  private landMassTiles(landMass: LandMass | null): number {
    if (landMass === null) {
      return 0;
    }

    const landMasses = this._landMassRegistry.entries(),
      index = landMasses.indexOf(landMass);

    return index + 1 < lastLandMass
      ? landMass.tiles().length
      : landMasses
          .slice(lastLandMass - 1)
          .reduce(
            (total: number, other: LandMass): number =>
              total + other.tiles().length,
            0
          );
  }

  // A player with no research (a Barbarian) has learnt nothing.
  private research(city: City): PlayerResearch | null {
    try {
      return this._playerResearchRegistry.getByPlayer(city.player());
    } catch (e) {
      return null;
    }
  }

  private size(city: City): number {
    try {
      return this._cityGrowthRegistry.getByCity(city).size();
    } catch (e) {
      return 1;
    }
  }
}

export default TradeGoods;
