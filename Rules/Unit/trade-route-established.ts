import {
  CityGrowthRegistry,
  instance as cityGrowthRegistryInstance,
} from '@civ-clone/core-city-growth/CityGrowthRegistry';
import {
  CityRegistry,
  instance as cityRegistryInstance,
} from '@civ-clone/core-city/CityRegistry';
import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  InteractionRegistry,
  instance as interactionRegistryInstance,
} from '@civ-clone/core-diplomacy/InteractionRegistry';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  PlayerTreasuryRegistry,
  instance as playerTreasuryRegistryInstance,
} from '@civ-clone/core-treasury/PlayerTreasuryRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  TradeRouteRegistry,
  instance as tradeRouteRegistryInstance,
} from '@civ-clone/core-city/TradeRouteRegistry';
import {
  Turn,
  instance as turnInstance,
} from '@civ-clone/core-turn-based-game/Turn';
import { addTradeRoute } from '@civ-clone/base-city-trade-route/lib/addTradeRoute';
import {
  deliveryBonus,
  goods,
  routeWorth,
  tradeRoutesPerCity,
} from '../../lib/tradeRoutes';
import Advance from '@civ-clone/core-science/Advance';
import Cost from '@civ-clone/core-science/Rules/Cost';
import { Food } from '../../Yields';
import TradeGoods, { FOOD } from '../../lib/cityGoods';
import TradeRoute from '@civ-clone/core-city/TradeRoute';
import mapSize from '@civ-clone/civ2-rules/lib/mapSize';
import Airport from '@civ-clone/base-city-improvement-airport/Airport';
import CapitalLink, { diagonalDistance } from '../../lib/capitalLink';
import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Flight from '@civ-clone/base-science-advance-flight/Flight';
import Freight from '@civ-clone/base-unit-freight/Freight';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Invention from '@civ-clone/base-science-advance-invention/Invention';
import Navigation from '@civ-clone/base-science-advance-navigation/Navigation';
import Player from '@civ-clone/core-player/Player';
import Railroad from '@civ-clone/base-science-advance-railroad/Railroad';
import Research from '@civ-clone/core-science/Yields/Research';
import Superhighways from '@civ-clone/base-city-improvement-superhighways/Superhighways';
import TradeRouteEstablished from '@civ-clone/base-unit-action-establish-trade-route/Rules/TradeRouteEstablished';
import Unit from '@civ-clone/core-unit/Unit';
import { adoptRouteGoods } from '../../lib/olderRouteGoods';
import { attitude } from '@civ-clone/civ2-diplomacy/lib/relations';
import {
  PendingEffectRegistry,
  instance as pendingEffectRegistryInstance,
} from '@civ-clone/core-pending-effect';
import { baseTradeOf } from '../../lib/baseTrade';
import { instance as rngInstance } from '@civ-clone/core-random';
import { nearestCity } from '@civ-clone/base-unit-agent/lib/escape';
import { tradeRouteLimit } from '@civ-clone/base-city-trade-route/lib/tradeRouteLimit';

export interface TradeRouteEstablishedDependencies {
  /**
   * The capital link shared with the corruption rules (`Rules/City/corruption`), whose rules keep it up to date: one
   *  that no such rule invalidates would keep a turn's links all turn, whatever is built.
   */
  capitalLink: CapitalLink;
  /** Where each city's base trade is kept (`lib/baseTrade`), which the delivery only reads. */
  pendingEffectRegistry?: PendingEffectRegistry;
  cityGrowthRegistry?: CityGrowthRegistry;
  cityRegistry?: CityRegistry;
  engine?: Engine;
  interactionRegistry?: InteractionRegistry;
  playerResearchRegistry?: PlayerResearchRegistry;
  playerTreasuryRegistry?: PlayerTreasuryRegistry;
  randomNumberGenerator?: () => number;
  ruleRegistry?: RuleRegistry;
  tradeRouteRegistry?: TradeRouteRegistry;
  turn?: Turn;
  /** What each city supplies and demands, and what each unit carries: over these registries, unless given. */
  tradeGoods?: TradeGoods;
}

/**
 * The city a trade route runs from: the unit's home, or, with none, the deliverer's city nearest it
 *  (`unit_caravan_establish_trade`, `unit.cpp:694-699`), or `null` if it has none.
 */
export const tradeRouteHome = (
  unit: Unit,
  cityRegistry: CityRegistry = cityRegistryInstance
): City | null => unit.city() ?? nearestCity(unit, cityRegistry);

/** What else `unit:trade-route-established` says of a delivery, after its goods and bonus. */
export interface Delivery {
  /** How many of the city's demands were for the goods. */
  demanded: number;
  /** The food the city took in: only a delivery of food brings any, and it earns nothing. */
  food: number;
  /** What the city sends back on its own route, or `null` with none (a delivery of food has none). */
  returned: string | null;
}

