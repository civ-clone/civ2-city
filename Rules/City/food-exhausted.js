"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Engine_1 = require("@civ-clone/core-engine/Engine");
const famine_1 = require("@civ-clone/base-city-lifecycle/lib/famine");
const TradeRouteRegistry_1 = require("@civ-clone/core-city/TradeRouteRegistry");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const FoodExhausted_1 = require("@civ-clone/core-city-growth/Rules/FoodExhausted");
const Priorities_1 = require("@civ-clone/core-rule/Priorities");
const cityGoods_1 = require("../../lib/cityGoods");
const Yields_1 = require("../../Yields");
// The city the last of `city`'s own food routes goes to (`city_calc.food_route_partner`), or `null` with none.
const foodRoutePartner = (city, tradeRouteRegistry) => {
    var _a, _b;
    return (_b = (_a = tradeRouteRegistry
        .getByCity(city)
        .filter((route) => route.goods() === cityGoods_1.FOOD)
        .pop()) === null || _a === void 0 ? void 0 : _a.to()) !== null && _b !== void 0 ? _b : null;
};
// The first unit the city feeds (its Settlers or Engineers), or `null`.
const foodSupportedUnit = (cityGrowth) => (0, famine_1.foodSupportedUnit)(cityGrowth, Yields_1.UnitSupportFood);
// When a city's food box runs out, Civilization II disbands the first unit that settles the city supports, or failing
//  that the city loses a citizen (and is gone at none), and the box is emptied (OpenCiv2 `src/auto/city.cpp`
//  `city_process_food`, richardpenman/civ2@49f26ec). A city short of food eats into its box first.
//
// One that sends food to another city loses neither: its food routes to the last city it sends any to end instead
//  (`:3785-3800`).
const getRules = (engine = Engine_1.instance, tradeRouteRegistry = TradeRouteRegistry_1.instance, tradeGoods = new cityGoods_1.default({ tradeRouteRegistry })) => {
    const sendsFood = (cityGrowth) => foodRoutePartner(cityGrowth.city(), tradeRouteRegistry) !== null;
    return [
        new FoodExhausted_1.default('civ2-city:city/food-exhausted/emit', new Criterion_1.default((cityGrowth) => !sendsFood(cityGrowth)), new Effect_1.default((cityGrowth) => {
            (0, famine_1.emitFoodStorageExhausted)(cityGrowth, foodSupportedUnit(cityGrowth), engine);
        })),
        new FoodExhausted_1.default('civ2-city:city/food-exhausted/lose-food-supported-unit', new Criterion_1.default((cityGrowth) => !sendsFood(cityGrowth)), new Criterion_1.default((cityGrowth) => foodSupportedUnit(cityGrowth) !== null), new Effect_1.default((cityGrowth) => (0, famine_1.loseFoodSupportedUnit)(cityGrowth, Yields_1.UnitSupportFood))),
        new FoodExhausted_1.default('civ2-city:city/food-exhausted/shrink', new Criterion_1.default((cityGrowth) => !sendsFood(cityGrowth)), new Criterion_1.default((cityGrowth) => foodSupportedUnit(cityGrowth) === null), new Effect_1.default((cityGrowth) => (0, famine_1.shrinkFromFamine)(cityGrowth))),
        // After the three above, which must still see the route. Emits `city:food-route-ended` with the city and the one
        //  that got its food.
        new FoodExhausted_1.default('civ2-city:city/food-exhausted/end-food-route', new Priorities_1.Low(), new Criterion_1.default(sendsFood), new Effect_1.default((cityGrowth) => {
            const city = cityGrowth.city(), partner = foodRoutePartner(city, tradeRouteRegistry);
            tradeRouteRegistry.unregister(...tradeRouteRegistry
                .getByCity(city)
                .filter((route) => route.goods() === cityGoods_1.FOOD && route.to() === partner));
            tradeGoods.outdate(city);
            engine.emit('city:food-route-ended', city, partner);
        })),
        new FoodExhausted_1.default('civ2-city:city/food-exhausted/empty-food-store', new Effect_1.default((cityGrowth) => (0, famine_1.emptyFoodStore)(cityGrowth))),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=food-exhausted.js.map