/**
 * What a captured city builds (`lib/capturedBuild`): a person keeps the item if they can build it, and a computer player
 *  chooses again.
 */
export declare const KEEP_CAPTURED_BUILD_RULE =
  'civ2-city:city/captured/keep-build';
/** Where a computer player's Settlers found cities (`Rules/Player/settling`), as base-strategy-ai's `CitySite`. */
export declare const CITY_SITE_RULE = 'civ2-city:player/city-site';
/** How many of a computer player's Settlers work the land (`Rules/Player/settling`). */
export declare const TERRAIN_WORKERS_RULE = 'civ2-city:player/terrain-workers';
/** When a computer player's city builds Settlers before anything else (`Rules/Player/settling`). */
export declare const SETTLERS_FIRST_RULE = 'civ2-city:player/settlers-first';
/** What a computer player pays into a city's build each turn (`Rules/Player/production`), as `ProductionFunding`. */
export declare const PRODUCTION_FUNDING_RULE =
  'civ2-city:player/production-funding';
/** The science rate a computer player sets (`Rules/Player/settling`), as base-strategy-ai's `ScienceRateWanted`. */
export declare const SCIENCE_RATE_RULE = 'civ2-city:player/science-rate';
