// What a city supplies and demands, from where it stands, its size and what its people know: OpenCiv2
//  `src/auto/city.cpp` `city_calc_commodity_demand` (0043d400, :189-910), richardpenman/civ2@49f26ec. Each function
//  takes plain numbers, so `lib/cityGoods` only gathers them. All the maths is the original's integer maths, and goods
//  are its commodity numbers, the index into `lib/tradeRoutes`'s `goods`.

const HIDES = 0,
  WOOL = 1,
  BEADS = 2,
  CLOTH = 3,
  SALT = 4,
  COAL = 5,
  COPPER = 6,
  DYE = 7,
  WINE = 8,
  SILK = 9,
  SILVER = 10,
  SPICE = 11,
  GEMS = 12,
  GOLD = 13,
  OIL = 14,
  URANIUM = 15;

/** How many goods there are. */
export const goodsCount = 16;

/** How many goods a city supplies, and how many it demands. */
export const goodsPerCity = 3;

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

/** C's integer division, which rounds towards 0. */
const div = (a: number, b: number): number => Math.trunc(a / b),
  /** `int_clamp`: the upper bound is looked at first. */
  clamp = (value: number, low: number, high: number): number =>
    value > high ? high : value < low ? low : value,
  /** `int_shift_signed`: left for a positive shift, right for a negative one. */
  shift = (value: number, by: number): number =>
    by >= 0 ? value << by : value >> -by,
  /** Half again. */
  halfAgain = (value: number): number => value + (value >> 1);

// The figures both sets of scores start from.
const placed = ({ x, y, width, height, size, terrains }: CityGoodsInput) => {
  const [
      desert,
      plains,
      grassland,
      forest,
      hills,
      mountains,
      tundra,
      glacier,
      swamp,
      jungle,
      ocean,
    ] = terrains,
    fromMiddleY = y - (height >> 1),
    fromMiddleX = x - (width >> 1);

  return {
    desert,
    plains,
    grassland,
    forest,
    hills,
    mountains,
    // `city_commodity_count_terrain` counts Glacier as Tundra, and leaves none (:236), so what the scores ask of
    //  Glacier is always 0, and isn't asked here.
    tundra: tundra + glacier,
    swamp,
    jungle,
    ocean,
    south: Math.max(fromMiddleY, 0),
    east: Math.max(fromMiddleX, 0),
    middleY: Math.abs(fromMiddleY),
    middleX: Math.abs(fromMiddleX),
    sizeClass: div(size + 2, 5),
  };
};

