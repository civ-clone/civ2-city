import { CityBuildRegistry } from '@civ-clone/core-city-build/CityBuildRegistry';
import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import { LandMassRegistry } from '@civ-clone/core-world/LandMassRegistry';
import { PlayerGovernmentRegistry } from '@civ-clone/core-government/PlayerGovernmentRegistry';
import { PlayerResearchRegistry } from '@civ-clone/core-science/PlayerResearchRegistry';
import { TerrainFeatureRegistry } from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import { TraitRegistry } from '@civ-clone/core-civilization/TraitRegistry';
import { Turn } from '@civ-clone/core-turn-based-game/Turn';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import City from '@civ-clone/core-city/City';
import { CitySiteWorth } from '@civ-clone/base-strategy-ai/Rules/CitySite';
import LandMass from '@civ-clone/core-world/LandMass';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
/** The least fertility a city is founded on (`7 < best_score`). Every Grassland and Plains tile has it to start with. */
export declare const SITE_FERTILITY = 8;
/** A site has to be this far from the nearest city, less its fertility (`0xf - near_dist <= best_score`). */
export declare const SITE_DISTANCE = 15;
/** A site nearer the nearest city than this is worth `SITE_FERTILITY` at most (`near_dist < 4`). */
export declare const NEAR_CITY = 4;
/** Fertile tiles for each city before a land mass is crowded (`base_density`), one more on a large map. */
export declare const CITY_DENSITY = 6;
/** `GAME_LARGE_MAP`: 6000 or more in the game's own measure, `map.width` counting half tiles. */
export declare const LARGE_MAP = 6000;
export interface SettlingDependencies {
    cityBuildRegistry?: CityBuildRegistry;
    cityRegistry?: CityRegistry;
    landMassRegistry?: LandMassRegistry;
    playerGovernmentRegistry?: PlayerGovernmentRegistry;
    playerResearchRegistry?: PlayerResearchRegistry;
    ruleRegistry?: RuleRegistry;
    terrainFeatureRegistry?: TerrainFeatureRegistry;
    traitRegistry?: TraitRegistry;
    turn?: Turn;
    unitRegistry?: UnitRegistry;
    /** Whether two players are allied, whose cities and units the original counts twice. No one is unless given. */
    allied?: (player: Player, other: Player) => boolean;
    /** Whether two players are at war. No one is unless given. */
    atWar?: (player: Player, other: Player) => boolean;
    /**
     * Whether the original would set a player's science rate itself, as it does its computer players' and never a person's.
     *  Everyone's unless given.
     */
    setsScience?: (player: Player) => boolean;
}
/**
 * The leader's `expand`: 1 Expansionist, −1 Perfectionist, 0 otherwise. A player who stands between two of them counts
 *  as the nearer: this is for the original's whole numbers (so many cities, so many Settlers), where a place between
 *  would only move the step from half way to the first notch off the middle.
 */
export declare const expandOf: (player: Player, traitRegistry?: TraitRegistry) => number;
/**
 * The same as the player stands, anywhere from −1 to 1 (civ-clone/web-renderer#2454): for what is only weighed
 *  against something that isn't a whole number of cities, as how many fertile tiles a city needs.
 */
export declare const exactExpandOf: (player: Player, traitRegistry?: TraitRegistry) => number;
/**
 * How Civilization II's computer players settle, for one game. A tile's fertility, what's near it and its land mass are
 *  worked out once, until `invalidate()`, which civ2-city's `TerrainChanged` rule calls: nothing of it is saved, so a game
 *  loaded has to come to the same.
 */
