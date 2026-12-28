import {
  CityBuildRegistry,
  instance as cityBuildRegistryInstance,
} from '@civ-clone/core-city-build/CityBuildRegistry';
import {
  CityRegistry,
  instance as cityRegistryInstance,
} from '@civ-clone/core-city/CityRegistry';
import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  WonderRegistry,
  instance as wonderRegistryInstance,
} from '@civ-clone/core-wonder/WonderRegistry';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Player from '@civ-clone/core-player/Player';
import { Production } from '../../Yields';
import TurnEnd from '@civ-clone/core-player/Rules/TurnEnd';
import Wonder from '@civ-clone/core-wonder/Wonder';
import Yield from '@civ-clone/core-yield/Yield';
import isHuman from '@civ-clone/civ2-difficulty/isHuman';

export interface AlmostBuiltDependencies {
  cityBuildRegistry?: CityBuildRegistry;
  cityRegistry?: CityRegistry;
  clientRegistry?: ClientRegistry;
  engine?: Engine;
  wonderRegistry?: WonderRegistry;
}

/** The Wonder `city` is building, unless one of it stands somewhere. */
export const wonderBeingBuilt = (
  city: City,
  cityBuildRegistry: CityBuildRegistry,
  wonderRegistry: WonderRegistry
): typeof Wonder | null => {
  const Item = cityBuildRegistry.getByCity(city).building()?.item() as
    | typeof Wonder
    | undefined;

  return Item !== undefined &&
    Item.prototype instanceof Wonder &&
    !wonderRegistry
      .entries()
      .some((wonder: Wonder): boolean => wonder instanceof Item)
    ? Item
    : null;
};

/**
 * A computer player's city one more turn's shields from finishing a Wonder nobody has is told of
 *  (`wonder:almost-built`, with the Wonder's class and the city), each turn it stays so
 *  (`city_process_production_almost_wonder`, `src/auto/city_production.cpp:2852`, richardpenman/civ2@49f26ec). Asked at
 *  the end of its player's turn, since the original's computer players buy before it asks and ours during their turn.
 *  Civil disorder isn't counted, as the original doesn't.
 */
export const getRules = ({
  cityBuildRegistry = cityBuildRegistryInstance,
  cityRegistry = cityRegistryInstance,
  clientRegistry = clientRegistryInstance,
  engine = engineInstance,
  wonderRegistry = wonderRegistryInstance,
}: AlmostBuiltDependencies = {}): TurnEnd[] => [
  new TurnEnd(
    'civ2-city:player/turn-end/wonder-almost-built',
    new Criterion(
      (player: Player): boolean => !isHuman(player, clientRegistry)
    ),
    new Effect((player: Player): void =>
      cityRegistry.getByPlayer(player).forEach((city: City): void => {
        const Item = wonderBeingBuilt(city, cityBuildRegistry, wonderRegistry);

        if (Item === null) {
          return;
        }

        const shields = city
          .yields()
          .filter((cityYield: Yield) => cityYield instanceof Production)
          .reduce(
            (total: number, cityYield: Yield): number =>
              total + cityYield.value(),
            0
          );

        if (cityBuildRegistry.getByCity(city).remaining() <= shields) {
          engine.emit('wonder:almost-built', Item, city);
        }
      })
    )
  ),
];

export default getRules;
