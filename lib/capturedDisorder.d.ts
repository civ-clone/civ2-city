import { PendingEffectRegistry } from '@civ-clone/core-pending-effect';
import City from '@civ-clone/core-city/City';
/**
 * Puts `city` in civil disorder as its captor takes it (`CITYF_DISORDER`, set in `city_capture_aftermath`), whatever its
 *  citizens feel. It's the record civ2-city-happiness keeps of any city in disorder, so the city's next check there ends
 *  it, or counts it as a first turn of disorder.
 */
export declare const startInDisorder: (
  city: City,
  pendingEffects?: PendingEffectRegistry
) => void;
/**
 * Whether `city` makes nothing this turn because it was taken in disorder, once: asking uses it up, and what the city
 *  makes after that is up to its citizens as usual.
 */
export declare const takeCapturedDisorder: (
  city: City,
  pendingEffects?: PendingEffectRegistry
) => boolean;
