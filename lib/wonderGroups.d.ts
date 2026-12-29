import Wonder from '@civ-clone/core-wonder/Wonder';
export declare const WONDER_GROUPS = 4;
export declare const WONDERS_IN_GROUP = 7;
/** The group `WonderType` is in, 0 to 3, or `null` for a Wonder that isn't Civilization II's. */
export declare const wonderGroupOf: (
  WonderType: typeof Wonder
) => number | null;
export default wonderGroupOf;
