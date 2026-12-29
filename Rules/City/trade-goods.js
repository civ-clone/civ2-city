"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const core_pending_effect_1 = require("@civ-clone/core-pending-effect");
const TradeRouteRegistry_1 = require("@civ-clone/core-city/TradeRouteRegistry");
const Priorities_1 = require("@civ-clone/core-rule/Priorities");
const caravanGoods_1 = require("../../lib/caravanGoods");
const BulidingComplete_1 = require("@civ-clone/core-city-build/Rules/BulidingComplete");
const Created_1 = require("@civ-clone/core-city/Rules/Created");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Destroyed_1 = require("@civ-clone/core-city/Rules/Destroyed");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Yields_1 = require("../../Yields");
const ProcessYield_1 = require("@civ-clone/core-city/Rules/ProcessYield");
const Roles_1 = require("@civ-clone/base-unit-role/Roles");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const Destroyed_2 = require("@civ-clone/core-unit/Rules/Destroyed");
const WonderHelped_1 = require("@civ-clone/base-unit-action-help-build-wonder/Rules/WonderHelped");
const unitGoods_1 = require("@civ-clone/base-city-trade-route/lib/unitGoods");
const roleOf_1 = require("@civ-clone/base-unit-role/roleOf");
/**
 * What each city supplies and demands (`lib/cityGoods`), and what its Caravans carry (`lib/caravanGoods`).
 *
 * The original looks a city's goods over on every recalculation, and works them out again only every 16 turns or when
 *  they're marked out of date (`city.cpp:852-855`). Here they're looked over as the city is processed at the start of
 *  its player's turn, and when a delivery adds a route (`Rules/Unit/trade-route-established`), so looking at a city
 *  never changes them.
 */
const getRules = ({ tradeGoods, clientRegistry, engine, pendingEffectRegistry = core_pending_effect_1.instance, randomNumberGenerator, ruleRegistry = RuleRegistry_1.instance, tradeRouteRegistry = TradeRouteRegistry_1.instance, }) => [
    // A new city's are worked out as it's founded, once it has its size and roads.
    new Created_1.default('civ2-city:city/created/trade-goods', new Priorities_1.Low(), new Effect_1.default((city) => tradeGoods.refresh(city))),
    // Before anything the turn does to the city: its food is processed first.
    new ProcessYield_1.default('civ2-city:city/process-yield/trade-goods', new Priorities_1.High(), new Criterion_1.default((cityYield) => cityYield instanceof Yields_1.Food), new Effect_1.default((cityYield, city) => tradeGoods.refreshIfDue(city))),
    // A unit that helps with a Wonder leaves its home city's goods to be worked out again, as it no longer has any of
    //  them (`unit.cpp:3289-3292`).
    new WonderHelped_1.default('civ2-city:unit/wonder-helped/trade-goods', new Effect_1.default((unit) => {
        const home = unit.city();
        if (home) {
            tradeGoods.outdate(home);
        }
    })),
    // `city_remove_trade_route` marks each city that loses a route with this one (`city.cpp:1217`): before
    //  `Rules/City/trade-routes` takes the routes away.
    new Destroyed_1.default('civ2-city:city/destroyed/trade-goods', new Priorities_1.High(), new Effect_1.default((city) => {
        tradeRouteRegistry
            .getByPartner(city)
            .forEach((route) => tradeGoods.outdate(route.from()));
        tradeGoods.forget(city);
    })),
    // Before the city says what it built, so the unit has its goods by then.
    new BulidingComplete_1.default('civ2-city:city/building-complete/trade-goods', new Priorities_1.High(), new Criterion_1.default((cityBuild, built) => built instanceof Unit_1.default && (0, roleOf_1.hasRole)(built, Roles_1.TradeRole, ruleRegistry)), new Effect_1.default((cityBuild, built) => {
        (0, caravanGoods_1.giveCaravanGoods)(cityBuild.city(), built, {
            tradeGoods,
            clientRegistry,
            engine,
            pendingEffectRegistry,
            randomNumberGenerator,
            // A client that goes away before it answers leaves the unit with the goods it has.
        }).catch(() => { });
    })),
    new Destroyed_2.default('civ2-city:unit/destroyed/trade-goods', new Effect_1.default((unit) => (0, unitGoods_1.forgetUnitGoods)(unit, pendingEffectRegistry))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=trade-goods.js.map