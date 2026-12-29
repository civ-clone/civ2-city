"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.CHIEFTAIN = void 0;
const ClientRegistry_1 = require("@civ-clone/core-client/ClientRegistry");
const GameDifficultyRegistry_1 = require("@civ-clone/core-difficulty/GameDifficultyRegistry");
const core_pending_effect_1 = require("@civ-clone/core-pending-effect");
const PlayerGovernmentRegistry_1 = require("@civ-clone/core-government/PlayerGovernmentRegistry");
const Captured_1 = require("@civ-clone/core-city/Rules/Captured");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const governments_1 = require("@civ-clone/civ2-rules/data/governments");
const government_1 = require("../../lib/government");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
const level_1 = require("@civ-clone/civ2-difficulty/level");
const capturedDisorder_1 = require("../../lib/capturedDisorder");
/** The level a captured city never starts in disorder on (`DIFF_CHIEFTAIN`). */
exports.CHIEFTAIN = 0;
// A city a person takes starts in civil disorder where either side is a Republic or a Democracy, above Chieftain
//  (OpenCiv2 `src/auto/city.cpp:5151` `city_capture_aftermath`, richardpenman/civ2@49f26ec). After civ2-city-happiness'
//  `High` rule, which forgets what disorder it was in for its last owner.
const getRules = ({ clientRegistry = ClientRegistry_1.instance, gameDifficultyRegistry = GameDifficultyRegistry_1.instance, pendingEffectRegistry = core_pending_effect_1.instance, playerGovernmentRegistry = PlayerGovernmentRegistry_1.instance, } = {}) => [
    new Captured_1.default('civ2-city:city/captured/start-in-disorder', new Criterion_1.default((city, captor) => (0, isHuman_1.default)(captor, clientRegistry) &&
        (0, level_1.levelOf)(gameDifficultyRegistry) !== exports.CHIEFTAIN), new Effect_1.default((city, captor, loser) => {
        if (!city.destroyed() &&
            [captor, loser].some((player) => (0, government_1.default)(player, playerGovernmentRegistry) > governments_1.FUNDAMENTALISM)) {
            (0, capturedDisorder_1.startInDisorder)(city, pendingEffectRegistry);
        }
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=captured-disorder.js.map