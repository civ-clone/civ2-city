import {
  PendingEffect,
  PendingEffectRegistry,
  instance as pendingEffectRegistryInstance,
} from '@civ-clone/core-pending-effect';
import {
  TradeRouteRegistry,
  instance as tradeRouteRegistryInstance,
} from '@civ-clone/core-city/TradeRouteRegistry';
import TradeRoute from '@civ-clone/core-city/TradeRoute';

/**
 * The pending effect web-renderer kept a route's goods as, before a route kept its own: on the city that holds it, with
 *  the partner's id and the goods. Read from older saves, and never written, so it keeps web-renderer's name.
 */
export const ROUTE_GOODS = 'ui-rules-civ2:trade-route-goods';

/** The goods `route` carries: its own, or, for one with none, those an older save kept for it; `null` with neither. */
export const routeGoods = (
  route: TradeRoute,
  pendingEffectRegistry: PendingEffectRegistry = pendingEffectRegistryInstance
): string | null =>
  route.goods() ??
  pendingEffectRegistry
    .getByTarget(route.from())
    .find(
      (effect: PendingEffect): boolean =>
        effect.handler() === ROUTE_GOODS &&
        effect.data().partner === route.to().id()
    )
    ?.data().goods ??
  null;

/**
 * Puts the goods an older save kept for its routes onto the routes themselves, and forgets the records: done as a
 *  delivery arrives, so that a route isn't added beside one already shown with the same goods.
 */
export const adoptRouteGoods = (
  pendingEffectRegistry: PendingEffectRegistry = pendingEffectRegistryInstance,
  tradeRouteRegistry: TradeRouteRegistry = tradeRouteRegistryInstance
): void => {
  const kept = pendingEffectRegistry.getByHandler(ROUTE_GOODS);

  if (kept.length === 0) {
    return;
  }

  tradeRouteRegistry
    .entries()
    .filter((route: TradeRoute): boolean => route.goods() === null)
    .forEach((route: TradeRoute): void =>
      route.setGoods(routeGoods(route, pendingEffectRegistry))
    );

  kept.forEach((effect: PendingEffect): void =>
    pendingEffectRegistry.unregister(effect)
  );
};

export default routeGoods;
