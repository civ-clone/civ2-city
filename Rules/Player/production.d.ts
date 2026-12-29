import { ChooseProductionDependencies } from '../../lib/chooseProductionState';
import { PlayerTreasuryRegistry } from '@civ-clone/core-treasury/PlayerTreasuryRegistry';
import ProductionFunding from '@civ-clone/base-strategy-ai/Rules/ProductionFunding';
import { Turn } from '@civ-clone/core-turn-based-game/Turn';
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
  playerTreasuryRegistry?: PlayerTreasuryRegistry;
  turn?: Turn;
};
/** What Civilization II's computer players pay into their cities' builds (`lib/computerProduction`), for the shared AI. */
export declare const getRules: (
  dependencies: ComputerProductionDependencies
) => ProductionFunding[];
export default getRules;
