"use strict";
// The ids of this package's rules that another package is expected to name, as a rule set that supersedes one does.
Object.defineProperty(exports, "__esModule", { value: true });
exports.SCIENCE_RATE_RULE = exports.PRODUCTION_FUNDING_RULE = exports.SETTLERS_FIRST_RULE = exports.TERRAIN_WORKERS_RULE = exports.CITY_SITE_RULE = exports.KEEP_CAPTURED_BUILD_RULE = void 0;
/**
 * What a captured city builds (`lib/capturedBuild`): a person keeps the item if they can build it, and a computer player
 *  chooses again.
 */
exports.KEEP_CAPTURED_BUILD_RULE = 'civ2-city:city/captured/keep-build';
/** Where a computer player's Settlers found cities (`Rules/Player/settling`), as base-strategy-ai's `CitySite`. */
exports.CITY_SITE_RULE = 'civ2-city:player/city-site';
/** How many of a computer player's Settlers work the land (`Rules/Player/settling`). */
exports.TERRAIN_WORKERS_RULE = 'civ2-city:player/terrain-workers';
/** When a computer player's city builds Settlers before anything else (`Rules/Player/settling`). */
exports.SETTLERS_FIRST_RULE = 'civ2-city:player/settlers-first';
/** What a computer player pays into a city's build each turn (`Rules/Player/production`), as `ProductionFunding`. */
exports.PRODUCTION_FUNDING_RULE = 'civ2-city:player/production-funding';
/** The science rate a computer player sets (`Rules/Player/settling`), as base-strategy-ai's `ScienceRateWanted`. */
exports.SCIENCE_RATE_RULE = 'civ2-city:player/science-rate';
//# sourceMappingURL=RuleIds.js.map