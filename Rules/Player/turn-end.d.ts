import { CityBuildRegistry } from '@civ-clone/core-city-build/CityBuildRegistry';
import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import { ClientRegistry } from '@civ-clone/core-client/ClientRegistry';
import { Engine } from '@civ-clone/core-engine/Engine';
import { WonderRegistry } from '@civ-clone/core-wonder/WonderRegistry';
import City from '@civ-clone/core-city/City';
import TurnEnd from '@civ-clone/core-player/Rules/TurnEnd';
import Wonder from '@civ-clone/core-wonder/Wonder';
export interface AlmostBuiltDependencies {
  cityBuildRegistry?: CityBuildRegistry;
  cityRegistry?: CityRegistry;
  clientRegistry?: ClientRegistry;
  engine?: Engine;
  wonderRegistry?: WonderRegistry;
}
/** The Wonder `city` is building, unless one of it stands somewhere. */
export declare const wonderBeingBuilt: (
  city: City,
  cityBuildRegistry: CityBuildRegistry,
  wonderRegistry: WonderRegistry
) => typeof Wonder | null;
/**
 * A computer player's city one more turn's shields from finishing a Wonder nobody has is told of
 *  (`wonder:almost-built`, with the Wonder's class and the city), each turn it stays so
 *  (`city_process_production_almost_wonder`, `src/auto/city_production.cpp:2852`, richardpenman/civ2@49f26ec). Asked at
 *  the end of its player's turn, since the original's computer players buy before it asks and ours during their turn.
 *  Civil disorder isn't counted, as the original doesn't.
 */
export declare const getRules: ({
  cityBuildRegistry,
  cityRegistry,
  clientRegistry,
  engine,
  wonderRegistry,
}?: AlmostBuiltDependencies) => TurnEnd[];
export default getRules;
