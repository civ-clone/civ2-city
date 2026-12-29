"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.wonderBeingBuilt = void 0;
const CityBuildRegistry_1 = require("@civ-clone/core-city-build/CityBuildRegistry");
const CityRegistry_1 = require("@civ-clone/core-city/CityRegistry");
const ClientRegistry_1 = require("@civ-clone/core-client/ClientRegistry");
const Engine_1 = require("@civ-clone/core-engine/Engine");
const WonderRegistry_1 = require("@civ-clone/core-wonder/WonderRegistry");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Yields_1 = require("../../Yields");
const TurnEnd_1 = require("@civ-clone/core-player/Rules/TurnEnd");
const Wonder_1 = require("@civ-clone/core-wonder/Wonder");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
/** The Wonder `city` is building, unless one of it stands somewhere. */
const wonderBeingBuilt = (city, cityBuildRegistry, wonderRegistry) => {
    var _a;
    const Item = (_a = cityBuildRegistry.getByCity(city).building()) === null || _a === void 0 ? void 0 : _a.item();
    return Item !== undefined &&
        Item.prototype instanceof Wonder_1.default &&
        !wonderRegistry
            .entries()
            .some((wonder) => wonder instanceof Item)
        ? Item
        : null;
};
exports.wonderBeingBuilt = wonderBeingBuilt;
/**
 * A computer player's city one more turn's shields from finishing a Wonder nobody has is told of
 *  (`wonder:almost-built`, with the Wonder's class and the city), each turn it stays so
 *  (`city_process_production_almost_wonder`, `src/auto/city_production.cpp:2852`, richardpenman/civ2@49f26ec). Asked at
 *  the end of its player's turn, since the original's computer players buy before it asks and ours during their turn.
 *  Civil disorder isn't counted, as the original doesn't.
 */
const getRules = ({ cityBuildRegistry = CityBuildRegistry_1.instance, cityRegistry = CityRegistry_1.instance, clientRegistry = ClientRegistry_1.instance, engine = Engine_1.instance, wonderRegistry = WonderRegistry_1.instance, } = {}) => [
    new TurnEnd_1.default('civ2-city:player/turn-end/wonder-almost-built', new Criterion_1.default((player) => !(0, isHuman_1.default)(player, clientRegistry)), new Effect_1.default((player) => cityRegistry.getByPlayer(player).forEach((city) => {
        const Item = (0, exports.wonderBeingBuilt)(city, cityBuildRegistry, wonderRegistry);
        if (Item === null) {
            return;
        }
        const shields = city
            .yields()
            .filter((cityYield) => cityYield instanceof Yields_1.Production)
            .reduce((total, cityYield) => total + cityYield.value(), 0);
        if (cityBuildRegistry.getByCity(city).remaining() <= shields) {
            engine.emit('wonder:almost-built', Item, city);
        }
    }))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=turn-end.js.map