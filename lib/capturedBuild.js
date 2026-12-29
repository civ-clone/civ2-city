"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settleCapturedBuild = void 0;
const captured_1 = require("@civ-clone/base-city-lifecycle/lib/captured");
const Roles_1 = require("@civ-clone/base-unit-role/Roles");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const roleOf_1 = require("@civ-clone/base-unit-role/roleOf");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
/**
 * What a captured city builds (OpenCiv2 `src/auto/city.cpp` `city_capture_aftermath_rehome_units`,
 *  richardpenman/civ2@49f26ec):
 *
 * - a computer player's is cleared, so it chooses for itself;
 * - the barbarians' too, as if the city had been building the unit that took it, which is where their choice starts
 *   (civ2-barbarians' `lastBuilt`);
 * - a person's keeps the item, at their price, if they can build it. Otherwise it goes on to a defensive unit, the last
 *   they can build in the order units are listed (the original looks from the last `@UNITS` row down, and stops at the
 *   first), and to nothing when there is none, for them to choose (the original's Settlers, which it can't come to: one
 *   defensive unit's replacement comes with the advance that ends it).
 *
 * The previous owner's queue goes in every case.
 *
 * A person is asked which advance to take for the city (`pending`, civ2-science's `takingAdvance`), which the original
 *  waits for, as it can decide what they can build: so theirs is settled once they've answered, unless by then they've
 *  chosen another item or lost the city.
 */
const settleCapturedBuild = (city, cityBuild, unitRegistry, { clientRegistry, ruleRegistry, }, pending = null) => {
    var _a, _b, _c;
    if (city.destroyed()) {
        return;
    }
    const captor = city.player();
    if ((0, isBarbarian_1.default)(captor)) {
        const [unit] = unitRegistry.getByTile(city.tile());
        (0, captured_1.clearCapturedBuild)(cityBuild);
        cityBuild.setCleared('captured', (_a = unit === null || unit === void 0 ? void 0 : unit.constructor) !== null && _a !== void 0 ? _a : null);
        return;
    }
    if (!(0, isHuman_1.default)(captor, clientRegistry)) {
        (0, captured_1.clearCapturedBuild)(cityBuild);
        return;
    }
    const item = (_c = (_b = cityBuild.building()) === null || _b === void 0 ? void 0 : _b.item()) !== null && _c !== void 0 ? _c : null;
    if (item !== null && pending !== null) {
        const settle = () => {
            var _a;
            if (city.player() === captor && ((_a = cityBuild.building()) === null || _a === void 0 ? void 0 : _a.item()) === item) {
                (0, exports.settleCapturedBuild)(city, cityBuild, unitRegistry, {
                    clientRegistry,
                    ruleRegistry,
                });
            }
        };
        // The price is theirs from now on.
        (0, captured_1.keepCapturedBuild)(cityBuild);
        pending.then(settle, settle);
        return;
    }
    if (item === null || cityBuild.getAvailable(item)) {
        (0, captured_1.keepCapturedBuild)(cityBuild);
        return;
    }
    const defenders = cityBuild
        .available()
        .map((available) => available.item())
        .filter((Item) => Object.prototype.isPrototypeOf.call(Unit_1.default, Item) &&
        (0, roleOf_1.hasRole)(Item, Roles_1.DefendRole, ruleRegistry));
    (0, captured_1.clearCapturedBuild)(cityBuild);
    if (defenders.length > 0) {
        cityBuild.build(defenders[defenders.length - 1]);
    }
};
exports.settleCapturedBuild = settleCapturedBuild;
exports.default = exports.settleCapturedBuild;
//# sourceMappingURL=capturedBuild.js.map