"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Settling = exports.exactExpandOf = exports.expandOf = exports.LARGE_MAP = exports.CITY_DENSITY = exports.NEAR_CITY = exports.SITE_DISTANCE = exports.SITE_FERTILITY = void 0;
const CityBuildRegistry_1 = require("@civ-clone/core-city-build/CityBuildRegistry");
const CityRegistry_1 = require("@civ-clone/core-city/CityRegistry");
const LandMassRegistry_1 = require("@civ-clone/core-world/LandMassRegistry");
const PlayerGovernmentRegistry_1 = require("@civ-clone/core-government/PlayerGovernmentRegistry");
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const TerrainFeatureRegistry_1 = require("@civ-clone/core-terrain-feature/TerrainFeatureRegistry");
const TraitRegistry_1 = require("@civ-clone/core-civilization/TraitRegistry");
const Turn_1 = require("@civ-clone/core-turn-based-game/Turn");
const UnitRegistry_1 = require("@civ-clone/core-unit/UnitRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const governments_1 = require("@civ-clone/civ2-rules/data/governments");
const LeaderScale_1 = require("@civ-clone/core-civilization/LeaderScale");
const FoundsCities_1 = require("@civ-clone/base-unit-trait-founds-cities/FoundsCities");
const FusionPower_1 = require("@civ-clone/base-science-advance-fusionpower/FusionPower");
const Laser_1 = require("@civ-clone/base-science-advance-laser/Laser");
const Plastics_1 = require("@civ-clone/base-science-advance-plastics/Plastics");
const SpaceFlight_1 = require("@civ-clone/base-science-advance-spaceflight/SpaceFlight");
const Superconductor_1 = require("@civ-clone/base-science-advance-superconductor/Superconductor");
const MapMaking_1 = require("@civ-clone/base-science-advance-mapmaking/MapMaking");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const capitalLink_1 = require("./capitalLink");
const fatCross_1 = require("@civ-clone/base-city-tiles-fat-cross/lib/fatCross");
const fertility_1 = require("@civ-clone/civ2-world/lib/fertility");
const government_1 = require("./government");
const traits_1 = require("@civ-clone/core-unit/traits");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const playerPlace_1 = require("@civ-clone/base-leader-personality/lib/playerPlace");
// Where Civilization II's computer players found their cities, how many of their Settlers work the land instead, and
//  when a city builds Settlers before anything else: `ai_orders_city_site`, `ai_civ_turn_assess` (OpenCiv2
//  `src/auto/ai.cpp`) and `city_choose_production_settler_score` (`src/auto/city_production.cpp`),
//  richardpenman/civ2@49f26ec.
/** The least fertility a city is founded on (`7 < best_score`). Every Grassland and Plains tile has it to start with. */
exports.SITE_FERTILITY = 8;
/** A site has to be this far from the nearest city, less its fertility (`0xf - near_dist <= best_score`). */
exports.SITE_DISTANCE = 15;
/** A site nearer the nearest city than this is worth `SITE_FERTILITY` at most (`near_dist < 4`). */
exports.NEAR_CITY = 4;
/** Fertile tiles for each city before a land mass is crowded (`base_density`), one more on a large map. */
exports.CITY_DENSITY = 6;
/** `GAME_LARGE_MAP`: 6000 or more in the game's own measure, `map.width` counting half tiles. */
exports.LARGE_MAP = 6000;
// How far from its city a tile's fertility is lowered (`city_refresh_area_tiles`, 45 tiles): all of the 7 × 7 round it but
//  the corners, by the world's own distance, as `fatCross` leaves the corners off the 5 × 5.
const CITY_AREA = 4;
/**
 * The leader's `expand`: 1 Expansionist, −1 Perfectionist, 0 otherwise. A player who stands between two of them counts
 *  as the nearer: this is for the original's whole numbers (so many cities, so many Settlers), where a place between
 *  would only move the step from half way to the first notch off the middle.
 */
const expandOf = (player, traitRegistry = TraitRegistry_1.instance) => (0, playerPlace_1.roundedPlayerPlace)(traitRegistry, player, LeaderScale_1.DevelopmentScale);
exports.expandOf = expandOf;
/**
 * The same as the player stands, anywhere from −1 to 1 (civ-clone/web-renderer#2454): for what is only weighed
 *  against something that isn't a whole number of cities, as how many fertile tiles a city needs.
 */
const exactExpandOf = (player, traitRegistry = TraitRegistry_1.instance) => (0, playerPlace_1.playerPlace)(traitRegistry, player, LeaderScale_1.DevelopmentScale);
exports.exactExpandOf = exactExpandOf;
/**
 * How Civilization II's computer players settle, for one game. A tile's fertility, what's near it and its land mass are
 *  worked out once, until `invalidate()`, which civ2-city's `TerrainChanged` rule calls: nothing of it is saved, so a game
 *  loaded has to come to the same.
 */
class Settling {
    constructor({ cityBuildRegistry = CityBuildRegistry_1.instance, cityRegistry = CityRegistry_1.instance, landMassRegistry = LandMassRegistry_1.instance, playerGovernmentRegistry = PlayerGovernmentRegistry_1.instance, playerResearchRegistry = PlayerResearchRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, terrainFeatureRegistry = TerrainFeatureRegistry_1.instance, traitRegistry = TraitRegistry_1.instance, turn = Turn_1.instance, unitRegistry = UnitRegistry_1.instance, allied = () => false, atWar = () => false, } = {}) {
        this._fertile = new WeakMap();
        this._fertility = new WeakMap();
        this._landMasses = new WeakMap();
        this._nearby = new WeakMap();
        this._standings = new Map();
        this._standingsTurn = null;
        this._allied = allied;
        this._atWar = atWar;
        this._cityBuildRegistry = cityBuildRegistry;
        this._cityRegistry = cityRegistry;
        this._landMassRegistry = landMassRegistry;
        this._playerGovernmentRegistry = playerGovernmentRegistry;
        this._playerResearchRegistry = playerResearchRegistry;
        this._ruleRegistry = ruleRegistry;
        this._terrainFeatureRegistry = terrainFeatureRegistry;
        this._traitRegistry = traitRegistry;
        this._turn = turn;
        this._unitRegistry = unitRegistry;
    }
    /** Forget what the terrain decides, after a tile's changes. */
    invalidate() {
        this._standingsTurn = null;
        this._fertile = new WeakMap();
        this._fertility = new WeakMap();
        this._landMasses = new WeakMap();
    }
    /**
     * How good a site `tile` is for `player` (`ai_orders_city_site`): its fertility, 8 at the most near a city, where that's
     *  no less than 15 less the distance to the nearest city, or where the player has no city on the land mass. A tile a
     *  city works is never one.
     *
     * The original's Settlers go to the best tile round them, and where it isn't far enough from a city they found one
     *  there all the same once `aux_timer`, which counts the turns they've found nothing better to do, is up to 5. Such a
     *  tile is a `crowded` site here, while its land mass isn't full.
     */
    site(player, tile) {
        if (!tile.isLand()) {
            return null;
        }
        const fertile = this.fertility(tile);
        if (fertile === 0) {
            return null;
        }
        let worth = fertile, nearest = Infinity;
        for (const near of this.nearby(tile)) {
            if (this._cityRegistry.getByTile(near.tile) === null) {
                continue;
            }
            if (near.worked) {
                return null;
            }
            nearest = Math.min(nearest, near.distance);
            if (near.lowered) {
                // Kept `& 7`, so what was 8 is nothing, and anything else is read as 8 (`tile_owner_or_fertility`).
                if (fertile === exports.SITE_FERTILITY) {
                    return null;
                }
                worth = exports.SITE_FERTILITY;
            }
            // The original asks that the city be on the same land mass.
            if (near.distance < exports.NEAR_CITY &&
                this.landMass(near.tile) === this.landMass(tile)) {
                worth = exports.SITE_FERTILITY;
            }
        }
        if (exports.SITE_DISTANCE - nearest <= worth) {
            return { worth, crowded: false };
        }
        const landMass = this.landMass(tile);
        if (!this._cityRegistry
            .getByPlayer(player)
            .some((city) => this.landMass(city.tile()) === landMass)) {
            return { worth, crowded: false };
        }
        return landMass === null || this.isCrowded(player, landMass)
            ? null
            : { worth, crowded: true };
    }
    /**
     * How many of the player's Settlers work the land rather than found cities (`ai_civ_turn_assess`, `settler_quota`):
     *  on each land mass, one for every four of its cities under Anarchy or Despotism, three under Monarchy, Communism or
     *  Fundamentalism, and two under the Republic or Democracy, near enough: a leader who expands keeps fewer.
     */
    workersWanted(player) {
        const government = (0, government_1.default)(player, this._playerGovernmentRegistry), divisor = government < governments_1.MONARCHY ? 4 : government < governments_1.REPUBLIC ? 3 : 2, expand = (0, exports.expandOf)(player, this._traitRegistry), cities = new Map();
        this._cityRegistry.getByPlayer(player).forEach((city) => {
            var _a;
            const landMass = this.landMass(city.tile());
            cities.set(landMass, ((_a = cities.get(landMass)) !== null && _a !== void 0 ? _a : 0) + 1);
        });
        return [...cities.values()].reduce((total, count) => total +
            Math.max(0, Math.trunc(((divisor >> 1) - expand - 1 + count) / divisor)), 0);
    }
    /**
     * Whether `city` builds Settlers before anything else (`city_choose_production_settler_score`, where the score is 0):
     *  its land mass isn't crowded, has none of the player's Settlers on it nor being built there, and has fewer than 4 of
     *  the player's cities, 5 for a leader who expands and 3 for a perfectionist. A `continent_policy` of 1 (it has to
     *  defend itself there), which would make it one or two fewer, isn't worked out: it's always taken for 5.
     *
     * Settlers of no city, as those that begin the game, aren't counted: the original means to leave them out, but asks
     *  whether they're Settlers of a unit type past the last (`unit_types[0x3e]`), so what it does isn't certain.
     */
    settlersFirst(city) {
        const player = city.player(), landMass = this.landMass(city.tile());
        if (landMass === null) {
            return false;
        }
        const cities = this._cityRegistry
            .getByPlayer(player)
            .filter((other) => this.landMass(other.tile()) === landMass);
        return (cities.length < (0, exports.expandOf)(player, this._traitRegistry) + 4 &&
            !cities.some((other) => {
                var _a;
                const item = (_a = this._cityBuildRegistry
                    .getByCity(other)
                    .building()) === null || _a === void 0 ? void 0 : _a.item();
                return (other !== city &&
                    (item === null || item === void 0 ? void 0 : item.prototype) instanceof Unit_1.default &&
                    (0, traits_1.hasTrait)(item, FoundsCities_1.default, this._ruleRegistry));
            }) &&
            !this._unitRegistry
                .getByPlayer(player)
                .some((unit) => unit.hasTrait(FoundsCities_1.default) &&
                Boolean(unit.city()) &&
                this.landMass(unit.tile()) === landMass) &&
            !this.isCrowded(player, landMass));
    }
    /**
     * Whether `landMass` is crowded for `player` (`ai_assess_continent_policy`, policy 4), worked out once a turn: once it
     *  knows Map Making, when there are fewer fertile tiles than 6 (7 on a large map, and as many more as its leader's
     *  `expand` + 1 where it's alone there) for every city, or fewer tiles than twice the units. The original counts the
     *  player's own cities and units twice, once among everyone's, and an ally's too, and no
     *  barbarian's.
     */
    isCrowded(player, landMass) {
        return this.standing(player, landMass).crowded;
    }
    /**
     * Whether the player has land left to fill or fight for (`civ_turn`'s `needs_expansion`, `src/auto/civ.cpp`): a land
     *  mass with a city of its own that isn't crowded and has others on it but allies, or that has an enemy's units on it
     *  or a barbarian city.
     *
     * Simpler than the original (`ai_assess_continent_rivals`). It leaves out another there with no units, or with neither a
     *  city nor more than a quarter of the player's attack, where any city or armed unit counts here (`standing`). It also
     *  counts one it means to attack as an enemy, and a person it has a treaty with whose attack there is more than its forces.
     */
    needsExpansion(player) {
        return [
            ...new Set(this._cityRegistry
                .getByPlayer(player)
                .map((city) => this.landMass(city.tile()))),
        ].some((landMass) => {
            if (landMass === null) {
                return false;
            }
            const { crowded, alone, enemies } = this.standing(player, landMass);
            return enemies || (!crowded && !alone);
        });
    }
    /**
     * Whether `player` has nothing left to learn for its spaceship, and puts nothing into science from then on
     *  (`civ_turn`, `src/auto/civ.cpp`): each kind of part's advance, and Laser and Fusion Power.
     */
    hasLearntForShip(player) {
        return [FusionPower_1.default, Laser_1.default, SpaceFlight_1.default, Plastics_1.default, Superconductor_1.default].every((AdvanceType) => this.knows(player, AdvanceType));
    }
    knows(player, AdvanceType) {
        try {
            return this._playerResearchRegistry
                .getByPlayer(player)
                .completed(AdvanceType);
        }
        catch (e) {
            // A player with no research, as the barbarians.
            return false;
        }
    }
    standing(player, landMass) {
        const turn = this._turn.value(), key = `${player.id()}:${landMass.id()}`;
        if (this._standingsTurn !== turn) {
            this._standings.clear();
            this._standingsTurn = turn;
        }
        if (!this._standings.has(key)) {
            this._standings.set(key, this.workOutStanding(player, landMass));
        }
        return this._standings.get(key);
    }
    /**
     * The tile's fertility, 0 or 8 to 15 (civ2-world), as its terrain is now. The original works it out once, as the map is
     *  made (`mapgen_calc_fertility`), and keeps it whatever becomes of the terrain.
     */
    fertility(tile) {
        if (!this._fertility.has(tile)) {
            this._fertility.set(tile, (0, fertility_1.fertility)(tile, this._terrainFeatureRegistry));
        }
        return this._fertility.get(tile);
    }
    landMass(tile) {
        if (!this._landMasses.has(tile)) {
            this._landMasses.set(tile, this._landMassRegistry.getByTile(tile));
        }
        return this._landMasses.get(tile);
    }
    nearby(tile) {
        if (!this._nearby.has(tile)) {
            const worked = new Set((0, fatCross_1.default)(tile).entries()), lowered = new Set((0, fatCross_1.default)(tile, CITY_AREA).entries());
            this._nearby.set(tile, tile
                .getSurroundingArea(exports.SITE_DISTANCE - exports.SITE_FERTILITY)
                .entries()
                .map((near) => ({
                tile: near,
                distance: (0, capitalLink_1.diagonalDistance)(tile, near),
                worked: worked.has(near),
                lowered: lowered.has(near),
            }))
                .filter(({ distance, lowered }) => lowered || distance < exports.SITE_DISTANCE - exports.SITE_FERTILITY));
        }
        return this._nearby.get(tile);
    }
    workOutStanding(player, landMass) {
        const knowsMapMaking = this.knows(player, MapMaking_1.default);
        let alone = true, enemies = false;
        // How many times the original counts something of `other`'s: its own twice, an ally's twice, anyone else's once.
        const share = (other) => {
            const allied = other !== player && this._allied(player, other);
            if (other !== player && !allied) {
                alone = false;
            }
            return other === player || allied ? 2 : 1;
        }, cities = this._cityRegistry
            .entries()
            .filter((city) => this.landMass(city.tile()) === landMass)
            .reduce((total, city) => {
            if ((0, isBarbarian_1.default)(city.player())) {
                enemies = true;
                return total;
            }
            return total + share(city.player());
        }, 0), units = this._unitRegistry
            .entries()
            .filter((unit) => !unit.destroyed() &&
            !(0, isBarbarian_1.default)(unit.player()) &&
            unit.attack().value() > 0 &&
            this.landMass(unit.tile()) === landMass)
            .reduce((total, unit) => {
            enemies || (enemies = unit.player() !== player && this._atWar(player, unit.player()));
            return total + share(unit.player());
        }, 0), [first] = landMass.tiles(), map = first.map(), density = exports.CITY_DENSITY +
            (map.width() * 2 * map.height() >= exports.LARGE_MAP ? 1 : 0) +
            (alone ? (0, exports.exactExpandOf)(player, this._traitRegistry) + 1 : 0);
        if (!this._fertile.has(landMass)) {
            this._fertile.set(landMass, landMass
                .tiles()
                .filter((tile) => this.fertility(tile) > 0).length);
        }
        return {
            crowded: knowsMapMaking &&
                (this._fertile.get(landMass) < cities * density + 2 ||
                    landMass.tiles().length < units * 2),
            alone,
            enemies,
        };
    }
}
exports.Settling = Settling;
exports.default = Settling;
//# sourceMappingURL=settling.js.map