"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.capitalizationGoldOf = void 0;
const PlayerGovernmentRegistry_1 = require("@civ-clone/core-government/PlayerGovernmentRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const governments_1 = require("@civ-clone/civ2-rules/data/governments");
const CivilDisorder_1 = require("@civ-clone/core-city-happiness/Rules/CivilDisorder");
const Yields_1 = require("../Yields");
const government_1 = require("./government");
/**
 * The gold `city` makes each turn building Capitalization: its shields after its units' support and waste, one for one,
 *  as `city/process-yield` pays them; none under Anarchy or in civil disorder.
 */
const capitalizationGoldOf = (city, ruleRegistry = RuleRegistry_1.instance, playerGovernmentRegistry = PlayerGovernmentRegistry_1.instance) => {
    const yields = city.yields();
    if ((0, government_1.default)(city.player(), playerGovernmentRegistry) === governments_1.ANARCHY ||
        ruleRegistry
            .process(CivilDisorder_1.default, city, yields)
            .some((result) => result)) {
        return 0;
    }
    return Math.max(0, yields
        .filter((cityYield) => cityYield instanceof Yields_1.Production)
        .reduce((total, cityYield) => total + cityYield.value(), 0));
};
exports.capitalizationGoldOf = capitalizationGoldOf;
exports.default = exports.capitalizationGoldOf;
//# sourceMappingURL=capitalizationGold.js.map