/** The supply score of each of the goods (`city_commodity_supply_scores`, :241-442). -1 is not supplied at all. */
export const supplyScores = (input: CityGoodsInput): number[] => {
  const {
      width,
      height,
      size,
      rivers,
      advances,
      knows,
      has,
      landMass,
      nation,
    } = input,
    {
      desert,
      plains,
      grassland,
      forest,
      hills,
      mountains,
      tundra,
      swamp,
      jungle,
      ocean,
      south,
      east,
      middleY,
      middleX,
      sizeClass,
    } = placed(input),
    supply: number[] = new Array(goodsCount).fill(0);

  let hides = jungle * 3 + tundra * 6 + forest * 4 + rivers * 3;

  if (advances < 16) {
    hides *= 2;
  }

  if (advances < 24) {
    hides *= 2;
  }

  if (advances < 49) {
    if (size < 3) {
      hides *= 2;
    }
  } else {
    hides = div(hides, 2);
  }

  if (size > 7) {
    hides = div(hides, 2);
  }

  supply[HIDES] = hides;

  supply[WOOL] =
    (div(rivers, 2) + hills * 2 + grassland) *
    (tundra + (div(height, 3) < middleY ? 3 : 2));

  let beads = ocean * 8 - middleY;

  if (size > 9) {
    beads >>= 1;
  }

  if (advances > 32) {
    beads >>= 1;
  }

  supply[BEADS] = beads;

  let cloth = (plains * 3 + desert - rivers) * clamp(div(advances, 10), 1, 2);

  if (knows.industrialization) {
    cloth = (cloth * 3) >> 1;
  }

  if (advances < 8) {
    cloth >>= 1;
  }

  if (advances < 16) {
    cloth >>= 1;
  }

  supply[CLOTH] = cloth;

  let salt = ocean * 3 + desert * 4 + swamp * 2 - div(advances, 6);

  if (!knows.pottery) {
    salt = div(salt, 3);
  }

  if (has.aqueduct) {
    salt = halfAgain(salt);
  }

  if ((landMass & 1) !== 0 && landMass < 6) {
    salt = halfAgain(salt);
  }

  supply[SALT] = salt;

  let coal = shift(
    (jungle + plains + forest + swamp + 1) * hills * 5,
    Math.min(div(sizeClass, 2), 2) - 1
  );

  if ((landMass & 1) !== 0 && landMass > 1) {
    coal = halfAgain(coal);
  }

  if (advances < 20) {
    coal >>= 1;
  }

  supply[COAL] = coal;

  supply[COPPER] =
    (mountains * 5 + hills * 5) *
    (landMass !== 0 && (landMass & 1) === 0 ? 2 : 1);

  supply[DYE] =
    (grassland * 5 - plains + rivers) *
    (landMass !== 0 && (landMass & 3) === 0 ? 4 : 2);

  const wineRivers = clamp(rivers * 5 - grassland, 0, plains << 2);

  let wine =
    clamp(plains << 2, 0, wineRivers) +
    div((width >> 1) - middleX, 2) +
    wineRivers;

  if (south !== 0) {
    wine >>= 1;
  }

  wine = shift(wine, clamp(sizeClass - 1, -2, 1));

  if (((landMass - 2) & 3) === 0) {
    wine = halfAgain(wine);
  }

  if (nation === 'french') {
    wine <<= 1;
  }

  if (size > 10) {
    wine >>= 1;
  }

  supply[WINE] = wine;

  let silk = (forest * 2 + jungle + 1) * (hills + 1);

  if (silk !== 0) {
    silk += east * 2;

    if (landMass !== 0 && landMass % 5 === 0) {
      silk *= 2;
    }
  }

  if (nation === 'chinese') {
    silk <<= 1;
  }

  // The original doubles the Aztecs' Silk again as it works out Silver (:374), where their Silver was surely meant.
  if (nation === 'aztec') {
    silk <<= 1;
  }

  supply[SILK] = silk;

  let silver = mountains * 8;

  if (silver !== 0) {
    silver += hills + middleX;

    if (!knows.ironWorking) {
      silver >>= 1;
    }

    if (landMass > 8) {
      silver = halfAgain(silver);
    }

    if (size < 5) {
      silver >>= 1;
    }
  }

  supply[SILVER] = silver;

  let spice = (jungle * 3 + swamp * 2 + desert * 2) * div(ocean + rivers, 2);

  if (spice !== 0) {
    if (middleY < 10) {
      spice *= 2;
    }

    spice -= middleY;

    if (input.landMassTiles < 26) {
      spice = halfAgain(spice);
    }

    if (input.landMassTiles > 300) {
      spice >>= 1;
    }

    if (landMass === 1) {
      spice >>= 1;
    }
  }

  supply[SPICE] = spice;

  let gems = (mountains + 1) * (swamp + 1) * (desert + 1) + plains;

  if (gems !== 0) {
    gems = div(clamp(sizeClass, 1, 4) * gems, 2);

    if (landMass === 7) {
      gems = halfAgain(gems);
    }
  }

  supply[GEMS] = gems;

  let gold = (mountains + div(hills, 2) + 1) * (rivers + 2);

  if (mountains > 2) {
    gold *= 2;
  }

  if (size > 4) {
    gold <<= 1;
  }

  if (size > 9) {
    gold <<= 1;
  }

  supply[GOLD] = gold;

  let oil = tundra * 8 + desert * 10 + swamp * 6;

  if (!input.combustionKnown) {
    oil >>= 3;
  }

  if (oil === 0) {
    oil = -1;
  } else {
    if (landMass === 17) {
      oil *= 3;
    } else if (landMass > 1 && ((landMass - 1) & 7) === 0) {
      oil = halfAgain(oil);
    }

    oil *= clamp(div(sizeClass, 2) - 2, 1, 2);
  }

  supply[OIL] = oil;

  let uranium = knows.nuclearFission
    ? (tundra + desert + 1) * (hills + rivers + 1) * (mountains + 1)
    : 0;

  if (uranium === 0) {
    uranium = -1;
  } else {
    if (landMass !== 0 && landMass % 10 === 0) {
      uranium = halfAgain(uranium);
    }

    uranium = div(uranium * Math.min(sizeClass, 6), 6);
  }

  supply[URANIUM] = uranium;

  return supply;
};

