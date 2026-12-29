import { SpaceRaceDependencies } from '../../lib/spaceRace';
import ResearchMultiplier from '@civ-clone/civ2-science/Rules/Research/ResearchMultiplier';
import SpaceFlight from '@civ-clone/base-science-advance-spaceflight/SpaceFlight';
/** The lowest level a computer player behind in the space race is helped on (above `DIFF_WARLORD`): Prince. */
export declare const PRINCE = 2;
/** What the three kinds of spaceship part need: a player with all of them isn't helped. */
export declare const SPACESHIP_ADVANCES: (typeof SpaceFlight)[];
export declare const getRules: (
  dependencies?: SpaceRaceDependencies
) => ResearchMultiplier[];
export default getRules;
