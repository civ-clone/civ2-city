import spaceRace, { SpaceRaceDependencies } from '../../lib/spaceRace';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import Plastics from '@civ-clone/base-science-advance-plastics/Plastics';
import ResearchMultiplier from '@civ-clone/civ2-science/Rules/Research/ResearchMultiplier';
import SpaceFlight from '@civ-clone/base-science-advance-spaceflight/SpaceFlight';
import Superconductor from '@civ-clone/base-science-advance-superconductor/Superconductor';
import { instance as gameDifficultyRegistryInstance } from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import { levelOf } from '@civ-clone/civ2-difficulty/level';

/** The lowest level a computer player behind in the space race is helped on (above `DIFF_WARLORD`): Prince. */
export const PRINCE = 2;

/** What the three kinds of spaceship part need: a player with all of them isn't helped. */
export const SPACESHIP_ADVANCES = [SpaceFlight, Plastics, Superconductor];

// From Prince up, a computer player behind in the space race has its research doubled until it knows what every kind of
//  spaceship part needs (OpenCiv2 `src/auto/city.cpp:4297` `city_add_science`, richardpenman/civ2@49f26ec). It counts
//  whatever it researches, or nothing.
export const getRules = (
  dependencies: SpaceRaceDependencies = {}
): ResearchMultiplier[] => {
  const race = spaceRace(dependencies),
    { gameDifficultyRegistry = gameDifficultyRegistryInstance } = dependencies;

  return [
    new ResearchMultiplier(
      'civ2-city:research/multiplier/space-race',
      new Criterion((): boolean => levelOf(gameDifficultyRegistry) >= PRINCE),
      new Criterion((playerResearch: PlayerResearch): boolean =>
        SPACESHIP_ADVANCES.some(
          (AdvanceType): boolean => !playerResearch.completed(AdvanceType)
        )
      ),
      new Criterion((playerResearch: PlayerResearch): boolean =>
        race.behind(playerResearch.player())
      ),
      new Effect((): number => 2)
    ),
  ];
};

export default getRules;
