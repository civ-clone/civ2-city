import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  PendingEffectRegistry,
  instance as pendingEffectRegistryInstance,
} from '@civ-clone/core-pending-effect';
import TradeGoods, { FOOD, ListedGoods } from './cityGoods';
import ChoiceMeta from '@civ-clone/core-client/ChoiceMeta';
import City from '@civ-clone/core-city/City';
import Unit from '@civ-clone/core-unit/Unit';
import { isHuman } from '@civ-clone/civ2-difficulty/isHuman';
import { instance as rngInstance } from '@civ-clone/core-random';
import { setUnitGoods } from '@civ-clone/base-city-trade-route/lib/unitGoods';

declare global {
  interface ChoiceMetaDataMap {
    /** One of `lib/tradeRoutes`'s `goods`, or `lib/cityGoods`'s `FOOD`. */
    'city.trade-goods': string;
  }
}

/** What a person is asked about: the unit just built, and the city that built it. */
export type TradeGoodsQuestion = { city: City; unit: Unit };

export interface CaravanGoodsDependencies {
  tradeGoods: TradeGoods;
  clientRegistry?: ClientRegistry;
  engine?: Engine;
  pendingEffectRegistry?: PendingEffectRegistry;
  randomNumberGenerator?: () => number;
}

const notTaken = ({ taken }: ListedGoods): boolean => !taken,
  nameOf = ({ goods }: ListedGoods): string => goods;

/**
 * What a computer player's Caravan or Freight carries (`unit_pick_caravan_commodity`, `unit.cpp:2209-2239`): the first
 *  of the city's supplies that isn't taken, from one drawn at random, or, with all of them taken, one drawn at random.
 *  Never food.
 */
export const pickCaravanGoods = (
  supplies: ListedGoods[],
  randomNumberGenerator: () => number = rngInstance
): string => {
  const draw = (): number =>
      Math.floor(randomNumberGenerator() * supplies.length),
    start = draw(),
    free = [...supplies.slice(start), ...supplies.slice(0, start)].find(
      notTaken
    );

  return (free ?? supplies[draw()]).goods;
};

/** What a person's can carry (`city_process_production_caravan_dialog`): the supplies that aren't taken, then food. */
export const caravanChoices = (supplies: ListedGoods[]): string[] => [
  ...supplies.filter(notTaken).map(nameOf),
  FOOD,
];

/**
 * Gives `unit`, which `city` has just built, its goods. A computer player's are picked for it. A person is asked
 *  (`city.trade-goods`), as the original asks; until they answer it carries the first choice, so nothing waits for the
 *  answer, and a game saved meanwhile keeps that. What a person's unit carries is taken from the city's supplies at
 *  once. Emits `unit:trade-goods-chosen` with the unit, the city and the goods when the answer changes what it carries.
 */
export const giveCaravanGoods = async (
  city: City,
  unit: Unit,
  {
    tradeGoods,
    clientRegistry = clientRegistryInstance,
    engine = engineInstance,
    pendingEffectRegistry = pendingEffectRegistryInstance,
    randomNumberGenerator = rngInstance,
  }: CaravanGoodsDependencies
): Promise<void> => {
  const supplies = tradeGoods.supplies(city),
    player = city.player();

  if (!isHuman(player, clientRegistry)) {
    setUnitGoods(
      unit,
      pickCaravanGoods(supplies, randomNumberGenerator),
      pendingEffectRegistry
    );

    return;
  }

  const choices = caravanChoices(supplies),
    [first] = choices;

  setUnitGoods(unit, first, pendingEffectRegistry);
  tradeGoods.take(city, first);

  if (choices.length === 1) {
    return;
  }

  const chosen = await clientRegistry
    .getByPlayer(player)
    .chooseFromList(
      new ChoiceMeta<'city.trade-goods', TradeGoodsQuestion>(
        choices,
        'city.trade-goods',
        { city, unit }
      )
    );

  // Sold, lost or delivered while they thought about it: it went with what it had. So does one whose answer has since
  //  gone to another, as the answer to a question about the city's next can have.
  if (
    chosen === first ||
    !choices.includes(chosen) ||
    unit.destroyed() ||
    unit.player() !== player ||
    tradeGoods.inUse(city, chosen, unit)
  ) {
    return;
  }

  setUnitGoods(unit, chosen, pendingEffectRegistry);

  if (!city.destroyed()) {
    if (!tradeGoods.inUse(city, first, unit)) {
      tradeGoods.giveBack(city, first);
    }

    tradeGoods.take(city, chosen);
  }

  engine.emit('unit:trade-goods-chosen', unit, city, chosen);
};

export default giveCaravanGoods;
