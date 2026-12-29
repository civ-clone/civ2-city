import CitySite from '@civ-clone/base-strategy-ai/Rules/CitySite';
import ScienceRateWanted from '@civ-clone/base-strategy-ai/Rules/ScienceRateWanted';
import Settling, { SettlingDependencies } from '../../lib/settling';
import SettlersFirst from '@civ-clone/base-strategy-ai/Rules/SettlersFirst';
import TerrainChanged from '@civ-clone/core-world/Rules/TerrainChanged';
import TerrainWorkersWanted from '@civ-clone/base-strategy-ai/Rules/TerrainWorkersWanted';
/**
 * How Civilization II's computer players settle (`lib/settling`), for the shared AI to ask: which tiles are sites for
 *  their cities, how many of their Settlers work the land, when a city builds Settlers first,
 *  and what they put into science.
 */
export declare const getRules: (
  dependencies?: SettlingDependencies,
  settling?: Settling,
  { setsScience }?: SettlingDependencies
) => (
  | CitySite
  | ScienceRateWanted
  | SettlersFirst
  | TerrainChanged
  | TerrainWorkersWanted
)[];
export default getRules;
