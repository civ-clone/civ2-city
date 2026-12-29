"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TradeGoods = exports.goodsPosition = exports.goodsPeriod = exports.CITY_GOODS = exports.FOOD = void 0;
const tradeGoods_1 = require("./tradeGoods");
const CityGrowthRegistry_1 = require("@civ-clone/core-city-growth/CityGrowthRegistry");
const CityImprovementRegistry_1 = require("@civ-clone/core-city-improvement/CityImprovementRegistry");
const CityRegistry_1 = require("@civ-clone/core-city/CityRegistry");
const LandMassRegistry_1 = require("@civ-clone/core-world/LandMassRegistry");
const core_pending_effect_1 = require("@civ-clone/core-pending-effect");
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const TileImprovements_1 = require("@civ-clone/civ2-world/TileImprovements");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const TerrainFeatureRegistry_1 = require("@civ-clone/core-terrain-feature/TerrainFeatureRegistry");
const TileImprovementRegistry_1 = require("@civ-clone/core-tile-improvement/TileImprovementRegistry");
const TradeRouteRegistry_1 = require("@civ-clone/core-city/TradeRouteRegistry");
const Turn_1 = require("@civ-clone/core-turn-based-game/Turn");
const UnitRegistry_1 = require("@civ-clone/core-unit/UnitRegistry");
const WonderRegistry_1 = require("@civ-clone/core-wonder/WonderRegistry");
const terrainTable_1 = require("@civ-clone/civ2-world/lib/terrainTable");
const Aqueduct_1 = require("@civ-clone/base-city-improvement-aqueduct/Aqueduct");
const Automobile_1 = require("@civ-clone/base-science-advance-automobile/Automobile");
const Aztec_1 = require("@civ-clone/base-civilization-aztec/Aztec");
const Bank_1 = require("@civ-clone/base-city-improvement-bank/Bank");
const Cathedral_1 = require("@civ-clone/base-city-improvement-cathedral/Cathedral");
const Chemistry_1 = require("@civ-clone/base-science-advance-chemistry/Chemistry");
const Chinese_1 = require("@civ-clone/base-civilization-chinese/Chinese");
const Combustion_1 = require("@civ-clone/base-science-advance-combustion/Combustion");
const Computers_1 = require("@civ-clone/base-science-advance-computers/Computers");
const Economics_1 = require("@civ-clone/base-science-advance-economics/Economics");
const Electricity_1 = require("@civ-clone/base-science-advance-electricity/Electricity");
const Factory_1 = require("@civ-clone/base-city-improvement-factory/Factory");
const French_1 = require("@civ-clone/base-civilization-french/French");
const HydroPlant_1 = require("@civ-clone/base-city-improvement-hydroplant/HydroPlant");
const Industrialization_1 = require("@civ-clone/base-science-advance-industrialization/Industrialization");
const IronWorking_1 = require("@civ-clone/base-science-advance-ironworking/IronWorking");
const Marketplace_1 = require("@civ-clone/base-city-improvement-marketplace/Marketplace");
const MassProduction_1 = require("@civ-clone/base-science-advance-massproduction/MassProduction");
const MassTransit_1 = require("@civ-clone/base-city-improvement-masstransit/MassTransit");
const MichelangelosChapel_1 = require("@civ-clone/base-wonder-michelangeloschapel/MichelangelosChapel");
const NuclearFission_1 = require("@civ-clone/base-science-advance-nuclearfission/NuclearFission");
const NuclearPlant_1 = require("@civ-clone/base-city-improvement-nuclearplant/NuclearPlant");
const Pottery_1 = require("@civ-clone/base-science-advance-pottery/Pottery");
const PowerPlant_1 = require("@civ-clone/base-city-improvement-powerplant/PowerPlant");
const RecyclingCenter_1 = require("@civ-clone/base-city-improvement-recyclingcenter/RecyclingCenter");
const Refrigeration_1 = require("@civ-clone/base-science-advance-refrigeration/Refrigeration");
const SdiDefence_1 = require("@civ-clone/base-city-improvement-sdidefence/SdiDefence");
const SolarPlant_1 = require("@civ-clone/base-city-improvement-solarplant/SolarPlant");
const Spanish_1 = require("@civ-clone/base-civilization-spanish/Spanish");
const Superhighways_1 = require("@civ-clone/base-city-improvement-superhighways/Superhighways");
const Roles_1 = require("@civ-clone/base-unit-role/Roles");
const tradeRoutes_1 = require("./tradeRoutes");
const goods_1 = require("@civ-clone/base-city-trade-route/lib/goods");
const river_1 = require("@civ-clone/civ2-world/lib/river");
const roleOf_1 = require("@civ-clone/base-unit-role/roleOf");
const unitGoods_1 = require("@civ-clone/base-city-trade-route/lib/unitGoods");
/**
 * What a unit or a route carries when it carries food (a commodity below 0 in the original), beside the names in
 *  `lib/tradeRoutes`'s `goods`.
 */
