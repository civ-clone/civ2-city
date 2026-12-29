"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const RuleIds_1 = require("../../RuleIds");
const chooseProductionState_1 = require("../../lib/chooseProductionState");
const chooseProduction_1 = require("../../lib/chooseProduction");
const PlayerTreasuryRegistry_1 = require("@civ-clone/core-treasury/PlayerTreasuryRegistry");
const ProductionFunding_1 = require("@civ-clone/base-strategy-ai/Rules/ProductionFunding");
const Turn_1 = require("@civ-clone/core-turn-based-game/Turn");
const computerProduction_1 = require("../../lib/computerProduction");
const spaceRace_1 = require("../../lib/spaceRace");
const capture_1 = require("../../lib/capture");
const Yields_1 = require("../../Yields");
const BuildsSpaceshipParts_1 = require("@civ-clone/base-strategy-ai/Rules/BuildsSpaceshipParts");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const Nuclear_1 = require("@civ-clone/base-unit-nuclear/Nuclear");
const Palace_1 = require("@civ-clone/base-city-improvement-palace/Palace");
const Part_1 = require("@civ-clone/core-spaceship/Part");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const Wonder_1 = require("@civ-clone/core-wonder/Wonder");
const cityStatus_1 = require("@civ-clone/base-city-happiness-status/lib/cityStatus");
const build_priority_1 = require("../City/build-priority");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
const level_1 = require("@civ-clone/civ2-difficulty/level");
const wonderGroups_1 = require("../../lib/wonderGroups");
const isA = (Type, Item) => Type === Item ||
    Object.prototype.isPrototypeOf.call(Type, Item);
const total = (yields, Type) => yields
    .filter((cityYield) => cityYield instanceof Type)
    .reduce((sum, cityYield) => sum + cityYield.value(), 0);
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
/**
 * How Civilization II's computer players get their builds done (`lib/computerProduction`), for the shared AI to ask: what
 *  they pay into each city's build every turn, and which cities build their ships' parts.
 */
const getRules = (dependencies) => {
    const { cityBuildRegistry, cityGrowthRegistry, cityRegistry, clientRegistry, gameDifficultyRegistry, pendingEffectRegistry, playerRegistry, playerResearchRegistry, playerTreasuryRegistry = PlayerTreasuryRegistry_1.instance, spaceshipRegistry, turn = Turn_1.instance, unitRegistry, wonderRegistry, } = dependencies, race = (0, spaceRace_1.spaceRace)({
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
    // People by power (`civ_update_power_ranks`), strongest first, with the rank of each.
    rankedPeople = eachTurn(turn, () => {
        const people = race.people();
        if (people.length === 0) {
            return [];
        }
        const ranks = (0, capture_1.powerRanks)(playerRegistry
            .entries()
            .filter((player) => !(0, isBarbarian_1.default)(player))
            .map((player) => [
            player,
            (0, capture_1.power)(advancesOf(player), cityRegistry
                .getByPlayer(player)
                .reduce((size, city) => size + cityGrowthRegistry.getByCity(city).size(), 0), goldOf(player)),
        ]));
        return people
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
                        : 'unit', 
    // `best_shield_surplus`: the shields before support twice over, less the support, as the original adds them up.
    bestSurplus = eachTurn(turn, (player) => cityRegistry
        .getByPlayer(player)
        .reduce((best, city) => {
        const yields = city.yields(), net = total(yields, Yields_1.Production), support = total(yields, Yields_1.UnitSupportProduction);
        return Math.max(best, (net - support) * 2 + support);
    }, 0)), partBuilders = (cities) => cities.filter((city) => {
        const item = itemOf(city);
        return item !== null && isA(Part_1.default, item);
    }).length;
    return [
        new ProductionFunding_1.default(RuleIds_1.PRODUCTION_FUNDING_RULE, new Effect_1.default((city, treasury) => {
            var _a, _b;
            const player = city.player();
            if (treasury.yield() !== Gold_1.default || (0, isHuman_1.default)(player, clientRegistry)) {
                return null;
            }
            const cityBuild = cityBuildRegistry.getByCity(city), item = itemOf(city), gold = Math.floor(treasury.value());
            if (item === null || !(cityBuild.remaining() > 0) || gold <= 0) {
                return { shields: 0, cost: 0 };
            }
            const people = rankedPeople(player), build = buildOf(player, item), group = build === 'wonder'
                ? (0, wonderGroups_1.wonderGroupOf)(item)
                : null, counts = build === 'wonder'
                ? people.map(([person]) => wondersOf(person, group))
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
                    people.some(([person]) => race.exists(person)),
                behind: build === 'part' && race.behind(player),
                difficulty: (0, level_1.levelOf)(gameDifficultyRegistry),
                bestHumanRank: (_b = (_a = people[0]) === null || _a === void 0 ? void 0 : _a[1]) !== null && _b !== void 0 ? _b : 0,
                worstHumanGold: people.length > 0 ? goldOf(people[people.length - 1][0]) : 0,
            });
        })),
        new BuildsSpaceshipParts_1.default(RuleIds_1.BUILDS_SPACESHIP_PARTS_RULE, new Effect_1.default((city) => {
            const player = city.player();
            if ((0, isHuman_1.default)(player, clientRegistry)) {
                return false;
            }
            const yields = city.yields(), people = race.people(), [best] = rankedPeople(player);
            return (0, computerProduction_1.buildsPart)((0, chooseProductionState_1.chooseProductionState)(city, yields, dependencies), {
                builders: partBuilders(cityRegistry
                    .getByPlayer(player)
                    .filter((other) => other !== city)),
                humanBuilders: partBuilders(people.flatMap((person) => cityRegistry.getByPlayer(person))),
                partsCost: (0, spaceRace_1.partsCost)(race.shipOf(player)),
                bestHumanPartsCost: best ? (0, spaceRace_1.partsCost)(race.shipOf(best[0])) : 0,
                surplus: total(yields, Yields_1.Production),
                bestSurplus: bestSurplus(player),
            }, cityBuildRegistry
                .getByCity(city)
                .available()
                .map((item) => (0, build_priority_1.improvementIdOf)(item.item()))
                .filter((id) => id !== null && id !== chooseProduction_1.ImprovementId.SpaceshipStructural));
        })),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=production.js.map