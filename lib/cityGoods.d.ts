import { CityGoodsInput } from './tradeGoods';
import { CityGrowthRegistry } from '@civ-clone/core-city-growth/CityGrowthRegistry';
import { CityImprovementRegistry } from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import { LandMassRegistry } from '@civ-clone/core-world/LandMassRegistry';
import { PendingEffectRegistry } from '@civ-clone/core-pending-effect';
import { PlayerResearchRegistry } from '@civ-clone/core-science/PlayerResearchRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { TerrainFeatureRegistry } from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import { TileImprovementRegistry } from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import { TradeRouteRegistry } from '@civ-clone/core-city/TradeRouteRegistry';
import { Turn } from '@civ-clone/core-turn-based-game/Turn';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';
import { WonderRegistry } from '@civ-clone/core-wonder/WonderRegistry';
import City from '@civ-clone/core-city/City';
import { Game } from '@civ-clone/core-game';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * What a unit or a route carries when it carries food (a commodity below 0 in the original), beside the names in
 *  `lib/tradeRoutes`'s `goods`.
 */
export declare const FOOD = 'Food';
/** The pending effect a city's goods are kept as. Written in saves, so never renamed. */
export declare const CITY_GOODS = 'civ2-city:trade-goods';
/** The original works a city's goods out again every 16 turns (`turn + city & 0xf`, `city.cpp:854`). */
export declare const goodsPeriod = 16;
/**
 * Where `tile` is, and how big its map is, as the original counts them: rows as they are, and across two to a tile,
 *  odd on odd rows (civ2-earth-generator's `toDoubled`). The staggered isometric grid is the original's own, and a
 *  hexagonal one has its rows half a tile over in the same way; a square grid has neither, so its columns count one.
 */
export declare const goodsPosition: (
  tile: Tile
) => Pick<CityGoodsInput, 'x' | 'y' | 'width' | 'height'>;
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
export declare class TradeGoods {
  private _cityGrowthRegistry;
  private _cityImprovementRegistry;
  private _cityRegistry;
  private _landMassRegistry;
  private _pendingEffectRegistry;
  private _playerResearchRegistry;
  private _ruleRegistry;
  private _terrainFeatureRegistry;
  private _tileImprovementRegistry;
  private _tradeRouteRegistry;
  private _turn;
  private _unitRegistry;
  private _wonderRegistry;
  constructor({
    cityGrowthRegistry,
    cityImprovementRegistry,
    cityRegistry,
    landMassRegistry,
    pendingEffectRegistry,
    playerResearchRegistry,
    ruleRegistry,
    terrainFeatureRegistry,
    tileImprovementRegistry,
    tradeRouteRegistry,
    turn,
    unitRegistry,
    wonderRegistry,
  }?: CityGoodsDependencies);
  /** What `game`'s cities supply and demand. */
  static of(game: Game): TradeGoods;
  /** What `city` supplies, in the original's order. */
  supplies(city: City): ListedGoods[];
  /** What `city` demands. */
  demands(city: City): ListedGoods[];
  /** How many of `city`'s demands, not yet met, are for `carried` (0 for food). */
  demanded(city: City, carried: string): number;
  /**
   * What `unit` carries: what it was given when it was built, or, for one with nothing kept (built elsewhere, or saved
   *  before there was a choice), one of the goods picked by its id.
   */
  carried(unit: Unit): string;
  /** What `unit` carries, or `null` for one that doesn't trade. */
  cargo(unit: Unit): string | null;
  /** Works out what `city` supplies and demands, and keeps it. */
  refresh(city: City): void;
  /** `city_calc_commodity_demand`: works `city`'s goods out again if they're out of date, or it's the city's turn. */
  refreshIfDue(city: City): void;
  /** `CITYF_TRADE_DIRTY`: `city`'s goods are worked out again when next looked over. */
  outdate(city: City): void;
  /** Marks `city`'s supply of `supply` as spoken for, as it is when a person's Caravan is given it. */
  take(city: City, supply: string): void;
  /** Takes that mark back. */
  giveBack(city: City, supply: string): void;
  /**
   * Whether one of `city`'s routes, or a unit of its own other than `except`, carries `supply`. Never for Hides, the
   *  first of the goods, which the original can't mark as taken.
   */
  inUse(city: City, supply: string, except: Unit): boolean;
  /** Forgets `city`'s goods, when the city is gone. */
  forget(city: City): void;
  private mark;
  private listed;
  private record;
  private get;
  private keep;
  /** What `city` supplies and demands now, with what its routes and units have taken marked (`:810-842`). */
  private live;
  private index;
  private input;
  /** How many tiles have the number of `landMass`: its own, or, for the last number, all those that share it. */
  private landMassTiles;
  private research;
  private size;
}
export default TradeGoods;
