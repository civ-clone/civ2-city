"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.SPACESHIP_ADVANCES = exports.PRINCE = void 0;
const spaceRace_1 = require("../../lib/spaceRace");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Plastics_1 = require("@civ-clone/base-science-advance-plastics/Plastics");
const ResearchMultiplier_1 = require("@civ-clone/civ2-science/Rules/Research/ResearchMultiplier");
const SpaceFlight_1 = require("@civ-clone/base-science-advance-spaceflight/SpaceFlight");
const Superconductor_1 = require("@civ-clone/base-science-advance-superconductor/Superconductor");
const GameDifficultyRegistry_1 = require("@civ-clone/core-difficulty/GameDifficultyRegistry");
const level_1 = require("@civ-clone/civ2-difficulty/level");
/** The lowest level a computer player behind in the space race is helped on (above `DIFF_WARLORD`): Prince. */
exports.PRINCE = 2;
/** What the three kinds of spaceship part need: a player with all of them isn't helped. */
exports.SPACESHIP_ADVANCES = [SpaceFlight_1.default, Plastics_1.default, Superconductor_1.default];
// From Prince up, a computer player behind in the space race has its research doubled until it knows what every kind of
//  spaceship part needs (OpenCiv2 `src/auto/city.cpp:4297` `city_add_science`, richardpenman/civ2@49f26ec). It counts
//  whatever it researches, or nothing.
const getRules = (dependencies = {}) => {
    const race = (0, spaceRace_1.default)(dependencies), { gameDifficultyRegistry = GameDifficultyRegistry_1.instance } = dependencies;
    return [
        new ResearchMultiplier_1.default('civ2-city:research/multiplier/space-race', new Criterion_1.default(() => (0, level_1.levelOf)(gameDifficultyRegistry) >= exports.PRINCE), new Criterion_1.default((playerResearch) => exports.SPACESHIP_ADVANCES.some((AdvanceType) => !playerResearch.completed(AdvanceType))), new Criterion_1.default((playerResearch) => race.behind(playerResearch.player())), new Effect_1.default(() => 2)),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=multiplier.js.map