import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import {
  Fuel,
  Habitation,
  LifeSupport,
  Power,
  Propulsion,
  Structural,
} from './spaceshipParts';
import {
  GameDifficultyRegistry,
  instance as gameDifficultyRegistryInstance,
} from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import {
  PlayerRegistry,
  instance as playerRegistryInstance,
} from '@civ-clone/core-player/PlayerRegistry';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  SpaceshipRegistry,
  instance as spaceshipRegistryInstance,
} from '@civ-clone/core-spaceship/SpaceshipRegistry';
import {
  WonderRegistry,
  instance as wonderRegistryInstance,
} from '@civ-clone/core-wonder/WonderRegistry';
import Advance from '@civ-clone/core-science/Advance';
import ApolloProgram from '@civ-clone/base-wonder-apolloprogram/ApolloProgram';
import Part from '@civ-clone/core-spaceship/Part';
import Player from '@civ-clone/core-player/Player';
import SpaceFlight from '@civ-clone/base-science-advance-spaceflight/SpaceFlight';
import Spaceship from '@civ-clone/core-spaceship/Spaceship';
import Wonder from '@civ-clone/core-wonder/Wonder';
import isHuman from '@civ-clone/civ2-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ2-difficulty/level';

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
export const partsOf = (ship: Spaceship | null): Part[] =>
  ship === null ? [] : [...ship.activeParts(), ...ship.inactiveParts()];

/** What a ship's parts cost, at their groups' costs: structurals 80, components 160, modules 320. */
export const partsCost = (ship: Spaceship | null): number =>
  partsOf(ship).reduce(
    (total: number, part: Part): number =>
      total +
      (part instanceof Structural
        ? 80
        : part instanceof Propulsion || part instanceof Fuel
        ? 160
        : part instanceof Habitation ||
          part instanceof LifeSupport ||
          part instanceof Power
        ? 320
        : 0),
    0
  );

/**
 * How the space race stands (`spaceship_race_active`, `ai_spaceship_race_behind`, `ai.cpp:6695`): a computer player is
 *  behind, above Chieftain and before its own launch, once a person's ship has launched or a person knowing Space Flight
 *  has put as much into parts as it has. The game's being won isn't asked: a won game is over.
 */
export const spaceRace = ({
  clientRegistry = clientRegistryInstance,
  gameDifficultyRegistry = gameDifficultyRegistryInstance,
  playerRegistry = playerRegistryInstance,
  playerResearchRegistry = playerResearchRegistryInstance,
  spaceshipRegistry = spaceshipRegistryInstance,
  wonderRegistry = wonderRegistryInstance,
}: SpaceRaceDependencies = {}): SpaceRace => {
  const people = (): Player[] =>
      playerRegistry
        .entries()
        .filter((player: Player): boolean => isHuman(player, clientRegistry)),
    knows = (player: Player, AdvanceType: typeof Advance): boolean => {
      try {
        return playerResearchRegistry
          .getByPlayer(player)
          .completed(AdvanceType);
      } catch (e) {
        return false;
      }
    },
    shipOf = (player: Player): Spaceship | null =>
      spaceshipRegistry.getActiveByPlayer(player),
    launched = (player: Player): boolean =>
      spaceshipRegistry
        .getBy('player', player)
        .some(
          (ship: Spaceship): boolean =>
            ship.launched() !== false && ship.successful() !== false
        ),
    active = (): boolean =>
      wonderRegistry
        .entries()
        .some((wonder: Wonder): boolean => wonder instanceof ApolloProgram) ||
      people().some((player: Player): boolean => knows(player, SpaceFlight));

  return {
    active,
    behind: (player: Player): boolean =>
      levelOf(gameDifficultyRegistry) !== 0 &&
      !isHuman(player, clientRegistry) &&
      active() &&
      !launched(player) &&
      (people().some(launched) ||
        people().some(
          (person: Player): boolean =>
            knows(person, SpaceFlight) &&
            partsCost(shipOf(player)) <= partsCost(shipOf(person))
        )),
    exists: (player: Player): boolean =>
      launched(player) || partsOf(shipOf(player)).length > 0,
    launched,
    people,
    shipOf,
  };
};

export default spaceRace;