/** The demand score of each of the goods (`city_commodity_demand_scores`, :446-690), given what the city supplies. */
export const demandScores = (
  input: CityGoodsInput,
  supply: number[]
): number[] => {
  const { x, y, width, height, size, rivers, roads, advances, knows, has } =
      input,
    {
      desert,
      plains,
      forest,
      hills,
      mountains,
      tundra,
      swamp,
      jungle,
      ocean,
      middleY,
      middleX,
      sizeClass,
    } = placed(input),
    demand: number[] = new Array(goodsCount).fill(0);

  let hides = tundra * 5 + div(middleY * 3, 2) + mountains * 2 + forest;

  // Cloth's demand grows from that of Hides, before anything below changes it.
  demand[CLOTH] = hills * 4 + forest * 4 + div(div(advances, 10) * hides, 8);

  if (size < 3) {
    hides *= 2;
  }

  if (knows.industrialization) {
    hides = div(hides, 3);
  }

  if (knows.massProduction) {
    hides = 1;
  }

  if (advances < 10) {
    hides <<= 1;
  }

  if (advances < 20) {
    hides <<= 1;
  }

  if (advances > 47) {
    hides = div(hides, 2);
  }

  demand[HIDES] = hides;

  demand[WOOL] =
    (Math.abs((height >> 2) - middleY) * 2 + plains * 2 + forest) *
    (knows.industrialization ? 2 : 1);

  let beads = middleY + div((21 - ocean) * 3, 2);

  if (size < 4) {
    beads = halfAgain(beads);
  }

  if (size > 11) {
    beads = div(beads, 2);
  }

  if (advances > 47) {
    beads = div(beads, 2);
  }

  demand[BEADS] = beads;

  let salt = 0;

  for (
    let weight = 8, left = size;
    weight !== 0 && left > 0;
    weight = div(weight, 2)
  ) {
    const chunk = clamp(left, 0, 5);

    salt += chunk * weight;
    left -= chunk;
  }

  demand[SALT] = salt - div(advances, 2);

  let coal = size < 5 ? 0 : (middleY + 10) * sizeClass + advances;

  if (size < 8) {
    coal >>= 1;
  }

  if (knows.industrialization) {
    coal <<= 1;
  }

  if (knows.electricity) {
    coal <<= 1;
  }

  if (has.powerPlant) {
    coal <<= 1;
  }

  if (has.hydroPlant || has.nuclearPlant || has.solarPlant) {
    coal >>= 3;
  }

  demand[COAL] = coal;

  let copper = (rivers + roads + 1) * sizeClass;

  if (copper <= supply[COPPER]) {
    copper >>= 1;
  }

  if (has.marketplace) {
    copper = halfAgain(copper);
  }

  if (has.bank) {
    copper = halfAgain(copper);
  }

  if (knows.electricity) {
    copper = halfAgain(copper);
  }

  if (knows.computers) {
    copper = div(copper, 4);
  }

  if (size < 5) {
    copper >>= 1;
  }

  demand[COPPER] = copper;

  let dye = supply[CLOTH] + roads;

  if (knows.chemistry) {
    dye = div(dye, 2);
  }

  if (knows.massProduction) {
    dye = div(dye, 2);
  }

  demand[DYE] = dye;

  demand[WINE] = sizeClass * 4 + 4 + Math.abs(x - y);

  let silk = shift(
    ((height >> 1) - middleY) * 2 -
      middleX +
      (width >> 1) +
      jungle * 4 +
      div(plains, 2) +
      swamp * 2 +
      desert * 4,
    clamp(sizeClass - 1, -1, 1)
  );

  if (input.landMass === 1 && (input.index & 2) !== 0) {
    silk = halfAgain(silk);
  }

  if (size < 7) {
    silk >>= 1;
  }

  demand[SILK] = silk;

  // Every city wants Silver; two in three want Gems or Gold as much, and only that one is changed by what follows.
  const metal = [SILVER, GEMS, GOLD][(y + x) % 3];

  demand[SILVER] = size << 3;
  demand[metal] = demand[SILVER];

  if (has.cathedral || input.michelangelo) {
    demand[metal] = (demand[metal] * 3) >> 1;
  }

  if (has.bank) {
    demand[metal] = (demand[metal] * 3) >> 1;
  }

  if (knows.economics) {
    demand[metal] >>= 1;
  }

  if (knows.computers) {
    demand[metal] >>= 1;
  }

  if (input.nation === 'spanish') {
    demand[metal] <<= 1;
  }

  let spice = div(input.landMassTiles, 10) - Math.max(advances - 12, 0);

  if (size < 4) {
    spice = div(spice, 2);
  }

  if (input.landMassTiles > 400) {
    if (size > 7) {
      spice <<= 1;
    }

    if (((-x - y) & 3) === 0) {
      spice = 0;
    }
  }

  if (knows.refrigeration) {
    spice >>= 1;
  }

  demand[SPICE] = spice;

  if (!knows.industrialization) {
    demand[OIL] = -1;
  } else {
    let oil = div(advances, 3) * (sizeClass + 2);

    if (oil <= supply[OIL]) {
      oil >>= 1;
    }

    if (has.factory) {
      oil = div(oil * 3, 2);
    } else {
      if (size < 5) {
        oil >>= 1;
      }

      if (size < 10) {
        oil >>= 1;
      }

      if (size < 20) {
        oil >>= 1;
      }
    }

    if (knows.automobile) {
      oil *= 3;
    }

    if (has.superhighways) {
      oil <<= 1;
    }

    if (has.massTransit) {
      oil >>= 1;
    }

    if (has.recyclingCenter) {
      oil >>= 1;
    }

    demand[OIL] = oil;
  }

  demand[URANIUM] = knows.nuclearFission
    ? shift(advances * advances, clamp(sizeClass - 3, -3, 0)) <<
      (has.nuclearPlant || has.sdiDefence ? 1 : 0)
    : -1;

  return demand;
};

