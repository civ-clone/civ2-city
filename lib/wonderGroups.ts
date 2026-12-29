// Civilization II's Wonders in groups of seven, by age, in RULES.TXT's order (`(improvement - IMP_FIRST_WONDER) / 7`):
//  the Wonders' own package depends on this one, so the list is kept here too.
import { AdamSmithsTradingCompany } from '@civ-clone/base-wonder-adamsmithstradingcompany/AdamSmithsTradingCompany';
import { ApolloProgram } from '@civ-clone/base-wonder-apolloprogram/ApolloProgram';
import { Colossus } from '@civ-clone/base-wonder-colossus/Colossus';
import { CopernicusObservatory } from '@civ-clone/base-wonder-copernicus-observatory/CopernicusObservatory';
import { CureForCancer } from '@civ-clone/base-wonder-cureforcancer/CureForCancer';
import { DarwinsVoyage } from '@civ-clone/base-wonder-darwinsvoyage/DarwinsVoyage';
import { EiffelTower } from '@civ-clone/base-wonder-eiffeltower/EiffelTower';
import { GreatLibrary } from '@civ-clone/base-wonder-great-library/GreatLibrary';
import { GreatWall } from '@civ-clone/base-wonder-great-wall/GreatWall';
import { HangingGardens } from '@civ-clone/base-wonder-hanging-gardens/HangingGardens';
import { HooverDam } from '@civ-clone/base-wonder-hooverdam/HooverDam';
import { IsaacNewtonsCollege } from '@civ-clone/base-wonder-isaacnewtonscollege/IsaacNewtonsCollege';
import { JsBachsCathedral } from '@civ-clone/base-wonder-jsbachscathedral/JsBachsCathedral';
import { KingRichardsCrusade } from '@civ-clone/base-wonder-kingrichardscrusade/KingRichardsCrusade';
import { LeonardosWorkshop } from '@civ-clone/base-wonder-leonardosworkshop/LeonardosWorkshop';
import { Lighthouse } from '@civ-clone/base-wonder-lighthouse/Lighthouse';
import { MagellansExpedition } from '@civ-clone/base-wonder-magellans-expedition/MagellansExpedition';
import { ManhattanProject } from '@civ-clone/base-wonder-manhattanproject/ManhattanProject';
import { MarcoPolosEmbassy } from '@civ-clone/base-wonder-marcopolosembassy/MarcoPolosEmbassy';
import { MichelangelosChapel } from '@civ-clone/base-wonder-michelangeloschapel/MichelangelosChapel';
import { Oracle } from '@civ-clone/base-wonder-oracle/Oracle';
import { Pyramids } from '@civ-clone/base-wonder-pyramids/Pyramids';
import { SetiProgram } from '@civ-clone/base-wonder-setiprogram/SetiProgram';
import { ShakespearesTheatre } from '@civ-clone/base-wonder-shakespearestheatre/ShakespearesTheatre';
import { StatueOfLiberty } from '@civ-clone/base-wonder-statueofliberty/StatueOfLiberty';
import { SunTzusWarAcademy } from '@civ-clone/base-wonder-suntzuswaracademy/SunTzusWarAcademy';
import { UnitedNations } from '@civ-clone/base-wonder-unitednations/UnitedNations';
import { WomensSuffrage } from '@civ-clone/base-wonder-womenssuffrage/WomensSuffrage';
import Wonder from '@civ-clone/core-wonder/Wonder';

const wonders = [
  Pyramids,
  HangingGardens,
  Colossus,
  Lighthouse,
  GreatLibrary,
  Oracle,
  GreatWall,
  SunTzusWarAcademy,
  KingRichardsCrusade,
  MarcoPolosEmbassy,
  MichelangelosChapel,
  CopernicusObservatory,
  MagellansExpedition,
  ShakespearesTheatre,
  LeonardosWorkshop,
  JsBachsCathedral,
  IsaacNewtonsCollege,
  AdamSmithsTradingCompany,
  DarwinsVoyage,
  StatueOfLiberty,
  EiffelTower,
  WomensSuffrage,
  HooverDam,
  ManhattanProject,
  UnitedNations,
  ApolloProgram,
  SetiProgram,
  CureForCancer,
] as unknown as (typeof Wonder)[];

export const WONDER_GROUPS = 4;
export const WONDERS_IN_GROUP = 7;

/** The group `WonderType` is in, 0 to 3, or `null` for a Wonder that isn't Civilization II's. */
export const wonderGroupOf = (WonderType: typeof Wonder): number | null => {
  const index = wonders.findIndex(
    (Type: typeof Wonder): boolean =>
      Type === WonderType ||
      Object.prototype.isPrototypeOf.call(Type, WonderType)
  );

  return index === -1 ? null : Math.floor(index / WONDERS_IN_GROUP);
};

export default wonderGroupOf;
