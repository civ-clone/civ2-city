"use strict";
// The ids of this package's rules that another package is expected to name, as a rule set that supersedes one does.
Object.defineProperty(exports, "__esModule", { value: true });
exports.BUILDS_SPACESHIP_PARTS_RULE = exports.PRODUCTION_FUNDING_RULE = exports.SETTLERS_FIRST_RULE = exports.TERRAIN_WORKERS_RULE = exports.CITY_SITE_RULE = exports.KEEP_CAPTURED_BUILD_RULE = void 0;
/** A captured city keeps what it was building, at its new owner's price (`Rules/City/captured`). */
exports.KEEP_CAPTURED_BUILD_RULE = 'civ2-city:city/captured/keep-build';
/** Where a computer player's Settlers found cities (`Rules/Player/settling`), as base-strategy-ai's `CitySite`. */
exports.CITY_SITE_RULE = 'civ2-city:player/city-site';
/** How many of a computer player's Settlers work the land (`Rules/Player/settling`). */
exports.TERRAIN_WORKERS_RULE = 'civ2-city:player/terrain-workers';
/** When a computer player's city builds Settlers before anything else (`Rules/Player/settling`). */
exports.SETTLERS_FIRST_RULE = 'civ2-city:player/settlers-first';
/** What a computer player pays into a city's build each turn (`Rules/Player/production`), as `ProductionFunding`. */
exports.PRODUCTION_FUNDING_RULE = 'civ2-city:player/production-funding';
/** Which of a computer player's cities build its ship's parts (`Rules/Player/production`). */
exports.BUILDS_SPACESHIP_PARTS_RULE = 'civ2-city:player/builds-spaceship-parts';
//# sourceMappingURL=RuleIds.js.map