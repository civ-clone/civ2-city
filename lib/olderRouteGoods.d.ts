import { PendingEffectRegistry } from '@civ-clone/core-pending-effect';
import { TradeRouteRegistry } from '@civ-clone/core-city/TradeRouteRegistry';
import TradeRoute from '@civ-clone/core-city/TradeRoute';
/**
 * The pending effect web-renderer kept a route's goods as, before a route kept its own: on the city that holds it, with
 *  the partner's id and the goods. Read from older saves, and never written, so it keeps web-renderer's name.
 */
export declare const ROUTE_GOODS = 'ui-rules-civ2:trade-route-goods';
/** The goods `route` carries: its own, or, for one with none, those an older save kept for it; `null` with neither. */
export declare const routeGoods: (
  route: TradeRoute,
  pendingEffectRegistry?: PendingEffectRegistry
) => string | null;
/**
 * Puts the goods an older save kept for its routes onto the routes themselves, and forgets the records: done as a
 *  delivery arrives, so that a route isn't added beside one already shown with the same goods.
 */
export declare const adoptRouteGoods: (
  pendingEffectRegistry?: PendingEffectRegistry,
  tradeRouteRegistry?: TradeRouteRegistry
) => void;
export default routeGoods;
