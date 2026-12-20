"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const CityBuildRegistry_1 = require("@civ-clone/core-city-build/CityBuildRegistry");
const CityRegistry_1 = require("@civ-clone/core-city/CityRegistry");
const PlayerGovernmentRegistry_1 = require("@civ-clone/core-government/PlayerGovernmentRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const Income_1 = require("@civ-clone/core-treasury/Rules/Income");
const capitalizationGold_1 = require("../../lib/capitalizationGold");
const capitalizationRules_1 = require("@civ-clone/base-city-improvement-capitalization/lib/capitalizationRules");
// What cities building Capitalization pay into the Gold treasury each turn, as `city/process-yield` pays it.
const getRules = (cityRegistry = CityRegistry_1.instance, cityBuildRegistry = CityBuildRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, playerGovernmentRegistry = PlayerGovernmentRegistry_1.instance) => [
    new Income_1.default('civ2-city:treasury/income/capitalization', new Effect_1.default((treasury) => {
        if (treasury.yield() !== Gold_1.default) {
            return [];
        }
        const value = cityRegistry
            .getByPlayer(treasury.player())
            .filter((city) => (0, capitalizationRules_1.isBuildingCapitalization)(cityBuildRegistry.getByCity(city)))
            .reduce((total, city) => total +
            (0, capitalizationGold_1.default)(city, ruleRegistry, playerGovernmentRegistry), 0);
        return value === 0 ? [] : [{ source: 'capitalization', value }];
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=income.js.map