"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.captureRules = exports.founderPriority = exports.powerRanksPriority = exports.partisansPriority = exports.capturedBuildPriority = exports.waitBeforePlunder = exports.plunderPriority = exports.withCaptureDefaults = void 0;
const CityRegistry_1 = require("@civ-clone/core-city/CityRegistry");
const ClientRegistry_1 = require("@civ-clone/core-client/ClientRegistry");
const PlayerGovernmentRegistry_1 = require("@civ-clone/core-government/PlayerGovernmentRegistry");
const PlayerRegistry_1 = require("@civ-clone/core-player/PlayerRegistry");
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const PlayerTreasuryRegistry_1 = require("@civ-clone/core-treasury/PlayerTreasuryRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const TileImprovementRegistry_1 = require("@civ-clone/core-tile-improvement/TileImprovementRegistry");
const UnitImprovementRegistry_1 = require("@civ-clone/core-unit-improvement/UnitImprovementRegistry");
const capture_1 = require("./capture");
const Airbase_1 = require("@civ-clone/base-tile-improvement-airbase/Airbase");
const Fortified_1 = require("@civ-clone/base-unit-action-fortify/Rules/Fortified");
const Captured_1 = require("@civ-clone/core-city/Rules/Captured");
const Communism_1 = require("@civ-clone/base-science-advance-communism/Communism");
const Governments_1 = require("../Governments");
const Conscription_1 = require("@civ-clone/base-science-advance-conscription/Conscription");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Roles_1 = require("@civ-clone/base-unit-role/Roles");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Fortified_2 = require("@civ-clone/base-unit-improvement-fortified/UnitImprovements/Fortified");
const Fortress_1 = require("@civ-clone/base-tile-improvement-fortress/Fortress");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const GuerrillaWarfare_1 = require("@civ-clone/base-science-advance-guerrillawarfare/GuerrillaWarfare");
const Gunpowder_1 = require("@civ-clone/base-science-advance-gunpowder/Gunpowder");
const Priorities_1 = require("@civ-clone/core-rule/Priorities");
const InciteRevolt_1 = require("@civ-clone/base-unit-action-incite-revolt/InciteRevolt");
const Partisan_1 = require("@civ-clone/base-unit-partisan/Partisan");
const Priority_1 = require("@civ-clone/core-rule/Priority");
const Railroad_1 = require("@civ-clone/base-tile-improvement-railroad/Railroad");
const Road_1 = require("@civ-clone/base-tile-improvement-road/Road");
const SubvertCity_1 = require("@civ-clone/base-unit-action-incite-revolt/SubvertCity");
const Veteran_1 = require("@civ-clone/base-unit-improvement-veteran/UnitImprovements/Veteran");
const promotions_1 = require("@civ-clone/core-unit-promotion/promotions");
const core_pending_effect_1 = require("@civ-clone/core-pending-effect");
const Turn_1 = require("@civ-clone/core-turn-based-game/Turn");
const founder_1 = require("./founder");
const destroyed_1 = require("@civ-clone/base-city-lifecycle/lib/destroyed");
const government_1 = require("./government");
const roleOf_1 = require("@civ-clone/base-unit-role/roleOf");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
const core_random_1 = require("@civ-clone/core-random");
const terrainTable_1 = require("@civ-clone/civ2-world/lib/terrainTable");
const terrain_1 = require("@civ-clone/civ2-world/data/terrain");
const withCaptureDefaults = ({ cityRegistry = CityRegistry_1.instance, clientRegistry = ClientRegistry_1.instance, playerGovernmentRegistry = PlayerGovernmentRegistry_1.instance, playerRegistry = PlayerRegistry_1.instance, playerResearchRegistry = PlayerResearchRegistry_1.instance, playerTreasuryRegistry = PlayerTreasuryRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, tileImprovementRegistry = TileImprovementRegistry_1.instance, unitImprovementRegistry = UnitImprovementRegistry_1.instance, randomNumberGenerator = core_random_1.instance, pendingEffectRegistry = core_pending_effect_1.instance, turn = Turn_1.instance, reputation = () => 0, vendetta = () => false, } = {}) => ({
    cityRegistry,
    clientRegistry,
    playerGovernmentRegistry,
    playerRegistry,
    playerResearchRegistry,
    playerTreasuryRegistry,
    ruleRegistry,
    tileImprovementRegistry,
    unitImprovementRegistry,
    randomNumberGenerator,
    pendingEffectRegistry,
    turn,
    reputation,
    vendetta,
});
exports.withCaptureDefaults = withCaptureDefaults;
/**
 * After every `Normal` rule of a capture (civ2-city-improvement's Palace escape, which spends the loser's gold first,
 *  and civ2-science's stolen advance, which the Partisans' count reads) and before civ2-wonder's `Low` Leonardo's
 *  Workshop, which comes last in `city_capture_aftermath`. Plunder, then Partisans, as the original runs them.
 */
exports.plunderPriority = 2500;
const waitingBeforePlunder = new WeakMap();
/**
 * Holds `city`'s plunder until `pending` settles: a choice the loser makes at the capture that spends its gold first,
 *  such as civ2-city-improvement's Palace escape (`city_capture_aftermath` :5462-5475 runs the escape before the
 *  plunder, which is capped to what's left). Call it from a `Captured` rule that runs before `plunderPriority`; the
 *  plunder waits for every promise registered for the capture to settle, and forgets them.
 *
 * Nothing of this is saved: a game saved while such a question is still open, and loaded again, never takes that
 *  capture's plunder.
 */
const waitBeforePlunder = (city, pending) => {
    var _a;
    waitingBeforePlunder.set(city, [
        ...((_a = waitingBeforePlunder.get(city)) !== null && _a !== void 0 ? _a : []),
        pending,
    ]);
};
exports.waitBeforePlunder = waitBeforePlunder;
/**
 * What a captured city builds is settled once the city has lost what it loses, which decides what it can build, and
 *  before the Partisans (`city_capture_aftermath_rehome_units`). So does the advance its captor takes, which a person
 *  may still be choosing by now: theirs waits for it (civ2-science's `takingAdvance`, `lib/capturedBuild`).
 */
exports.capturedBuildPriority = 2550;
exports.partisansPriority = 2600;
/**
 * The power ranks the Partisans' count reads are taken before every other rule of a capture, a civil war's included
 *  (civ2-player's runs at 900): Civ2's are from the start of the turn (`civ_update_power_ranks`, read by `_partisans`
 *  :5254), before the rebels exist.
 */
exports.powerRanksPriority = 500;
exports.founderPriority = 2700;
// The city's plunder share as it was before any of civ2-city's own capture rules changed it, taken at `High`.
const snapshots = new WeakMap();
// The power ranks before any rule of the capture changed anything, taken at `powerRanksPriority`.
const rankSnapshots = new WeakMap();
/**
 * Plunder, the units the city supported, and Partisans: OpenCiv2 `src/auto/city.cpp` `city_capture_aftermath`
 *  (0057b5df) and its `_announce`, `_rehome_units` and `_partisans` parts (richardpenman/civ2@49f26ec).
 */
const captureRules = (unitRegistry, cityGrowthRegistry, engine, { cityRegistry, clientRegistry, playerGovernmentRegistry, playerRegistry, playerResearchRegistry, playerTreasuryRegistry, ruleRegistry, tileImprovementRegistry, unitImprovementRegistry, randomNumberGenerator, pendingEffectRegistry, turn, reputation, vendetta, }) => {
    const dependencies = { pendingEffectRegistry, playerRegistry, turn };
    const goldOf = (player) => {
        var _a;
        return (_a = playerTreasuryRegistry
            .getByPlayer(player)
            .find((treasury) => treasury.yield() === Gold_1.default)) !== null && _a !== void 0 ? _a : null;
    }, sizeOf = (city) => cityGrowthRegistry.getByCity(city).size(), 
    // A Barbarian knows no advance (`civ_has_advance` answers 0 for civ 0).
    knows = (player, AdvanceType) => {
        if ((0, isBarbarian_1.default)(player)) {
            return false;
        }
        try {
            return playerResearchRegistry
                .getByPlayer(player)
                .completed(AdvanceType);
        }
        catch (e) {
            return false;
        }
    }, advancesOf = (player) => {
        try {
            return playerResearchRegistry.getByPlayer(player).complete().length;
        }
        catch (e) {
            return 0;
        }
    }, 
    // `game.first_discoverer`: anyone has found it.
    discovered = (AdvanceType) => playerRegistry
        .entries()
        .some((player) => knows(player, AdvanceType)), 
    // The city is the captor's when the rules run (`City#capture`); Civ2 still counts it as the loser's here.
    totalCitySize = (player, city, loser) => cityRegistry
        .getByPlayer(player)
        .filter((other) => other !== city)
        .reduce((total, other) => total + sizeOf(other), 0) +
        (player === loser ? sizeOf(city) : 0);
    return [
        // The power ranks, first of all: Civ2's are from the start of the turn (`civ_update_power_ranks`), which nothing
        //  keeps, so this is the nearest moment, before anything of the capture (a civil war, say) changes them.
        new Captured_1.default('civ2-city:city/captured/power-ranks', new Priority_1.default(exports.powerRanksPriority), new Effect_1.default((city, captor, loser) => {
            rankSnapshots.set(city, (0, capture_1.powerRanks)(playerRegistry
                .entries()
                .filter((player) => !(0, isBarbarian_1.default)(player))
                .map((player) => {
                var _a, _b;
                return [
                    player,
                    (0, capture_1.power)(advancesOf(player), totalCitySize(player, city, loser), (_b = (_a = goldOf(player)) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0),
                ];
            })));
        })),
        // `city_treasury_share` is taken before civ2-city's other rules, from the city's size and its owner's gold (after
        //  a civil war, which `city_capture_aftermath` decides first, has taken half of it).
        new Captured_1.default('civ2-city:city/captured/plunder-share', new Priorities_1.High(), new Effect_1.default((city, captor, loser) => {
            var _a, _b;
            const size = sizeOf(city), gold = (_b = (_a = goldOf(loser)) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0;
            snapshots.set(city, {
                share: (0, capture_1.treasuryShare)(size, gold, totalCitySize(loser, city, loser)),
            });
        })),
        // The share is clamped to what the loser has left (a computer player may have paid 1,000 for its Palace to
        //  escape) and moves to the captor. Barbarians take it from the loser but don't keep it (`if (civ != 0)`).
        new Captured_1.default('civ2-city:city/captured/plunder', new Priority_1.default(exports.plunderPriority), new Effect_1.default((city, captor, loser, cause) => {
            const snapshot = snapshots.get(city);
            if (!snapshot) {
                return;
            }
            // The loser's gold is read when the plunder is taken, so a Palace escape a person has yet to answer (civ2-city-
            //  improvement, `waitBeforePlunder`) is paid for first, as `city_capture_aftermath` (:5462-5475) does.
            const take = () => {
                var _a;
                const loserGold = goldOf(loser);
                if (loserGold === null) {
                    return;
                }
                const amount = (0, capture_1.plunder)(snapshot.share, loserGold.value());
                loserGold.subtract(amount);
                if (!(0, isBarbarian_1.default)(captor)) {
                    (_a = goldOf(captor)) === null || _a === void 0 ? void 0 : _a.add(amount);
                }
                if (amount !== 0) {
                    // With the capture's cause, so a listener can tell an incitement from a conquest (civ-clone/web-renderer#1612).
                    engine.emit('city:plundered', city, captor, loser, amount, cause);
                }
            }, pending = waitingBeforePlunder.get(city);
            waitingBeforePlunder.delete(city);
            if (!pending || pending.length === 0) {
                take();
                return;
            }
            // Settled, not resolved: a rejected answer doesn't take the plunder before the others are in.
            Promise.allSettled(pending).then(take);
        })),
        // `_rehome_units` (:5114), after the city has shrunk and only if it's still there: of the units the city
        //  supported (not those that defected with an incited city, which are the captor's), Partisans lose their home and
        //  are kept; a computer player's unit with the Defend role that is the only one in another city it stands in is
        //  rehomed there; every other is disbanded. Civ2 looks at them from the newest down, starting again after each
        //  one it disbands, so a second defender in the same city is kept once the first is gone.
        new Captured_1.default('civ2-city:city/captured/rehome-units', new Effect_1.default((city, captor, loser) => {
            if (city.destroyed()) {
                return;
            }
            const human = (0, isHuman_1.default)(loser, clientRegistry), seen = new Set();
            for (;;) {
                const units = unitRegistry
                    .getByCity(city)
                    .filter((unit) => unit.player() === loser && !unit.destroyed() && !seen.has(unit));
                if (units.length === 0) {
                    return;
                }
                const unit = units[units.length - 1];
                seen.add(unit);
                if (unit instanceof Partisan_1.default) {
                    unit.setCity(null);
                    continue;
                }
                const standsIn = cityRegistry.getByTile(unit.tile());
                if (!human &&
                    standsIn !== null &&
                    standsIn !== city &&
                    standsIn.player() === loser &&
                    (0, roleOf_1.hasRole)(unit, Roles_1.DefendRole, ruleRegistry) &&
                    unitRegistry
                        .getByTile(unit.tile())
                        .filter((other) => (0, roleOf_1.hasRole)(other, Roles_1.DefendRole, ruleRegistry))
                        .length === 1) {
                    unit.setCity(standsIn);
                    continue;
                }
                (0, destroyed_1.destroyUnits)([unit]);
            }
        })),
        // `_partisans` (:5225), called when the city is still there, the loser has a city left (Barbarians always do:
        //  `civ_check_destroyed` answers 0 for them), the captor isn't the city's founder (a Spy's subverted city has
        //  just been made the captor's), and the loser is Communist or a Democracy, or knows Communism, or anyone has
        //  found Guerrilla Warfare. Checked in the `Effect`: every `Criterion` is evaluated before any `Effect` runs.
        new Captured_1.default('civ2-city:city/captured/partisans', new Priority_1.default(exports.partisansPriority), new Criterion_1.default((city, captor, loser, cause) => (0, founder_1.founderOf)(city, loser, dependencies) !== captor &&
            !(cause instanceof SubvertCity_1.default)), new Effect_1.default((city, captor, loser, cause) => {
            var _a, _b, _c;
            const ranks = (_a = rankSnapshots.get(city)) !== null && _a !== void 0 ? _a : new Map();
            snapshots.delete(city);
            rankSnapshots.delete(city);
            if (city.destroyed() ||
                (!(0, isBarbarian_1.default)(loser) &&
                    cityRegistry.getByPlayer(loser).length === 0)) {
                return;
            }
            const loserGovernment = (0, government_1.governmentOf)(loser, playerGovernmentRegistry), communistOrDemocracy = [Governments_1.Communism, Governments_1.Democracy].includes(Governments_1.governments[loserGovernment]);
            if (!communistOrDemocracy &&
                !discovered(GuerrillaWarfare_1.default) &&
                !knows(loser, Communism_1.default)) {
                return;
            }
            const count = (0, capture_1.partisanCount)({
                size: sizeOf(city),
                loserGovernment,
                captorGovernment: (0, government_1.governmentOf)(captor, playerGovernmentRegistry),
                loserRank: (_b = ranks.get(loser)) !== null && _b !== void 0 ? _b : 0,
                captorRank: (_c = ranks.get(captor)) !== null && _c !== void 0 ? _c : 0,
                incited: cause instanceof InciteRevolt_1.default,
                loserKnows: {
                    conscription: knows(loser, Conscription_1.default),
                    guerrillaWarfare: knows(loser, GuerrillaWarfare_1.default),
                    communism: knows(loser, Communism_1.default),
                    gunpowder: knows(loser, Gunpowder_1.default),
                },
                captorKnowsGuerrillaWarfare: knows(captor, GuerrillaWarfare_1.default),
            }), odds = (0, capture_1.partisanVeteranOdds)(vendetta(loser, captor), reputation(captor)), squares = partisanSquares(city), taken = new Set(), created = [];
            for (let index = 0; index < count; index++) {
                let best = 0, bestTile = null;
                squares.forEach((tile) => {
                    var _a, _b;
                    if (tile.isWater() ||
                        taken.has(tile) ||
                        cityRegistry.getByTile(tile) !== null ||
                        unitRegistry.getByTile(tile).length > 0) {
                        return;
                    }
                    const improvements = tileImprovementRegistry.getByTile(tile), has = (Type) => improvements.some((improvement) => improvement instanceof Type), score = (0, capture_1.partisanSquareScore)((_b = (_a = terrain_1.terrains[(0, terrainTable_1.terrainIndex)(tile.terrain())]) === null || _a === void 0 ? void 0 : _a[1]) !== null && _b !== void 0 ? _b : 0, has(Road_1.default), has(Railroad_1.default), has(Fortress_1.default) && !has(Airbase_1.default));
                    if (best < score) {
                        best = score;
                        bestTile = tile;
                    }
                });
                if (bestTile === null) {
                    continue;
                }
                taken.add(bestTile);
                const partisan = new Partisan_1.default(null, loser, bestTile, ruleRegistry), home = homeFor(bestTile);
                // Homed after it's made, so no rule for a unit built in a city (a Barracks) sees it.
                if (home !== null && home.player() === loser) {
                    partisan.setCity(home);
                }
                partisan.setActive(false);
                partisan.setBusy(new Fortified_1.default(new Criterion_1.default(() => false)));
                unitImprovementRegistry.register(new Fortified_2.default(partisan));
                if ((0, capture_1.isVeteranPartisan)(odds, odds >= 1 ? randomNumberGenerator() : 0)) {
                    (0, promotions_1.grantPromotion)(partisan, Veteran_1.default, 'event', {
                        ruleRegistry,
                        unitImprovementRegistry,
                    });
                }
                created.push(partisan);
            }
            if (created.length > 0) {
                engine.emit('city:partisans', city, loser, created, captor);
            }
        })),
        // Last, the loser becomes the city's founder as Civ2 counts it (`cities[city].founder = civ2`, ~5538), for the next
        //  capture's `was_founder` (`lib/founder`).
        new Captured_1.default('civ2-city:city/captured/founder', new Priority_1.default(exports.founderPriority), new Effect_1.default((city, captor, loser) => {
            if (city.destroyed()) {
                return;
            }
            (0, founder_1.recordCapture)(city, loser, dependencies);
        })),
    ];
    /**
     * The city's squares in Civ2's order (`partisanOffsets`), reached along the map's diagonals; on a grid where
     *  those don't land in the city's own squares, the rest of its squares follow in their own order.
     */
    function partisanSquares(city) {
        const own = city.tiles().entries(), centre = city.tile(), ordered = [];
        capture_1.partisanOffsets.forEach(([dx, dy]) => {
            try {
                const tile = (0, capture_1.offsetSteps)(dx, dy).reduce((from, direction) => from.getNeighbour(direction), centre);
                if (tile !== centre && own.includes(tile) && !ordered.includes(tile)) {
                    ordered.push(tile);
                }
            }
            catch (e) {
                // Off the edge of a world that doesn't wrap.
            }
        });
        own
            .filter((tile) => tile !== centre && !ordered.includes(tile))
            .forEach((tile) => ordered.push(tile));
        return ordered;
    }
    /**
     * `unit_create`'s home: the nearest city of anyone's (the last of equals), if it's the unit's owner's. Measured by
     *  the world's own distance rather than Civ2's `map_distance_diag`.
     */
    function homeFor(tile) {
        let nearest = null, nearestDistance = Infinity;
        cityRegistry.entries().forEach((city) => {
            if (city.destroyed()) {
                return;
            }
            const distance = tile.distanceFrom(city.tile());
            if (distance <= nearestDistance) {
                nearest = city;
                nearestDistance = distance;
            }
        });
        return nearest;
    }
};
exports.captureRules = captureRules;
exports.default = exports.captureRules;
//# sourceMappingURL=captureAftermath.js.map