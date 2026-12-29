"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.wonderGroupOf = exports.WONDERS_IN_GROUP = exports.WONDER_GROUPS = void 0;
// Civilization II's Wonders in groups of seven, by age, in RULES.TXT's order (`(improvement - IMP_FIRST_WONDER) / 7`):
//  the Wonders' own package depends on this one, so the list is kept here too.
const AdamSmithsTradingCompany_1 = require("@civ-clone/base-wonder-adamsmithstradingcompany/AdamSmithsTradingCompany");
const ApolloProgram_1 = require("@civ-clone/base-wonder-apolloprogram/ApolloProgram");
const Colossus_1 = require("@civ-clone/base-wonder-colossus/Colossus");
const CopernicusObservatory_1 = require("@civ-clone/base-wonder-copernicus-observatory/CopernicusObservatory");
const CureForCancer_1 = require("@civ-clone/base-wonder-cureforcancer/CureForCancer");
const DarwinsVoyage_1 = require("@civ-clone/base-wonder-darwinsvoyage/DarwinsVoyage");
const EiffelTower_1 = require("@civ-clone/base-wonder-eiffeltower/EiffelTower");
const GreatLibrary_1 = require("@civ-clone/base-wonder-great-library/GreatLibrary");
const GreatWall_1 = require("@civ-clone/base-wonder-great-wall/GreatWall");
const HangingGardens_1 = require("@civ-clone/base-wonder-hanging-gardens/HangingGardens");
const HooverDam_1 = require("@civ-clone/base-wonder-hooverdam/HooverDam");
const IsaacNewtonsCollege_1 = require("@civ-clone/base-wonder-isaacnewtonscollege/IsaacNewtonsCollege");
const JsBachsCathedral_1 = require("@civ-clone/base-wonder-jsbachscathedral/JsBachsCathedral");
const KingRichardsCrusade_1 = require("@civ-clone/base-wonder-kingrichardscrusade/KingRichardsCrusade");
const LeonardosWorkshop_1 = require("@civ-clone/base-wonder-leonardosworkshop/LeonardosWorkshop");
const Lighthouse_1 = require("@civ-clone/base-wonder-lighthouse/Lighthouse");
const MagellansExpedition_1 = require("@civ-clone/base-wonder-magellans-expedition/MagellansExpedition");
const ManhattanProject_1 = require("@civ-clone/base-wonder-manhattanproject/ManhattanProject");
const MarcoPolosEmbassy_1 = require("@civ-clone/base-wonder-marcopolosembassy/MarcoPolosEmbassy");
const MichelangelosChapel_1 = require("@civ-clone/base-wonder-michelangeloschapel/MichelangelosChapel");
const Oracle_1 = require("@civ-clone/base-wonder-oracle/Oracle");
const Pyramids_1 = require("@civ-clone/base-wonder-pyramids/Pyramids");
const SetiProgram_1 = require("@civ-clone/base-wonder-setiprogram/SetiProgram");
const ShakespearesTheatre_1 = require("@civ-clone/base-wonder-shakespearestheatre/ShakespearesTheatre");
const StatueOfLiberty_1 = require("@civ-clone/base-wonder-statueofliberty/StatueOfLiberty");
const SunTzusWarAcademy_1 = require("@civ-clone/base-wonder-suntzuswaracademy/SunTzusWarAcademy");
const UnitedNations_1 = require("@civ-clone/base-wonder-unitednations/UnitedNations");
const WomensSuffrage_1 = require("@civ-clone/base-wonder-womenssuffrage/WomensSuffrage");
const wonders = [
    Pyramids_1.Pyramids,
    HangingGardens_1.HangingGardens,
    Colossus_1.Colossus,
    Lighthouse_1.Lighthouse,
    GreatLibrary_1.GreatLibrary,
    Oracle_1.Oracle,
    GreatWall_1.GreatWall,
    SunTzusWarAcademy_1.SunTzusWarAcademy,
    KingRichardsCrusade_1.KingRichardsCrusade,
    MarcoPolosEmbassy_1.MarcoPolosEmbassy,
    MichelangelosChapel_1.MichelangelosChapel,
    CopernicusObservatory_1.CopernicusObservatory,
    MagellansExpedition_1.MagellansExpedition,
    ShakespearesTheatre_1.ShakespearesTheatre,
    LeonardosWorkshop_1.LeonardosWorkshop,
    JsBachsCathedral_1.JsBachsCathedral,
    IsaacNewtonsCollege_1.IsaacNewtonsCollege,
    AdamSmithsTradingCompany_1.AdamSmithsTradingCompany,
    DarwinsVoyage_1.DarwinsVoyage,
    StatueOfLiberty_1.StatueOfLiberty,
    EiffelTower_1.EiffelTower,
    WomensSuffrage_1.WomensSuffrage,
    HooverDam_1.HooverDam,
    ManhattanProject_1.ManhattanProject,
    UnitedNations_1.UnitedNations,
    ApolloProgram_1.ApolloProgram,
    SetiProgram_1.SetiProgram,
    CureForCancer_1.CureForCancer,
];
exports.WONDER_GROUPS = 4;
exports.WONDERS_IN_GROUP = 7;
/** The group `WonderType` is in, 0 to 3, or `null` for a Wonder that isn't Civilization II's. */
const wonderGroupOf = (WonderType) => {
    const index = wonders.findIndex((Type) => Type === WonderType ||
        Object.prototype.isPrototypeOf.call(Type, WonderType));
    return index === -1 ? null : Math.floor(index / exports.WONDERS_IN_GROUP);
};
exports.wonderGroupOf = wonderGroupOf;
exports.default = exports.wonderGroupOf;
//# sourceMappingURL=wonderGroups.js.map