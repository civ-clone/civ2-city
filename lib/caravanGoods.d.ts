import { ClientRegistry } from '@civ-clone/core-client/ClientRegistry';
import { Engine } from '@civ-clone/core-engine/Engine';
import { PendingEffectRegistry } from '@civ-clone/core-pending-effect';
import TradeGoods, { ListedGoods } from './cityGoods';
import City from '@civ-clone/core-city/City';
import Unit from '@civ-clone/core-unit/Unit';
declare global {
  interface ChoiceMetaDataMap {
    /** One of `lib/tradeRoutes`'s `goods`, or `lib/cityGoods`'s `FOOD`. */
    'city.trade-goods': string;
  }
}
/** What a person is asked about: the unit just built, and the city that built it. */
export type TradeGoodsQuestion = {
  city: City;
  unit: Unit;
};
export interface CaravanGoodsDependencies {
  tradeGoods: TradeGoods;
  clientRegistry?: ClientRegistry;
  engine?: Engine;
  pendingEffectRegistry?: PendingEffectRegistry;
  randomNumberGenerator?: () => number;
}
/**
 * What a computer player's Caravan or Freight carries (`unit_pick_caravan_commodity`, `unit.cpp:2209-2239`): the first
 *  of the city's supplies that isn't taken, from one drawn at random, or, with all of them taken, one drawn at random.
 *  Never food.
 */
export declare const pickCaravanGoods: (
  supplies: ListedGoods[],
  randomNumberGenerator?: () => number
) => string;
/** What a person's can carry (`city_process_production_caravan_dialog`): the supplies that aren't taken, then food. */
export declare const caravanChoices: (supplies: ListedGoods[]) => string[];
/**
 * Gives `unit`, which `city` has just built, its goods. A computer player's are picked for it. A person is asked
 *  (`city.trade-goods`), as the original asks; until they answer it carries the first choice, so nothing waits for the
 *  answer, and a game saved meanwhile keeps that. What a person's unit carries is taken from the city's supplies at
 *  once. Emits `unit:trade-goods-chosen` with the unit, the city and the goods when the answer changes what it carries.
 */
export declare const giveCaravanGoods: (
  city: City,
  unit: Unit,
  {
    tradeGoods,
    clientRegistry,
    engine,
    pendingEffectRegistry,
    randomNumberGenerator,
  }: CaravanGoodsDependencies
) => Promise<void>;
export default giveCaravanGoods;
