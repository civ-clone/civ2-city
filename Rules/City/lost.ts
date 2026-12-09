import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Lost from '@civ-clone/core-city/Rules/Lost';
import Player from '@civ-clone/core-player/Player';

// A player lost a city, taken or destroyed, told once as theirs (civ-clone/web-renderer#627): `city:lost` with the
//  city, whose loss it is, who took or destroyed it (or `null`), and whether the city is gone.
export const getRules = (engine: Engine = engineInstance): Lost[] => [
  new Lost(
    'civ2-city:city/lost/emit',
    new Effect(
      (
        city: City,
        player: Player,
        by: Player | null,
        cause: unknown,
        destroyed: boolean
      ): void => {
        engine.emit('city:lost', city, player, by, destroyed);
      }
    )
  ),
];

export default getRules;
