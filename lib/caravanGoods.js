"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.giveCaravanGoods = exports.caravanChoices = exports.pickCaravanGoods = void 0;
const ClientRegistry_1 = require("@civ-clone/core-client/ClientRegistry");
const Engine_1 = require("@civ-clone/core-engine/Engine");
const core_pending_effect_1 = require("@civ-clone/core-pending-effect");
const cityGoods_1 = require("./cityGoods");
const ChoiceMeta_1 = require("@civ-clone/core-client/ChoiceMeta");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
const core_random_1 = require("@civ-clone/core-random");
const unitGoods_1 = require("@civ-clone/base-city-trade-route/lib/unitGoods");
const notTaken = ({ taken }) => !taken, nameOf = ({ goods }) => goods;
/**
 * What a computer player's Caravan or Freight carries (`unit_pick_caravan_commodity`, `unit.cpp:2209-2239`): the first
 *  of the city's supplies that isn't taken, from one drawn at random, or, with all of them taken, one drawn at random.
 *  Never food.
 */
const pickCaravanGoods = (supplies, randomNumberGenerator = core_random_1.instance) => {
    const draw = () => Math.floor(randomNumberGenerator() * supplies.length), start = draw(), free = [...supplies.slice(start), ...supplies.slice(0, start)].find(notTaken);
    return (free !== null && free !== void 0 ? free : supplies[draw()]).goods;
};
exports.pickCaravanGoods = pickCaravanGoods;
/** What a person's can carry (`city_process_production_caravan_dialog`): the supplies that aren't taken, then food. */
const caravanChoices = (supplies) => [
    ...supplies.filter(notTaken).map(nameOf),
    cityGoods_1.FOOD,
];
exports.caravanChoices = caravanChoices;
/**
 * Gives `unit`, which `city` has just built, its goods. A computer player's are picked for it. A person is asked
 *  (`city.trade-goods`), as the original asks; until they answer it carries the first choice, so nothing waits for the
 *  answer, and a game saved meanwhile keeps that. What a person's unit carries is taken from the city's supplies at
 *  once. Emits `unit:trade-goods-chosen` with the unit, the city and the goods when the answer changes what it carries.
 */
const giveCaravanGoods = async (city, unit, { tradeGoods, clientRegistry = ClientRegistry_1.instance, engine = Engine_1.instance, pendingEffectRegistry = core_pending_effect_1.instance, randomNumberGenerator = core_random_1.instance, }) => {
    const supplies = tradeGoods.supplies(city), player = city.player();
    if (!(0, isHuman_1.isHuman)(player, clientRegistry)) {
        (0, unitGoods_1.setUnitGoods)(unit, (0, exports.pickCaravanGoods)(supplies, randomNumberGenerator), pendingEffectRegistry);
        return;
    }
    const choices = (0, exports.caravanChoices)(supplies), [first] = choices;
    (0, unitGoods_1.setUnitGoods)(unit, first, pendingEffectRegistry);
    tradeGoods.take(city, first);
    if (choices.length === 1) {
        return;
    }
    const chosen = await clientRegistry
        .getByPlayer(player)
        .chooseFromList(new ChoiceMeta_1.default(choices, 'city.trade-goods', { city, unit }));
    // Sold, lost or delivered while they thought about it: it went with what it had. So does one whose answer has since
    //  gone to another, as the answer to a question about the city's next can have.
    if (chosen === first ||
        !choices.includes(chosen) ||
        unit.destroyed() ||
        unit.player() !== player ||
        tradeGoods.inUse(city, chosen, unit)) {
        return;
    }
    (0, unitGoods_1.setUnitGoods)(unit, chosen, pendingEffectRegistry);
    if (!city.destroyed()) {
        if (!tradeGoods.inUse(city, first, unit)) {
            tradeGoods.giveBack(city, first);
        }
        tradeGoods.take(city, chosen);
    }
    engine.emit('unit:trade-goods-chosen', unit, city, chosen);
};
exports.giveCaravanGoods = giveCaravanGoods;
exports.default = exports.giveCaravanGoods;
//# sourceMappingURL=caravanGoods.js.map