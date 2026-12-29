import {
  CITY_SITE_RULE,
  SCIENCE_RATE_RULE,
  SETTLERS_FIRST_RULE,
  TERRAIN_WORKERS_RULE,
} from '../../RuleIds';
import CitySite, {
  CitySiteWorth,
} from '@civ-clone/base-strategy-ai/Rules/CitySite';
import ScienceRateWanted, {
  ScienceRateState,
} from '@civ-clone/base-strategy-ai/Rules/ScienceRateWanted';
import Settling, { SettlingDependencies } from '../../lib/settling';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Player from '@civ-clone/core-player/Player';
import SettlersFirst from '@civ-clone/base-strategy-ai/Rules/SettlersFirst';
import TerrainChanged from '@civ-clone/core-world/Rules/TerrainChanged';
import TerrainWorkersWanted from '@civ-clone/base-strategy-ai/Rules/TerrainWorkersWanted';
import Tile from '@civ-clone/core-world/Tile';
import scienceRate from '../../lib/scienceRate';

const NO_SITE: CitySiteWorth = { worth: 0, crowded: false };

/**
 * How Civilization II's computer players settle (`lib/settling`), for the shared AI to ask: which tiles are sites for
 *  their cities, how many of their Settlers work the land, when a city builds Settlers first,
 *  and what they put into science.
 */
export const getRules = (
  dependencies: SettlingDependencies = {},
  settling: Settling = new Settling(dependencies),
  { setsScience = (): boolean => true }: SettlingDependencies = dependencies
): (
  | CitySite
  | ScienceRateWanted
  | SettlersFirst
  | TerrainChanged
  | TerrainWorkersWanted
)[] => [
  new CitySite(
    CITY_SITE_RULE,
    new Effect(
      (player: Player, tile: Tile): CitySiteWorth =>
        settling.site(player, tile) ?? NO_SITE
    )
  ),
  new TerrainWorkersWanted(
    TERRAIN_WORKERS_RULE,
    new Effect((player: Player): number => settling.workersWanted(player))
  ),
  new SettlersFirst(
    SETTLERS_FIRST_RULE,
    new Criterion((city: City): boolean => settling.settlersFirst(city)),
    new Effect((): boolean => true)
  ),
  new ScienceRateWanted(
    SCIENCE_RATE_RULE,
    new Criterion((player: Player): boolean => setsScience(player)),
    new Effect((player: Player, state: ScienceRateState): number =>
      settling.hasLearntForShip(player)
        ? 0
        : scienceRate(state, settling.needsExpansion(player))
    )
  ),
  new TerrainChanged(
    'civ2-city:player/settling/terrain-changed',
    new Effect((): void => settling.invalidate())
  ),
];

export default getRules;