exports.FOOD = 'Food';
/** The pending effect a city's goods are kept as. Written in saves, so never renamed. */
exports.CITY_GOODS = 'civ2-city:trade-goods';
/** The original works a city's goods out again every 16 turns (`turn + city & 0xf`, `city.cpp:854`). */
exports.goodsPeriod = 16;
/** The original has 63 numbers for land masses; every one after them is in the last (`map_assign_landmass_ids`). */
const lastLandMass = 63;
const advanceTypes = {
    automobile: Automobile_1.default,
    chemistry: Chemistry_1.default,
    computers: Computers_1.default,
    economics: Economics_1.default,
    electricity: Electricity_1.default,
    industrialization: Industrialization_1.default,
    ironWorking: IronWorking_1.default,
    massProduction: MassProduction_1.default,
    nuclearFission: NuclearFission_1.default,
    pottery: Pottery_1.default,
    refrigeration: Refrigeration_1.default,
}, improvementTypes = {
    aqueduct: Aqueduct_1.default,
    bank: Bank_1.default,
    cathedral: Cathedral_1.default,
    factory: Factory_1.default,
    hydroPlant: HydroPlant_1.default,
    marketplace: Marketplace_1.default,
    massTransit: MassTransit_1.default,
    nuclearPlant: NuclearPlant_1.default,
    powerPlant: PowerPlant_1.default,
    recyclingCenter: RecyclingCenter_1.default,
    sdiDefence: SdiDefence_1.default,
    solarPlant: SolarPlant_1.default,
    superhighways: Superhighways_1.default,
}, nations = [
    ['aztec', Aztec_1.default],
    ['chinese', Chinese_1.default],
    ['french', French_1.default],
    ['spanish', Spanish_1.default],
];
const answers = (types, ask) => Object.fromEntries(Object.entries(types).map(([key, type]) => [
    key,
    ask(type),
]));
/**
 * Where `tile` is, and how big its map is, as the original counts them: rows as they are, and across two to a tile,
 *  odd on odd rows (civ2-earth-generator's `toDoubled`). The staggered isometric grid is the original's own, and a
 *  hexagonal one has its rows half a tile over in the same way; a square grid has neither, so its columns count one.
 */
const goodsPosition = (tile) => {
    const world = tile.map(), x = tile.x(), y = tile.y(), height = world.height();
    return world.topologyId() === 'square'
        ? { x, y, width: world.width(), height }
        : { x: x * 2 + (y & 1), y, width: world.width() * 2, height };
};
exports.goodsPosition = goodsPosition;
/**
 * What each city supplies and demands (`cities[].supplies` and `.demands`, `city_calc_commodity_demand`,
 *  `city.cpp:189-910`, richardpenman/civ2@49f26ec): three of each, scored by `lib/tradeGoods`.
 *
 * Kept as a pending effect on the city, so they're saved: they're worked out again only every 16 turns, or once the
 *  city's routes change, and what a person chose for a Caravan stays taken until then. Only `refresh`, `take` and
 *  `giveBack` write it: asking what a city supplies never does, so nothing a client looks at, and no reload, changes
 *  it. A city with none kept, from a save made before there were any, has its goods worked out as they're asked for.
 */
