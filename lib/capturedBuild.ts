import {
  clearCapturedBuild,
  keepCapturedBuild,
} from '@civ-clone/base-city-lifecycle/lib/captured';
import BuildItem from '@civ-clone/core-city-build/BuildItem';
import { IBuildable as Buildable } from '@civ-clone/core-city-build/Buildable';
import { CaptureDependencies } from './captureAftermath';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import { DefendRole } from '@civ-clone/base-unit-role/Roles';
import Unit from '@civ-clone/core-unit/Unit';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';
import { hasRole } from '@civ-clone/base-unit-role/roleOf';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import isHuman from '@civ-clone/civ2-difficulty/isHuman';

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
export const settleCapturedBuild = (
  city: City,
  cityBuild: CityBuild,
  unitRegistry: UnitRegistry,
  {
    clientRegistry,
    ruleRegistry,
  }: Pick<Required<CaptureDependencies>, 'clientRegistry' | 'ruleRegistry'>,
  pending: Promise<unknown> | null = null
): void => {
  if (city.destroyed()) {
    return;
  }

  const captor = city.player();

  if (isBarbarian(captor)) {
    const [unit] = unitRegistry.getByTile(city.tile());

    clearCapturedBuild(cityBuild);
    cityBuild.setCleared(
      'captured',
      (unit?.constructor as unknown as Buildable) ?? null
    );

    return;
  }

  if (!isHuman(captor, clientRegistry)) {
    clearCapturedBuild(cityBuild);

    return;
  }

  const item = cityBuild.building()?.item() ?? null;

  if (item !== null && pending !== null) {
    const settle = (): void => {
      if (city.player() === captor && cityBuild.building()?.item() === item) {
        settleCapturedBuild(city, cityBuild, unitRegistry, {
          clientRegistry,
          ruleRegistry,
        });
      }
    };

    // The price is theirs from now on.
    keepCapturedBuild(cityBuild);
    pending.then(settle, settle);

    return;
  }

  if (item === null || cityBuild.getAvailable(item)) {
    keepCapturedBuild(cityBuild);

    return;
  }

  const defenders = cityBuild
    .available()
    .map((available: BuildItem): Buildable => available.item())
    .filter(
      (Item: Buildable): boolean =>
        Object.prototype.isPrototypeOf.call(Unit, Item) &&
        hasRole(Item as unknown as typeof Unit, DefendRole, ruleRegistry)
    );

  clearCapturedBuild(cityBuild);

  if (defenders.length > 0) {
    cityBuild.build(defenders[defenders.length - 1]);
  }
};

export default settleCapturedBuild;
