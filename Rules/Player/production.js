"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const RuleIds_1 = require("../../RuleIds");
const chooseProductionState_1 = require("../../lib/chooseProductionState");
const PlayerTreasuryRegistry_1 = require("@civ-clone/core-treasury/PlayerTreasuryRegistry");
const ProductionFunding_1 = require("@civ-clone/base-strategy-ai/Rules/ProductionFunding");
const Turn_1 = require("@civ-clone/core-turn-based-game/Turn");
const computerProduction_1 = require("../../lib/computerProduction");
const capitalizationRules_1 = require("@civ-clone/base-city-improvement-capitalization/lib/capitalizationRules");
const spaceRace_1 = require("../../lib/spaceRace");
const capture_1 = require("../../lib/capture");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const Nuclear_1 = require("@civ-clone/base-unit-nuclear/Nuclear");
const Palace_1 = require("@civ-clone/base-city-improvement-palace/Palace");
const Part_1 = require("@civ-clone/core-spaceship/Part");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const Wonder_1 = require("@civ-clone/core-wonder/Wonder");
const cityStatus_1 = require("@civ-clone/base-city-happiness-status/lib/cityStatus");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
const level_1 = require("@civ-clone/civ2-difficulty/level");
const wonderGroups_1 = require("../../lib/wonderGroups");
const isA = (Type, Item) => Type === Item ||
    Object.prototype.isPrototypeOf.call(Type, Item);
// Once a turn for each player: what the original works out as the turn starts.
const eachTurn = (turn, work) => {
    const known = new WeakMap();
    return (player) => {
        const cached = known.get(player);
        if (cached && cached.turn === turn.value()) {
            return cached.value;
        }
        const value = work(player);
        known.set(player, { turn: turn.value(), value });
        return value;
    };
};
/** What Civilization II's computer players pay into their cities' builds (`lib/computerProduction`), for the shared AI. */
const getRules = (dependencies) => {
    const { cityBuildRegistry, cityGrowthRegistry, cityRegistry, clientRegistry, gameDifficultyRegistry, isCityState = () => false, pendingEffectRegistry, playerRegistry, playerResearchRegistry, playerTreasuryRegistry = PlayerTreasuryRegistry_1.instance, spaceshipRegistry, turn = Turn_1.instance, unitRegistry, wonderRegistry, } = dependencies, race = (0, spaceRace_1.spaceRace)({
        clientRegistry,
        gameDifficultyRegistry,
        playerRegistry,
        playerResearchRegistry,
        spaceshipRegistry,
        wonderRegistry,
    }), goldOf = (player) => {
        var _a, _b;
        return (_b = (_a = playerTreasuryRegistry
            .getByPlayer(player)
            .find((treasury) => treasury.yield() === Gold_1.default)) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0;
    }, advancesOf = (player) => {
        try {
            return playerResearchRegistry.getByPlayer(player).complete().length;
        }
        catch (e) {
            return 0;
        }
    }, 
    // A person who has lost everything may still be among the players: the original has nobody there.
    people = () => race
        .people()
        .filter((person) => cityRegistry.getByPlayer(person).length > 0 ||
        unitRegistry.getByPlayer(person).length > 0), 
    // People by power (`civ_update_power_ranks`), strongest first, with the rank of each.
    rankedPeople = eachTurn(turn, () => {
        const living = people();
        if (living.length === 0) {
            return [];
        }
        const ranks = (0, capture_1.powerRanks)(playerRegistry
            .entries()
            .filter((player) => !(0, isBarbarian_1.default)(player) && !isCityState(player))
            .map((player) => [
            player,
            (0, capture_1.power)(advancesOf(player), cityRegistry
                .getByPlayer(player)
                .reduce((size, city) => size + cityGrowthRegistry.getByCity(city).size(), 0), goldOf(player)),
        ]));
        return living
            .map((person) => {
            var _a;
            return [
                person,
                (_a = ranks.get(person)) !== null && _a !== void 0 ? _a : 0,
            ];
        })
            .sort(([, a], [, b]) => b - a);
    }), wondersOf = (player, group) => group === null
        ? 0
        : wonderRegistry
            .getByPlayer(player)
            .filter((wonder) => (0, wonderGroups_1.wonderGroupOf)(wonder.constructor) === group).length, itemOf = (city) => {
        var _a, _b;
        return (_b = (_a = cityBuildRegistry.getByCity(city).building()) === null || _a === void 0 ? void 0 : _a.item()) !== null && _b !== void 0 ? _b : null;
    }, buildOf = (player, item) => isA(Wonder_1.default, item)
        ? 'wonder'
        : isA(Part_1.default, item)
            ? 'part'
            : isA(Palace_1.default, item)
                ? 'palace'
                : !isA(Unit_1.default, item)
                    ? 'improvement'
                    : isA(Nuclear_1.default, item) &&
                        !unitRegistry
                            .getByPlayer(player)
                            .some((unit) => unit instanceof Nuclear_1.default)
                        ? 'first-nuclear'
                        : 'unit';
    return [
        new ProductionFunding_1.default(RuleIds_1.PRODUCTION_FUNDING_RULE, new Effect_1.default((city, treasury) => {
            var _a, _b;
            const player = city.player();
            if (treasury.yield() !== Gold_1.default ||
                (0, isHuman_1.default)(player, clientRegistry) ||
                isCityState(player)) {
                return null;
            }
            const cityBuild = cityBuildRegistry.getByCity(city), item = itemOf(city), gold = Math.floor(treasury.value());
            // What's in Capitalization's box becomes gold as it is.
            if (item === null || (0, capitalizationRules_1.isCapitalization)(item)) {
                return { shields: 0, cost: 0 };
            }
            const ranked = rankedPeople(player), build = buildOf(player, item), group = build === 'wonder'
                ? (0, wonderGroups_1.wonderGroupOf)(item)
                : null, counts = build === 'wonder'
                ? ranked.map(([person]) => wondersOf(person, group))
                : [];
            return (0, computerProduction_1.fundingOf)({
                build,
                gold,
                progress: cityBuild.progress().value(),
                remaining: cityBuild.remaining(),
                disorder: (0, cityStatus_1.cityStatus)(chooseProductionState_1.CIVIL_DISORDER, city, pendingEffectRegistry) !== null,
                undefended: unitRegistry.getByTile(city.tile()).length === 0,
                wonders: build === 'wonder' ? wondersOf(player, group) : 0,
                fewestOfPeople: Math.min(99, ...counts),
                mostOfPeople: Math.max(0, ...counts),
                humanShipExists: build === 'part' &&
                    ranked.some(([person]) => race.exists(person)),
                behind: build === 'part' && race.behind(player),
                difficulty: (0, level_1.levelOf)(gameDifficultyRegistry),
                bestHumanRank: (_b = (_a = ranked[0]) === null || _a === void 0 ? void 0 : _a[1]) !== null && _b !== void 0 ? _b : 0,
                worstHumanGold: ranked.length > 0 ? goldOf(ranked[ranked.length - 1][0]) : 0,
            });
        })),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=production.js.map