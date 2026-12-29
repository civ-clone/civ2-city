import { CaptureDependencies } from './captureAftermath';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';
/**
 * What a captured city builds (OpenCiv2 `src/auto/city.cpp` `city_capture_aftermath_rehome_units`,
 *  richardpenman/civ2@49f26ec):
 *
 * - a computer player's is cleared, so it chooses for itself;
 * - the barbarians' too, as if the city had been building the unit that took it, which is where their choice starts
 *   (civ2-barbarians' `lastBuilt`);
 * - a person's keeps the item, at their price, if they can build it. Otherwise it goes on to a defensive unit, the last
 *   they can build in the order units are listed (the original looks from the last `@UNITS` row down, and stops at the
 *   first), and to nothing when there is none, for them to choose (the original's Settlers, which it can't come to: one
 *   defensive unit's replacement comes with the advance that ends it).
 *
 * The previous owner's queue goes in every case.
 *
 * A person is asked which advance to take for the city (`pending`, civ2-science's `takingAdvance`), which the original
 *  waits for, as it can decide what they can build: so theirs is settled once they've answered, unless by then they've
 *  chosen another item or lost the city.
 */
export declare const settleCapturedBuild: (
  city: City,
  cityBuild: CityBuild,
  unitRegistry: UnitRegistry,
  {
    clientRegistry,
    ruleRegistry,
  }: Pick<Required<CaptureDependencies>, 'clientRegistry' | 'ruleRegistry'>,
  pending?: Promise<unknown> | null
) => void;
export default settleCapturedBuild;
