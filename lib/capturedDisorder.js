"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.takeCapturedDisorder = exports.startInDisorder = void 0;
const core_pending_effect_1 = require("@civ-clone/core-pending-effect");
const chooseProductionState_1 = require("./chooseProductionState");
const PendingEffect_1 = require("@civ-clone/core-pending-effect/PendingEffect");
const cityStatus_1 = require("@civ-clone/base-city-happiness-status/lib/cityStatus");
/** What the record of a captured city's disorder carries until the city's next production. */
const CAPTURED = { captured: 'true' };
/**
 * Puts `city` in civil disorder as its captor takes it (`CITYF_DISORDER`, set in `city_capture_aftermath`), whatever its
 *  citizens feel. It's the record civ2-city-happiness keeps of any city in disorder, so the city's next check there ends
 *  it, or counts it as a first turn of disorder.
 */
const startInDisorder = (city, pendingEffects = core_pending_effect_1.instance) => {
    const recorded = (0, cityStatus_1.cityStatus)(chooseProductionState_1.CIVIL_DISORDER, city, pendingEffects);
    if (recorded !== null) {
        recorded.setData(CAPTURED);
        return;
    }
    pendingEffects.register(new PendingEffect_1.default(chooseProductionState_1.CIVIL_DISORDER, city, CAPTURED));
};
exports.startInDisorder = startInDisorder;
/**
 * Whether `city` makes nothing this turn because it was taken in disorder, once: asking uses it up, and what the city
 *  makes after that is up to its citizens as usual.
 */
const takeCapturedDisorder = (city, pendingEffects = core_pending_effect_1.instance) => {
    const recorded = (0, cityStatus_1.cityStatus)(chooseProductionState_1.CIVIL_DISORDER, city, pendingEffects);
    if ((recorded === null || recorded === void 0 ? void 0 : recorded.data().captured) === undefined) {
        return false;
    }
    recorded.setData({});
    return true;
};
exports.takeCapturedDisorder = takeCapturedDisorder;
//# sourceMappingURL=capturedDisorder.js.map