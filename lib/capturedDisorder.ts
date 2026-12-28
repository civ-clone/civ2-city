import {
  PendingEffectRegistry,
  instance as pendingEffectRegistryInstance,
} from '@civ-clone/core-pending-effect';
import { CIVIL_DISORDER } from './chooseProductionState';
import City from '@civ-clone/core-city/City';
import PendingEffect from '@civ-clone/core-pending-effect/PendingEffect';
import { cityStatus } from '@civ-clone/base-city-happiness-status/lib/cityStatus';

/** What the record of a captured city's disorder carries until the city's next production. */
const CAPTURED = { captured: 'true' };

/**
 * Puts `city` in civil disorder as its captor takes it (`CITYF_DISORDER`, set in `city_capture_aftermath`), whatever its
 *  citizens feel. It's the record civ2-city-happiness keeps of any city in disorder, so the city's next check there ends
 *  it, or counts it as a first turn of disorder.
 */
export const startInDisorder = (
  city: City,
  pendingEffects: PendingEffectRegistry = pendingEffectRegistryInstance
): void => {
  const recorded = cityStatus(CIVIL_DISORDER, city, pendingEffects);

  if (recorded !== null) {
    recorded.setData(CAPTURED);

    return;
  }

  pendingEffects.register(new PendingEffect(CIVIL_DISORDER, city, CAPTURED));
};

/**
 * Whether `city` makes nothing this turn because it was taken in disorder, once: asking uses it up, and what the city
 *  makes after that is up to its citizens as usual.
 */
export const takeCapturedDisorder = (
  city: City,
  pendingEffects: PendingEffectRegistry = pendingEffectRegistryInstance
): boolean => {
  const recorded = cityStatus(CIVIL_DISORDER, city, pendingEffects);

  if (recorded?.data().captured === undefined) {
    return false;
  }

  recorded.setData({});

  return true;
};