export declare class Settling {
    private _allied;
    private _atWar;
    private _cityBuildRegistry;
    private _cityRegistry;
    private _fertile;
    private _fertility;
    private _landMasses;
    private _landMassRegistry;
    private _nearby;
    private _playerGovernmentRegistry;
    private _playerResearchRegistry;
    private _ruleRegistry;
    private _standings;
    private _standingsTurn;
    private _terrainFeatureRegistry;
    private _traitRegistry;
    private _turn;
    private _unitRegistry;
    constructor({ cityBuildRegistry, cityRegistry, landMassRegistry, playerGovernmentRegistry, playerResearchRegistry, ruleRegistry, terrainFeatureRegistry, traitRegistry, turn, unitRegistry, allied, atWar, }?: SettlingDependencies);
    /** Forget what the terrain decides, after a tile's changes. */
    invalidate(): void;
    /**
     * How good a site `tile` is for `player` (`ai_orders_city_site`): its fertility, 8 at the most near a city, where that's
     *  no less than 15 less the distance to the nearest city, or where the player has no city on the land mass. A tile a
     *  city works is never one.
     *
     * The original's Settlers go to the best tile round them, and where it isn't far enough from a city they found one
     *  there all the same once `aux_timer`, which counts the turns they've found nothing better to do, is up to 5. Such a
     *  tile is a `crowded` site here, while its land mass isn't full.
     */
    site(player: Player, tile: Tile): CitySiteWorth | null;
    /**
     * How many of the player's Settlers work the land rather than found cities (`ai_civ_turn_assess`, `settler_quota`):
     *  on each land mass, one for every four of its cities under Anarchy or Despotism, three under Monarchy, Communism or
     *  Fundamentalism, and two under the Republic or Democracy, near enough: a leader who expands keeps fewer.
     */
    workersWanted(player: Player): number;
    /**
     * Whether `city` builds Settlers before anything else (`city_choose_production_settler_score`, where the score is 0):
     *  its land mass isn't crowded, has none of the player's Settlers on it nor being built there, and has fewer than 4 of
     *  the player's cities, 5 for a leader who expands and 3 for a perfectionist. A `continent_policy` of 1 (it has to
     *  defend itself there), which would make it one or two fewer, isn't worked out: it's always taken for 5.
     *
     * Settlers of no city, as those that begin the game, aren't counted: the original means to leave them out, but asks
     *  whether they're Settlers of a unit type past the last (`unit_types[0x3e]`), so what it does isn't certain.
     */
    settlersFirst(city: City): boolean;
    /**
     * Whether `landMass` is crowded for `player` (`ai_assess_continent_policy`, policy 4), worked out once a turn: once it
     *  knows Map Making, when there are fewer fertile tiles than 6 (7 on a large map, and as many more as its leader's
     *  `expand` + 1 where it's alone there) for every city, or fewer tiles than twice the units. The original counts the
     *  player's own cities and units twice, once among everyone's, and an ally's too, and no
     *  barbarian's.
     */
    isCrowded(player: Player, landMass: LandMass): boolean;
    /**
     * Whether the player has land left to fill or fight for (`civ_turn`'s `needs_expansion`, `src/auto/civ.cpp`): a land
     *  mass with a city of its own that isn't crowded and has others on it but allies, or that has an enemy's units on it
     *  or a barbarian city.
     *
     * Simpler than the original (`ai_assess_continent_rivals`). It leaves out another there with no units, or with neither a
     *  city nor more than a quarter of the player's attack, where any city or armed unit counts here (`standing`). It also
     *  counts one it means to attack as an enemy, and a person it has a treaty with whose attack there is more than its forces.
     */
    needsExpansion(player: Player): boolean;
    /**
     * Whether `player` has nothing left to learn for its spaceship, and puts nothing into science from then on
     *  (`civ_turn`, `src/auto/civ.cpp`): each kind of part's advance, and Laser and Fusion Power.
     */
    hasLearntForShip(player: Player): boolean;
    private knows;
    private standing;
    /**
     * The tile's fertility, 0 or 8 to 15 (civ2-world), as its terrain is now. The original works it out once, as the map is
     *  made (`mapgen_calc_fertility`), and keeps it whatever becomes of the terrain.
     */
    fertility(tile: Tile): number;
    private landMass;
    private nearby;
    private workOutStanding;
}
export default Settling;
