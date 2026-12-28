"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adoptRouteGoods = exports.routeGoods = exports.ROUTE_GOODS = void 0;
const core_pending_effect_1 = require("@civ-clone/core-pending-effect");
const TradeRouteRegistry_1 = require("@civ-clone/core-city/TradeRouteRegistry");
/**
 * The pending effect web-renderer kept a route's goods as, before a route kept its own: on the city that holds it, with
 *  the partner's id and the goods. Read from older saves, and never written, so it keeps web-renderer's name.
 */
exports.ROUTE_GOODS = 'ui-rules-civ2:trade-route-goods';
/** The goods `route` carries: its own, or, for one with none, those an older save kept for it; `null` with neither. */
const routeGoods = (route, pendingEffectRegistry = core_pending_effect_1.instance) => {
    var _a, _b, _c;
    return (_c = (_a = route.goods()) !== null && _a !== void 0 ? _a : (_b = pendingEffectRegistry
        .getByTarget(route.from())
        .find((effect) => effect.handler() === exports.ROUTE_GOODS &&
        effect.data().partner === route.to().id())) === null || _b === void 0 ? void 0 : _b.data().goods) !== null && _c !== void 0 ? _c : null;
};
exports.routeGoods = routeGoods;
/**
 * Puts the goods an older save kept for its routes onto the routes themselves, and forgets the records: done as a
 *  delivery arrives, so that a route isn't added beside one already shown with the same goods.
 */
const adoptRouteGoods = (pendingEffectRegistry = core_pending_effect_1.instance, tradeRouteRegistry = TradeRouteRegistry_1.instance) => {
    const kept = pendingEffectRegistry.getByHandler(exports.ROUTE_GOODS);
    if (kept.length === 0) {
        return;
    }
    tradeRouteRegistry
        .entries()
        .filter((route) => route.goods() === null)
        .forEach((route) => route.setGoods((0, exports.routeGoods)(route, pendingEffectRegistry)));
    kept.forEach((effect) => pendingEffectRegistry.unregister(effect));
};
exports.adoptRouteGoods = adoptRouteGoods;
exports.default = exports.routeGoods;
//# sourceMappingURL=olderRouteGoods.js.map