/**
 * A Caravan or Freight arrives in a city to trade (`unit_caravan_establish_trade`, `unit.cpp:677-729`), for
 *  base-unit-action-establish-trade-route's `EstablishTradeRoute`, before the unit is used up. Its owner earns
 *  `deliveryBonus` (`lib/tradeRoutes`) in gold and as much again in research; each of the two players thinks better of
 *  the other by 10 (`civ_adjust_attitude`, −10 both ways, higher being worse); and the home city takes a route to the
 *  city with those goods, and the city one back with goods of its own (`city_add_trade_route` twice).
 *
 * Food (`FOOD`) earns nothing: it fills half the city's food box, and there's no route back.
 *
 * Emits `unit:trade-route-established` with the player, the home city, the city, the goods, the bonus and the rest of
 *  the `Delivery`.
 */
export const getRules = ({
  capitalLink,
  pendingEffectRegistry = pendingEffectRegistryInstance,
  cityGrowthRegistry = cityGrowthRegistryInstance,
  cityRegistry = cityRegistryInstance,
  engine = engineInstance,
  interactionRegistry = interactionRegistryInstance,
  playerResearchRegistry = playerResearchRegistryInstance,
  playerTreasuryRegistry = playerTreasuryRegistryInstance,
  randomNumberGenerator = rngInstance,
  ruleRegistry = ruleRegistryInstance,
  tradeRouteRegistry = tradeRouteRegistryInstance,
  turn = turnInstance,
  tradeGoods = new TradeGoods({
    cityGrowthRegistry,
    cityRegistry,
    pendingEffectRegistry,
    playerResearchRegistry,
    ruleRegistry,
    tradeRouteRegistry,
    turn,
  }),
}: TradeRouteEstablishedDependencies): TradeRouteEstablished[] => {
  const knows = (player: Player, AdvanceType: typeof Advance): boolean => {
      try {
        return playerResearchRegistry
          .getByPlayer(player)
          .completed(AdvanceType);
      } catch (e) {
        return false;
      }
    },
    // `civ_research_cost`: what the next advance costs, asked of the `Cost` rules (civ2-science's is the same for
    //  every advance), as `PlayerResearch#cost()` is unset while nothing is being researched.
    researchCost = (player: Player): number => {
      try {
        const playerResearch = playerResearchRegistry.getByPlayer(player),
          costs = ruleRegistry
            .process(
              Cost,
              playerResearch.researching() ?? Advance,
              playerResearch
            )
            .filter((cost: number): boolean => Number.isFinite(cost));

        // The first finite answer, as `PlayerResearch#research` takes the first.
        return costs.length > 0 ? costs[0] : playerResearch.cost().value();
      } catch (e) {
        return Infinity;
      }
    },
    airports = (city: City, other: City): boolean =>
      capitalLink.has(city, Airport) && capitalLink.has(other, Airport),
    // What a route `holder` has to `partner` counts for when a full city chooses one to replace (`:1258-1275`).
    heldWorth = (holder: City, partner: City): number =>
      routeWorth({
        partnerBase: baseTradeOf(partner, { pendingEffectRegistry }),
        link: capitalLink.connection(
          holder.player(),
          holder.tile(),
          partner.tile()
        ),
        airports: airports(holder, partner),
        domestic: holder.player() === partner.player(),
      }),
    // `city_add_trade_route` (`city.cpp:1228-1290`): an empty slot is filled; in a full city the weakest route is
    //  replaced when it's worth no more than the new partner's base trade (unadjusted), the first on a tie. Only a
    //  route to the same partner with the same goods is dropped, and, in a full city, one of food where it has one
    //  already. Both cities' goods are looked over again after it, the holder's as out of date (`:1257`, `:1230`).
    addRoute = (holder: City, partner: City, carried: string): void => {
      const added = addTradeRoute(holder, partner, {
        goods: carried,
        onePerPartner: false,
        limit: (city: City): number =>
          tradeRouteLimit(city, ruleRegistry, tradeRoutesPerCity),
        replace: (city, routes, newPartner) => {
          if (
            carried === FOOD &&
            routes.some((route: TradeRoute): boolean => route.goods() === FOOD)
          ) {
            return null;
          }

          // Every route held is weighed alike, one to the new partner too (it may hold one, with other goods).
          const [weakest, least] = routes
            .map((route: TradeRoute): [TradeRoute, number] => [
              route,
              heldWorth(city, route.to()),
            ])
            .reduce((weakest, route) =>
              route[1] < weakest[1] ? route : weakest
            );

          return least <= baseTradeOf(newPartner, { pendingEffectRegistry })
            ? weakest
            : null;
        },
        tradeRouteRegistry,
      });

      if (added === null) {
        return;
      }

      tradeGoods.outdate(holder);
      tradeGoods.refreshIfDue(holder);
      tradeGoods.refreshIfDue(partner);
    },
    // `unit_caravan_trade_return_route` (`unit.cpp:612-650`): of the city's three supplies, one that isn't taken before
    //  one that is, then the one most wanted by the home city, never what was delivered. Three draws, whatever happens.
    returnGoods = (city: City, home: City, delivered: string): string | null =>
      tradeGoods.supplies(city).reduce(
        (
          best: { goods: string | null; score: number },
          { goods: supply, taken }
        ) => {
          let score = Math.floor(randomNumberGenerator() * 8);

          if (!taken) {
            score += 10;
          }

          if (score > 9) {
            score += 10 * tradeGoods.demanded(home, supply);
          }

          return supply !== delivered && score >= best.score
            ? { goods: supply, score }
            : best;
        },
        { goods: null, score: 0 }
      ).goods,
    // `unit_caravan_establish_trade` (`:718-721`): half of what fills the city's food box, whatever it holds already.
    deliverFood = (city: City): number => {
      const cityGrowth = cityGrowthRegistry.getByCity(city),
        food = Math.trunc(cityGrowth.cost().value() / 2);

      cityGrowth.add(new Food(food, 'TradeRoute'));

      return food;
    },
    adjustAttitude = (holder: Player, toward: Player): void => {
      if (holder === toward) {
        return;
      }

      const attitudes = attitude({ interactionRegistry, ruleRegistry, turn });

      // Only once they've met, which entering the city has made them.
      if (attitudes.get(holder, toward) === undefined) {
        return;
      }

      attitudes.adjust(holder, toward, -10, 'trade-route');
    };

  return [
    new TradeRouteEstablished(
      'civ2-city:unit/trade-route-established/deliver',
      new Effect((unit: Unit, city: City): void => {
        const home = tradeRouteHome(unit, cityRegistry);

        // The original falls back on city 0, whoever's it is; a player with no city here earns nothing.
        if (home === null) {
          return;
        }

        const player = unit.player(),
          owner = city.player(),
          carried = tradeGoods.carried(unit),
          isFood = carried === FOOD,
          demanded = tradeGoods.demanded(city, carried),
          // Drawn every time, as the original draws it whatever the revenue (`unit.cpp:524`).
          roll = Math.floor(randomNumberGenerator() * 10),
          revenue = deliveryBonus({
            distance: diagonalDistance(home.tile(), city.tile()),
            mapSize: mapSize(
              city.tile().map().width() * city.tile().map().height()
            ),
            destinationBase: baseTradeOf(city, { pendingEffectRegistry }),
            homeBase: baseTradeOf(home, { pendingEffectRegistry }),
            otherLandMass:
              capitalLink.landMass(home.tile()) !==
              capitalLink.landMass(city.tile()),
            domestic: owner === player,
            freight: unit instanceof Freight,
            link: capitalLink.connection(player, city.tile(), home.tile()),
            airports: airports(city, home),
            destinationSuperhighways: capitalLink.has(city, Superhighways),
            homeSuperhighways: capitalLink.has(home, Superhighways),
            goodsIndex: goods.indexOf(carried),
            demanded,
            turn: turn.value(),
            knowsInvention: knows(player, Invention),
            knowsNavigation: knows(player, Navigation),
            knowsRailroad: knows(player, Railroad),
            knowsFlight: knows(player, Flight),
            researchCost: researchCost(player),
            roll,
          }),
          bonus = isFood ? 0 : revenue;

        adjustAttitude(owner, player);
        adjustAttitude(player, owner);

        let food = 0,
          returned: string | null = null;

        if (isFood) {
          food = deliverFood(city);
        } else {
          playerTreasuryRegistry
            .getByPlayer(player)
            .find((treasury) => treasury.yield() === Gold)
            ?.add(bonus);

          try {
            playerResearchRegistry
              .getByPlayer(player)
              .add(new Research(bonus, 'TradeRoute'));
          } catch (e) {
            // A player with no research (a Barbarian) has none to add to.
          }
        }

        // The original would route a city to itself (a homeless unit whose nearest city is the one it enters); a route
        //  here always joins two cities.
        if (home !== city) {
          adoptRouteGoods(pendingEffectRegistry, tradeRouteRegistry);
          addRoute(home, city, carried);

          if (!isFood) {
            returned = returnGoods(city, home, carried);

            if (returned !== null) {
              addRoute(city, home, returned);
            }
          }
        }

        const delivery: Delivery = { demanded, food, returned };

        engine.emit(
          'unit:trade-route-established',
          player,
          home,
          city,
          carried,
          bonus,
          delivery
        );
      })
    ),
  ];
};

export default getRules;
