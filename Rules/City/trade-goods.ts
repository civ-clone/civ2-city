import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  PendingEffectRegistry,
  instance as pendingEffectRegistryInstance,
} from '@civ-clone/core-pending-effect';
import {
  TradeRouteRegistry,
  instance as tradeRouteRegistryInstance,
} from '@civ-clone/core-city/TradeRouteRegistry';
import { High, Low } from '@civ-clone/core-rule/Priorities';
import {
  CaravanGoodsDependencies,
  giveCaravanGoods,
} from '../../lib/caravanGoods';
import BuildingComplete from '@civ-clone/core-city-build/Rules/BulidingComplete';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import Created from '@civ-clone/core-city/Rules/Created';
import Criterion from '@civ-clone/core-rule/Criterion';
import Destroyed from '@civ-clone/core-city/Rules/Destroyed';
import Effect from '@civ-clone/core-rule/Effect';
import { Food } from '../../Yields';
import ProcessYield from '@civ-clone/core-city/Rules/ProcessYield';
import TradeRoute from '@civ-clone/core-city/TradeRoute';
import { TradeRole } from '@civ-clone/base-unit-role/Roles';
import Unit from '@civ-clone/core-unit/Unit';
import UnitDestroyed from '@civ-clone/core-unit/Rules/Destroyed';
import WonderHelped from '@civ-clone/base-unit-action-help-build-wonder/Rules/WonderHelped';
import Yield from '@civ-clone/core-yield/Yield';
import { forgetUnitGoods } from '@civ-clone/base-city-trade-route/lib/unitGoods';
import { hasRole } from '@civ-clone/base-unit-role/roleOf';

export interface TradeGoodsRuleDependencies extends CaravanGoodsDependencies {
  ruleRegistry?: RuleRegistry;
  tradeRouteRegistry?: TradeRouteRegistry;
}

/**
 * What each city supplies and demands (`lib/cityGoods`), and what its Caravans carry (`lib/caravanGoods`).
 *
 * The original looks a city's goods over on every recalculation, and works them out again only every 16 turns or when
 *  they're marked out of date (`city.cpp:852-855`). Here they're looked over as the city is processed at the start of
 *  its player's turn, and when a delivery adds a route (`Rules/Unit/trade-route-established`), so looking at a city
 *  never changes them.
 */
export const getRules = ({
  tradeGoods,
  clientRegistry,
  engine,
  pendingEffectRegistry = pendingEffectRegistryInstance,
  randomNumberGenerator,
  ruleRegistry = ruleRegistryInstance,
  tradeRouteRegistry = tradeRouteRegistryInstance,
}: TradeGoodsRuleDependencies): (
  | BuildingComplete
  | Created
  | Destroyed
  | ProcessYield
  | UnitDestroyed
  | WonderHelped
)[] => [
  // A new city's are worked out as it's founded, once it has its size and roads.
  new Created(
    'civ2-city:city/created/trade-goods',
    new Low(),
    new Effect((city: City): void => tradeGoods.refresh(city))
  ),

  // Before anything the turn does to the city: its food is processed first.
  new ProcessYield(
    'civ2-city:city/process-yield/trade-goods',
    new High(),
    new Criterion((cityYield: Yield): boolean => cityYield instanceof Food),
    new Effect((cityYield: Yield, city: City): void =>
      tradeGoods.refreshIfDue(city)
    )
  ),

  // A unit that helps with a Wonder leaves its home city's goods to be worked out again, as it no longer has any of
  //  them (`unit.cpp:3289-3292`).
  new WonderHelped(
    'civ2-city:unit/wonder-helped/trade-goods',
    new Effect((unit: Unit): void => {
      const home = unit.city();

      if (home) {
        tradeGoods.outdate(home);
      }
    })
  ),

  // `city_remove_trade_route` marks each city that loses a route with this one (`city.cpp:1217`): before
  //  `Rules/City/trade-routes` takes the routes away.
  new Destroyed(
    'civ2-city:city/destroyed/trade-goods',
    new High(),
    new Effect((city: City): void => {
      tradeRouteRegistry
        .getByPartner(city)
        .forEach((route: TradeRoute): void => tradeGoods.outdate(route.from()));
      tradeGoods.forget(city);
    })
  ),

  // Before the city says what it built, so the unit has its goods by then.
  new BuildingComplete(
    'civ2-city:city/building-complete/trade-goods',
    new High(),
    new Criterion(
      (cityBuild: CityBuild, built: unknown): boolean =>
        built instanceof Unit && hasRole(built, TradeRole, ruleRegistry)
    ),
    new Effect((cityBuild: CityBuild, built: unknown): void => {
      giveCaravanGoods(cityBuild.city(), built as Unit, {
        tradeGoods,
        clientRegistry,
        engine,
        pendingEffectRegistry,
        randomNumberGenerator,
        // A client that goes away before it answers leaves the unit with the goods it has.
      }).catch((): void => {});
    })
  ),
  new UnitDestroyed(
    'civ2-city:unit/destroyed/trade-goods',
    new Effect((unit: Unit): void =>
      forgetUnitGoods(unit, pendingEffectRegistry)
    )
  ),
];

export default getRules;
