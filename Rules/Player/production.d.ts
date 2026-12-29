import { ChooseProductionDependencies } from '../../lib/chooseProductionState';
import { PlayerTreasuryRegistry } from '@civ-clone/core-treasury/PlayerTreasuryRegistry';
import ProductionFunding from '@civ-clone/base-strategy-ai/Rules/ProductionFunding';
import { Turn } from '@civ-clone/core-turn-based-game/Turn';
import Player from '@civ-clone/core-player/Player';
export type ComputerProductionDependencies = Required<
  Pick<
    ChooseProductionDependencies,
    | 'cityBuildRegistry'
    | 'cityGrowthRegistry'
    | 'cityRegistry'
    | 'clientRegistry'
    | 'gameDifficultyRegistry'
    | 'pendingEffectRegistry'
    | 'playerRegistry'
    | 'playerResearchRegistry'
    | 'spaceshipRegistry'
    | 'unitRegistry'
    | 'wonderRegistry'
  >
> & {
  /** The players the original has none of, who buy as the shared AI does and have no power rank. None by default. */
  isCityState?: (player: Player) => boolean;
  playerTreasuryRegistry?: PlayerTreasuryRegistry;
  turn?: Turn;
};
/** What Civilization II's computer players pay into their cities' builds (`lib/computerProduction`), for the shared AI. */
export declare const getRules: (
  dependencies: ComputerProductionDependencies
) => ProductionFunding[];
export default getRules;
