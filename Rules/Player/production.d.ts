import { ChooseProductionDependencies } from '../../lib/chooseProductionState';
import { PlayerTreasuryRegistry } from '@civ-clone/core-treasury/PlayerTreasuryRegistry';
import ProductionFunding from '@civ-clone/base-strategy-ai/Rules/ProductionFunding';
import { Turn } from '@civ-clone/core-turn-based-game/Turn';
import BuildsSpaceshipParts from '@civ-clone/base-strategy-ai/Rules/BuildsSpaceshipParts';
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
> &
  ChooseProductionDependencies & {
    playerTreasuryRegistry?: PlayerTreasuryRegistry;
    turn?: Turn;
  };
/**
 * How Civilization II's computer players get their builds done (`lib/computerProduction`), for the shared AI to ask: what
 *  they pay into each city's build every turn, and which cities build their ships' parts.
 */
export declare const getRules: (
  dependencies: ComputerProductionDependencies
) => (BuildsSpaceshipParts | ProductionFunding)[];
export default getRules;
