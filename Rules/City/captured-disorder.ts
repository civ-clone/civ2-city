import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import {
  GameDifficultyRegistry,
  instance as gameDifficultyRegistryInstance,
} from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import {
  PendingEffectRegistry,
  instance as pendingEffectRegistryInstance,
} from '@civ-clone/core-pending-effect';
import {
  PlayerGovernmentRegistry,
  instance as playerGovernmentRegistryInstance,
} from '@civ-clone/core-government/PlayerGovernmentRegistry';
import Captured from '@civ-clone/core-city/Rules/Captured';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { FUNDAMENTALISM } from '@civ-clone/civ2-rules/data/governments';
import Player from '@civ-clone/core-player/Player';
import governmentOf from '../../lib/government';
import isHuman from '@civ-clone/civ2-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ2-difficulty/level';
import { startInDisorder } from '../../lib/capturedDisorder';

export interface CapturedDisorderDependencies {
  clientRegistry?: ClientRegistry;
  gameDifficultyRegistry?: GameDifficultyRegistry;
  pendingEffectRegistry?: PendingEffectRegistry;
  playerGovernmentRegistry?: PlayerGovernmentRegistry;
}

/** The level a captured city never starts in disorder on (`DIFF_CHIEFTAIN`). */
export const CHIEFTAIN = 0;

// A city a person takes starts in civil disorder where either side is a Republic or a Democracy, above Chieftain
//  (OpenCiv2 `src/auto/city.cpp:5151` `city_capture_aftermath`, richardpenman/civ2@49f26ec). After civ2-city-happiness'
//  `High` rule, which forgets what disorder it was in for its last owner.
export const getRules = ({
  clientRegistry = clientRegistryInstance,
  gameDifficultyRegistry = gameDifficultyRegistryInstance,
  pendingEffectRegistry = pendingEffectRegistryInstance,
  playerGovernmentRegistry = playerGovernmentRegistryInstance,
}: CapturedDisorderDependencies = {}): Captured[] => [
  new Captured(
    'civ2-city:city/captured/start-in-disorder',
    new Criterion(
      (city: City, captor: Player): boolean =>
        isHuman(captor, clientRegistry) &&
        levelOf(gameDifficultyRegistry) !== CHIEFTAIN
    ),
    new Effect((city: City, captor: Player, loser: Player): void => {
      if (
        !city.destroyed() &&
        [captor, loser].some(
          (player: Player): boolean =>
            governmentOf(player, playerGovernmentRegistry) > FUNDAMENTALISM
        )
      ) {
        startInDisorder(city, pendingEffectRegistry);
      }
    })
  ),
];

export default getRules;
