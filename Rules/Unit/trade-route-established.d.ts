import { CityGrowthRegistry } from '@civ-clone/core-city-growth/CityGrowthRegistry';
import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import { Engine } from '@civ-clone/core-engine/Engine';
import { InteractionRegistry } from '@civ-clone/core-diplomacy/InteractionRegistry';
import { PlayerResearchRegistry } from '@civ-clone/core-science/PlayerResearchRegistry';
import { PlayerTreasuryRegistry } from '@civ-clone/core-treasury/PlayerTreasuryRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { TradeRouteRegistry } from '@civ-clone/core-city/TradeRouteRegistry';
import { Turn } from '@civ-clone/core-turn-based-game/Turn';
import TradeGoods from '../../lib/cityGoods';
import CapitalLink from '../../lib/capitalLink';
import City from '@civ-clone/core-city/City';
import TradeRouteEstablished from '@civ-clone/base-unit-action-establish-trade-route/Rules/TradeRouteEstablished';
import Unit from '@civ-clone/core-unit/Unit';
import { PendingEffectRegistry } from '@civ-clone/core-pending-effect';
export interface TradeRouteEstablishedDependencies {
  /**
   * The capital link shared with the corruption rules (`Rules/City/corruption`), whose rules keep it up to date: one
   *  that no such rule invalidates would keep a turn's links all turn, whatever is built.
   */
  capitalLink: CapitalLink;
  /** Where each city's base trade is kept (`lib/baseTrade`), which the delivery only reads. */
  pendingEffectRegistry?: PendingEffectRegistry;
  cityGrowthRegistry?: CityGrowthRegistry;
  cityRegistry?: CityRegistry;
  engine?: Engine;
  interactionRegistry?: InteractionRegistry;
  playerResearchRegistry?: PlayerResearchRegistry;
  playerTreasuryRegistry?: PlayerTreasuryRegistry;
  randomNumberGenerator?: () => number;
  ruleRegistry?: RuleRegistry;
  tradeRouteRegistry?: TradeRouteRegistry;
  turn?: Turn;
  /** What each city supplies and demands, and what each unit carries: over these registries, unless given. */
  tradeGoods?: TradeGoods;
}
/**
 * The city a trade route runs from: the unit's home, or, with none, the deliverer's city nearest it
 *  (`unit_caravan_establish_trade`, `unit.cpp:694-699`), or `null` if it has none.
 */
export declare const tradeRouteHome: (
  unit: Unit,
  cityRegistry?: CityRegistry
) => City | null;
/** What else `unit:trade-route-established` says of a delivery, after its goods and bonus. */
export interface Delivery {
  /** How many of the city's demands were for the goods. */
  demanded: number;
  /** The food the city took in: only a delivery of food brings any, and it earns nothing. */
  food: number;
  /** What the city sends back on its own route, or `null` with none (a delivery of food has none). */
  returned: string | null;
}
/**
 * A Caravan or Freight arrives in a city to trade (`unit_caravan_establish_trade`, `unit.cpp:677-729`), for
 *  base-unit-action-establish-trade-route's `EstablishTradeRoute`, before the unit is used up. Its owner earns
 *  `deliveryBonus` (`lib/tradeRoutes`) in gold and as much again in research; each of the two players thinks better of
 *  the other by 10 (`civ_adjust_attitude`, −10 both ways, higher being worse); and the home city takes a route to the
 *  city with those goods, and the city one back with goods of its own (`city_add_trade_route` twice).
 *
 * Food (`FOOD`) earns nothing: it fills half the city's food box, and there's no route back.
 *
 * Emits `unit:trade-route-established` with the player, the home city, the city, the goods, the bonus and the rest of
 *  the `Delivery`.
 */
export declare const getRules: ({
  capitalLink,
  pendingEffectRegistry,
  cityGrowthRegistry,
  cityRegistry,
  engine,
  interactionRegistry,
  playerResearchRegistry,
  playerTreasuryRegistry,
  randomNumberGenerator,
  ruleRegistry,
  tradeRouteRegistry,
  turn,
  tradeGoods,
}: TradeRouteEstablishedDependencies) => TradeRouteEstablished[];
export default getRules;
