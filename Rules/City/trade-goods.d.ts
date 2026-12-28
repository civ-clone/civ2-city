import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { TradeRouteRegistry } from '@civ-clone/core-city/TradeRouteRegistry';
import { CaravanGoodsDependencies } from '../../lib/caravanGoods';
import BuildingComplete from '@civ-clone/core-city-build/Rules/BulidingComplete';
import Created from '@civ-clone/core-city/Rules/Created';
import Destroyed from '@civ-clone/core-city/Rules/Destroyed';
import ProcessYield from '@civ-clone/core-city/Rules/ProcessYield';
import UnitDestroyed from '@civ-clone/core-unit/Rules/Destroyed';
import WonderHelped from '@civ-clone/base-unit-action-help-build-wonder/Rules/WonderHelped';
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
export declare const getRules: ({
  tradeGoods,
  clientRegistry,
  engine,
  pendingEffectRegistry,
  randomNumberGenerator,
  ruleRegistry,
  tradeRouteRegistry,
}: TradeGoodsRuleDependencies) => (
  | BuildingComplete
  | Created
  | Destroyed
  | ProcessYield
  | UnitDestroyed
  | WonderHelped
)[];
export default getRules;
