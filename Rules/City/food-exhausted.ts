import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  emitFoodStorageExhausted,
  emptyFoodStore,
  foodSupportedUnit as baseFoodSupportedUnit,
  loseFoodSupportedUnit,
  shrinkFromFamine,
} from '@civ-clone/base-city-lifecycle/lib/famine';
import {
  TradeRouteRegistry,
  instance as tradeRouteRegistryInstance,
} from '@civ-clone/core-city/TradeRouteRegistry';
import City from '@civ-clone/core-city/City';
import CityGrowth from '@civ-clone/core-city-growth/CityGrowth';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import FoodExhausted from '@civ-clone/core-city-growth/Rules/FoodExhausted';
import { Low } from '@civ-clone/core-rule/Priorities';
import TradeGoods, { FOOD } from '../../lib/cityGoods';
import TradeRoute from '@civ-clone/core-city/TradeRoute';
import Unit from '@civ-clone/core-unit/Unit';
import { UnitSupportFood } from '../../Yields';

// The city the last of `city`'s own food routes goes to (`city_calc.food_route_partner`), or `null` with none.
const foodRoutePartner = (
  city: City,
  tradeRouteRegistry: TradeRouteRegistry
): City | null =>
  tradeRouteRegistry
    .getByCity(city)
    .filter((route: TradeRoute): boolean => route.goods() === FOOD)
    .pop()
    ?.to() ?? null;

// The first unit the city feeds (its Settlers or Engineers), or `null`.
const foodSupportedUnit = (cityGrowth: CityGrowth): Unit | null =>
  baseFoodSupportedUnit(cityGrowth, UnitSupportFood);

// When a city's food box runs out, Civilization II disbands the first unit that settles the city supports, or failing
//  that the city loses a citizen (and is gone at none), and the box is emptied (OpenCiv2 `src/auto/city.cpp`
//  `city_process_food`, richardpenman/civ2@49f26ec). A city short of food eats into its box first.
//
// One that sends food to another city loses neither: its food routes to the last city it sends any to end instead
//  (`:3785-3800`).
export const getRules: (
  engine?: Engine,
  tradeRouteRegistry?: TradeRouteRegistry,
  tradeGoods?: TradeGoods
) => FoodExhausted[] = (
  engine: Engine = engineInstance,
  tradeRouteRegistry: TradeRouteRegistry = tradeRouteRegistryInstance,
  tradeGoods: TradeGoods = new TradeGoods({ tradeRouteRegistry })
): FoodExhausted[] => {
  const sendsFood = (cityGrowth: CityGrowth): boolean =>
    foodRoutePartner(cityGrowth.city(), tradeRouteRegistry) !== null;

  return [
    new FoodExhausted(
      'civ2-city:city/food-exhausted/emit',
      new Criterion(
        (cityGrowth: CityGrowth): boolean => !sendsFood(cityGrowth)
      ),
      new Effect((cityGrowth: CityGrowth): void => {
        emitFoodStorageExhausted(
          cityGrowth,
          foodSupportedUnit(cityGrowth),
          engine
        );
      })
    ),
    new FoodExhausted(
      'civ2-city:city/food-exhausted/lose-food-supported-unit',
      new Criterion(
        (cityGrowth: CityGrowth): boolean => !sendsFood(cityGrowth)
      ),
      new Criterion(
        (cityGrowth: CityGrowth): boolean =>
          foodSupportedUnit(cityGrowth) !== null
      ),
      new Effect((cityGrowth: CityGrowth): void =>
        loseFoodSupportedUnit(cityGrowth, UnitSupportFood)
      )
    ),
    new FoodExhausted(
      'civ2-city:city/food-exhausted/shrink',
      new Criterion(
        (cityGrowth: CityGrowth): boolean => !sendsFood(cityGrowth)
      ),
      new Criterion(
        (cityGrowth: CityGrowth): boolean =>
          foodSupportedUnit(cityGrowth) === null
      ),
      new Effect((cityGrowth: CityGrowth): void => shrinkFromFamine(cityGrowth))
    ),
    // After the three above, which must still see the route. Emits `city:food-route-ended` with the city and the one
    //  that got its food.
    new FoodExhausted(
      'civ2-city:city/food-exhausted/end-food-route',
      new Low(),
      new Criterion(sendsFood),
      new Effect((cityGrowth: CityGrowth): void => {
        const city = cityGrowth.city(),
          partner = foodRoutePartner(city, tradeRouteRegistry)!;

        tradeRouteRegistry.unregister(
          ...tradeRouteRegistry
            .getByCity(city)
            .filter(
              (route: TradeRoute): boolean =>
                route.goods() === FOOD && route.to() === partner
            )
        );
        tradeGoods.outdate(city);

        engine.emit('city:food-route-ended', city, partner);
      })
    ),
    new FoodExhausted(
      'civ2-city:city/food-exhausted/empty-food-store',
      new Effect((cityGrowth: CityGrowth): void => emptyFoodStore(cityGrowth))
    ),
  ];
};

export default getRules;
