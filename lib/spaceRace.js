"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.spaceRace = exports.partsCost = exports.partsOf = void 0;
const ClientRegistry_1 = require("@civ-clone/core-client/ClientRegistry");
const spaceshipParts_1 = require("./spaceshipParts");
const GameDifficultyRegistry_1 = require("@civ-clone/core-difficulty/GameDifficultyRegistry");
const PlayerRegistry_1 = require("@civ-clone/core-player/PlayerRegistry");
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const SpaceshipRegistry_1 = require("@civ-clone/core-spaceship/SpaceshipRegistry");
const WonderRegistry_1 = require("@civ-clone/core-wonder/WonderRegistry");
const ApolloProgram_1 = require("@civ-clone/base-wonder-apolloprogram/ApolloProgram");
const SpaceFlight_1 = require("@civ-clone/base-science-advance-spaceflight/SpaceFlight");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
const level_1 = require("@civ-clone/civ2-difficulty/level");
/** A ship's parts, working or not. */
const partsOf = (ship) => ship === null ? [] : [...ship.activeParts(), ...ship.inactiveParts()];
exports.partsOf = partsOf;
/** What a ship's parts cost, at their groups' costs: structurals 80, components 160, modules 320. */
const partsCost = (ship) => (0, exports.partsOf)(ship).reduce((total, part) => total +
    (part instanceof spaceshipParts_1.Structural
        ? 80
        : part instanceof spaceshipParts_1.Propulsion || part instanceof spaceshipParts_1.Fuel
            ? 160
            : part instanceof spaceshipParts_1.Habitation ||
                part instanceof spaceshipParts_1.LifeSupport ||
                part instanceof spaceshipParts_1.Power
                ? 320
                : 0), 0);
exports.partsCost = partsCost;
/**
 * How the space race stands (`spaceship_race_active`, `ai_spaceship_race_behind`, `ai.cpp:6695`): a computer player is
 *  behind, above Chieftain and before its own launch, once a person's ship has launched or a person knowing Space Flight
 *  has put as much into parts as it has. The game's being won isn't asked: a won game is over.
 */
const spaceRace = ({ clientRegistry = ClientRegistry_1.instance, gameDifficultyRegistry = GameDifficultyRegistry_1.instance, playerRegistry = PlayerRegistry_1.instance, playerResearchRegistry = PlayerResearchRegistry_1.instance, spaceshipRegistry = SpaceshipRegistry_1.instance, wonderRegistry = WonderRegistry_1.instance, } = {}) => {
    const people = () => playerRegistry
        .entries()
        .filter((player) => (0, isHuman_1.default)(player, clientRegistry)), knows = (player, AdvanceType) => {
        try {
            return playerResearchRegistry
                .getByPlayer(player)
                .completed(AdvanceType);
        }
        catch (e) {
            return false;
        }
    }, shipOf = (player) => spaceshipRegistry.getActiveByPlayer(player), launched = (player) => spaceshipRegistry
        .getBy('player', player)
        .some((ship) => ship.launched() !== false && ship.successful() !== false), active = () => wonderRegistry
        .entries()
        .some((wonder) => wonder instanceof ApolloProgram_1.default) ||
        people().some((player) => knows(player, SpaceFlight_1.default));
    return {
        active,
        behind: (player) => (0, level_1.levelOf)(gameDifficultyRegistry) !== 0 &&
            !(0, isHuman_1.default)(player, clientRegistry) &&
            active() &&
            !launched(player) &&
            (people().some(launched) ||
                people().some((person) => knows(person, SpaceFlight_1.default) &&
                    (0, exports.partsCost)(shipOf(player)) <= (0, exports.partsCost)(shipOf(person)))),
        exists: (player) => launched(player) || (0, exports.partsOf)(shipOf(player)).length > 0,
        launched,
        people,
        shipOf,
    };
};
exports.spaceRace = spaceRace;
exports.default = exports.spaceRace;
//# sourceMappingURL=spaceRace.js.map