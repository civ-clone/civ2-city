import { ClientRegistry } from '@civ-clone/core-client/ClientRegistry';
import { GameDifficultyRegistry } from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import { PlayerRegistry } from '@civ-clone/core-player/PlayerRegistry';
import { PlayerResearchRegistry } from '@civ-clone/core-science/PlayerResearchRegistry';
import { SpaceshipRegistry } from '@civ-clone/core-spaceship/SpaceshipRegistry';
import { WonderRegistry } from '@civ-clone/core-wonder/WonderRegistry';
import Part from '@civ-clone/core-spaceship/Part';
import Player from '@civ-clone/core-player/Player';
import Spaceship from '@civ-clone/core-spaceship/Spaceship';
export interface SpaceRaceDependencies {
  clientRegistry?: ClientRegistry;
  gameDifficultyRegistry?: GameDifficultyRegistry;
  playerRegistry?: PlayerRegistry;
  playerResearchRegistry?: PlayerResearchRegistry;
  spaceshipRegistry?: SpaceshipRegistry;
  wonderRegistry?: WonderRegistry;
}
export interface SpaceRace {
  /** Whether the race is on (`spaceship_race_active`): the Apollo Program is built, or a person knows Space Flight. */
  active: () => boolean;
  /** Whether a computer player is behind in it (`ai_spaceship_race_behind`). */
  behind: (player: Player) => boolean;
  /** Whether a player has a ship: one launched, or parts of one. */
  exists: (player: Player) => boolean;
  /** Whether a player's ship is on its way, or has arrived. */
  launched: (player: Player) => boolean;
  /** The players who are people. */
  people: () => Player[];
  /** The ship a player is building. */
  shipOf: (player: Player) => Spaceship | null;
}
/** A ship's parts, working or not. */
export declare const partsOf: (ship: Spaceship | null) => Part[];
/** What a ship's parts cost, at their groups' costs: structurals 80, components 160, modules 320. */
export declare const partsCost: (ship: Spaceship | null) => number;
/**
 * How the space race stands (`spaceship_race_active`, `ai_spaceship_race_behind`, `ai.cpp:6695`): a computer player is
 *  behind, above Chieftain and before its own launch, once a person's ship has launched or a person knowing Space Flight
 *  has put as much into parts as it has. The game's being won isn't asked: a won game is over.
 */
export declare const spaceRace: ({
  clientRegistry,
  gameDifficultyRegistry,
  playerRegistry,
  playerResearchRegistry,
  spaceshipRegistry,
  wonderRegistry,
}?: SpaceRaceDependencies) => SpaceRace;
export default spaceRace;