/**
 * The three goods with the highest scores that aren't below 0, highest first: of two with the same score, the later in
 *  the list (the original sorts upwards, keeping equals in order, and reads from the top).
 */
const highest = (scores: number[]): number[] =>
  scores
    .map((score: number, good: number): [number, number] => [score, good])
    .filter(([score]): boolean => score >= 0)
    .sort(([a, i], [b, j]): number => b - a || j - i)
    .slice(0, goodsPerCity)
    .map(([, good]): number => good);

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
export const pickGoods = (input: CityGoodsInput): CityGoods => {
  const { x, y, advances, knows } = input,
    supply = supplyScores(input),
    demand = demandScores(input, supply);

  for (let good = 0; good < goodsCount; good++) {
    if (supply[good] < demand[good]) {
      if (supply[good] > 0) {
        supply[good] = 0;
      }
    } else if (demand[good] > 0) {
      demand[good] = 0;
    }
  }

  const supplies = highest(supply),
    demands = highest(demand),
    chosen = [...supplies, ...demands],
    // Before 32 advances any of the first 14; from then on one of the 9 from Coal to Gold.
    early = advances < 32,
    byPlace = (value: number): number => (early ? value % 14 : (value % 9) + 5),
    placeDemand = byPlace(y * 5 + x * 3),
    placeSupply = byPlace(y * 7 + x * 13);

  // One the city already supplies or demands isn't added. In its place comes one of the two late goods, once known of
  //  and when the city has neither already. The original means either of them for each, but always sets the number its
  //  choice reads to -2, so a demand is only ever for Uranium and a supply only ever of Oil (:760-800).
  if (!chosen.includes(placeDemand)) {
    demands[1] = placeDemand;
  } else if (
    !demands.some((good: number): boolean => good > GOLD) &&
    knows.nuclearFission
  ) {
    demands[1] = URANIUM;
  }

  if (placeSupply !== placeDemand && !chosen.includes(placeSupply)) {
    supplies[1] = placeSupply;
  } else if (
    !chosen
      .slice(0, supplies.length)
      .some((good: number): boolean => good > GOLD) &&
    knows.industrialization
  ) {
    supplies[1] = OIL;
  }

  return { supplies, demands };
};

export default pickGoods;
