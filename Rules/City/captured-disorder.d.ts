import { ClientRegistry } from '@civ-clone/core-client/ClientRegistry';
import { GameDifficultyRegistry } from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import { PendingEffectRegistry } from '@civ-clone/core-pending-effect';
import { PlayerGovernmentRegistry } from '@civ-clone/core-government/PlayerGovernmentRegistry';
import Captured from '@civ-clone/core-city/Rules/Captured';
export interface CapturedDisorderDependencies {
  clientRegistry?: ClientRegistry;
  gameDifficultyRegistry?: GameDifficultyRegistry;
  pendingEffectRegistry?: PendingEffectRegistry;
  playerGovernmentRegistry?: PlayerGovernmentRegistry;
}
/** The level a captured city never starts in disorder on (`DIFF_CHIEFTAIN`). */
export declare const CHIEFTAIN = 0;
export declare const getRules: ({
  clientRegistry,
  gameDifficultyRegistry,
  pendingEffectRegistry,
  playerGovernmentRegistry,
}?: CapturedDisorderDependencies) => Captured[];
export default getRules;
