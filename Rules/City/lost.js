"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Engine_1 = require("@civ-clone/core-engine/Engine");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Lost_1 = require("@civ-clone/core-city/Rules/Lost");
// A player lost a city, taken or destroyed, told once as theirs (civ-clone/web-renderer#627): `city:lost` with the
//  city, whose loss it is, who took or destroyed it (or `null`), and whether the city is gone.
const getRules = (engine = Engine_1.instance) => [
    new Lost_1.default('civ2-city:city/lost/emit', new Effect_1.default((city, player, by, cause, destroyed) => {
        engine.emit('city:lost', city, player, by, destroyed);
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=lost.js.map