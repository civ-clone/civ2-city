/** How many goods there are. */
export declare const goodsCount = 16;
/** How many goods a city supplies, and how many it demands. */
export declare const goodsPerCity = 3;
/** The advances the scores ask about, by what the original calls them. */
export interface GoodsAdvances {
  automobile: boolean;
  chemistry: boolean;
  computers: boolean;
  economics: boolean;
  electricity: boolean;
  industrialization: boolean;
  ironWorking: boolean;
  massProduction: boolean;
  nuclearFission: boolean;
  pottery: boolean;
  refrigeration: boolean;
}
/** The city improvements the scores ask about. */
export interface GoodsImprovements {
  aqueduct: boolean;
  bank: boolean;
  cathedral: boolean;
  factory: boolean;
  hydroPlant: boolean;
  marketplace: boolean;
  massTransit: boolean;
  nuclearPlant: boolean;
  powerPlant: boolean;
  recyclingCenter: boolean;
  sdiDefence: boolean;
  solarPlant: boolean;
  superhighways: boolean;
}
/** The civilizations some goods favour. */
export type GoodsNation = 'aztec' | 'chinese' | 'french' | 'spanish';
export interface CityGoodsInput {
  /** Where the city is, and the map's size, in the original's coordinates (`lib/cityGoods`'s `goodsPosition`). */
  x: number;
  y: number;
  width: number;
  height: number;
  /** The city's number in the game (its slot in the original). */
  index: number;
  size: number;
  /** The number of the city's land mass, 1 to 63, and how many tiles it has. */
  landMass: number;
  landMassTiles: number;
  /**
   * How many of the city's tiles have each terrain, in the original's order (civ2-world's `data/terrain`), each special
   *  counting as 3 more.
   */
  terrains: number[];
  /** How many of the city's tiles have a river, and how many a road. */
  rivers: number;
  roads: number;
  /** The owner's number of advances (`num_advances`: 1 more than it has). */
  advances: number;
  knows: GoodsAdvances;
  /** Anyone knows Combustion. */
  combustionKnown: boolean;
  has: GoodsImprovements;
  /** The owner has Michelangelo's Chapel. */
  michelangelo: boolean;
  nation: GoodsNation | null;
}
/** The supply score of each of the goods (`city_commodity_supply_scores`, :241-442). -1 is not supplied at all. */
export declare const supplyScores: (input: CityGoodsInput) => number[];
/** The demand score of each of the goods (`city_commodity_demand_scores`, :446-690), given what the city supplies. */
export declare const demandScores: (
  input: CityGoodsInput,
  supply: number[]
) => number[];
export interface CityGoods {
  /** The goods the city supplies, by number: one below 0 is already on its way, on a route or a unit. */
  supplies: number[];
  /** The goods it demands: one below 0 is already met by a route. */
  demands: number[];
}
/**
 * The goods a city supplies and demands, before its routes and units are looked at (`city_commodity_pick`, :696-810):
 *  none both supplied and demanded, the three highest of each, then one more of each by where the city stands, in the
 *  second place.
 */
export declare const pickGoods: (input: CityGoodsInput) => CityGoods;
export default pickGoods;