class TradeGoods {
    constructor({ cityGrowthRegistry = CityGrowthRegistry_1.instance, cityImprovementRegistry = CityImprovementRegistry_1.instance, cityRegistry = CityRegistry_1.instance, landMassRegistry = LandMassRegistry_1.instance, pendingEffectRegistry = core_pending_effect_1.instance, playerResearchRegistry = PlayerResearchRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, terrainFeatureRegistry = TerrainFeatureRegistry_1.instance, tileImprovementRegistry = TileImprovementRegistry_1.instance, tradeRouteRegistry = TradeRouteRegistry_1.instance, turn = Turn_1.instance, unitRegistry = UnitRegistry_1.instance, wonderRegistry = WonderRegistry_1.instance, } = {}) {
        this._cityGrowthRegistry = cityGrowthRegistry;
        this._cityImprovementRegistry = cityImprovementRegistry;
        this._cityRegistry = cityRegistry;
        this._landMassRegistry = landMassRegistry;
        this._pendingEffectRegistry = pendingEffectRegistry;
        this._playerResearchRegistry = playerResearchRegistry;
        this._ruleRegistry = ruleRegistry;
        this._terrainFeatureRegistry = terrainFeatureRegistry;
        this._tileImprovementRegistry = tileImprovementRegistry;
        this._tradeRouteRegistry = tradeRouteRegistry;
        this._turn = turn;
        this._unitRegistry = unitRegistry;
        this._wonderRegistry = wonderRegistry;
    }
    /** What `game`'s cities supply and demand. */
    static of(game) {
        return new TradeGoods({
            cityGrowthRegistry: game.cityGrowth,
            cityImprovementRegistry: game.cityImprovements,
            cityRegistry: game.cities,
            landMassRegistry: game.landMasses,
            pendingEffectRegistry: game.pendingEffects,
            playerResearchRegistry: game.playerResearch,
            ruleRegistry: game.rules,
            terrainFeatureRegistry: game.terrainFeatures,
            tileImprovementRegistry: game.tileImprovements,
            tradeRouteRegistry: game.tradeRoutes,
            turn: game.turn,
            unitRegistry: game.units,
            wonderRegistry: game.wonders,
        });
    }
    /** What `city` supplies, in the original's order. */
    supplies(city) {
        return this.listed(this.get(city).supplies);
    }
    /** What `city` demands. */
    demands(city) {
        return this.listed(this.get(city).demands);
    }
    /** How many of `city`'s demands, not yet met, are for `carried` (0 for food). */
    demanded(city, carried) {
        return this.demands(city).filter(({ goods: wanted, taken }) => !taken && wanted === carried).length;
    }
    /**
     * What `unit` carries: what it was given when it was built, or, for one with nothing kept (built elsewhere, or saved
     *  before there was a choice), one of the goods picked by its id.
     */
    carried(unit) {
        var _a;
        return ((_a = (0, unitGoods_1.unitGoods)(unit, this._pendingEffectRegistry)) !== null && _a !== void 0 ? _a : (0, goods_1.goodsFor)(unit, tradeRoutes_1.goods));
    }
    /** What `unit` carries, or `null` for one that doesn't trade. */
    cargo(unit) {
        return (0, roleOf_1.hasRole)(unit, Roles_1.TradeRole, this._ruleRegistry)
            ? this.carried(unit)
            : null;
    }
    /** Works out what `city` supplies and demands, and keeps it. */
    refresh(city) {
        this.keep(city, this.live(city), false);
    }
    /** `city_calc_commodity_demand`: works `city`'s goods out again if they're out of date, or it's the city's turn. */
    refreshIfDue(city) {
        const record = this.record(city);
        if (record === null ||
            record.data().stale === 'yes' ||
            ((this._turn.value() + this.index(city)) & (exports.goodsPeriod - 1)) === 0) {
            this.refresh(city);
        }
    }
    /** `CITYF_TRADE_DIRTY`: `city`'s goods are worked out again when next looked over. */
    outdate(city) {
        const record = this.record(city);
        if (record !== null) {
            record.setData({ ...record.data(), stale: 'yes' });
        }
    }
    /** Marks `city`'s supply of `supply` as spoken for, as it is when a person's Caravan is given it. */
    take(city, supply) {
        this.mark(city, supply, true);
    }
    /** Takes that mark back. */
    giveBack(city, supply) {
        this.mark(city, supply, false);
    }
    /**
     * Whether one of `city`'s routes, or a unit of its own other than `except`, carries `supply`. Never for Hides, the
     *  first of the goods, which the original can't mark as taken.
     */
    inUse(city, supply, except) {
        return (tradeRoutes_1.goods.indexOf(supply) > 0 &&
            (this._tradeRouteRegistry
                .getByCity(city)
                .some((route) => route.goods() === supply) ||
                this._unitRegistry
                    .getByCity(city)
                    .some((unit) => unit !== except && this.cargo(unit) === supply)));
    }
    /** Forgets `city`'s goods, when the city is gone. */
    forget(city) {
        const record = this.record(city);
        if (record !== null) {
            this._pendingEffectRegistry.unregister(record);
        }
    }
    mark(city, supply, taken) {
        var _a;
        const { supplies, demands } = this.get(city), number = tradeRoutes_1.goods.indexOf(supply);
        this.keep(city, {
            supplies: supplies.map((good) => Math.abs(good) === number ? (taken ? -number : number) : good),
            demands,
        }, ((_a = this.record(city)) === null || _a === void 0 ? void 0 : _a.data().stale) === 'yes');
    }
    listed(numbers) {
        return numbers.map((good) => ({
            goods: tradeRoutes_1.goods[Math.abs(good)],
            taken: good < 0,
        }));
    }
    record(city) {
        var _a;
        return ((_a = this._pendingEffectRegistry
            .getByTarget(city)
            .find((effect) => effect.handler() === exports.CITY_GOODS)) !== null && _a !== void 0 ? _a : null);
    }
    get(city) {
        var _a;
        const data = (_a = this.record(city)) === null || _a === void 0 ? void 0 : _a.data();
        if (!data) {
            return this.live(city);
        }
        const numbers = (list) => (list !== null && list !== void 0 ? list : '')
            .split(',')
            .filter((number) => number !== '')
            .map(Number)
            .filter((number) => tradeRoutes_1.goods[Math.abs(number)] !== undefined);
        return { supplies: numbers(data.supplies), demands: numbers(data.demands) };
    }
    keep(city, { supplies, demands }, stale) {
        const data = {
            supplies: supplies.join(','),
            demands: demands.join(','),
            ...(stale ? { stale: 'yes' } : {}),
        }, record = this.record(city);
        if (record === null) {
            this._pendingEffectRegistry.register(new core_pending_effect_1.PendingEffect(exports.CITY_GOODS, city, data));
            return;
        }
        record.setData(data);
    }
    /** What `city` supplies and demands now, with what its routes and units have taken marked (`:810-842`). */
    live(city) {
        const { supplies, demands } = (0, tradeGoods_1.pickGoods)(this.input(city)), take = (list, carried) => {
            const good = carried === null ? -1 : tradeRoutes_1.goods.indexOf(carried);
            // The first of the goods is number 0, which has no negative: the original can never mark Hides either.
            list.forEach((number, index) => {
                if (number === good && good > 0) {
                    list[index] = -good;
                }
            });
        };
        this._tradeRouteRegistry
            .getByCity(city)
            .filter((route) => route.goods() !== exports.FOOD)
            .forEach((route) => {
            const back = this._tradeRouteRegistry
                .getByCity(route.to())
                .filter((other) => other.to() === city)
                .pop();
            take(supplies, route.goods());
            if (back) {
                take(demands, back.goods());
            }
        });
        this._unitRegistry
            .getByCity(city)
            .filter((unit) => (0, roleOf_1.hasRole)(unit, Roles_1.TradeRole, this._ruleRegistry))
            .forEach((unit) => take(supplies, this.carried(unit)));
        return { supplies, demands };
    }
    // The original's city number: the city's place in the registry stands in for its slot.
    index(city) {
        return Math.max(this._cityRegistry.entries().indexOf(city), 0);
    }
    input(city) {
        var _a, _b, _c;
        const player = city.player(), tile = city.tile(), research = this.research(city), improvements = this._cityImprovementRegistry.getByCity(city), landMass = this._landMassRegistry.getByTile(tile), civilization = player.civilization(), terrains = terrainTable_1.terrainTypes.map(() => 0);
        let rivers = 0, roads = 0;
        // `city_commodity_count_terrain` (`:193-238`): the city's tiles, worked or not.
        city
            .tiles()
            .entries()
            .forEach((cityTile) => {
            const index = (0, terrainTable_1.terrainIndex)(cityTile.terrain());
            if (index >= 0) {
                terrains[index] += this._terrainFeatureRegistry
                    .getByTerrain(cityTile.terrain())
                    .some((feature) => (0, terrainTable_1.specialSlot)(index, feature) !== 0)
                    ? 4
                    : 1;
            }
            if ((0, river_1.hasRiver)(cityTile, this._terrainFeatureRegistry)) {
                rivers++;
            }
            if (this._tileImprovementRegistry
                .getByTile(cityTile)
                .some((improvement) => improvement instanceof TileImprovements_1.Road || improvement instanceof TileImprovements_1.Railroad)) {
                roads++;
            }
        });
        return {
            ...(0, exports.goodsPosition)(tile),
            index: this.index(city),
            size: this.size(city),
            landMass: landMass === null
                ? 0
                : Math.min(this._landMassRegistry.entries().indexOf(landMass) + 1, lastLandMass),
            landMassTiles: this.landMassTiles(landMass),
            terrains,
            rivers,
            roads,
            // `num_advances` is 1 before a civilization learns anything (civ2-science's `numberOfAdvances`).
            advances: ((_a = research === null || research === void 0 ? void 0 : research.complete().length) !== null && _a !== void 0 ? _a : 0) + 1,
            knows: answers(advanceTypes, (AdvanceType) => { var _a; return (_a = research === null || research === void 0 ? void 0 : research.completed(AdvanceType)) !== null && _a !== void 0 ? _a : false; }),
            combustionKnown: this._playerResearchRegistry
                .entries()
                .some((playerResearch) => playerResearch.completed(Combustion_1.default)),
            has: answers(improvementTypes, (ImprovementType) => improvements.some((improvement) => improvement instanceof ImprovementType)),
            michelangelo: this._wonderRegistry
                .getByPlayer(player)
                .some((wonder) => wonder instanceof MichelangelosChapel_1.default),
            nation: (_c = (_b = nations.find(([, NationType]) => civilization instanceof NationType)) === null || _b === void 0 ? void 0 : _b[0]) !== null && _c !== void 0 ? _c : null,
        };
    }
    /** How many tiles have the number of `landMass`: its own, or, for the last number, all those that share it. */
    landMassTiles(landMass) {
        if (landMass === null) {
            return 0;
        }
        const landMasses = this._landMassRegistry.entries(), index = landMasses.indexOf(landMass);
        return index + 1 < lastLandMass
            ? landMass.tiles().length
            : landMasses
                .slice(lastLandMass - 1)
                .reduce((total, other) => total + other.tiles().length, 0);
    }
    // A player with no research (a Barbarian) has learnt nothing.
    research(city) {
        try {
            return this._playerResearchRegistry.getByPlayer(city.player());
        }
        catch (e) {
            return null;
        }
    }
    size(city) {
        try {
            return this._cityGrowthRegistry.getByCity(city).size();
        }
        catch (e) {
            return 1;
        }
    }
}
exports.TradeGoods = TradeGoods;
exports.default = TradeGoods;
//# sourceMappingURL=cityGoods.js.map