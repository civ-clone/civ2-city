"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const RuleIds_1 = require("../../RuleIds");
const CitySite_1 = require("@civ-clone/base-strategy-ai/Rules/CitySite");
const ScienceRateWanted_1 = require("@civ-clone/base-strategy-ai/Rules/ScienceRateWanted");
const settling_1 = require("../../lib/settling");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const SettlersFirst_1 = require("@civ-clone/base-strategy-ai/Rules/SettlersFirst");
const TerrainChanged_1 = require("@civ-clone/core-world/Rules/TerrainChanged");
const TerrainWorkersWanted_1 = require("@civ-clone/base-strategy-ai/Rules/TerrainWorkersWanted");
const scienceRate_1 = require("../../lib/scienceRate");
const NO_SITE = { worth: 0, crowded: false };
/**
 * How Civilization II's computer players settle (`lib/settling`), for the shared AI to ask: which tiles are sites for
 *  their cities, how many of their Settlers work the land, when a city builds Settlers first,
 *  and what they put into science.
 */
const getRules = (dependencies = {}, settling = new settling_1.default(dependencies), { setsScience = () => true } = dependencies) => [
    new CitySite_1.default(RuleIds_1.CITY_SITE_RULE, new Effect_1.default((player, tile) => { var _a; return (_a = settling.site(player, tile)) !== null && _a !== void 0 ? _a : NO_SITE; })),
    new TerrainWorkersWanted_1.default(RuleIds_1.TERRAIN_WORKERS_RULE, new Effect_1.default((player) => settling.workersWanted(player))),
    new SettlersFirst_1.default(RuleIds_1.SETTLERS_FIRST_RULE, new Criterion_1.default((city) => settling.settlersFirst(city)), new Effect_1.default(() => true)),
    new ScienceRateWanted_1.default(RuleIds_1.SCIENCE_RATE_RULE, new Criterion_1.default((player) => setsScience(player)), new Effect_1.default((player, state) => settling.hasLearntForShip(player)
        ? 0
        : (0, scienceRate_1.default)(state, settling.needsExpansion(player)))),
    new TerrainChanged_1.default('civ2-city:player/settling/terrain-changed', new Effect_1.default(() => settling.invalidate())),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=settling.js.map